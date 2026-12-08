'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import { fetchJsonCached } from '@/lib/client-cache';
import {
  Activity,
  BarChart3,
  Download,
  ExternalLink,
  Filter,
  Loader2,
  MapPin,
  Printer,
  RefreshCw,
  Search,
  Table as TableIcon,
  Users,
  X,
  TrendingUp,
  Stethoscope,
} from 'lucide-react';

interface MorbilidadItem {
  diagnostico: string;
  codigo: string;
  total: number;
  mujeres: number;
  hombres: number;
  porcentaje: number;
}

interface RangoItem {
  rango: string;
  total: number;
  mujeres: number;
  hombres: number;
  porcentaje: number;
}

interface ColoniaItem {
  colonia: string;
  total: number;
  mujeres: number;
  hombres: number;
  porcentaje: number;
}

interface TrendItem {
  mes: string;
  short: string;
  total: number;
  mujeres: number;
  hombres: number;
}

interface PatologiaOpt {
  nombre: string;
  codigo: string;
  total: number;
}

interface SalaData {
  filters: { ano: string; mes: string; sexo: string; jornada: string; patologia: string };
  periodos: { anos: string[]; meses: string[]; jornadas: string[] };
  summary: {
    totalAtenciones: number;
    mujeres: number;
    hombres: number;
    otrosSexo: number;
    coloniasUnicas: number;
    patologiasUnicas: number;
  };
  top10Morbilidad: MorbilidadItem[];
  porRangoYSexo: RangoItem[];
  porColonia: ColoniaItem[];
  tendenciaMensual: TrendItem[];
  patologiasDisponibles: PatologiaOpt[];
}

const PALETTE = [
  '#2563eb', '#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b',
  '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#ef4444',
];

interface DrilldownState {
  kind: 'diagnostico' | 'colonia';
  title: string;
  code?: string;
  total: number;
  mujeres: number;
  hombres: number;
  loading: boolean;
  rangos: RangoItem[];
}

export default function SalaSituacionalPage() {
  const [data, setData] = useState<SalaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [drilldown, setDrilldown] = useState<DrilldownState | null>(null);

  const [ano, setAno] = useState('');
  const [mes, setMes] = useState('Todos');
  const [sexo, setSexo] = useState('Todos');
  const [jornada, setJornada] = useState('Todos');
  const [patologia, setPatologia] = useState('');
  const [patologiaInput, setPatologiaInput] = useState('');

  const buildSalaUrl = useCallback(
    (opts?: {
      ano?: string;
      mes?: string;
      sexo?: string;
      jornada?: string;
      patologia?: string;
      colonia?: string;
    }) => {
      const p = new URLSearchParams();
      const targetAno = opts?.ano ?? ano;
      const targetMes = opts?.mes ?? mes;
      const targetSexo = opts?.sexo ?? sexo;
      const targetJornada = opts?.jornada ?? jornada;
      const targetPat = opts?.patologia !== undefined ? opts.patologia : patologia;
      if (targetAno) p.set('ano', targetAno);
      if (targetMes) p.set('mes', targetMes);
      if (targetSexo) p.set('sexo', targetSexo);
      if (targetJornada) p.set('jornada', targetJornada);
      if (targetPat) p.set('patologia', targetPat);
      if (opts?.colonia) p.set('colonia', opts.colonia);
      return `/api/sala-situacional?${p.toString()}`;
    },
    [ano, mes, sexo, jornada, patologia]
  );

  const buildTablesHref = useCallback(
    (opts: { cod?: string; diagnostico?: string; colonia?: string }) => {
      const p = new URLSearchParams();
      if (ano) p.set('ano', ano);
      if (mes) p.set('mes', mes);
      if (sexo && sexo !== 'Todos') p.set('sexo', sexo);
      if (jornada && jornada !== 'Todos') p.set('jornada', jornada);
      if (opts.cod) p.set('cod', opts.cod);
      else if (opts.diagnostico) p.set('diagnostico', opts.diagnostico);
      if (opts.colonia) p.set('colonia', opts.colonia);
      return `/tables?${p.toString()}`;
    },
    [ano, mes, sexo, jornada]
  );

  const fetchSala = useCallback(
    async (
      opts?: {
        ano?: string;
        mes?: string;
        sexo?: string;
        jornada?: string;
        patologia?: string;
      },
      force: boolean = false
    ) => {
      setLoading(true);
      try {
        const url = buildSalaUrl(opts);
        const json = await fetchJsonCached<SalaData & { success: boolean }>(url, {
          ttlMs: 60_000,
          force,
        });
        if (json.success) {
          setData(json);
          if (!(opts?.ano ?? ano) && json.filters?.ano) {
            setAno(json.filters.ano);
          }
        }
      } catch (err) {
        console.error('Error cargando Sala Situacional:', err);
      } finally {
        setLoading(false);
      }
    },
    [ano, buildSalaUrl]
  );

  useEffect(() => {
    let active = true;
    fetchJsonCached<SalaData & { success: boolean }>('/api/sala-situacional?mes=Todos&sexo=Todos&jornada=Todos', {
      ttlMs: 60_000,
    })
      .then((json) => {
        if (!active) return;
        if (json.success) {
          setData(json);
          if (json.filters?.ano) setAno(json.filters.ano);
        }
      })
      .catch((err) => console.error('Error cargando Sala Situacional:', err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openDrilldown = async (
    kind: 'diagnostico' | 'colonia',
    payload: { title: string; code?: string; total: number; mujeres: number; hombres: number }
  ) => {
    setDrilldown({
      kind,
      title: payload.title,
      code: payload.code,
      total: payload.total,
      mujeres: payload.mujeres,
      hombres: payload.hombres,
      loading: true,
      rangos: [],
    });
    try {
      const url =
        kind === 'diagnostico'
          ? buildSalaUrl({ patologia: payload.code || payload.title })
          : buildSalaUrl({ colonia: payload.title });
      const json = await fetchJsonCached<SalaData & { success: boolean }>(url, { ttlMs: 60_000 });
      if (json.success) {
        setDrilldown((prev) =>
          prev
            ? {
                ...prev,
                total: json.summary?.totalAtenciones ?? prev.total,
                mujeres: json.summary?.mujeres ?? prev.mujeres,
                hombres: json.summary?.hombres ?? prev.hombres,
                rangos: json.porRangoYSexo || [],
                loading: false,
              }
            : null
        );
      } else {
        setDrilldown((prev) => (prev ? { ...prev, loading: false } : null));
      }
    } catch {
      setDrilldown((prev) => (prev ? { ...prev, loading: false } : null));
    }
  };

  const applyFilters = (next: Partial<{ ano: string; mes: string; sexo: string; jornada: string; patologia: string }>) => {
    const updated = {
      ano: next.ano ?? ano,
      mes: next.mes ?? mes,
      sexo: next.sexo ?? sexo,
      jornada: next.jornada ?? jornada,
      patologia: next.patologia ?? patologia,
    };
    setAno(updated.ano);
    setMes(updated.mes);
    setSexo(updated.sexo);
    setJornada(updated.jornada);
    setPatologia(updated.patologia);
    if (next.patologia !== undefined) setPatologiaInput(next.patologia);
    fetchSala(updated);
  };

  const handleExportExcel = () => {
    if (!data) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.top10Morbilidad), 'Top_10_Morbilidad');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.porRangoYSexo), 'Rango_Edad_y_Sexo');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.porColonia), 'Por_Colonias');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data.tendenciaMensual), 'Tendencia_Mensual');
    const tag = `${ano || 'Todos'}_${mes || 'Todos'}${patologia ? '_' + patologia.slice(0, 18) : ''}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    XLSX.writeFile(wb, `Sala_Situacional_${tag}.xlsx`);
  };

  const maxTop10 = useMemo(() => Math.max(1, ...(data?.top10Morbilidad || []).map((x) => x.total)), [data]);
  const maxRangoSexo = useMemo(
    () => Math.max(1, ...(data?.porRangoYSexo || []).flatMap((x) => [x.mujeres, x.hombres])),
    [data]
  );
  const maxColonia = useMemo(() => Math.max(1, ...(data?.porColonia || []).map((x) => x.total)), [data]);
  const maxTrend = useMemo(() => Math.max(1, ...(data?.tendenciaMensual || []).map((x) => x.total)), [data]);

  const totalAtenciones = data?.summary.totalAtenciones || 0;
  const pctMujeres = totalAtenciones > 0 ? ((data!.summary.mujeres / totalAtenciones) * 100).toFixed(1) : '0.0';
  const pctHombres = totalAtenciones > 0 ? ((data!.summary.hombres / totalAtenciones) * 100).toFixed(1) : '0.0';

  // Segmentos SVG para gráfica de Dona por Rango de Edad (sin mutación en render)
  const donutSegments = useMemo(() => {
    const items = (data?.porRangoYSexo || []).filter((r) => r.total > 0);
    const sum = items.reduce((acc, i) => acc + i.total, 0) || 1;
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    return items.reduce<Array<RangoItem & { color: string; dash: number; gap: number; offset: number; _cum: number }>>(
      (acc, item, idx) => {
        const prevCum = acc.length > 0 ? acc[acc.length - 1]._cum : 0;
        const fraction = item.total / sum;
        const dash = fraction * circumference;
        const offset = -prevCum * circumference;
        acc.push({
          ...item,
          color: PALETTE[idx % PALETTE.length],
          dash,
          gap: circumference - dash,
          offset,
          _cum: prevCum + fraction,
        });
        return acc;
      },
      []
    );
  }, [data]);

  return (
    <div className="h-full overflow-y-auto space-y-4 pr-1 pb-6">
      {/* Encabezado y Filtros */}
      <div
        className="rounded-2xl border p-4 shadow-xs space-y-3"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight flex items-center gap-2.5" style={{ color: 'var(--text-primary)' }}>
              <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-sm">
                <BarChart3 size={19} />
              </span>
              Sala Situacional Epidemiológica
            </h1>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Análisis interactivo de morbilidad, estructura por edad y sexo, distribución por colonias y filtro por patologías específicas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => fetchSala()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-slate-500/10 cursor-pointer"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Actualizar
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={!data}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Download size={14} />
              Exportar Excel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
            >
              <Printer size={14} />
              Imprimir
            </button>
          </div>
        </div>

        {/* Barra de filtros */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-2 border-t print:hidden" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="lg:col-span-2">
            <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>Año</label>
            <select
              value={ano}
              onChange={(e) => applyFilters({ ano: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border font-semibold"
              style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              <option value="Todos">Todos los años</option>
              {(data?.periodos.anos || []).map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>Mes</label>
            <select
              value={mes}
              onChange={(e) => applyFilters({ mes: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border font-semibold"
              style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              <option value="Todos">Todo el año</option>
              {(data?.periodos.meses || []).map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>Sexo</label>
            <select
              value={sexo}
              onChange={(e) => applyFilters({ sexo: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border font-semibold"
              style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              <option value="Todos">Ambos sexos</option>
              <option value="M">Mujeres (M)</option>
              <option value="H">Hombres (H)</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[10px] font-bold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>Jornada</label>
            <select
              value={jornada}
              onChange={(e) => applyFilters({ jornada: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border font-semibold"
              style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              <option value="Todos">Todas</option>
              {(data?.periodos.jornadas || []).map((j) => (
                <option key={j} value={j}>{j}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label className="block text-[10px] font-bold uppercase mb-1 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
              <Filter size={11} /> Filtrar Patología Específica (CIE-10 o Nombre)
            </label>
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  list="sala-patologias-list"
                  value={patologiaInput}
                  onChange={(e) => setPatologiaInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyFilters({ patologia: patologiaInput.trim() });
                  }}
                  placeholder="Ej. DENGUE, J00, DIARREA, HTA..."
                  className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                />
                {patologiaInput && (
                  <button
                    type="button"
                    onClick={() => applyFilters({ patologia: '' })}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 cursor-pointer"
                    title="Quitar filtro de patología"
                  >
                    <X size={13} />
                  </button>
                )}
                <datalist id="sala-patologias-list">
                  {(data?.patologiasDisponibles || []).map((p, i) => (
                    <option key={`${p.codigo}-${i}`} value={p.nombre}>
                      {p.codigo ? `${p.codigo} - ${p.nombre} (${p.total})` : `${p.nombre} (${p.total})`}
                    </option>
                  ))}
                </datalist>
              </div>
              <button
                type="button"
                onClick={() => applyFilters({ patologia: patologiaInput.trim() })}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                Filtrar
              </button>
            </div>
          </div>
        </div>

        {/* Chip de patología activa */}
        {patologia && (
          <div className="flex items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30">
              <Stethoscope size={13} />
              Patología filtrada: {patologia}
              <button
                type="button"
                onClick={() => applyFilters({ patologia: '' })}
                className="ml-1 hover:text-rose-500 cursor-pointer"
              >
                <X size={13} />
              </button>
            </span>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl p-4 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm">
          <div className="flex items-center justify-between opacity-85 text-xs font-semibold">
            <span>TOTAL ATENCIONES</span>
            <Activity size={16} />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold mt-1 font-mono">
            {totalAtenciones.toLocaleString()}
          </div>
          <div className="text-[11px] opacity-80 mt-1">
            {mes === 'Todos' ? `Año ${ano || 'Todos'}` : `${mes} ${ano}`}
          </div>
        </div>

        <div
          className="rounded-2xl p-4 border shadow-xs"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-pink-600 dark:text-pink-400">
            <span>MUJERES / HOMBRES</span>
            <Users size={16} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-extrabold text-pink-600 dark:text-pink-400 font-mono">
              {(data?.summary.mujeres || 0).toLocaleString()}
            </span>
            <span className="text-xs opacity-60">/</span>
            <span className="text-xl font-extrabold text-sky-600 dark:text-sky-400 font-mono">
              {(data?.summary.hombres || 0).toLocaleString()}
            </span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
            <div style={{ width: `${pctMujeres}%` }} className="bg-pink-500 h-full transition-all" />
            <div style={{ width: `${pctHombres}%` }} className="bg-sky-500 h-full transition-all" />
          </div>
          <div className="flex justify-between text-[10px] mt-1 font-semibold" style={{ color: 'var(--text-muted)' }}>
            <span>M: {pctMujeres}%</span>
            <span>H: {pctHombres}%</span>
          </div>
        </div>

        <div
          className="rounded-2xl p-4 border shadow-xs"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <span>COLONIAS ATENDIDAS</span>
            <MapPin size={16} />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold mt-1 font-mono" style={{ color: 'var(--text-primary)' }}>
            {(data?.summary.coloniasUnicas || 0).toLocaleString()}
          </div>
          <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
            Procedencias distintas en el periodo
          </div>
        </div>

        <div
          className="rounded-2xl p-4 border shadow-xs"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-violet-600 dark:text-violet-400">
            <span>CAUSAS / PATOLOGÍAS</span>
            <Stethoscope size={16} />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold mt-1 font-mono" style={{ color: 'var(--text-primary)' }}>
            {(data?.summary.patologiasUnicas || 0).toLocaleString()}
          </div>
          <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
            Diagnósticos principales registrados
          </div>
        </div>
      </div>

      {/* Fila Principal: Top 10 Morbilidad + Rango de Edad y Sexo */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* 1. Top 10 Causas de Morbilidad */}
        <div
          className="xl:col-span-7 rounded-2xl border p-4 shadow-xs"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Primeras 10 Causas de Morbilidad
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Haz clic en cualquier diagnóstico para ver su desglose por sexo y grupo etario o abrir sus registros en AT1
              </p>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400">
              TOP 10
            </span>
          </div>

          <div className="space-y-2.5">
            {(data?.top10Morbilidad || []).length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                {loading ? 'Calculando indicadores...' : 'Sin datos para los filtros seleccionados.'}
              </div>
            ) : (
              data!.top10Morbilidad.map((item, idx) => {
                const widthPct = Math.max(4, (item.total / maxTop10) * 100);
                const barColor = PALETTE[idx % PALETTE.length];
                return (
                  <button
                    key={`${item.codigo}-${idx}`}
                    type="button"
                    onClick={() =>
                      openDrilldown('diagnostico', {
                        title: item.diagnostico,
                        code: item.codigo,
                        total: item.total,
                        mujeres: item.mujeres,
                        hombres: item.hombres,
                      })
                    }
                    className="w-full text-left group cursor-pointer rounded-lg p-1 -mx-1 hover:bg-slate-500/5 transition-colors"
                    title={`Ver desglose por sexo y edad de ${item.diagnostico}`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1 gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-5 h-5 rounded-md text-[10px] font-extrabold flex items-center justify-center shrink-0 text-white" style={{ backgroundColor: barColor }}>
                          {idx + 1}
                        </span>
                        {item.codigo && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-500/10 shrink-0" style={{ color: 'var(--text-secondary)' }}>
                            {item.codigo}
                          </span>
                        )}
                        <span className="font-semibold truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" style={{ color: 'var(--text-primary)' }}>
                          {item.diagnostico}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                        <span className="font-extrabold" style={{ color: 'var(--text-primary)' }}>
                          {item.total.toLocaleString()}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-500/10" style={{ color: 'var(--text-muted)' }}>
                          {item.porcentaje}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200/80 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-500 group-hover:opacity-85"
                        style={{ width: `${widthPct}%`, backgroundColor: barColor }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* 2. Distribución por Rango de Edad y Sexo */}
        <div
          className="xl:col-span-5 rounded-2xl border p-4 shadow-xs"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Por Rango de Edad y Sexo
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Comparativa poblacional Mujeres vs Hombres
              </p>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-bold">
              <span className="flex items-center gap-1 text-pink-600 dark:text-pink-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-pink-500 inline-block" /> M
              </span>
              <span className="flex items-center gap-1 text-sky-600 dark:text-sky-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-500 inline-block" /> H
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {(data?.porRangoYSexo || []).length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">Sin datos.</div>
            ) : (
              data!.porRangoYSexo.map((item) => {
                const wM = (item.mujeres / maxRangoSexo) * 100;
                const wH = (item.hombres / maxRangoSexo) * 100;
                return (
                  <div key={item.rango} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                        {item.rango}
                      </span>
                      <span className="font-mono text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                        M: <strong className="text-pink-600 dark:text-pink-400">{item.mujeres}</strong> • H:{' '}
                        <strong className="text-sky-600 dark:text-sky-400">{item.hombres}</strong> ({item.total})
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 items-center">
                      <div className="h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 flex justify-end overflow-hidden">
                        <div className="h-full bg-pink-500 rounded-full transition-all duration-500" style={{ width: `${wM}%` }} />
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 flex justify-start overflow-hidden">
                        <div className="h-full bg-sky-500 rounded-full transition-all duration-500" style={{ width: `${wH}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Segunda Fila: Por Colonias + Dona por Rango de Edad */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* 3. Distribución por Colonias */}
        <div
          className="xl:col-span-7 rounded-2xl border p-4 shadow-xs"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-extrabold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                <MapPin size={15} className="text-emerald-500" />
                Distribución por Colonias (Top 15)
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Haz clic en una colonia para ver el desglose por sexo y edad o ir directo a sus registros en Tabla AT1
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5">
            {(data?.porColonia || []).length === 0 ? (
              <div className="col-span-2 py-10 text-center text-xs text-slate-400">Sin datos de colonias.</div>
            ) : (
              data!.porColonia.map((c, idx) => {
                const w = Math.max(4, (c.total / maxColonia) * 100);
                return (
                  <button
                    key={`${c.colonia}-${idx}`}
                    type="button"
                    onClick={() =>
                      openDrilldown('colonia', {
                        title: c.colonia,
                        total: c.total,
                        mujeres: c.mujeres,
                        hombres: c.hombres,
                      })
                    }
                    className="w-full text-left space-y-1 group cursor-pointer rounded-lg p-1 -mx-1 hover:bg-slate-500/5 transition-colors"
                    title={`Ver desglose por sexo y grupo etario de ${c.colonia}`}
                  >
                    <div className="flex items-center justify-between text-[11px] gap-2">
                      <span className="font-semibold truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" style={{ color: 'var(--text-primary)' }}>
                        {idx + 1}. {c.colonia}
                      </span>
                      <span className="font-mono shrink-0 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{c.total.toLocaleString()}</strong> ({c.porcentaje}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500 group-hover:opacity-85"
                        style={{ width: `${w}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* 4. Distribución General por Rango de Edad (Dona SVG) */}
        <div
          className="xl:col-span-5 rounded-2xl border p-4 shadow-xs flex flex-col justify-between"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        >
          <div className="mb-3">
            <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
              Distribución por Rango de Edad
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Proporción porcentual por grupo etario AT-1
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative w-44 h-44 shrink-0">
              <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
                <circle cx="80" cy="80" r="64" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="22" />
                {donutSegments.map((seg, i) => (
                  <circle
                    key={seg.rango + i}
                    cx="80"
                    cy="80"
                    r="64"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="22"
                    strokeDasharray={`${seg.dash} ${seg.gap}`}
                    strokeDashoffset={seg.offset}
                  >
                    <title>{`${seg.rango}: ${seg.total} (${seg.porcentaje}%)`}</title>
                  </circle>
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Total</span>
                <span className="text-lg font-extrabold font-mono" style={{ color: 'var(--text-primary)' }}>
                  {totalAtenciones.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-1.5 text-[11px] max-h-56 overflow-y-auto">
              {donutSegments.map((seg) => (
                <div key={seg.rango} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                    <span className="truncate font-medium" style={{ color: 'var(--text-primary)' }}>{seg.rango}</span>
                  </div>
                  <span className="font-mono text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                    <strong>{seg.total}</strong> ({seg.porcentaje}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tercera Fila: Tendencia Mensual */}
      <div
        className="rounded-2xl border p-4 shadow-xs"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-extrabold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
              <TrendingUp size={15} className="text-blue-500" />
              Evolución Mensual {patologia ? `• ${patologia}` : `• Año ${ano || 'Todos'}`}
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Comportamiento mensual de atenciones registradas
            </p>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-2 items-end h-44 pt-4">
          {(data?.tendenciaMensual || []).map((t) => {
            const hPct = Math.max(t.total > 0 ? 6 : 2, (t.total / maxTrend) * 100);
            const isSelectedMes = mes !== 'Todos' && mes === t.mes;
            return (
              <button
                key={t.mes}
                type="button"
                onClick={() => applyFilters({ mes: isSelectedMes ? 'Todos' : t.mes })}
                className="flex flex-col items-center justify-end h-full group cursor-pointer"
                title={`${t.mes}: ${t.total.toLocaleString()} (M: ${t.mujeres}, H: ${t.hombres})`}
              >
                <span className="text-[10px] font-mono font-bold mb-1 opacity-80 group-hover:opacity-100" style={{ color: 'var(--text-primary)' }}>
                  {t.total > 0 ? t.total.toLocaleString() : ''}
                </span>
                <div className="w-full max-w-[34px] flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-500 ${
                      isSelectedMes
                        ? 'bg-gradient-to-t from-indigo-600 to-violet-400 ring-2 ring-indigo-500/40'
                        : 'bg-gradient-to-t from-blue-600 to-cyan-400 group-hover:from-blue-500 group-hover:to-cyan-300'
                    }`}
                    style={{ height: `${hPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold mt-1.5 uppercase" style={{ color: isSelectedMes ? '#4f46e5' : 'var(--text-muted)' }}>
                  {t.short}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Modal de Desglose Interactivo por Sexo y Grupo Etario (CIE-10 o Colonia) */}
      {drilldown && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrilldown(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Desglose de ${drilldown.title}`}
            className="w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          >
            <div
              className="px-5 py-3.5 border-b flex items-start justify-between gap-3"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      drilldown.kind === 'diagnostico'
                        ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                        : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {drilldown.kind === 'diagnostico' ? 'Diagnóstico CIE-10' : 'Colonia'}
                  </span>
                  {drilldown.code && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-500/10 font-mono text-[11px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                      {drilldown.code}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold mt-1 truncate" style={{ color: 'var(--text-primary)' }}>
                  {drilldown.title}
                </h3>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Desglose por sexo y grupo etario • {mes === 'Todos' ? `Año ${ano || 'Todos'}` : `${mes} ${ano}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrilldown(null)}
                aria-label="Cerrar desglose"
                className="p-1.5 rounded-lg hover:bg-slate-500/10 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[68vh] overflow-y-auto">
              {/* Resumen por Sexo */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl p-3 border" style={{ borderColor: 'var(--border-color)' }}>
                  <div className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Total</div>
                  <div className="text-xl font-extrabold font-mono mt-0.5" style={{ color: 'var(--text-primary)' }}>
                    {drilldown.total.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl p-3 border border-pink-500/25 bg-pink-500/5">
                  <div className="text-[10px] font-bold uppercase text-pink-600 dark:text-pink-400">Mujeres</div>
                  <div className="text-xl font-extrabold font-mono text-pink-600 dark:text-pink-400 mt-0.5">
                    {drilldown.mujeres.toLocaleString()}
                  </div>
                  <div className="text-[10px] font-semibold text-pink-600/80 dark:text-pink-300">
                    {drilldown.total > 0 ? ((drilldown.mujeres / drilldown.total) * 100).toFixed(1) : '0.0'}%
                  </div>
                </div>
                <div className="rounded-xl p-3 border border-sky-500/25 bg-sky-500/5">
                  <div className="text-[10px] font-bold uppercase text-sky-600 dark:text-sky-400">Hombres</div>
                  <div className="text-xl font-extrabold font-mono text-sky-600 dark:text-sky-400 mt-0.5">
                    {drilldown.hombres.toLocaleString()}
                  </div>
                  <div className="text-[10px] font-semibold text-sky-600/80 dark:text-sky-300">
                    {drilldown.total > 0 ? ((drilldown.hombres / drilldown.total) * 100).toFixed(1) : '0.0'}%
                  </div>
                </div>
              </div>

              {/* Desglose por Grupo Etario */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    Distribución por Grupo Etario y Sexo
                  </span>
                  <div className="flex items-center gap-2 text-[10px] font-bold">
                    <span className="text-pink-600 dark:text-pink-400">■ Mujeres</span>
                    <span className="text-sky-600 dark:text-sky-400">■ Hombres</span>
                  </div>
                </div>
                {drilldown.loading ? (
                  <div className="py-8 flex items-center justify-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                    <Loader2 size={16} className="animate-spin text-blue-500" />
                    Cargando desglose demográfico...
                  </div>
                ) : drilldown.rangos.length === 0 ? (
                  <div className="py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    Sin registros detallados por rango etario.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(() => {
                      const maxVal = Math.max(1, ...drilldown.rangos.flatMap((r) => [r.mujeres, r.hombres]));
                      return drilldown.rangos.map((r) => (
                        <div key={r.rango} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                              {r.rango}
                            </span>
                            <span className="font-mono text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                              M: <strong className="text-pink-600 dark:text-pink-400">{r.mujeres}</strong> • H:{' '}
                              <strong className="text-sky-600 dark:text-sky-400">{r.hombres}</strong> ({r.total})
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 items-center">
                            <div className="h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 flex justify-end overflow-hidden">
                              <div className="h-full bg-pink-500 rounded-full" style={{ width: `${(r.mujeres / maxVal) * 100}%` }} />
                            </div>
                            <div className="h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 flex justify-start overflow-hidden">
                              <div className="h-full bg-sky-500 rounded-full" style={{ width: `${(r.hombres / maxVal) * 100}%` }} />
                            </div>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                )}
              </div>
            </div>

            <div
              className="px-5 py-3 border-t flex flex-wrap items-center justify-between gap-2 bg-slate-50/60 dark:bg-slate-900/40"
              style={{ borderColor: 'var(--border-color)' }}
            >
              {drilldown.kind === 'diagnostico' ? (
                <button
                  type="button"
                  onClick={() => {
                    const target = drilldown.code || drilldown.title;
                    setDrilldown(null);
                    applyFilters({ patologia: target });
                  }}
                  className="px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-slate-500/10 cursor-pointer flex items-center gap-1.5"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <Filter size={13} />
                  Filtrar toda la Sala
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrilldown(null)}
                  className="px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-slate-500/10 cursor-pointer"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                >
                  Cerrar
                </button>
                <Link
                  href={
                    drilldown.kind === 'diagnostico'
                      ? buildTablesHref({ cod: drilldown.code, diagnostico: drilldown.title })
                      : buildTablesHref({ colonia: drilldown.title })
                  }
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <TableIcon size={13} />
                  Ver registros en Tabla AT1
                  <ExternalLink size={12} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
