'use client';

import React, { useState } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { BarChart2, PieChart, Activity, Download } from 'lucide-react';

export function InteractiveCharts() {
  const { theme } = useTheme();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

  // Datos adaptados a estadísticas médicas
  const monthlyData = [
    { label: 'Ene', consultas: 1420, urgencias: 320 },
    { label: 'Feb', consultas: 1680, urgencias: 410 },
    { label: 'Mar', consultas: 1890, urgencias: 480 },
    { label: 'Abr', consultas: 2100, urgencias: 520 },
    { label: 'May', consultas: 1950, urgencias: 460 },
    { label: 'Jun', consultas: 2340, urgencias: 580 },
    { label: 'Jul', consultas: 2580, urgencias: 640 },
    { label: 'Ago', consultas: 2420, urgencias: 590 },
    { label: 'Sep', consultas: 2710, urgencias: 680 },
    { label: 'Oct', consultas: 2890, urgencias: 720 },
    { label: 'Nov', consultas: 3100, urgencias: 790 },
    { label: 'Dic', consultas: 2950, urgencias: 710 },
  ];

  const topDiagnosticos = [
    { cie: 'J00', nombre: 'Rinofaringitis aguda (Resfriado común)', casos: 1240, porcentaje: 35, color: '#4d7cfe' },
    { cie: 'A09', nombre: 'Diarrea y gastroenteritis infecciosa', casos: 890, porcentaje: 25, color: '#22c55e' },
    { cie: 'I10', nombre: 'Hipertensión esencial (primaria)', casos: 650, porcentaje: 18, color: '#f59e0b' },
    { cie: 'E11', nombre: 'Diabetes mellitus tipo 2', casos: 480, porcentaje: 14, color: '#ec4899' },
    { cie: 'Z34', nombre: 'Supervisión de embarazo normal', casos: 280, porcentaje: 8, color: '#8b5cf6' },
  ];

  const maxVal = Math.max(...monthlyData.map((d) => d.consultas));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Main Bar/Trend Chart */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-color)',
        }}
        className="lg:col-span-8 p-6 rounded-2xl border shadow-sm flex flex-col justify-between"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <BarChart2 size={18} className="text-blue-500" />
              Volumen de Consultas Médicas & Urgencias
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Comparativa de atenciones regulares vs. casos prioritarios por periodo
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Period Switcher */}
            <div
              className="flex p-1 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
              }}
            >
              {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium transition-all ${
                    period === p
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p === 'daily' ? 'Diario' : p === 'weekly' ? 'Semanal' : 'Mensual'}
                </button>
              ))}
            </div>

            <button
              className="p-1.5 rounded-lg border text-slate-400 hover:text-white transition-colors"
              style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-subtle)' }}
              title="Descargar Reporte"
            >
              <Download size={15} />
            </button>
          </div>
        </div>

        {/* CSS/SVG Bar Chart Grid */}
        <div className="h-64 flex items-end justify-between gap-2 sm:gap-3 pt-6 pb-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
          {monthlyData.map((item, idx) => {
            const hConsultas = (item.consultas / maxVal) * 100;
            const hUrgencias = (item.urgencias / maxVal) * 100;

            return (
              <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                {/* Tooltip on hover */}
                <div
                  style={{
                    backgroundColor: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-color)',
                  }}
                  className="absolute -top-14 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none p-2 rounded-lg border shadow-lg text-[10px] whitespace-nowrap z-30"
                >
                  <p className="font-bold">{item.label}: {item.consultas + item.urgencias} Totales</p>
                  <p className="text-blue-400">Consultas: {item.consultas}</p>
                  <p className="text-amber-400">Urgencias: {item.urgencias}</p>
                </div>

                {/* Dual Bars */}
                <div className="w-full flex items-end justify-center gap-1 h-full">
                  <div
                    style={{ height: `${hConsultas}%` }}
                    className="w-1/2 max-w-[16px] rounded-t-sm bg-gradient-to-t from-blue-600 to-indigo-500 transition-all duration-500 group-hover:brightness-110"
                  />
                  <div
                    style={{ height: `${hUrgencias}%` }}
                    className="w-1/2 max-w-[16px] rounded-t-sm bg-gradient-to-t from-amber-600 to-amber-400 transition-all duration-500 group-hover:brightness-110"
                  />
                </div>

                <span className="text-[10px] font-medium mt-2 text-slate-400 group-hover:text-blue-400 transition-colors">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between text-xs pt-4" style={{ color: 'var(--text-secondary)' }}>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
              Consultas Generales
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
              Urgencias & Referencias
            </span>
          </div>
          <span className="text-[11px] font-medium text-emerald-500">
            ▲ +14.2% crecimiento anual
          </span>
        </div>
      </div>

      {/* Top Morbility Diagnoses */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-color)',
        }}
        className="lg:col-span-4 p-6 rounded-2xl border shadow-sm flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Activity size={18} className="text-emerald-500" />
              Top Morbilidad (CIE-10)
            </h2>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400">
              Vigente
            </span>
          </div>
          <p className="text-xs mb-5" style={{ color: 'var(--text-muted)' }}>
            Patologías con mayor frecuencia epidemiológica reportadas en el periodo
          </p>

          <div className="space-y-4">
            {topDiagnosticos.map((diag, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[10px]">
                      {diag.cie}
                    </span>
                    <span className="truncate max-w-[160px] font-medium" style={{ color: 'var(--text-primary)' }}>
                      {diag.nombre}
                    </span>
                  </div>
                  <span className="font-semibold text-slate-300">
                    {diag.casos.toLocaleString()} ({diag.porcentaje}%)
                  </span>
                </div>
                {/* Progress bar */}
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${diag.porcentaje}%`,
                      backgroundColor: diag.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-5 mt-5 border-t text-center" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            onClick={() => window.location.href = '/diagnosticos'}
            className="text-xs text-blue-400 font-semibold hover:underline flex items-center justify-center gap-1 mx-auto"
          >
            Ver catálogo completo CIE-10 →
          </button>
        </div>
      </div>
    </div>
  );
}
