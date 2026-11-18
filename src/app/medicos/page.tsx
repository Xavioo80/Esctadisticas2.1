'use client';

import React, { useState } from 'react';
import { Stethoscope, Search, Plus, Calendar, Clock, Award } from 'lucide-react';

interface Medico {
  id: number;
  nombre: string;
  cedula: string;
  especialidad: string;
  consultorio: string;
  turno: 'Matutino' | 'Vespertino' | 'Jornada Acumulada';
  consultasMes: number;
}

const mockMedicos: Medico[] = [
  { id: 1, nombre: 'Dra. Elena Ramos', cedula: 'CED-849201', especialidad: 'Medicina Familiar & Prenatal', consultorio: 'Consultorio 01', turno: 'Matutino', consultasMes: 480 },
  { id: 2, nombre: 'Dr. Alejandro Peña', cedula: 'CED-551940', especialidad: 'Medicina Interna', consultorio: 'Consultorio 02', turno: 'Matutino', consultasMes: 520 },
  { id: 3, nombre: 'Dra. Sofía Morales', cedula: 'CED-992384', especialidad: 'Pediatría', consultorio: 'Consultorio 03', turno: 'Vespertino', consultasMes: 410 },
  { id: 4, nombre: 'Dr. Mario Alberto Leyva', cedula: 'CED-712893', especialidad: 'Urgencias Médicas', consultorio: 'Urgencias / Triage', turno: 'Jornada Acumulada', consultasMes: 640 },
];

export default function MedicosPage() {
  const [search, setSearch] = useState('');

  const filtered = mockMedicos.filter((m) =>
    m.nombre.toLowerCase().includes(search.toLowerCase()) ||
    m.especialidad.toLowerCase().includes(search.toLowerCase()) ||
    m.cedula.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5"
            style={{ color: 'var(--text-primary)' }}
          >
            <Stethoscope className="text-blue-500" />
            Directorio Médico & Turnos
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Personal médico tratante, especialidades y asignación de consultorios
          </p>
        </div>

        <button
          onClick={() => alert('Abriendo formulario de nuevo médico...')}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-105 active:scale-95"
        >
          <Plus size={16} />
          Registrar Médico
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {filtered.map((medico) => (
          <div
            key={medico.id}
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="p-5 rounded-2xl border shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold text-sm">
                Dr
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400">
                {medico.turno}
              </span>
            </div>

            <div>
              <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                {medico.nombre}
              </h3>
              <p className="text-xs text-blue-400 font-medium mb-1">{medico.especialidad}</p>
              <p className="text-[11px] font-mono text-slate-400">{medico.cedula}</p>
            </div>

            <div className="pt-4 mt-4 border-t space-y-1.5 text-xs text-slate-400" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center justify-between">
                <span>Ubicación:</span>
                <span className="text-slate-200 font-medium">{medico.consultorio}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Atenciones este mes:</span>
                <span className="font-bold text-emerald-400 font-mono">{medico.consultasMes}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
