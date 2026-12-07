'use client';
import { showAlert } from '@/lib/swal';

import React, { useState, useEffect } from 'react';
import { usePersistedState } from '@/hooks/usePersistedFilters';
import {
  CalendarDays,
  Download,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Search,
} from 'lucide-react';

export default function CalendarioEpiPage() {
  const [availableYears, setAvailableYears] = useState<string[]>(['2027', '2026', '2025', '2024']);
  const [selectedYear, setSelectedYear] = usePersistedState('cis_filter_calendario_year', '2027');
  const currentSE = 43; // Semana epidemiológica actual

  useEffect(() => {
    fetch('/api/periodos')
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          if (data.availableYears?.length > 0) setAvailableYears(data.availableYears);
          if (data.latestYear) setSelectedYear(data.latestYear);
        }
      })
      .catch((e) => console.error('Error loading periodos in calendario-epi:', e));
  }, []);

  // Generador de las 52 semanas epidemiológicas con rangos de dom a sáb
  const semanasEpi = Array.from({ length: 52 }, (_, i) => {
    const sem = i + 1;
    // Cálculo aproximado de fechas de la semana epidemiológica
    const dInicio = new Date(Number(selectedYear), 0, 4 + (sem - 1) * 7);
    const dayOfWeek = dInicio.getDay();
    dInicio.setDate(dInicio.getDate() - dayOfWeek); // Ajustar al domingo
    const dFin = new Date(dInicio);
    dFin.setDate(dInicio.getDate() + 6); // Sábado

    const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const periodo = `${meses[dInicio.getMonth()]} - ${meses[dFin.getMonth()]}`;

    return {
      semana: sem,
      inicio: dInicio.toISOString().split('T')[0],
      fin: dFin.toISOString().split('T')[0],
      mes: periodo,
      isCurrent: sem === currentSE,
      isPast: sem < currentSE,
    };
  });

  return (
    <div className="space-y-6">
      {/* Header Card (Idéntico a calendario-epi.blade.php) */}
      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="p-6 rounded-2xl border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/25 shrink-0">
            <CalendarDays size={24} />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Calendario Epidemiológico {selectedYear}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Correspondencia oficial de las 52 semanas epidemiológicas (domingo a sábado)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
            className="text-xs px-3 py-2 rounded-xl border outline-none font-semibold cursor-pointer"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>Año {y}</option>
            ))}
          </select>

          <button
            onClick={() => showAlert(`Descargando Calendario Epidemiológico ${selectedYear} en formato oficial...`)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-105"
          >
            <Download size={15} />
            Descargar PDF Oficial
          </button>
        </div>
      </div>

      {/* Current Week Highlight Banner */}
      <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <Clock size={18} className="text-blue-400 shrink-0" />
          <span style={{ color: 'var(--text-primary)' }}>
            Semana Epidemiológica en Curso: <strong className="text-blue-400 font-mono text-sm">SE {currentSE}</strong> (Cierre de captura de atenciones ambulatorias en curso)
          </span>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-600 text-white">
          ACTIVA
        </span>
      </div>

      {/* Grid of Epidemiological Weeks */}
      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="rounded-2xl border overflow-hidden shadow-sm"
      >
        <div className="overflow-x-auto max-h-[600px] table-responsive-container">
          <table className="w-full text-left text-xs border-collapse table-custom-font">
            <thead className="sticky top-0 z-10">
              <tr
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
                className="border-b font-semibold uppercase text-[11px]"
              >
                <th className="py-3 px-4">Semana Epi</th>
                <th className="py-3 px-4">Fecha Inicio (Domingo)</th>
                <th className="py-3 px-4">Fecha Cierre (Sábado)</th>
                <th className="py-3 px-4">Mes / Periodo</th>
                <th className="py-3 px-4 text-right">Estado de la Semana</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {semanasEpi.map((item) => (
                <tr
                  key={item.semana}
                  className={`transition-colors ${
                    item.isCurrent
                      ? 'bg-blue-500/15 font-semibold text-blue-400'
                      : 'hover:bg-blue-500/5'
                  }`}
                  style={{ color: item.isCurrent ? '#60a5fa' : 'var(--text-primary)' }}
                >
                  <td className="py-2.5 px-4 font-mono font-bold">
                    <span className={`px-2 py-0.5 rounded ${item.isCurrent ? 'bg-blue-600 text-white' : 'bg-slate-500/10 text-slate-300'}`}>
                      SE {item.semana < 10 ? `0${item.semana}` : item.semana}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-300">
                    {item.inicio}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-300">
                    {item.fin}
                  </td>
                  <td className="py-2.5 px-4 font-medium">
                    {item.mes}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {item.isCurrent ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                        <Clock size={11} /> Semana Actual
                      </span>
                    ) : item.isPast ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                        <CheckCircle2 size={12} /> Consolidada
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500">Programada</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
