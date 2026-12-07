'use client';
import { showAlert } from '@/lib/swal';

import React from 'react';
import {
  ShieldCheck,
  PersonStanding,
  Clock,
  ArrowUpDown,
  Globe2,
  Compass,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Filter,
} from 'lucide-react';

export default function VisitsPage() {
  const topPaises = [
    { pais: 'Honduras', bandera: '🇭🇳', visitas: 284500, pct: 68.2, color: '#4d7cfe' },
    { pais: 'Estados Unidos', bandera: '🇺🇸', visitas: 42100, pct: 10.1, color: '#22c55e' },
    { pais: 'España', bandera: '🇪🇸', visitas: 28300, pct: 6.8, color: '#f59e0b' },
    { pais: 'México', bandera: '🇲🇽', visitas: 21400, pct: 5.1, color: '#ec4899' },
    { pais: 'Guatemala', bandera: '🇬🇹', visitas: 18200, pct: 4.4, color: '#8b5cf6' },
  ];

  const navegadores = [
    { nombre: 'Google Chrome', pct: 64.2, color: '#4d7cfe' },
    { nombre: 'Safari (iOS/macOS)', pct: 19.5, color: '#06b6d4' },
    { nombre: 'Microsoft Edge', pct: 9.8, color: '#3b82f6' },
    { nombre: 'Mozilla Firefox', pct: 4.5, color: '#f59e0b' },
    { nombre: 'Otros / Móviles', pct: 2.0, color: '#64748b' },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5"
            style={{ color: 'var(--text-primary)' }}
          >
            <ShieldCheck className="text-blue-500" />
            Dashboard de Vigilancia & Tráfico
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Monitoreo en tiempo real de vigilancia epidemiológica y demanda
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => showAlert('Aplicando filtro de periodo...')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-105"
          >
            <Calendar size={15} />
            Filtrar Período
          </button>
        </div>
      </div>

      {/* Top KPI Stat Row (3 Cards idénticas a visits.php) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-5 rounded-2xl border shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Usuarios Únicos (Mes)
            </span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
              <Globe2 size={18} />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight mb-3" style={{ color: 'var(--text-primary)' }}>
            342,120
          </div>
          <div className="flex items-center gap-2 pt-2 border-t text-xs border-[var(--border-subtle)]">
            <span className="inline-flex items-center font-bold px-1.5 py-0.5 rounded text-[11px] bg-emerald-500/10 text-emerald-400">
              <ArrowUpRight size={13} className="mr-0.5" /> +12.4%
            </span>
            <span className="text-slate-400">nuevos visitantes vs mes anterior</span>
          </div>
        </div>

        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-5 rounded-2xl border shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Duración Promedio de Sesión
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Clock size={18} />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight mb-3" style={{ color: 'var(--text-primary)' }}>
            4m 38s
          </div>
          <div className="flex items-center gap-2 pt-2 border-t text-xs border-[var(--border-subtle)]">
            <span className="inline-flex items-center font-bold px-1.5 py-0.5 rounded text-[11px] bg-emerald-500/10 text-emerald-400">
              <ArrowUpRight size={13} className="mr-0.5" /> +0m 42s
            </span>
            <span className="text-slate-400">mayor permanencia en módulos</span>
          </div>
        </div>

        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-5 rounded-2xl border shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Porcentaje de Rebote
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <ArrowUpDown size={18} />
            </div>
          </div>
          <div className="text-2xl font-bold tracking-tight mb-3" style={{ color: 'var(--text-primary)' }}>
            28.4%
          </div>
          <div className="flex items-center gap-2 pt-2 border-t text-xs border-[var(--border-subtle)]">
            <span className="inline-flex items-center font-bold px-1.5 py-0.5 rounded text-[11px] bg-emerald-500/10 text-emerald-400">
              <ArrowDownRight size={13} className="mr-0.5" /> -3.2%
            </span>
            <span className="text-slate-400">eficiencia en navegación</span>
          </div>
        </div>
      </div>

      {/* Grid: Países / Regiones & Navegadores */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Países / Regiones */}
        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="lg:col-span-7 p-6 rounded-2xl border shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <Globe2 size={16} className="text-blue-500" />
                Tráfico & Accesos por Región
              </h2>
              <p className="text-xs text-slate-400">Principales orígenes de conexión al sistema estadístico</p>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            {topPaises.map((item, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{item.bandera}</span>
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{item.pais}</span>
                  </div>
                  <span className="text-slate-300 font-mono">
                    {item.visitas.toLocaleString()} ({item.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Desglose de Navegadores */}
        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="lg:col-span-5 p-6 rounded-2xl border shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <Compass size={16} className="text-indigo-400" />
                Desglose por Navegador
              </h2>
              <p className="text-xs text-slate-400">Tecnología cliente empleada por los usuarios</p>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            {navegadores.map((nav, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{nav.nombre}</span>
                  <span className="font-mono text-slate-300">{nav.pct}%</span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${nav.pct}%`, backgroundColor: nav.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
