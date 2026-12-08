'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { InteractiveCharts } from '@/components/InteractiveCharts';
import { fetchJsonCached } from '@/lib/client-cache';
import { BarChart3, ArrowRight } from 'lucide-react';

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
  porcentaje: number;
}

export default function ChartsPage() {
  const [rangos, setRangos] = useState<RangoItem[]>([]);
  const [colonias, setColonias] = useState<ColoniaItem[]>([]);
  const [summary, setSummary] = useState({
    totalAtenciones: 0,
    mujeres: 0,
    hombres: 0,
    coloniasUnicas: 0,
    patologiasUnicas: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchJsonCached<{
      success?: boolean;
      porRangoYSexo?: RangoItem[];
      porColonia?: ColoniaItem[];
      summary?: typeof summary;
    }>('/api/sala-situacional', { ttlMs: 60_000 })
      .then((data) => {
        if (!active || !data?.success) return;
        if (Array.isArray(data.porRangoYSexo)) setRangos(data.porRangoYSexo);
        if (Array.isArray(data.porColonia)) setColonias(data.porColonia.slice(0, 5));
        if (data.summary) setSummary(data.summary);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pctMujeres = summary.totalAtenciones > 0 ? ((summary.mujeres / summary.totalAtenciones) * 100).toFixed(1) : '0.0';
  const pctHombres = summary.totalAtenciones > 0 ? ((summary.hombres / summary.totalAtenciones) * 100).toFixed(1) : '0.0';

  return (
    <div className="h-full overflow-y-auto custom-scrollbar p-2.5 sm:p-4 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <BarChart3 className="text-blue-600 dark:text-blue-400" size={22} />
            Análisis Gráfico & Métricas Dinámicas
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Distribución epidemiológica, grupos de edad y procedencia territorial
          </p>
        </div>

        <Link
          href="/sala-situacional"
          className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>Abrir Sala Situacional</span>
          <ArrowRight size={13} />
        </Link>
      </div>

      <InteractiveCharts />

      {/* Desglose adicional conectado a datos reales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-xl">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3">
            Distribución por Grupo de Edad
          </h3>
          {loading ? (
            <div className="space-y-2.5 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-4 bg-slate-100 dark:bg-slate-800 rounded" />
              ))}
            </div>
          ) : rangos.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Sin datos por rango etario.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {rangos.slice(0, 5).map((r) => (
                <div key={r.rango} className="flex justify-between items-center gap-2">
                  <span className="text-slate-600 dark:text-slate-300 truncate">{r.rango}</span>
                  <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                    {r.total.toLocaleString('es-HN')} ({r.porcentaje}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-xl">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3">
            Resumen Demográfico & Cobertura
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-600 dark:text-slate-300">Total atenciones registradas</span>
              <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                {summary.totalAtenciones.toLocaleString('es-HN')}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 dark:text-slate-300">Población femenina</span>
              <span className="font-mono tabular-nums font-semibold text-pink-600 dark:text-pink-400">
                {summary.mujeres.toLocaleString('es-HN')} ({pctMujeres}%)
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 dark:text-slate-300">Población masculina</span>
              <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                {summary.hombres.toLocaleString('es-HN')} ({pctHombres}%)
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 dark:text-slate-300">Colonias / Patologías únicas</span>
              <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                {summary.coloniasUnicas} · {summary.patologiasUnicas}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-xl">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3">
            Principales Colonias / Comunidades
          </h3>
          {loading ? (
            <div className="space-y-2.5 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-4 bg-slate-100 dark:bg-slate-800 rounded" />
              ))}
            </div>
          ) : colonias.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Sin datos territoriales.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {colonias.map((c) => (
                <div key={c.colonia} className="flex justify-between items-center gap-2">
                  <span className="text-slate-600 dark:text-slate-300 truncate">{c.colonia}</span>
                  <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                    {c.total.toLocaleString('es-HN')} ({c.porcentaje}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
