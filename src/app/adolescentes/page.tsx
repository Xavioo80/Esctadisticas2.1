'use client';
import { showAlert } from '@/lib/swal';

import React from 'react';
import { usePersistedState } from '@/hooks/usePersistedFilters';
import { Baby, Search, Plus, Filter, Calendar, FileText, CheckCircle, Clock } from 'lucide-react';

interface Adolescente {
  id: number;
  no_expediente: string;
  identidad: string;
  nombre_completo: string;
  edad: number;
  sexo: 'M' | 'F';
  colonia: string;
  anios_cursados: number;
  tamizaje_riesgo: 'Bajo' | 'Moderado' | 'Alto';
  ultimo_control: string;
}

const mockAdolescentes: Adolescente[] = [
  { id: 1, no_expediente: 'EXP-12403', identidad: '0801-2014-04921', nombre_completo: 'Jesús Antonio Valenzuela', edad: 12, sexo: 'M', colonia: 'Olivares', anios_cursados: 6, tamizaje_riesgo: 'Bajo', ultimo_control: '2026-10-15' },
  { id: 2, no_expediente: 'EXP-14022', identidad: '0801-2011-09210', nombre_completo: 'Valeria Nicole Pineda', edad: 15, sexo: 'F', colonia: 'San Benito', anios_cursados: 9, tamizaje_riesgo: 'Moderado', ultimo_control: '2026-09-28' },
  { id: 3, no_expediente: 'EXP-11984', identidad: '0801-2009-08311', nombre_completo: 'José Manuel Cardona', edad: 17, sexo: 'M', colonia: 'Centro', anios_cursados: 11, tamizaje_riesgo: 'Bajo', ultimo_control: '2026-10-02' },
  { id: 4, no_expediente: 'EXP-15109', identidad: '0801-2012-10492', nombre_completo: 'Ashley Dayana Orellana', edad: 14, sexo: 'F', colonia: 'Pueblitos', anios_cursados: 8, tamizaje_riesgo: 'Alto', ultimo_control: '2026-10-18' },
];

export default function AdolescentesPage() {
  const [search, setSearch] = usePersistedState('cis_filter_adolescentes_search', '');

  const filtered = mockAdolescentes.filter((a) =>
    a.nombre_completo.toLowerCase().includes(search.toLowerCase()) ||
    a.no_expediente.toLowerCase().includes(search.toLowerCase()) ||
    a.identidad.includes(search)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5"
            style={{ color: 'var(--text-primary)' }}
          >
            <Baby className="text-blue-500" />
            Módulo de Atención Integral al Adolescente (10 - 19 años)
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Seguimiento longitudinal, tamizaje de factores de riesgo y salud sexual/reproductiva
          </p>
        </div>

        <button
          onClick={() => showAlert('Abriendo formulario de evaluación de adolescente...')}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-105"
        >
          <Plus size={16} />
          Nuevo Control Adolescente
        </button>
      </div>

      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="p-4 rounded-xl border flex items-center justify-between gap-3"
      >
        <div className="relative max-w-sm w-full">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por expediente, identidad o nombre..."
            style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
            className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border outline-none"
          />
        </div>
      </div>

      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="rounded-2xl border overflow-hidden shadow-sm"
      >
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr
              style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
              className="border-b font-semibold uppercase text-[11px]"
            >
              <th className="py-3 px-4">Expediente</th>
              <th className="py-3 px-4">Identidad / DNI</th>
              <th className="py-3 px-4">Nombre Completo</th>
              <th className="py-3 px-4">Edad/Sexo</th>
              <th className="py-3 px-4">Escolaridad</th>
              <th className="py-3 px-4">Nivel de Riesgo</th>
              <th className="py-3 px-4">Último Control</th>
              <th className="py-3 px-4 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-blue-500/5 transition-colors">
                <td className="py-3 px-4 font-mono font-bold text-blue-400">{item.no_expediente}</td>
                <td className="py-3 px-4 font-mono text-slate-300">{item.identidad}</td>
                <td className="py-3 px-4 font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {item.nombre_completo}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  {item.edad} años <span className="font-bold text-blue-400">({item.sexo})</span>
                </td>
                <td className="py-3 px-4 text-slate-300">{item.anios_cursados}° Grado</td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.tamizaje_riesgo === 'Alto'
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        : item.tamizaje_riesgo === 'Moderado'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    }`}
                  >
                    Riesgo {item.tamizaje_riesgo}
                  </span>
                </td>
                <td className="py-3 px-4 font-mono text-slate-400">{item.ultimo_control}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => showAlert(`Historial clínico de ${item.nombre_completo}`)}
                    className="text-xs text-blue-400 hover:underline font-semibold"
                  >
                    Ver Controles
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
