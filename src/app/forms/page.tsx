'use client';

import React, { useState } from 'react';
import { FileText, Save, CheckCircle2, User, Stethoscope, Activity, Calendar } from 'lucide-react';

export default function FormsPage() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5"
            style={{ color: 'var(--text-primary)' }}
          >
            <FileText className="text-blue-500" />
            Captura de Consulta AT1
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Registro normativo de atención ambulatoria en unidades de primer nivel
          </p>
        </div>
      </div>

      {submitted && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2 font-semibold">
          <CheckCircle2 size={16} />
          ¡Registro guardado con éxito y sincronizado con la base de datos!
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="p-6 rounded-2xl border shadow-sm space-y-6"
      >
        {/* Section 1: Datos del Paciente */}
        <div>
          <h2 className="text-sm font-bold flex items-center gap-2 mb-4" style={{ color: 'var(--text-primary)' }}>
            <User size={16} className="text-blue-500" />
            1. Identificación del Paciente
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                Número de Expediente *
              </label>
              <input
                required
                type="text"
                placeholder="EXP-00000"
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                className="w-full text-xs px-3 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                Nombre Completo del Paciente *
              </label>
              <input
                required
                type="text"
                placeholder="Nombre(s) y Apellidos"
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                className="w-full text-xs px-3 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                Edad (Años) *
              </label>
              <input
                required
                type="number"
                min="0"
                max="120"
                placeholder="30"
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                className="w-full text-xs px-3 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                Sexo *
              </label>
              <select
                required
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                className="w-full text-xs px-3 py-2 rounded-lg border outline-none cursor-pointer"
              >
                <option value="M">Masculino (M)</option>
                <option value="F">Femenino (F)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                Colonia de Residencia
              </label>
              <input
                type="text"
                placeholder="Ej. Centro, San Benito"
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                className="w-full text-xs px-3 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Diagnóstico y Atención Médica */}
        <div className="pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="text-sm font-bold flex items-center gap-2 mb-4" style={{ color: 'var(--text-primary)' }}>
            <Activity size={16} className="text-emerald-500" />
            2. Diagnóstico & Clasificación CIE-10
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                Código CIE-10 Principal *
              </label>
              <input
                required
                type="text"
                placeholder="Ej. J00, I10, E11, A09"
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                className="w-full text-xs px-3 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500/30 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                Tipo de Atención *
              </label>
              <select
                required
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                className="w-full text-xs px-3 py-2 rounded-lg border outline-none cursor-pointer"
              >
                <option value="Primera Vez">Primera Vez</option>
                <option value="Subsecuente">Subsecuente</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                Descripción Clínica / Observaciones
              </label>
              <textarea
                rows={3}
                placeholder="Detalle clínico relevante, síntomas y plan de tratamiento..."
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                className="w-full text-xs px-3 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="pt-4 border-t flex justify-end gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            className="px-4 py-2 rounded-xl text-xs font-semibold border text-slate-300 hover:text-white transition-all"
            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-subtle)' }}
          >
            Limpiar Formulario
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-105 active:scale-95"
          >
            <Save size={15} />
            Guardar Registro AT1
          </button>
        </div>
      </form>
    </div>
  );
}
