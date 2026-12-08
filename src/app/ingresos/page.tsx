'use client';
import { showAlert, showConfirm } from '@/lib/swal';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  FilePenLine,
  ChevronRight,
  FileSpreadsheet,
  Users,
  Calendar,
  Plus,
  Table as TableIcon,
  FileText,
  Filter,
  X,
  Eye,
  Trash2,
  Clock,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

interface SubRegistroLote {
  id: string;
  envioNum: number;
  hora: string;
  usuario: string;
  jornada: string;
  atenciones: number;
  diagnosticos: number;
  menores5?: number;
  ids: number[];
}

interface MedicoLote {
  id: string;
  medico: string;
  initials: string;
  avatarBg: string;
  badgeExtra?: string;
  usuario?: string;
  jornada: string;
  atenciones: number;
  diagnosticos: number;
  menores5?: number;
  sub_registros?: SubRegistroLote[];
}

interface DiaLote {
  fechaOriginal: string;
  fechaFormateada: string;
  diaSemana: string;
  totalAtenciones: number;
  medicos: MedicoLote[];
}

const MESES_TITULO_MAP = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function toMonthTitle(raw: string): string {
  const clean = String(raw || '').trim().toLowerCase();
  if (!clean || clean === 'todos') return 'Todos';
  const found = MESES_TITULO_MAP.find((m) => m.toLowerCase() === clean);
  return found || raw;
}

export default function IngresosIndexPage() {
  const { theme, toggleTheme } = useTheme();
  const [availableYears, setAvailableYears] = useState<string[]>(['2026', '2025', '2024']);
  const [monthsByYear, setMonthsByYear] = useState<Record<string, string[]>>({});
  const [jornadasList, setJornadasList] = useState<string[]>(['MATUTINA', 'VESPERTINA', 'NOCTURNA', 'JORNADA EXTENDIDA', 'FIN DE SEMANA']);
  const [ano, setAno] = useState('2026');
  const [mes, setMes] = useState('Enero');
  const [fechaEspecifica, setFechaEspecifica] = useState('');
  const [medico, setMedico] = useState('Todos los médicos');
  const [jornada, setJornada] = useState('Todas las jornadas');
  const [busquedaMedico, setBusquedaMedico] = useState('');

  // KPIs
  const [kpis, setKpis] = useState({
    totalRegistros: 0,
    medicosActivos: 0,
    registrosHoy: 0,
  });

  // Lista de médicos para el filtro
  const [medicosList, setMedicosList] = useState<string[]>([]);

  // Lotes por fecha (desde la base de datos real)
  const [lotesPorDia, setLotesPorDia] = useState<DiaLote[]>([]);
  const [loading, setLoading] = useState(true);

  // Estados desplegados persistentes en localStorage (inicialmente todos contraídos [])
  const [expandedDates, setExpandedDates] = useState<string[]>([]);
  const [openDoctors, setOpenDoctors] = useState<Record<string, boolean>>({});
  const [hasLoadedStorage, setHasLoadedStorage] = useState(false);

  const toggleDoctorSubRegistros = (medId: string) => {
    setOpenDoctors((prev) => ({
      ...prev,
      [medId]: !prev[medId],
    }));
  };

  // Cargar estados desplegados desde localStorage al montar
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ingresos_expanded_dates');
      if (saved) {
        setExpandedDates(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Error reading from localStorage', e);
    }
    setHasLoadedStorage(true);
  }, []);

  // Cargar datos reales de la base de datos
  const fetchDatosReales = async (
    targetAno = ano,
    targetMes = mes,
    targetFecha = fechaEspecifica,
    targetMedico = medico,
    targetJornada = jornada
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (targetFecha) {
        params.append('fecha', targetFecha);
      } else {
        if (targetAno) params.append('ano', targetAno);
        if (targetMes && targetMes !== 'Todos') params.append('mes', targetMes);
      }
      if (targetMedico && targetMedico !== 'Todos los médicos') {
        params.append('medico', targetMedico);
      }
      if (targetJornada && targetJornada !== 'Todas las jornadas') {
        params.append('jornada', targetJornada);
      }

      const res = await fetch(`/api/ingresos?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();

      if (data.success) {
        setLotesPorDia(data.gruposPorFecha || []);
        if (data.kpis) {
          setKpis(data.kpis);
        }
        if (Array.isArray(data.medicosList)) {
          setMedicosList(data.medicosList);
          if (
            targetMedico &&
            targetMedico !== 'Todos los médicos' &&
            data.medicosList.length > 0 &&
            !data.medicosList.includes(targetMedico)
          ) {
            setMedico('Todos los médicos');
          }
        }
        if (data.availableYears && data.availableYears.length > 0) {
          setAvailableYears(data.availableYears);
        }
        if (data.monthsByYear && typeof data.monthsByYear === 'object') {
          setMonthsByYear(data.monthsByYear);
        }
        if (Array.isArray(data.jornadasList) && data.jornadasList.length > 0) {
          setJornadasList(data.jornadasList);
        }
      }
    } catch (error) {
      console.error('Error fetching real data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Cargar periodos dinámicos en primer render y restaurar filtros guardados
  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    const saved = readSavedFilters<{
      ano?: string;
      mes?: string;
      fechaEspecifica?: string;
      medico?: string;
      jornada?: string;
      busquedaMedico?: string;
    }>('cis_filters_ingresos');

    const urlParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const urlMedico = urlParams?.get('medico') || null;
    const urlFecha = urlParams?.get('fecha') || null;
    const hasUrlOverride = Boolean(urlMedico || urlFecha);

    const MESES_TITULO = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
    ];

    if (!hasUrlOverride) {
      if (saved?.fechaEspecifica !== undefined) setFechaEspecifica(saved.fechaEspecifica);
      if (saved?.medico) setMedico(saved.medico);
      if (saved?.jornada) setJornada(saved.jornada);
      if (saved?.busquedaMedico !== undefined) setBusquedaMedico(saved.busquedaMedico);
    } else {
      setFechaEspecifica(urlFecha || '');
      if (urlMedico) setMedico(urlMedico);
      setJornada('Todas las jornadas');
      setBusquedaMedico('');
      if (urlFecha) {
        setExpandedDates((prev) => (prev.includes(urlFecha) ? prev : [...prev, urlFecha]));
      }
    }

    fetch('/api/periodos', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.availableYears && data.availableYears.length > 0) {
          setAvailableYears(data.availableYears);
        }
        let y = hasUrlOverride ? (data?.latestYear || '2026') : (saved?.ano || data?.latestYear || '2027');
        let m = hasUrlOverride ? (data?.latestMonthTitle || 'Enero') : (saved?.mes || data?.latestMonthTitle || 'Enero');
        if (urlFecha && /^\d{4}-\d{2}-\d{2}$/.test(urlFecha)) {
          const parts = urlFecha.split('-');
          y = parts[0];
          const monthIdx = parseInt(parts[1], 10) - 1;
          if (MESES_TITULO[monthIdx]) m = MESES_TITULO[monthIdx];
        }
        const f = hasUrlOverride ? (urlFecha || '') : (saved?.fechaEspecifica || '');
        const med = urlMedico || (!hasUrlOverride ? saved?.medico : null) || 'Todos los médicos';
        const jor = hasUrlOverride ? 'Todas las jornadas' : (saved?.jornada || 'Todas las jornadas');
        setAno(y);
        setMes(m);
        setFiltersReady(true);
        fetchDatosReales(y, m, f, med, jor);
      })
      .catch(() => {
        const y = hasUrlOverride && urlFecha ? urlFecha.slice(0, 4) : (saved?.ano || '2027');
        const m = saved?.mes || 'Enero';
        setAno(y);
        setMes(m);
        setFiltersReady(true);
        fetchDatosReales(
          y,
          m,
          hasUrlOverride ? (urlFecha || '') : (saved?.fechaEspecifica || ''),
          urlMedico || (!hasUrlOverride ? saved?.medico : null) || 'Todos los médicos',
          hasUrlOverride ? 'Todas las jornadas' : (saved?.jornada || 'Todas las jornadas')
        );
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_ingresos', {
      ano,
      mes,
      fechaEspecifica,
      medico,
      jornada,
      busquedaMedico,
    });
  }, [filtersReady, ano, mes, fechaEspecifica, medico, jornada, busquedaMedico]);

  // Alternar acordeón y guardar en localStorage
  const toggleDate = (fechaStr: string) => {
    setExpandedDates((prev) => {
      const next = prev.includes(fechaStr)
        ? prev.filter((f) => f !== fechaStr)
        : [...prev, fechaStr];

      try {
        localStorage.setItem('ingresos_expanded_dates', JSON.stringify(next));
      } catch (e) {
        console.warn('Error saving to localStorage', e);
      }

      return next;
    });
  };

  // Ejecutar filtro
  const handleFiltrar = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    fetchDatosReales(ano, mes, fechaEspecifica, medico, jornada);
  };

  // Limpiar filtros
  const handleResetFiltros = () => {
    const y = availableYears[0] || '2027';
    const m = 'Enero';
    setAno(y);
    setMes(m);
    setFechaEspecifica('');
    setMedico('Todos los médicos');
    setJornada('Todas las jornadas');
    setBusquedaMedico('');
    fetchDatosReales(y, m, '', 'Todos los médicos', 'Todas las jornadas');
  };

  return (
    <div className="h-full flex-1 min-h-0 overflow-y-auto lg:overflow-hidden flex flex-col p-2.5 sm:p-3 space-y-2.5 font-sans select-none text-[var(--text-primary)]">

      {/* ========================================================================= */}
      {/* ENCABEZADO DE PÁGINA (TÍTULO + BREADCRUMB + BADGES + ACCIONES) */}
      {/* ========================================================================= */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 flex-shrink-0">

        {/* Título */}
        <div>
          <h1 className="text-xl sm:text-[22px] font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
            <div className="p-1.5 rounded-[4px] bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <FilePenLine size={20} />
            </div>
            Ingresos AT-1
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 font-normal">
            Ingresos y Lotes de Atención
          </p>
        </div>

        {/* 3 Badges Cuadrados HD con Esquinas Sutiles */}
        <div className="flex items-center gap-2.5 flex-wrap">

          {/* Badge 1: Total Registros (Verde HD) */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl px-3.5 py-2 flex items-center gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:shadow-md transition-all">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex items-center justify-center font-normal">
              <FileSpreadsheet size={16} />
            </div>
            <div>
              <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block leading-tight">TOTAL REGISTROS</span>
              <span suppressHydrationWarning className="text-base font-bold text-[var(--text-primary)] leading-tight mt-0.5 block">
                {String(kpis.totalRegistros).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              </span>
            </div>
          </div>

          {/* Badge 2: Médicos Activos (Azul HD) */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl px-3.5 py-2 flex items-center gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:shadow-md transition-all">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 flex items-center justify-center font-normal">
              <Users size={16} />
            </div>
            <div>
              <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block leading-tight">MÉDICOS ACTIVOS</span>
              <span suppressHydrationWarning className="text-base font-bold text-[var(--text-primary)] leading-tight mt-0.5 block">{kpis.medicosActivos}</span>
            </div>
          </div>

          {/* Badge 3: Registros Hoy (Morado HD) */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl px-3.5 py-2 flex items-center gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:shadow-md transition-all">
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/25 flex items-center justify-center font-normal">
              <Calendar size={16} />
            </div>
            <div>
              <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block leading-tight">REGISTROS HOY</span>
              <span suppressHydrationWarning className="text-base font-bold text-[var(--text-primary)] leading-tight mt-0.5 block">{kpis.registrosHoy}</span>
            </div>
          </div>

        </div>

        {/* Botones de Acción Superiores HD */}
        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <Link
            href="/ingresos/create"
            className="flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-medium text-xs shadow-sm shadow-blue-500/25 transition-all"
          >
            <Plus size={15} />
            <span>Nuevo Registro</span>
          </Link>
          <Link
            href="/tables"
            className="p-2 rounded-[4px] border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:shadow transition-all"
            title="Vista Tabla General"
          >
            <TableIcon size={16} />
          </Link>
          <Link
            href="/informesat1"
            className="p-2 rounded-[4px] border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:shadow transition-all"
            title="Informes AT1"
          >
            <FileText size={16} />
          </Link>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* BARRA DE FILTROS EN LÍNEA HORIZONTAL (HD DEFINITION & SHARP CORNERS) */}
      {/* ========================================================================= */}
      <form
        onSubmit={handleFiltrar}
        className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-[4px] px-3.5 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex-shrink-0 flex items-center justify-between gap-3 overflow-x-auto text-xs font-normal"
      >
        <div className="flex items-center gap-3.5 flex-nowrap min-w-max">

          {/* Filtro: AÑO */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold tracking-wider uppercase text-[var(--text-muted)]">Año</label>
            <select
              value={ano}
              onChange={(e) => {
                const nextAno = e.target.value;
                const monthsForYear = (monthsByYear[nextAno] || []).map(toMonthTitle);
                const nextMes =
                  nextAno === 'Todos'
                    ? mes
                    : monthsForYear.length > 0 && mes !== 'Todos' && !monthsForYear.includes(mes)
                    ? monthsForYear[monthsForYear.length - 1]
                    : mes;
                setAno(nextAno);
                setMes(nextMes);
                setFechaEspecifica('');
                setMedico('Todos los médicos');
                fetchDatosReales(nextAno, nextMes, '', 'Todos los médicos', jornada);
              }}
              className="h-[34px] bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--input-text)] rounded-[3px] text-xs font-normal px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all shadow-xs cursor-pointer"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
              <option value="Todos">Todos</option>
            </select>
          </div>

          {/* Filtro: MES (en cascada según Año) */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold tracking-wider uppercase text-[var(--text-muted)]">Mes</label>
            <select
              value={mes}
              onChange={(e) => {
                const nextMes = e.target.value;
                setMes(nextMes);
                setFechaEspecifica('');
                setMedico('Todos los médicos');
                fetchDatosReales(ano, nextMes, '', 'Todos los médicos', jornada);
              }}
              className="h-[34px] bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--input-text)] rounded-[3px] text-xs font-normal px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all shadow-xs cursor-pointer"
            >
              {(() => {
                const availableForYear =
                  ano !== 'Todos' && monthsByYear[ano]?.length
                    ? monthsByYear[ano].map(toMonthTitle)
                    : MESES_TITULO_MAP;
                const list = availableForYear.includes(mes) || mes === 'Todos'
                  ? availableForYear
                  : [...availableForYear, mes];
                return list.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ));
              })()}
              <option value="Todos">Todos los meses</option>
            </select>
          </div>

          {/* Filtro: FECHA ESPECÍFICA (sincroniza Año, Mes y tabla automáticamente) */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold tracking-wider uppercase text-[var(--text-muted)]">Fecha Específica</label>
            <input
              type="date"
              value={fechaEspecifica}
              onChange={(e) => {
                const val = e.target.value;
                setFechaEspecifica(val);
                if (val && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
                  const [yPart, mPart] = val.split('-');
                  const monthIdx = parseInt(mPart, 10) - 1;
                  const nextMes = MESES_TITULO_MAP[monthIdx] || mes;
                  setAno(yPart);
                  setMes(nextMes);
                  setExpandedDates((prev) => (prev.includes(val) ? prev : [...prev, val]));
                  fetchDatosReales(yPart, nextMes, val, 'Todos los médicos', jornada);
                  setMedico('Todos los médicos');
                } else {
                  fetchDatosReales(ano, mes, '', medico, jornada);
                }
              }}
              className="h-[34px] bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--input-text)] rounded-[3px] text-xs font-normal px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all shadow-xs cursor-pointer"
            />
          </div>

          {/* Filtro: BÚSQUEDA DINÁMICA POR MÉDICO */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold tracking-wider uppercase text-[var(--text-muted)]">
              Buscar Médico
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Escribe para buscar..."
                value={busquedaMedico}
                onChange={(e) => setBusquedaMedico(e.target.value)}
                className="h-[34px] bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--input-text)] rounded-[3px] text-xs font-normal pl-8 pr-7 py-1 w-48 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all shadow-xs placeholder:text-[var(--text-muted)]"
              />
              <Search size={14} className="absolute left-2.5 top-2.5 text-[var(--text-muted)] pointer-events-none" />
              {busquedaMedico && (
                <button
                  type="button"
                  onClick={() => setBusquedaMedico('')}
                  className="absolute right-2 top-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  title="Borrar búsqueda"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Filtro: MÉDICO (SELECT) */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold tracking-wider uppercase text-[var(--text-muted)]">Médico (Lista)</label>
            <select
              value={medico}
              onChange={(e) => {
                setMedico(e.target.value);
                fetchDatosReales(ano, mes, fechaEspecifica, e.target.value, jornada);
              }}
              className="h-[34px] bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--input-text)] rounded-[3px] text-xs font-normal px-2.5 py-1 max-w-[210px] truncate focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all shadow-xs cursor-pointer"
            >
              <option value="Todos los médicos">Todos los médicos</option>
              {medicosList
                .filter((m) =>
                  !busquedaMedico.trim() ||
                  m.toLowerCase().includes(busquedaMedico.trim().toLowerCase())
                )
                .map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
            </select>
          </div>

          {/* Filtro: JORNADA */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold tracking-wider uppercase text-[var(--text-muted)]">Jornada</label>
            <select
              value={jornada}
              onChange={(e) => {
                setJornada(e.target.value);
                fetchDatosReales(ano, mes, fechaEspecifica, medico, e.target.value);
              }}
              className="h-[34px] bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--input-text)] rounded-[3px] text-xs font-normal px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all shadow-xs cursor-pointer"
            >
              <option value="Todas las jornadas">Todas las jornadas</option>
              {jornadasList.map((j) => (
                <option key={j} value={j}>{j}</option>
              ))}
            </select>
          </div>

        </div>

        {/* Botones Filtrar y Limpiar HD */}
        <div className="flex items-center gap-1.5 flex-shrink-0 pt-3.5">
          <button
            type="submit"
            className="h-[34px] flex items-center gap-1.5 px-4 rounded-[3px] bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium text-xs shadow-sm shadow-blue-500/20 transition-all active:scale-95 cursor-pointer"
          >
            <Filter size={13} />
            <span>Filtrar</span>
          </button>
          <button
            type="button"
            onClick={handleResetFiltros}
            className="h-[34px] w-[34px] flex items-center justify-center rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all shadow-xs cursor-pointer"
            title="Limpiar filtros"
          >
            <X size={15} />
          </button>
        </div>

      </form>

      {/* ========================================================================= */}
      {/* LISTADO DE LOTES POR DÍA (ACORDEONES HD CON GRADIENTES PROFUNDOS) */}
      {/* ========================================================================= */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 space-y-3 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-xs text-[var(--text-primary)]">
            <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-semibold text-[var(--text-muted)]">Cargando registros...</p>
          </div>
        ) : (() => {
          const lotesFiltrados = lotesPorDia
            .map((dia) => {
              if (!busquedaMedico.trim()) return dia;
              const q = busquedaMedico.trim().toLowerCase();
              const medicosMatched = dia.medicos.filter((m) =>
                m.medico.toLowerCase().includes(q)
              );
              return {
                ...dia,
                totalAtenciones: medicosMatched.reduce((acc, m) => acc + m.atenciones, 0),
                medicos: medicosMatched,
              };
            })
            .filter((dia) => dia.medicos.length > 0);

          if (lotesFiltrados.length === 0) {
            return (
              <div className="flex flex-col items-center justify-center p-12 text-[var(--text-muted)] bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-[4px] shadow-sm">
                <Calendar size={32} className="text-[var(--text-muted)] mb-2" />
                <p className="text-sm font-normal">
                  {busquedaMedico
                    ? `No se encontraron médicos con el término "${busquedaMedico}".`
                    : 'No se encontraron registros para los filtros seleccionados.'}
                </p>
              </div>
            );
          }

          return lotesFiltrados.map((dia) => {
            const isExpanded =
              busquedaMedico.trim().length > 0 || expandedDates.includes(dia.fechaOriginal);

            return (
              <div key={dia.fechaOriginal} className="space-y-0.5">

                {/* Barra Principal de Fecha (Color Teal HD Degradado Suave) */}
                <div
                  onClick={() => toggleDate(dia.fechaOriginal)}
                  className="bg-gradient-to-r from-[#00838f] via-[#008e9b] to-[#00747f] hover:from-[#00747f] hover:to-[#006973] text-white rounded-[4px] shadow-sm hover:shadow px-4 py-2.5 flex items-center justify-between cursor-pointer transition-all border border-cyan-700/30"
                >
                  {/* Fecha & Día */}
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-[3px] bg-white/20 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white font-normal shadow-xs">
                      <Calendar size={15} />
                    </div>
                    <div>
                      <span className="font-bold text-[14.5px] tracking-wide block leading-tight text-white drop-shadow-xs">
                        {dia.fechaFormateada}
                      </span>
                      <span className="text-[11.5px] font-medium text-cyan-100 block leading-tight mt-0.5">
                        {dia.diaSemana}
                      </span>
                    </div>
                  </div>

                  {/* Badges de Atenciones y Acciones HD */}
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-[3px] bg-white/20 backdrop-blur-sm border border-white/25 text-white text-xs font-semibold tracking-wide shadow-xs">
                      {dia.totalAtenciones} atenciones
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.location.href = `/ingresos/detalles-fecha/${dia.fechaOriginal}`;
                      }}
                      className="p-1.5 rounded-[3px] bg-white/10 hover:bg-white/25 text-white border border-white/10 transition-all active:scale-95 cursor-pointer"
                      title="Ver lote completo"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.location.href = `/ingresos/create?fecha=${dia.fechaOriginal}`;
                      }}
                      className="p-1.5 rounded-[3px] bg-white/10 hover:bg-white/25 text-white border border-white/10 transition-all active:scale-95 cursor-pointer"
                      title="Agregar paciente a este día"
                    >
                      <Plus size={14} />
                    </button>
                    <button
                      type="button"
                      className="p-1.5 rounded-[3px] bg-white/10 hover:bg-white/25 text-white border border-white/10 transition-all active:scale-95 cursor-pointer"
                      title={isExpanded ? 'Contraer' : 'Desplegar'}
                    >
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  </div>
                </div>

                {/* Contenido Desplegable (Filas por Médico HD) */}
                {isExpanded && (
                  <div className="bg-[var(--bg-surface)] rounded-b-[4px] border-x border-b border-[var(--border-color)] overflow-hidden divide-y divide-[var(--border-subtle)] shadow-sm animate-fadeIn">
                    {dia.medicos.length === 0 ? (
                      <div className="p-3 text-center text-xs text-[var(--text-muted)] font-normal">
                        No hay médicos registrados en este lote.
                      </div>
                    ) : (
                      dia.medicos.map((med) => {
                        const subList = med.sub_registros || [];
                        const hasMultipleEnvios = subList.length > 1;
                        const isDocOpen = !!openDoctors[med.id];

                        return (
                          <div key={med.id} className="bg-[var(--bg-surface)]">
                            <div
                              onClick={() => toggleDoctorSubRegistros(med.id)}
                              className="px-4 py-2.5 flex items-center justify-between hover:bg-[var(--bg-surface-hover)] transition-colors group cursor-pointer"
                            >
                              {/* Médico & Avatar HD */}
                              <div className="flex items-center gap-3 min-w-0">
                                <ChevronRight
                                  size={13}
                                  className={`text-[var(--text-muted)] flex-shrink-0 transition-transform duration-150 ${
                                    isDocOpen ? 'rotate-90 text-blue-500 opacity-100' : 'opacity-70 group-hover:opacity-100'
                                  }`}
                                />
                                <div
                                  className={`w-7 h-7 rounded-[3px] flex items-center justify-center font-bold text-xs flex-shrink-0 shadow-xs border border-black/5 dark:border-white/10 ${med.avatarBg}`}
                                >
                                  {med.initials}
                                </div>
                                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                  <span className="font-semibold text-[13px] text-[var(--text-primary)] truncate">
                                    {med.medico}
                                  </span>
                                  {(med.badgeExtra || hasMultipleEnvios) && (
                                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-[3px] bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/30">
                                      {med.badgeExtra || `${subList.length} envíos`}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Metadatos y Badges HD */}
                              <div className="flex items-center gap-2 flex-shrink-0">
                                {/* Usuario */}
                                {med.usuario && (
                                  <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-[3px] bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/25">
                                    {med.usuario}
                                  </span>
                                )}

                                {/* Jornada */}
                                <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-[3px] bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                                  {med.jornada}
                                </span>

                                {/* Atenciones */}
                                <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-[3px] bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/25">
                                  {med.atenciones} Atenc.
                                </span>

                                {/* Diagnósticos */}
                                <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-[3px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                  {med.diagnosticos} Diag.
                                </span>

                                {/* Menores de 5 Años */}
                                {med.menores5 !== undefined && med.menores5 > 0 && (
                                  <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-[3px] bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25">
                                    {med.menores5} &lt;5A
                                  </span>
                                )}

                                {/* Acciones por Médico HD */}
                                <div className="flex items-center gap-1 ml-2" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      window.location.href = `/ingresos/detalles-medico/${dia.fechaOriginal}/${encodeURIComponent(med.medico)}`;
                                    }}
                                    className="w-7 h-7 flex items-center justify-center rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer"
                                    title="Ver todas las atenciones del médico en este día"
                                  >
                                    <Eye size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      window.location.href = `/ingresos/create?fecha=${dia.fechaOriginal}&medico=${encodeURIComponent(med.medico)}`;
                                    }}
                                    className="w-7 h-7 flex items-center justify-center rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer"
                                    title="Añadir otro envío / atenciones"
                                  >
                                    <Plus size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!(await showConfirm(`¿Eliminar todos los registros de ${med.medico} en la fecha ${dia.fechaFormateada} (${med.atenciones} atenciones)? Esta acción es permanente.`))) return;
                                      try {
                                        const res = await fetch('/api/ingresos/eliminar-grupo', {
                                          method: 'POST',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({ fecha: dia.fechaOriginal, medico: med.medico })
                                        });
                                        const d = await res.json();
                                        if (d.success) {
                                          showAlert(d.message);
                                          fetchDatosReales();
                                        } else {
                                          showAlert(d.message || 'Error al eliminar');
                                        }
                                      } catch (err) {
                                        showAlert('Error de conexión');
                                      }
                                    }}
                                    className="w-7 h-7 flex items-center justify-center rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/30 transition-all shadow-2xs cursor-pointer"
                                    title="Eliminar todos los lotes del médico en este día"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Desglose individual por envío (permite visualizar ingresos duplicados el mismo día) */}
                            {isDocOpen && subList.length > 0 && (
                              <div className="bg-slate-50/80 dark:bg-slate-950/60 border-t border-[var(--border-subtle)] pl-11 pr-4 py-2 space-y-1.5">
                                {subList.map((sub) => (
                                  <div
                                    key={sub.id}
                                    className="px-3 py-1.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] flex flex-wrap items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                      <span className="px-2 py-0.5 rounded bg-blue-600/15 text-blue-700 dark:text-blue-300 font-bold text-[11px]">
                                        Envío #{sub.envioNum}
                                      </span>
                                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] font-mono">
                                        <Clock size={11} />
                                        {sub.hora}
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-700 dark:text-purple-300 text-[11px] font-medium">
                                        Ingresado por: {sub.usuario}
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px] font-medium">
                                        {sub.jornada}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-700 dark:text-blue-300 text-[11px] font-semibold">
                                        {sub.atenciones} Atenc.
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                                        {sub.diagnosticos} Diag.
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          window.location.href = `/ingresos/detalles-medico/${dia.fechaOriginal}/${encodeURIComponent(med.medico)}?ids=${sub.ids.join(',')}`;
                                        }}
                                        className="px-2 py-1 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-blue-500/10 text-[11px] font-semibold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1 cursor-pointer"
                                        title="Ver solo este envío"
                                      >
                                        <Eye size={12} /> Ver envío
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          if (!(await showConfirm(`¿Eliminar solo el Envío #${sub.envioNum} de ${med.medico} (${sub.atenciones} atenciones)?`))) return;
                                          try {
                                            const res = await fetch('/api/ingresos/eliminar-grupo', {
                                              method: 'POST',
                                              headers: { 'Content-Type': 'application/json' },
                                              body: JSON.stringify({ ids: sub.ids })
                                            });
                                            const d = await res.json();
                                            if (d.success) {
                                              showAlert(d.message);
                                              fetchDatosReales();
                                            } else {
                                              showAlert(d.message || 'Error al eliminar envío');
                                            }
                                          } catch {
                                            showAlert('Error de conexión');
                                          }
                                        }}
                                        className="w-7 h-7 flex items-center justify-center rounded border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                                        title="Eliminar solo este envío"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

              </div>
            );
          });
        })()}
      </div>

      {/* ========================================================================= */}
      {/* FOOTER DELGADO ULTRA COMPACTO */}
      {/* ========================================================================= */}
      <footer className="flex-shrink-0 h-6 pt-0.5 pb-0.5 border-t border-[var(--border-color)] text-[10px] text-[var(--text-muted)] flex items-center justify-between px-2 font-normal leading-tight">
        <div>
          © 2026 <span className="font-semibold text-[var(--text-secondary)]">Estadísticas CIS</span> — Sistema de Vigilancia y Registros Estadísticos.
        </div>
        <div className="flex items-center gap-2.5">
          <Link href="/documentacion" className="hover:text-blue-500 transition-colors">
            Documentación
          </Link>
          <span className="opacity-40">•</span>
          <button
            type="button"
            onClick={() => showAlert('Soporte Técnico: Sistema Estadísticas 1.7')}
            className="hover:text-blue-500 transition-colors font-normal cursor-pointer"
          >
            Soporte Técnico
          </button>
          <span className="opacity-40">•</span>
          <button
            type="button"
            onClick={toggleTheme}
            className="hover:text-blue-500 transition-colors font-normal cursor-pointer flex items-center gap-1"
          >
            Modo {theme === 'dark' ? 'Claro' : 'Oscuro'}
          </button>
        </div>
      </footer>

    </div>
  );
}
