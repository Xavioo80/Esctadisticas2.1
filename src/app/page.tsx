'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { fetchJsonCached } from '@/lib/client-cache';
import {
  Home,
  Table,
  FileText,
  ShieldAlert,
  CalendarDays,
  CalendarCheck,
  BarChart2,
  Layers,
  UserPlus,
  Users,
  TrendingUp,
  PieChart,
  Clock,
  ArrowUpRight,
  RefreshCw,
  Search,
  X,
  Plus,
} from 'lucide-react';

interface MedicoReciente {
  iniciales: string;
  medico: string;
  usuario: string;
  fecha: string;
  fechaIso?: string;
  se: string;
  dia: number;
  mes: number;
}

interface SeriesPoint {
  label: string;
  total: number;
  nuevos: number;
  subsec: number;
}

interface DashboardSeries {
  dias: SeriesPoint[];
  semanas: SeriesPoint[];
  meses: SeriesPoint[];
  anios: SeriesPoint[];
}

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function formatTickValue(val: number): string {
  if (val >= 1000) {
    const k = val / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return String(Math.round(val));
}

export default function DashboardPage() {
  const [periodoActivo, setPeriodoActivo] = useState<'dias' | 'semanas' | 'meses' | 'anios'>('meses');
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [availableYears, setAvailableYears] = useState<string[]>([]);
  const [monthsByYear, setMonthsByYear] = useState<Record<string, string[]>>({});
  const [doctorFilter, setDoctorFilter] = useState('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredSegment, setHoveredSegment] = useState<'nuevos' | 'subsec' | null>(null);

  const [kpis, setKpis] = useState({
    se: '1',
    anio: '2026',
    mesTexto: 'ENERO',
    totalAnio: 0,
    totalMes: 0,
    totalSemana: 0,
    nuevos: 0,
    subsec: 0,
    medicosActivos: 0,
    totalLotes: 0,
  });
  const [medicosRecientes, setMedicosRecientes] = useState<MedicoReciente[]>([]);
  const [series, setSeries] = useState<DashboardSeries>({
    dias: [],
    semanas: [],
    meses: [],
    anios: [],
  });
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const applyDashboardPayload = useCallback(
    (
      data: {
        success?: boolean;
        kpis?: {
          se?: string;
          anio?: string;
          mesTexto?: string;
          totalAnio?: number;
          totalMes?: number;
          totalSemana?: number;
          nuevos?: number;
          subsec?: number;
          medicosActivos?: number;
          totalLotes?: number;
        };
        periodos?: { availableYears?: string[]; monthsByYear?: Record<string, string[]> };
        medicosRecientes?: MedicoReciente[];
        series?: Partial<DashboardSeries>;
      },
      ano?: string,
      mes?: string
    ) => {
      if (data.success && data.kpis) {
        setKpis({
          se: data.kpis.se || '1',
          anio: data.kpis.anio || '2026',
          mesTexto: data.kpis.mesTexto || 'ENERO',
          totalAnio: Number(data.kpis.totalAnio || 0),
          totalMes: Number(data.kpis.totalMes || 0),
          totalSemana: Number(data.kpis.totalSemana || 0),
          nuevos: Number(data.kpis.nuevos || 0),
          subsec: Number(data.kpis.subsec || 0),
          medicosActivos: Number(data.kpis.medicosActivos || 0),
          totalLotes: Number(data.kpis.totalLotes || 0),
        });
        if (!ano) setSelectedYear(data.kpis.anio || '');
        if (!mes) setSelectedMonth(data.kpis.mesTexto || '');
      }
      if (data.periodos) {
        if (Array.isArray(data.periodos.availableYears)) setAvailableYears(data.periodos.availableYears);
        if (data.periodos.monthsByYear) setMonthsByYear(data.periodos.monthsByYear);
      }
      if (Array.isArray(data.medicosRecientes)) {
        setMedicosRecientes(data.medicosRecientes);
      }
      if (data.series) {
        setSeries({
          dias: Array.isArray(data.series.dias) ? data.series.dias : [],
          semanas: Array.isArray(data.series.semanas) ? data.series.semanas : [],
          meses: Array.isArray(data.series.meses) ? data.series.meses : [],
          anios: Array.isArray(data.series.anios) ? data.series.anios : [],
        });
      }
    },
    []
  );

  const fetchDashboard = useCallback(
    async (ano?: string, mes?: string, isManualRefresh = false) => {
      if (isManualRefresh) setRefreshing(true);
      else setLoadingDashboard(true);

      try {
        const qs = new URLSearchParams();
        if (ano) qs.set('ano', ano);
        if (mes) qs.set('mes', mes);
        const url = qs.toString() ? `/api/dashboard?${qs.toString()}` : '/api/dashboard';
        const data = await fetchJsonCached<Parameters<typeof applyDashboardPayload>[0]>(url, {
          ttlMs: 60_000,
          force: isManualRefresh,
        });
        applyDashboardPayload(data, ano, mes);
      } catch (e) {
        console.error('Error fetching dashboard data:', e);
      } finally {
        setLoadingDashboard(false);
        setRefreshing(false);
      }
    },
    [applyDashboardPayload]
  );

  useEffect(() => {
    let active = true;
    fetchJsonCached<Parameters<typeof applyDashboardPayload>[0]>('/api/dashboard', { ttlMs: 60_000 })
      .then((data) => {
        if (active) applyDashboardPayload(data);
      })
      .catch((e) => console.error('Error fetching dashboard data:', e))
      .finally(() => {
        if (active) setLoadingDashboard(false);
      });
    return () => {
      active = false;
    };
  }, [applyDashboardPayload]);

  const handleYearChange = (newYear: string) => {
    const yearMonths = monthsByYear[newYear] || [];
    const nextMonth = yearMonths.includes(selectedMonth)
      ? selectedMonth
      : yearMonths[yearMonths.length - 1] || '';
    setSelectedYear(newYear);
    setSelectedMonth(nextMonth);
    setHoveredIdx(null);
    fetchDashboard(newYear, nextMonth);
  };

  const handleMonthChange = (newMonth: string) => {
    setSelectedMonth(newMonth);
    setHoveredIdx(null);
    fetchDashboard(selectedYear || kpis.anio, newMonth);
  };

  const activePoints = useMemo(() => series[periodoActivo] || [], [series, periodoActivo]);

  // SVG chart geometry (viewBox 600 x 195)
  const chartModel = useMemo(() => {
    const padLeft = 44;
    const padRight = 18;
    const padTop = 16;
    const padBottom = 18;
    const plotW = 600 - padLeft - padRight;
    const plotH = 195 - padTop - padBottom;

    const rawMax = activePoints.reduce((m, p) => Math.max(m, p.total), 0);
    const niceMax = rawMax <= 10 ? Math.max(10, Math.ceil(rawMax / 2) * 2) : Math.ceil((rawMax * 1.15) / 10) * 10;

    const coords = activePoints.map((pt, idx) => {
      const x =
        activePoints.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (activePoints.length - 1)) * plotW;
      const yTotal = padTop + plotH - (pt.total / niceMax) * plotH;
      const yNuevos = padTop + plotH - (pt.nuevos / niceMax) * plotH;
      return { x, yTotal, yNuevos, pt };
    });

    const totalCoords = coords.map((c) => ({ x: c.x, y: c.yTotal }));
    const nuevosCoords = coords.map((c) => ({ x: c.x, y: c.yNuevos }));
    const linePath = buildSmoothPath(totalCoords);
    const nuevosPath = buildSmoothPath(nuevosCoords);
    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      val: niceMax * ratio,
      y: padTop + plotH - ratio * plotH,
    }));

    return { padLeft, padRight, padTop, plotW, plotH, niceMax, coords, linePath, nuevosPath, areaPath, ticks };
  }, [activePoints]);

  const filteredMedicos = useMemo(() => {
    const q = doctorFilter.trim().toLowerCase();
    if (!q) return medicosRecientes;
    return medicosRecientes.filter(
      (r) =>
        r.medico.toLowerCase().includes(q) ||
        r.fecha.toLowerCase().includes(q) ||
        r.se.toLowerCase().includes(q)
    );
  }, [medicosRecientes, doctorFilter]);

  const totalCondicion = kpis.nuevos + kpis.subsec;
  const pctNuevos = totalCondicion > 0 ? Math.round((kpis.nuevos / totalCondicion) * 100) : 0;
  const pctSubsec = totalCondicion > 0 ? 100 - pctNuevos : 0;
  const pctMesSobreAnio = kpis.totalAnio > 0 ? ((kpis.totalMes / kpis.totalAnio) * 100).toFixed(1) : '0.0';
  const promPorMedico = kpis.medicosActivos > 0 ? Math.round(kpis.totalMes / kpis.medicosActivos) : 0;

  const donutRadius = 38;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const nuevosArc = totalCondicion > 0 ? (kpis.nuevos / totalCondicion) * donutCircumference : 0;
  const subsecArc = totalCondicion > 0 ? (kpis.subsec / totalCondicion) * donutCircumference : 0;

  const currentYearMonths = monthsByYear[selectedYear || kpis.anio] || [];
  const activePoint = hoveredIdx !== null ? chartModel.coords[hoveredIdx] : null;

  return (
    <div className="h-full flex-1 min-h-0 overflow-y-auto lg:overflow-hidden flex flex-col p-2.5 sm:p-3.5 space-y-2.5 text-slate-800 dark:text-slate-100">
      {/* Encabezado Principal */}
      <div className="flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Home size={19} className="text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Panel de Control & Estadísticas</span>
          </h1>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            <span>Período activo:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{kpis.anio}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{kpis.mesTexto}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">SE {kpis.se}</span>
          </div>
        </div>

        {/* Controles de Período + Accesos Rápidos */}
        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          {availableYears.length > 0 && (
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Seleccionar año"
                value={selectedYear || kpis.anio}
                onChange={(e) => handleYearChange(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              {currentYearMonths.length > 0 && (
                <select
                  aria-label="Seleccionar mes"
                  value={selectedMonth || kpis.mesTexto}
                  onChange={(e) => handleMonthChange(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
                >
                  {currentYearMonths.map((m) => (
                    <option key={m} value={m}>
                      {m.charAt(0) + m.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => fetchDashboard(selectedYear || kpis.anio, selectedMonth || kpis.mesTexto, true)}
                title="Actualizar métricas"
                className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
              >
                <RefreshCw size={14} className={refreshing ? 'animate-spin text-blue-500' : ''} />
              </button>
            </div>
          )}

          <Link
            href="/tables"
            className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Table size={14} /> Registros AT1
          </Link>
          <Link
            href="/informesat1"
            className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <FileText size={14} className="text-blue-500" /> Informes AT1
          </Link>
          <Link
            href="/visits"
            className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldAlert size={14} className="text-rose-500" /> Vigilancia Epid.
          </Link>
        </div>
      </div>

      {/* 1. Fila de 6 KPIs (Single-Elevation + Tabular Numerals + Skeletons) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 flex-shrink-0">
        {loadingDashboard ? (
          Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 h-[88px] flex flex-col justify-between animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-3 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-6 w-6 bg-slate-200 dark:bg-slate-800 rounded-lg" />
              </div>
              <div className="h-6 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800/70 rounded" />
            </div>
          ))
        ) : (
          <>
            {/* KPI 1: Semana Epi */}
            <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl p-3 flex flex-col justify-between shadow-sm border border-blue-500/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium tracking-wide text-blue-100 truncate">Semana Epi</span>
                <CalendarDays size={15} className="text-blue-200 shrink-0" />
              </div>
              <div className="my-1">
                <span className="text-xl font-bold tracking-tight text-white tabular-nums">SE {kpis.se}</span>
              </div>
              <span className="text-xs text-blue-100/90 truncate">Año {kpis.anio} · {kpis.mesTexto.charAt(0) + kpis.mesTexto.slice(1).toLowerCase()}</span>
            </div>

            {/* KPI 2: Total Año */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400 truncate">
                  Total Año {kpis.anio}
                </span>
                <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <CalendarCheck size={13} />
                </div>
              </div>
              <div className="my-1">
                <span className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {kpis.totalAnio.toLocaleString('es-HN')}
                </span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">Registros acumulados</span>
            </div>

            {/* KPI 3: Mes Activo */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400 truncate">
                  Mes ({kpis.mesTexto.charAt(0) + kpis.mesTexto.slice(1).toLowerCase()})
                </span>
                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <BarChart2 size={13} />
                </div>
              </div>
              <div className="my-1">
                <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {kpis.totalMes.toLocaleString('es-HN')}
                </span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                {pctMesSobreAnio}% del total anual
              </span>
            </div>

            {/* KPI 4: Esta Semana */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400 truncate">
                  Semana SE {kpis.se}
                </span>
                <div className="w-6 h-6 rounded-lg bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                  <Layers size={13} />
                </div>
              </div>
              <div className="my-1">
                <span className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {kpis.totalSemana.toLocaleString('es-HN')}
                </span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">Atenciones en semana</span>
            </div>

            {/* KPI 5: Nuevos (Mes) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400 truncate">
                  Nuevos (Mes)
                </span>
                <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <UserPlus size={13} />
                </div>
              </div>
              <div className="my-1">
                <span className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {kpis.nuevos.toLocaleString('es-HN')}
                </span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                Subsec.: <span className="text-blue-600 dark:text-blue-400 font-semibold">{kpis.subsec.toLocaleString('es-HN')}</span>
              </span>
            </div>

            {/* KPI 6: Médicos Activos */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400 truncate">
                  Médicos Activos
                </span>
                <div className="w-6 h-6 rounded-lg bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                  <Users size={13} />
                </div>
              </div>
              <div className="my-1">
                <span className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {kpis.medicosActivos}
                </span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                ~{promPorMedico} atenciones/médico
              </span>
            </div>
          </>
        )}
      </div>

      {/* 2. Sección Principal: Gráficos (5 cols) + Actividad Reciente (7 cols) */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-2.5">
        {/* Columna Izquierda: Evolución + Condición */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-2.5 min-h-0 h-full">
          {/* Gráfico 1: Evolución Temporal Interactiva */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col flex-[1.2] min-h-[220px] lg:min-h-0">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <TrendingUp size={13} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    Evolución de Atenciones ({kpis.anio})
                  </h3>
                </div>
              </div>

              {/* Selector de granularidad */}
              <div className="flex bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 gap-0.5 shrink-0">
                {(['dias', 'semanas', 'meses', 'anios'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPeriodoActivo(p);
                      setHoveredIdx(null);
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      periodoActivo === p
                        ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    {p === 'dias' ? 'Días' : p === 'semanas' ? 'Semanas' : p === 'meses' ? 'Meses' : 'Años'}
                  </button>
                ))}
              </div>
            </div>

            {/* Leyenda discreta */}
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1.5 px-1 flex-shrink-0">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 bg-blue-600 dark:bg-blue-400 inline-block rounded-full" />
                  Total Atenciones
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 bg-emerald-500 inline-block rounded-full border-b border-dashed" />
                  Nuevos (N)
                </span>
              </div>
              {activePoint && (
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200 font-medium">
                  {activePoint.pt.label}: {activePoint.pt.total.toLocaleString('es-HN')} ({activePoint.pt.nuevos} N · {activePoint.pt.subsec} S)
                </span>
              )}
            </div>

            {/* Gráfico SVG interactivo */}
            <div className="flex-1 min-h-0 w-full pt-1 relative flex flex-col justify-end">
              {loadingDashboard ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="w-full h-full rounded-lg bg-slate-100/70 dark:bg-slate-800/40 animate-pulse" />
                </div>
              ) : activePoints.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-xs text-slate-400 dark:text-slate-500 gap-1">
                  <span>Sin datos registrados para esta vista.</span>
                </div>
              ) : (
                <>
                  <div className="flex-1 min-h-0 w-full relative">
                    <svg
                      viewBox="0 0 600 195"
                      className="w-full h-full overflow-visible"
                      preserveAspectRatio="none"
                      onMouseLeave={() => setHoveredIdx(null)}
                    >
                      <defs>
                        <linearGradient id="blueSplineGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Grid horizontal dinámico */}
                      {chartModel.ticks.map((t, i) => (
                        <g key={i}>
                          <line
                            x1={chartModel.padLeft}
                            y1={t.y}
                            x2={600 - chartModel.padRight}
                            y2={t.y}
                            stroke="currentColor"
                            className={i === 0 ? 'text-slate-300 dark:text-slate-700' : 'text-slate-200/80 dark:text-slate-800'}
                            strokeDasharray={i === 0 ? undefined : '3 3'}
                          />
                          <text
                            x={chartModel.padLeft - 8}
                            y={t.y + 3.5}
                            textAnchor="end"
                            fill="#94a3b8"
                            fontSize="10"
                            className="font-mono tabular-nums"
                          >
                            {formatTickValue(t.val)}
                          </text>
                        </g>
                      ))}

                      {/* Área y Curva Total */}
                      {chartModel.areaPath && (
                        <path d={chartModel.areaPath} fill="url(#blueSplineGrad)" />
                      )}
                      {chartModel.linePath && (
                        <path
                          d={chartModel.linePath}
                          fill="none"
                          stroke="#2563eb"
                          strokeWidth="2.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {/* Curva secundaria Nuevos */}
                      {chartModel.nuevosPath && (
                        <path
                          d={chartModel.nuevosPath}
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="1.75"
                          strokeDasharray="4 4"
                          strokeLinecap="round"
                        />
                      )}

                      {/* Crosshair y punto activo */}
                      {activePoint && (
                        <g>
                          <line
                            x1={activePoint.x}
                            y1={chartModel.padTop}
                            x2={activePoint.x}
                            y2={chartModel.padTop + chartModel.plotH}
                            stroke="#3b82f6"
                            strokeWidth="1"
                            strokeDasharray="3 3"
                          />
                          <circle
                            cx={activePoint.x}
                            cy={activePoint.yTotal}
                            r="5"
                            fill="#2563eb"
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                          <circle
                            cx={activePoint.x}
                            cy={activePoint.yNuevos}
                            r="3.5"
                            fill="#10b981"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                        </g>
                      )}

                      {/* Puntos interactivos invisibles para hover rápido */}
                      {chartModel.coords.map((c, idx) => {
                        const hitW =
                          chartModel.coords.length > 1
                            ? chartModel.plotW / chartModel.coords.length
                            : chartModel.plotW;
                        return (
                          <g key={idx}>
                            <circle
                              cx={c.x}
                              cy={c.yTotal}
                              r={hoveredIdx === idx ? 4.5 : 2.5}
                              fill={hoveredIdx === idx ? '#2563eb' : '#60a5fa'}
                              className="transition-opacity"
                            />
                            <rect
                              x={c.x - hitW / 2}
                              y={0}
                              width={hitW}
                              height={195}
                              fill="transparent"
                              className="cursor-crosshair"
                              onMouseEnter={() => setHoveredIdx(idx)}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Etiquetas Eje X reales */}
                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums px-4 pt-1 border-t border-slate-100 dark:border-slate-800 flex-shrink-0">
                    {activePoints.map((pt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onClick={() => setHoveredIdx(idx)}
                        className={`px-1 rounded transition-colors cursor-pointer ${
                          hoveredIdx === idx
                            ? 'text-blue-600 dark:text-blue-400 font-semibold'
                            : 'hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        {pt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Gráfico 2: Condición de Atención (Donut Interactivo) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col flex-[0.8] min-h-[190px] lg:min-h-0 justify-between">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <PieChart size={13} />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Condición de Atención</h3>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {kpis.mesTexto.charAt(0) + kpis.mesTexto.slice(1).toLowerCase()} {kpis.anio}
              </span>
            </div>

            <div className="flex-1 flex items-center justify-center gap-5 py-1">
              <div className="relative w-26 h-26 flex items-center justify-center shrink-0">
                <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={donutRadius}
                    stroke="currentColor"
                    className="text-slate-100 dark:text-slate-800"
                    strokeWidth="12"
                    fill="none"
                  />
                  {totalCondicion > 0 && (
                    <>
                      <circle
                        cx="50"
                        cy="50"
                        r={donutRadius}
                        stroke="#2563eb"
                        strokeWidth={hoveredSegment === 'nuevos' ? '14' : '12'}
                        strokeDasharray={`${nuevosArc} ${donutCircumference}`}
                        strokeLinecap="round"
                        fill="none"
                        opacity={hoveredSegment === 'subsec' ? 0.45 : 1}
                        className="transition-opacity cursor-pointer"
                        onMouseEnter={() => setHoveredSegment('nuevos')}
                        onMouseLeave={() => setHoveredSegment(null)}
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r={donutRadius}
                        stroke="#10b981"
                        strokeWidth={hoveredSegment === 'subsec' ? '14' : '12'}
                        strokeDasharray={`${subsecArc} ${donutCircumference}`}
                        strokeDashoffset={-nuevosArc}
                        strokeLinecap="round"
                        fill="none"
                        opacity={hoveredSegment === 'nuevos' ? 0.45 : 1}
                        className="transition-opacity cursor-pointer"
                        onMouseEnter={() => setHoveredSegment('subsec')}
                        onMouseLeave={() => setHoveredSegment(null)}
                      />
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                    {hoveredSegment === 'nuevos'
                      ? 'Nuevos'
                      : hoveredSegment === 'subsec'
                        ? 'Subsec.'
                        : 'Total'}
                  </span>
                  <span className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                    {hoveredSegment === 'nuevos'
                      ? `${pctNuevos}%`
                      : hoveredSegment === 'subsec'
                        ? `${pctSubsec}%`
                        : totalCondicion.toLocaleString('es-HN')}
                  </span>
                </div>
              </div>

              {/* Barras comparativas de proporción */}
              <div className="flex-1 max-w-[220px] space-y-2.5 text-xs">
                <div
                  onMouseEnter={() => setHoveredSegment('nuevos')}
                  onMouseLeave={() => setHoveredSegment(null)}
                  className="cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">Nuevos (N)</span>
                    <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                      {kpis.nuevos.toLocaleString('es-HN')} ({pctNuevos}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${pctNuevos}%` }}
                    />
                  </div>
                </div>

                <div
                  onMouseEnter={() => setHoveredSegment('subsec')}
                  onMouseLeave={() => setHoveredSegment(null)}
                  className="cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">Subsecuentes (S)</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      {kpis.subsec.toLocaleString('es-HN')} ({pctSubsec}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${pctSubsec}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-around pt-1.5 border-t border-slate-100 dark:border-slate-800 text-center flex-shrink-0">
              <div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Nuevos</span>
                <span className="text-sm font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                  {kpis.nuevos.toLocaleString('es-HN')}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Subsecuentes</span>
                <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {kpis.subsec.toLocaleString('es-HN')}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Total Mes</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-white tabular-nums">
                  {kpis.totalMes.toLocaleString('es-HN')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Columna Derecha: Tabla Actividad Reciente por Médico */}
        <div className="col-span-12 lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col min-h-[280px] lg:min-h-0 h-full">
          {/* Header con filtro rápido */}
          <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 flex-shrink-0 bg-slate-50/60 dark:bg-slate-900/60">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Clock size={13} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight truncate">
                  Actividad Reciente por Médico
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {filteredMedicos.length} lotes recientes · {kpis.mesTexto.charAt(0) + kpis.mesTexto.slice(1).toLowerCase()} {kpis.anio}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={doctorFilter}
                  onChange={(e) => setDoctorFilter(e.target.value)}
                  placeholder="Filtrar médico o fecha..."
                  aria-label="Filtrar actividad reciente"
                  className="h-7 w-44 sm:w-52 pl-7 pr-6 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                />
                {doctorFilter && (
                  <button
                    type="button"
                    onClick={() => setDoctorFilter('')}
                    aria-label="Limpiar filtro"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Tabla con scroll interno */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 font-medium text-[11px] sticky top-0 z-10 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-3 font-medium">Médico / Profesional</th>
                  <th className="py-2.5 px-3 text-center font-medium">Usuario</th>
                  <th className="py-2.5 px-3 text-center font-medium">Fecha</th>
                  <th className="py-2.5 px-3 text-center font-medium">SE</th>
                  <th className="py-2.5 px-3 text-right font-medium">Día</th>
                  <th className="py-2.5 px-3 text-right font-medium">Mes</th>
                  <th className="py-2.5 px-3 text-center font-medium">AT1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {loadingDashboard ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-slate-800 shrink-0" />
                          <div className="h-3.5 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
                        </div>
                      </td>
                      <td className="py-2.5 px-3"><div className="h-3 w-12 mx-auto bg-slate-100 dark:bg-slate-800 rounded" /></td>
                      <td className="py-2.5 px-3"><div className="h-3 w-16 mx-auto bg-slate-100 dark:bg-slate-800 rounded" /></td>
                      <td className="py-2.5 px-3"><div className="h-3 w-10 mx-auto bg-slate-100 dark:bg-slate-800 rounded" /></td>
                      <td className="py-2.5 px-3"><div className="h-3 w-8 ml-auto bg-slate-100 dark:bg-slate-800 rounded" /></td>
                      <td className="py-2.5 px-3"><div className="h-3 w-8 ml-auto bg-slate-100 dark:bg-slate-800 rounded" /></td>
                      <td className="py-2.5 px-3"><div className="h-6 w-6 mx-auto bg-slate-100 dark:bg-slate-800 rounded-lg" /></td>
                    </tr>
                  ))
                ) : filteredMedicos.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 px-4 text-center">
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        {doctorFilter
                          ? 'No hay médicos que coincidan con el filtro.'
                          : 'No hay registros recientes para el período seleccionado.'}
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 mb-3">
                        {doctorFilter
                          ? 'Intenta limpiar la búsqueda o cambiar el período.'
                          : 'Registra atenciones diarias en la hoja AT1 para visualizar la actividad.'}
                      </p>
                      {doctorFilter ? (
                        <button
                          type="button"
                          onClick={() => setDoctorFilter('')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Limpiar filtro
                        </button>
                      ) : (
                        <Link
                          href="/ingresos/create"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                        >
                          <Plus size={13} /> Registrar Atención
                        </Link>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredMedicos.map((reg, idx) => {
                    const fechaIso =
                      reg.fechaIso ||
                      (/^\d{2}\/\d{2}\/\d{4}$/.test(String(reg.fecha || ''))
                        ? String(reg.fecha).split('/').reverse().join('-')
                        : '');
                    const href = `/ingresos?${
                      fechaIso ? `fecha=${encodeURIComponent(fechaIso)}&` : ''
                    }medico=${encodeURIComponent(reg.medico)}`;

                    return (
                      <tr key={`${reg.medico}-${reg.fecha}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-slate-800 dark:bg-slate-950 border border-slate-700 text-white font-medium text-[11px] flex items-center justify-center shrink-0">
                              {reg.iniciales}
                            </div>
                            <span className="font-medium text-slate-800 dark:text-slate-200 text-xs truncate max-w-[210px]" title={reg.medico}>
                              {reg.medico}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 px-3 text-center text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {reg.usuario}
                        </td>
                        <td className="py-2 px-3 text-center text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums whitespace-nowrap">
                          {reg.fecha}
                        </td>
                        <td className="py-2 px-3 text-center font-mono tabular-nums text-xs text-cyan-700 dark:text-cyan-400 font-medium whitespace-nowrap">
                          {reg.se}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold text-blue-600 dark:text-blue-400 font-mono tabular-nums text-xs">
                          {reg.dia}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums text-xs">
                          {reg.mes}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <Link
                            href={href}
                            className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-blue-600 hover:border-blue-600 hover:text-white text-slate-500 inline-flex items-center justify-center transition-colors"
                            title="Ver atenciones AT1 de esta fecha y médico"
                          >
                            <ArrowUpRight size={13} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
