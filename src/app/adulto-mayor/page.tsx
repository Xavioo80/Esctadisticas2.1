'use client';
import { showAlert } from '@/lib/swal';

import React from 'react';
import { usePersistedState } from '@/hooks/usePersistedFilters';
import { HeartHandshake, Search, Plus, Activity, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface AdultoMayor {
  id: number;
  expediente: string;
  identidad: string;
  nombre: string;
  edad: number;
  sexo: 'M' | 'F';
  colonia: string;
  condicion: 'Autovalente' | 'Frágil' | 'Dependiente';
  comorbilidades: string;
  medicacionCronica: boolean;
}

const mockAdultos: AdultoMayor[] = [
  { id: 1, expediente: 'EXP-07312', identidad: '0801-1959-04192', nombre: 'Rosa Isela Beltrán', edad: 67, sexo: 'F', colonia: 'Las Quintas', condicion: 'Frágil', comorbilidades: 'Diabetes Mellitus 2, HTA', medicacionCronica: true },
  { id: 2, expediente: 'EXP-10992', identidad: '0801-1954-08231', nombre: 'Francisca Morales Cota', edad: 72, sexo: 'F', colonia: 'Centro', condicion: 'Dependiente', comorbilidades: 'Gonartrosis severa, HTA', medicacionCronica: true },
  { id: 3, expediente: 'EXP-06401', identidad: '0801-1961-00219', nombre: 'Guillermo Alfonso Duarte', edad: 65, sexo: 'M', colonia: 'San Benito', condicion: 'Autovalente', comorbilidades: 'Dislipidemia controlada', medicacionCronica: false },
  { id: 4, expediente: 'EXP-05118', identidad: '0801-1948-03820', nombre: 'Herminio Solís Navarro', edad: 78, sexo: 'M', colonia: 'Olivares', condicion: 'Frágil', comorbilidades: 'EPOC leve, HTA', medicacionCronica: true },
];

export default function AdultoMayorPage() {
  const [search, setSearch] = usePersistedState('cis_filter_adulto_mayor_search', '');

  const filtered = mockAdultos.filter((a) =>
    a.nombre.toLowerCase().includes(search.toLowerCase()) ||
    a.expediente.toLowerCase().includes(search.toLowerCase()) ||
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
            <HeartHandshake className="text-blue-500" />
            Cédula de Evaluación del Adulto Mayor (60+ años)
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Tamizaje de autonomía funcional, enfermedades crónicas y vigilancia gerontológica
          </p>
        </div>

        <button
          onClick={() => showAlert('Abriendo Cédula de Evaluación Geriátrica Integral...')}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-105"
        >
          <Plus size={16} />
          Nueva Evaluación Geriátrica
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
            placeholder="Buscar por expediente, DNI o nombre..."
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
              <th className="py-3 px-4">Nombre del Adulto Mayor</th>
              <th className="py-3 px-4">Edad/Sexo</th>
              <th className="py-3 px-4">Condición Funcional</th>
              <th className="py-3 px-4">Comorbilidades Principales</th>
              <th className="py-3 px-4">Fármacos Crónicos</th>
              <th className="py-3 px-4 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-blue-500/5 transition-colors">
                <td className="py-3 px-4 font-mono font-bold text-blue-400">{item.expediente}</td>
                <td className="py-3 px-4 font-mono text-slate-300">{item.identidad}</td>
                <td className="py-3 px-4 font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {item.nombre}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  {item.edad} años <span className="font-bold text-blue-400">({item.sexo})</span>
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.condicion === 'Dependiente'
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        : item.condicion === 'Frágil'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    }`}
                  >
                    {item.condicion}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-300">{item.comorbilidades}</td>
                <td className="py-3 px-4">
                  {item.medicacionCronica ? (
                    <span className="text-emerald-400 font-semibold">Sí (Tratamiento activo)</span>
                  ) : (
                    <span className="text-slate-500">Sin polifarmacia</span>
                  )}
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => showAlert(`Cédula completa de ${item.nombre}`)}
                    className="text-xs text-blue-400 hover:underline font-semibold"
                  >
                    Ver Cédula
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
