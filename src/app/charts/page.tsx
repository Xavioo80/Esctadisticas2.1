'use client';

import React from 'react';
import { InteractiveCharts } from '@/components/InteractiveCharts';
import { BarChart3, TrendingUp, PieChart, Activity } from 'lucide-react';

export default function ChartsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5"
            style={{ color: 'var(--text-primary)' }}
          >
            <BarChart3 className="text-blue-500" />
            Análisis Gráfico & Métricas Dinámicas
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Visualización estadística en tiempo real con soporte responsivo y Modo Oscuro nativo
          </p>
        </div>
      </div>

      <InteractiveCharts />

      {/* Additional Analytics Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-5 rounded-2xl border shadow-sm"
        >
          <h3 className="font-bold text-sm mb-2" style={{ color: 'var(--text-primary)' }}>
            Distribución por Grupo de Edad
          </h3>
          <div className="space-y-3 pt-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">0 - 5 años (Primera Infancia)</span>
              <span className="font-mono font-bold text-blue-400">22%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">6 - 17 años (Escolares/Adolescentes)</span>
              <span className="font-mono font-bold text-emerald-400">18%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">18 - 59 años (Adultos)</span>
              <span className="font-mono font-bold text-amber-400">38%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">60+ años (Adulto Mayor)</span>
              <span className="font-mono font-bold text-purple-400">22%</span>
            </div>
          </div>
        </div>

        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-5 rounded-2xl border shadow-sm"
        >
          <h3 className="font-bold text-sm mb-2" style={{ color: 'var(--text-primary)' }}>
            Indicadores de Calidad & Tiempos
          </h3>
          <div className="space-y-3 pt-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Tiempo promedio de espera</span>
              <span className="font-mono font-bold text-slate-200">18 min</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Duración de consulta médica</span>
              <span className="font-mono font-bold text-slate-200">24 min</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Satisfacción del usuario</span>
              <span className="font-mono font-bold text-emerald-400">96.4%</span>
            </div>
          </div>
        </div>

        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-5 rounded-2xl border shadow-sm"
        >
          <h3 className="font-bold text-sm mb-2" style={{ color: 'var(--text-primary)' }}>
            Canalizaciones & Referencias
          </h3>
          <div className="space-y-3 pt-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Hospital General del Estado</span>
              <span className="font-mono font-bold text-amber-400">65%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Hospital Infantil (HIES)</span>
              <span className="font-mono font-bold text-blue-400">25%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Clínicas de Especialidad</span>
              <span className="font-mono font-bold text-indigo-400">10%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
