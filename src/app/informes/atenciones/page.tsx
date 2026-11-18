'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  Users,
  Filter,
  Download,
  Printer,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  Calendar,
  ChevronDown,
  Layers,
  FileSpreadsheet,
  Eye,
  FilePenLine,
  Plus,
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface DiaMes {
  dia: number;
  letra: string;
  fechaStr: string;
  fechaIso: string;
  se: number;
  esFinDeSemana: boolean;
}

interface FilaMedico {
  medico: string;
  prof: string;
  dias: Record<number, number>;
  semanasTotales: Record<number, number>;
  totalMes: number;
}

export default function AtencionesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    medico: string;
    fechaIso: string;
    fechaStr: string;
    atenciones: number;
  } | null>(null);
  const [ano, setAno] = useState('');
  const [mes, setMes] = useState('');
  const [personal, setPersonal] = useState('MEDICOS');
  const [search, setSearch] = useState('TODOS');
  const [profFilter, setProfFilter] = useState('TODAS');
  const [jornada, setJornada] = useState('TODAS');

  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Datos devueltos por el API
  const [anosList, setAnosList] = useState<number[]>([2027, 2026, 2025, 2024]);
  const [mesesList, setMesesList] = useState<string[]>([]);
  const [diasMes, setDiasMes] = useState<DiaMes[]>([]);
  const [semanas, setSemanas] = useState<number[]>([]);
  const [semanasMap, setSemanasMap] = useState<Record<number, number[]>>({});
  const [filasMedicos, setFilasMedicos] = useState<FilaMedico[]>([]);
  const [totalesDia, setTotalesDia] = useState<Record<number, number>>({});
  const [totalesSemana, setTotalesSemana] = useState<Record<number, number>>({});
  const [granTotalMes, setGranTotalMes] = useState<number>(0);

  const [dropdowns, setDropdowns] = useState<{
    medicos: string[];
    profesiones: string[];
    jornadas: string[];
  }>({
    medicos: [],
    profesiones: [],
    jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'NOCTURNA', 'JORNADA EXTENDIDA'],
  });

  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [contextMenu]);

  // Cargar periodos dinámicos globales y restaurar filtros guardados al montar
  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{
      ano?: string;
      mes?: string;
      personal?: string;
      search?: string;
      profFilter?: string;
      jornada?: string;
    }>('cis_filters_atenciones');

    if (saved?.personal) setPersonal(saved.personal);
    if (saved?.search) setSearch(saved.search);
    if (saved?.profFilter) setProfFilter(saved.profFilter);
    if (saved?.jornada) setJornada(saved.jornada);
    if (saved?.ano) setAno(saved.ano);
    if (saved?.mes) setMes(saved.mes);

    async function initPeriodos() {
      try {
        const res = await fetch('/api/periodos');
        const data = await res.json();
        if (isMounted && data.success) {
          if (data.availableYears && data.availableYears.length > 0) {
            setAnosList(data.availableYears.map(Number));
          }
          if (!saved?.ano && data.latestYear) setAno(data.latestYear);
          if (!saved?.mes && data.latestMonth) setMes(data.latestMonth);
        }
      } catch (err) {
        console.error('Error fetching periodos in Atenciones:', err);
        if (isMounted) {
          if (!saved?.ano) setAno('2027');
          if (!saved?.mes) setMes('ENERO');
        }
      } finally {
        if (isMounted) setFiltersReady(true);
      }
    }
    initPeriodos();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_atenciones', { ano, mes, personal, search, profFilter, jornada });
  }, [filtersReady, ano, mes, personal, search, profFilter, jornada]);

  const fetchData = async () => {
    if (!ano || !mes) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        ano,
        mes,
        personal,
        search,
        prof: profFilter,
        jornada,
      });

      const res = await fetch(`/api/informes/atenciones?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setAnosList(data.anos || []);
          setMesesList(data.meses || []);
          setDiasMes(data.diasMes || []);
          setSemanas(data.semanas || []);
          setSemanasMap(data.semanasMap || {});
          setFilasMedicos(data.filasMedicos || []);
          setTotalesDia(data.totalesDia || {});
          setTotalesSemana(data.totalesSemana || {});
          setGranTotalMes(data.granTotalMes || 0);
          if (data.dropdowns) {
            setDropdowns(data.dropdowns);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching atenciones report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [ano, mes, personal, profFilter, jornada, search]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  // Exportar a Excel con formato completo
  const handleExportExcel = () => {
    if (filasMedicos.length === 0) return;

    // Crear matriz de datos para XLSX
    const headers1 = ['MÉDICO / PROFESIONAL', 'PROFESIÓN'];
    const headers2 = ['', ''];

    semanas.forEach((se) => {
      const days = semanasMap[se] || [];
      days.forEach((d) => {
        headers1.push(`SEMANA ${se}`);
        const diaObj = diasMes.find((dm) => dm.dia === d);
        headers2.push(`${d} (${diaObj?.letra || ''})`);
      });
      headers1.push(`SEMANA ${se}`);
      headers2.push('SUBTOTAL');
    });

    headers1.push('TOTAL MES');
    headers2.push('TOTAL GENERAL');

    const excelRows: any[][] = [headers1, headers2];

    filasMedicos.forEach((m) => {
      const rowArr: any[] = [m.medico, m.prof];
      semanas.forEach((se) => {
        const days = semanasMap[se] || [];
        days.forEach((d) => {
          rowArr.push(m.dias[d] || 0);
        });
        rowArr.push(m.semanasTotales[se] || 0);
      });
      rowArr.push(m.totalMes);
      excelRows.push(rowArr);
    });

    // Fila de totales
    const footerRow: any[] = ['TOTALES GENERALES', ''];
    semanas.forEach((se) => {
      const days = semanasMap[se] || [];
      days.forEach((d) => {
        footerRow.push(totalesDia[d] || 0);
      });
      footerRow.push(totalesSemana[se] || 0);
    });
    footerRow.push(granTotalMes);
    excelRows.push(footerRow);

    const ws = XLSX.utils.aoa_to_sheet(excelRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Atenciones_${mes}_${ano}`);
    XLSX.writeFile(wb, `Reporte_Atenciones_${mes}_${ano}.xlsx`);
  };

  return (
    <div
      ref={containerRef}
      className="h-full min-h-0 flex flex-col bg-[var(--bg-primary)] overflow-hidden font-sans text-xs"
    >
      {/* ========================================================================= */}
      {/* HEADER & BARRA DE FILTROS SUPERIOR */}
      {/* ========================================================================= */}
      <div className="bg-[var(--bg-surface)] border-b border-[var(--border-color)] px-4 py-2 shrink-0 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        
        {/* Título & Badge */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-[3px] bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center font-bold shadow-xs">
            <Users size={16} />
          </div>
          <div>
            <h1 className="text-sm font-bold text-[var(--text-primary)] leading-none mb-0.5">
              Atenciones por Médico
            </h1>
            <p className="text-[10.5px] font-semibold text-[var(--text-muted)] uppercase tracking-wider leading-none">
              Reporte de Productividad Mensual • {mes} {ano}
            </p>
          </div>
        </div>

        {/* Controles de Filtros */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Año */}
          <div className="w-20">
            <select
              value={ano}
              onChange={(e) => setAno(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
            >
              {(anosList.length > 0 ? anosList : [2027, 2026, 2025, 2024]).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Mes */}
          <div className="w-28">
            <select
              value={mes}
              onChange={(e) => setMes(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
            >
              {(mesesList.length > 0 ? mesesList : [
                'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
                'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
              ]).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="h-4 w-[1px] bg-[var(--border-color)] mx-1" />

          {/* Personal (Médicos vs Otros) */}
          <div className="w-28">
            <select
              value={personal}
              onChange={(e) => setPersonal(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
            >
              <option value="MEDICOS">MÉDICOS</option>
              <option value="OTROS">OTROS PROF.</option>
            </select>
          </div>

          {/* Buscador de profesional específico */}
          <div className="w-44">
            <select
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500 truncate"
            >
              <option value="TODOS">TODOS LOS PROF.</option>
              {dropdowns.medicos.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Profesión */}
          <div className="w-32">
            <select
              value={profFilter}
              onChange={(e) => setProfFilter(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500 truncate"
            >
              <option value="TODAS">PROFESIÓN</option>
              {dropdowns.profesiones.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Jornada */}
          <div className="w-28">
            <select
              value={jornada}
              onChange={(e) => setJornada(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {dropdowns.jornadas.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>

          {/* Botones de Acción */}
          <button
            type="button"
            onClick={fetchData}
            className="h-7 px-2.5 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer flex items-center gap-1"
            title="Actualizar datos"
          >
            <RotateCcw size={12} />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="h-7 px-2.5 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer flex items-center gap-1"
            title="Pantalla Completa"
          >
            {isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="h-7 px-2.5 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer flex items-center gap-1"
            title="Imprimir Reporte"
          >
            <Printer size={12} />
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="h-7 px-3 rounded-[3px] bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-[11px] flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            title="Exportar a Microsoft Excel"
          >
            <FileSpreadsheet size={13} />
            <span>Excel</span>
          </button>
        </div>

      </div>

      {loading && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/40 backdrop-blur-xs animate-overlay-fade pointer-events-none">
          <div className="flex flex-col items-center justify-center p-6 space-y-3 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-2xl animate-modal-enter text-[var(--text-primary)]">
            <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold">Cargando productividad médica AT-1...</p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MATRIZ DE ATENCIONES HD (SCROLL BIDIRECCIONAL CON COLUMNA STICKY) */}
      {/* ========================================================================= */}
      <div className="flex-1 min-h-0 overflow-auto custom-scrollbar relative border-b border-[var(--border-color)] bg-[var(--bg-primary)] table-responsive-container">
        {!loading && filasMedicos.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full space-y-3 text-[var(--text-muted)]">
            <Layers size={36} className="opacity-40" />
            <p className="text-sm font-medium">No se registraron atenciones con los filtros seleccionados.</p>
          </div>
        ) : (
          <table className="w-max min-w-full border-collapse text-[11px] select-text table-crosshair table-custom-font">
            
            {/* Header Nivel 1: Semanas Epidemiológicas */}
            <thead className="sticky top-0 z-30 bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]">
              <tr className="border-b border-[var(--border-color)]">
                <th
                  rowSpan={2}
                  className="sticky left-0 z-40 bg-slate-100 dark:bg-[#0f172a] w-56 min-w-56 max-w-56 px-3 py-1.5 border-r-2 border-[var(--border-color)] text-left font-bold text-[11px] tracking-wide uppercase shadow-xs"
                >
                  Médico
                </th>

                {semanas.map((se) => {
                  const daysInSe = semanasMap[se] || [];
                  return (
                    <th
                      key={se}
                      colSpan={daysInSe.length + 1}
                      className="px-2 py-1 border-r-2 border-[var(--border-color)] text-center font-bold text-[10.5px] tracking-wider uppercase bg-blue-50 dark:bg-[#13203d] text-blue-700 dark:text-blue-300"
                    >
                      SEMANA {se}
                    </th>
                  );
                })}

                <th
                  rowSpan={2}
                  className="sticky right-0 z-40 bg-emerald-100 dark:bg-[#0d332a] w-24 min-w-24 px-2 py-1.5 border-l-2 border-[var(--border-color)] text-center font-bold text-[11px] uppercase text-emerald-800 dark:text-emerald-200 shadow-xs"
                >
                  Total Mes
                </th>
              </tr>

              {/* Header Nivel 2: Días del Mes y Subtotales */}
              <tr className="border-b-2 border-[var(--border-color)] text-[10px] font-bold">
                {semanas.map((se) => {
                  const daysInSe = semanasMap[se] || [];
                  return (
                    <React.Fragment key={`days_${se}`}>
                      {daysInSe.map((d) => {
                        const dObj = diasMes.find((dm) => dm.dia === d);
                        return (
                          <th
                            key={d}
                            className={`w-9 min-w-9 px-1 py-1 text-center border-r border-[var(--border-color)] ${
                              dObj?.esFinDeSemana
                                ? 'bg-amber-50 dark:bg-[#292010] text-amber-700 dark:text-amber-300'
                                : 'bg-slate-50 dark:bg-[#0f172a]'
                            }`}
                          >
                            <span className="block text-[11px] font-extrabold leading-none">{d}</span>
                            <span className="block text-[8.5px] opacity-80 leading-tight mt-0.5">{dObj?.letra}</span>
                          </th>
                        );
                      })}
                      {/* Total Semanal */}
                      <th className="w-12 min-w-12 px-1.5 py-1 text-center font-black border-r-2 border-[var(--border-color)] bg-indigo-100 dark:bg-[#1e2952] text-indigo-800 dark:text-indigo-200 whitespace-nowrap">
                        <span className="text-[10px] leading-tight">TOTAL</span>
                      </th>
                    </React.Fragment>
                  );
                })}
              </tr>
            </thead>

            {/* Filas de Médicos */}
            <tbody className="bg-[var(--bg-surface)]">
              {filasMedicos.map((m) => (
                <tr
                  key={m.medico}
                  className="group hover:bg-blue-50/70 dark:hover:bg-[#162241] transition-colors border-b border-[var(--border-color)]"
                >
                  {/* Nombre del Médico (Sticky Left sólido sin profesión) */}
                  <td
                    title={m.medico}
                    className="sticky left-0 z-20 bg-white dark:bg-[#0f172a] group-hover:bg-[#eef4ff] dark:group-hover:bg-[#172554] px-3 py-2 border-b border-r-2 border-[var(--border-color)] truncate font-semibold text-[11.5px] text-[var(--text-primary)] shadow-[4px_0_8px_-2px_rgba(0,0,0,0.18)]"
                  >
                    <div className="truncate">{m.medico}</div>
                  </td>

                  {/* Celdas por Día */}
                  {semanas.map((se) => {
                    const daysInSe = semanasMap[se] || [];
                    return (
                      <React.Fragment key={`row_${m.medico}_${se}`}>
                        {daysInSe.map((d) => {
                          const val = m.dias[d];
                          const dObj = diasMes.find((dm) => dm.dia === d);
                          return (
                            <td
                              key={d}
                              onContextMenu={(e) => {
                                if (!dObj?.fechaIso) return;
                                e.preventDefault();
                                const x = Math.min(e.clientX, window.innerWidth - 270);
                                const y = Math.min(e.clientY, window.innerHeight - 190);
                                setContextMenu({
                                  x: Math.max(8, x),
                                  y: Math.max(8, y),
                                  medico: m.medico,
                                  fechaIso: dObj.fechaIso,
                                  fechaStr: dObj.fechaStr || dObj.fechaIso,
                                  atenciones: val || 0,
                                });
                              }}
                              title="Clic derecho para ver registros de este día y médico en Ingresos AT-1"
                              className={`px-1 py-1 text-center font-mono text-[11px] border-b border-r border-[var(--border-color)] cursor-context-menu ${
                                dObj?.esFinDeSemana ? 'bg-amber-50/60 dark:bg-[#1d170b]' : ''
                              }`}
                            >
                              <span className={val ? 'font-bold text-[var(--text-primary)]' : 'text-[var(--text-muted)] opacity-35'}>
                                {val || '-'}
                              </span>
                            </td>
                          );
                        })}
                        {/* Total Semanal */}
                        <td className="px-1 py-1 text-center font-mono font-bold text-[11px] border-b border-r-2 border-[var(--border-color)] bg-indigo-50 dark:bg-[#182140] text-indigo-700 dark:text-indigo-300">
                          {m.semanasTotales[se] || '-'}
                        </td>
                      </React.Fragment>
                    );
                  })}

                  {/* Total Mensual Médico (Sticky Right 100% opaco) */}
                  <td className="sticky right-0 z-20 bg-emerald-50 dark:bg-[#0b2922] group-hover:bg-emerald-100 dark:group-hover:bg-[#113c32] px-2 py-1 text-center font-mono font-black text-xs text-emerald-700 dark:text-emerald-300 border-b border-l-2 border-[var(--border-color)] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.18)]">
                    {m.totalMes}
                  </td>
                </tr>
              ))}
            </tbody>

            {/* Fila de Totales Generales (Sticky Bottom) */}
            <tfoot className="sticky bottom-0 z-30 bg-slate-100 dark:bg-[#0f172a] border-t-2 border-[var(--border-color)] text-[var(--text-primary)] font-bold text-[11px] shadow-sm">
              <tr>
                <td className="sticky left-0 z-40 bg-slate-100 dark:bg-[#0f172a] px-3 py-2 border-r-2 border-[var(--border-color)] uppercase tracking-wider text-xs">
                  TOTALES DIARIOS
                </td>

                {semanas.map((se) => {
                  const daysInSe = semanasMap[se] || [];
                  return (
                    <React.Fragment key={`foot_${se}`}>
                      {daysInSe.map((d) => (
                        <td
                          key={d}
                          className="px-1 py-1 text-center font-mono font-extrabold border-r border-[var(--border-color)] text-blue-700 dark:text-blue-300"
                        >
                          {totalesDia[d] || '-'}
                        </td>
                      ))}
                      <td className="px-1 py-1 text-center font-mono font-black border-r-2 border-[var(--border-color)] bg-indigo-200 dark:bg-[#233062] text-indigo-950 dark:text-indigo-100">
                        {totalesSemana[se] || 0}
                      </td>
                    </React.Fragment>
                  );
                })}

                <td className="sticky right-0 z-40 bg-emerald-100 dark:bg-[#0d332a] px-2 py-2 text-center font-mono font-black text-sm text-emerald-700 dark:text-emerald-300 border-l-2 border-[var(--border-color)] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.2)]">
                  {granTotalMes}
                </td>
              </tr>
            </tfoot>

          </table>
        )}
      </div>

      {/* Menú Contextual Clic Derecho -> Ingresos AT-1 */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
          className="fixed z-[90] w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-1.5 text-xs no-print"
        >
          <div className="px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1">
            <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
              {contextMenu.medico}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between mt-0.5">
              <span>Fecha: {contextMenu.fechaStr}</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">
                {contextMenu.atenciones} atenc.
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const target = `/ingresos/detalles-medico/${contextMenu.fechaIso}/${encodeURIComponent(contextMenu.medico)}`;
              setContextMenu(null);
              router.push(target);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
          >
            <Eye size={14} className="text-blue-500 shrink-0" />
            <span>Ver registros del día (Ingresos AT-1)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const target = `/ingresos?fecha=${contextMenu.fechaIso}&medico=${encodeURIComponent(contextMenu.medico)}`;
              setContextMenu(null);
              router.push(target);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left font-medium text-slate-700 dark:text-slate-200 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <FilePenLine size={14} className="text-cyan-500 shrink-0" />
            <span>Filtrar lote en Ingresos AT-1</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const target = `/ingresos/create?fecha=${contextMenu.fechaIso}&medico=${encodeURIComponent(contextMenu.medico)}`;
              setContextMenu(null);
              router.push(target);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left font-medium text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer"
          >
            <Plus size={14} className="text-emerald-500 shrink-0" />
            <span>Agregar atenciones a este día</span>
          </button>
        </div>
      )}

    </div>
  );
}
