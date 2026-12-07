'use client';

import React, { useState } from 'react';
import { Search, ShieldCheck, User, Phone, MapPin, Calendar, Loader2, RefreshCw } from 'lucide-react';

export default function PruebaConsultaPage() {
  const [dni, setDni] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleBuscar = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = dni.replace(/\D/g, '');
    if (clean.length < 8) {
      setError('Ingrese un número de identidad válido (13 dígitos).');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`/api/ingresos/buscar-identidad?identidad=${encodeURIComponent(dni.trim())}`);
      const json = await res.json();
      if (json.encontrado && json.data) {
        setResult({ ...json.data, origen: json.origen, snvsOnline: json.snvsOnline });
      } else {
        setError(json.message || 'No se encontraron datos para ese DNI.');
      }
    } catch {
      setError('Error de conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-extrabold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <ShieldCheck className="text-emerald-500" />
          Consulta Directa de Pacientes (BD Local + SNVS / SESAL)
        </h1>
        <p className="text-xs text-slate-400">
          Busca primero en las bases locales y, si no existe, consulta automáticamente al portal SNVS / SESAL en vivo (puerto 9099).
        </p>
      </div>

      <form
        onSubmit={handleBuscar}
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="p-4 rounded-xl border flex flex-wrap gap-3 items-center shadow-xs"
      >
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={dni}
            onChange={(e) => setDni(e.target.value)}
            placeholder="Ej. 0801-1990-12345 o 0801199012345"
            style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm font-mono outline-none focus:border-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          {loading ? 'Consultando...' : 'Consultar DNI'}
        </button>
      </form>

      {error && (
        <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 text-xs font-semibold">
          {error}
        </div>
      )}

      {result && (
        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-5 rounded-xl border space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                <User size={18} />
              </div>
              <div>
                <h2 className="text-base font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  {result.nombre_paciente}
                </h2>
                <p className="text-xs font-mono text-slate-400">DNI: {dni} {result.exp ? `• Exp: ${result.exp}` : ''}</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase">
              Origen: {result.origen}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-500/5 border" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1"><Calendar size={11} /> F. Nacimiento</div>
              <div className="font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{result.fecha_nacimiento || '-'}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-500/5 border" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="text-[10px] text-slate-400 uppercase font-bold">Edad / Sexo</div>
              <div className="font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{result.edad || '-'} {result.tipo || ''} • {result.sexo || '-'}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-500/5 border" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1"><Phone size={11} /> Teléfono</div>
              <div className="font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{result.telefono || '-'}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-500/5 border" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1"><MapPin size={11} /> Colonia</div>
              <div className="font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{result.colonia || '-'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
