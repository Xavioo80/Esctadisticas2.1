'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { BarChart2, Activity, Download } from 'lucide-react';
import { fetchJsonCached } from '@/lib/client-cache';

interface SeriesPoint {
  label: string;
  total: number;
  nuevos: number;
  subsec: number;
}

interface MorbilidadItem {
  codigo: string;
  diagnostico: string;
  total: number;
  porcentaje: number;
}

const CHART_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

export function InteractiveCharts({
  seriesOverride,
  morbilidadOverride,
}: {
  seriesOverride?: { dias: SeriesPoint[]; semanas: SeriesPoint[]; meses: SeriesPoint[] };
  morbilidadOverride?: MorbilidadItem[];
}) {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [fetchedSeries, setFetchedSeries] = useState<{
    dias: SeriesPoint[];
    semanas: SeriesPoint[];
    meses: SeriesPoint[];
  }>({ dias: [], semanas: [], meses: [] });
  const [fetchedTopDiagnosticos, setFetchedTopDiagnosticos] = useState<MorbilidadItem[]>([]);
  const [fetchedLoading, setFetchedLoading] = useState(!(seriesOverride && morbilidadOverride));

  const series = seriesOverride ?? fetchedSeries;
  const topDiagnosticos = useMemo(
    () => (morbilidadOverride ? morbilidadOverride.slice(0, 5) : fetchedTopDiagnosticos),
    [morbilidadOverride, fetchedTopDiagnosticos]
  );
  const loading = seriesOverride && morbilidadOverride ? false : fetchedLoading;

  useEffect(() => {
    if (seriesOverride && morbilidadOverride) {
      return;
    }

    let active = true;
    Promise.all([
      fetchJsonCached<{ series?: { dias?: SeriesPoint[]; semanas?: SeriesPoint[]; meses?: SeriesPoint[] } }>(
        '/api/dashboard',
        { ttlMs: 60_000 }
      ).catch(() => null),
      fetchJsonCached<{ top10Morbilidad?: MorbilidadItem[] }>('/api/sala-situacional', { ttlMs: 60_000 }).catch(
        () => null
      ),
    ])
      .then(([dash, sala]) => {
        if (!active) return;
        if (dash?.series) {
          setFetchedSeries({
            dias: dash.series.dias || [],
            semanas: dash.series.semanas || [],
            meses: dash.series.meses || [],
          });
        }
        if (Array.isArray(sala?.top10Morbilidad)) {
          setFetchedTopDiagnosticos(sala.top10Morbilidad.slice(0, 5));
        }
      })
      .finally(() => {
        if (active) setFetchedLoading(false);
      });

    return () => {
      active = false;
    };
  }, [seriesOverride, morbilidadOverride]);

  const activeData = useMemo(() => {
    if (period === 'daily') return series.dias;
    if (period === 'weekly') return series.semanas;
    return series.meses;
  }, [period, series]);

  const maxVal = useMemo(() => {
    const m = Math.max(...activeData.map((d) => d.total), 1);
    return m;
  }, [activeData]);

  const handleDownloadCsv = () => {
    if (activeData.length === 0) return;
    const header = ['Periodo', 'Total Atenciones', 'Nuevos (N)', 'Subsecuentes (S)'];
    const lines = activeData.map((d) => [d.label, d.total, d.nuevos, d.subsec].join(','));
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analisis_atenciones_${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Gráfico de Barras Comparativo */}
      <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-xl flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
              <BarChart2 size={18} className="text-blue-600 dark:text-blue-400" />
              Volumen de Consultas: Total vs. Nuevos (N)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Comparativa de atenciones totales y consultas de primera vez por periodo
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex p-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 text-xs gap-0.5">
              {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    period === p
                      ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {p === 'daily' ? 'Diario' : p === 'weekly' ? 'Semanal' : 'Mensual'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={activeData.length === 0}
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-40 flex items-center gap-1.5 text-xs font-medium whitespace-nowrap"
              title="Descargar serie en CSV"
            >
              <Download size={14} />
              <span className="hidden sm:inline">CSV</span>
            </button>
          </div>
        </div>

        {/* Barras */}
        {loading ? (
          <div className="h-64 flex items-end gap-3 pt-6 pb-2 border-b border-slate-200 dark:border-slate-800 animate-pulse">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-t"
                style={{ height: `${35 + ((i * 19) % 55)}%` }}
              />
            ))}
          </div>
        ) : activeData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            No hay atenciones registradas para este intervalo.
          </div>
        ) : (
          <div className="h-64 flex items-end justify-between gap-2 sm:gap-3 pt-8 pb-2 border-b border-slate-200 dark:border-slate-800">
            {activeData.map((item, idx) => {
              const hTotal = Math.max(4, (item.total / maxVal) * 100);
              const hNuevos = Math.max(item.nuevos > 0 ? 4 : 0, (item.nuevos / maxVal) * 100);

              return (
                <div key={`${item.label}-${idx}`} className="flex-1 flex flex-col items-center h-full justify-end group relative min-w-0">
                  {/* Tooltip */}
                  <div className="absolute -top-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-lg text-[11px] whitespace-nowrap z-30">
                    <p className="font-bold">{item.label}</p>
                    <p className="font-mono tabular-nums text-blue-600 dark:text-blue-400">Total: {item.total.toLocaleString('es-HN')}</p>
                    <p className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">Nuevos: {item.nuevos.toLocaleString('es-HN')}</p>
                  </div>

                  {/* Barras */}
                  <div className="w-full flex items-end justify-center gap-1 h-full">
                    <div
                      style={{ height: `${hTotal}%` }}
                      className="w-1/2 max-w-[18px] rounded-t-sm bg-blue-600 dark:bg-blue-500 transition-all duration-300 group-hover:brightness-110"
                    />
                    <div
                      style={{ height: `${hNuevos}%` }}
                      className="w-1/2 max-w-[18px] rounded-t-sm bg-emerald-500 dark:bg-emerald-400 transition-all duration-300 group-hover:brightness-110"
                    />
                  </div>

                  <span className="text-[10px] font-mono tabular-nums font-medium mt-2 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate max-w-full">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Leyenda */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-4 text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
              Total Atenciones
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 dark:bg-emerald-400" />
              Primera Vez (N)
            </span>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {activeData.reduce((s, d) => s + d.total, 0).toLocaleString('es-HN')} atenciones en vista
          </span>
        </div>
      </div>

      {/* Top Morbilidad (CIE-10) */}
      <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
              <Activity size={18} className="text-emerald-600 dark:text-emerald-400" />
              Top Morbilidad (CIE-10)
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Patologías con mayor frecuencia epidemiológica reportadas
          </p>

          {loading ? (
            <div className="space-y-4 animate-pulse">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="h-3.5 w-full bg-slate-100 dark:bg-slate-800 rounded" />
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full" />
                </div>
              ))}
            </div>
          ) : topDiagnosticos.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Sin diagnósticos registrados para el período.
            </div>
          ) : (
            <div className="space-y-4">
              {topDiagnosticos.map((diag, i) => (
                <div key={`${diag.codigo}-${i}`} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400 text-[11px] shrink-0">
                        {diag.codigo || 'S/C'}
                      </span>
                      <span className="truncate font-medium text-slate-800 dark:text-slate-100" title={diag.diagnostico}>
                        {diag.diagnostico}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                      {diag.total.toLocaleString('es-HN')} ({diag.porcentaje}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(4, diag.porcentaje))}%`,
                        backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 mt-5 border-t border-slate-100 dark:border-slate-800 text-center">
          <Link
            href="/diagnosticos"
            className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline inline-flex items-center justify-center gap-1"
          >
            Ver catálogo completo CIE-10 →
          </Link>
        </div>
      </div>
    </div>
  );
}
