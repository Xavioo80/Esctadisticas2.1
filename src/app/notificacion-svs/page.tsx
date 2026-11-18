'use client';

import React, { useState } from 'react';
import { usePersistedState } from '@/hooks/usePersistedFilters';
import {
  FileText,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  HeartCrack,
  Building,
  Phone,
  RefreshCw,
  Plus,
  ShieldAlert,
} from 'lucide-react';

interface CasoNotificacionSVS {
  id: number;
  folio: string;
  fecha: string;
  se: number;
  paciente: string;
  dni: string;
  edad: number;
  sexo: 'M' | 'F';
  enfermedad: string;
  cie10: string;
  telefono: string;
  hospitalizado: boolean;
  notificado: boolean;
}

const mockCasosSVS: CasoNotificacionSVS[] = [
  { id: 1, folio: 'SVS-2026-089', fecha: '2026-10-21', se: 43, paciente: 'María Isabel Canales', dni: '0801-1995-18291', edad: 31, sexo: 'F', enfermedad: 'Dengue con Signos de Alarma', cie10: 'A97.1', telefono: '9845-1120', hospitalizado: true, notificado: true },
  { id: 2, folio: 'SVS-2026-090', fecha: '2026-10-21', se: 43, paciente: 'Carlos Daniel Mendoza', dni: '0801-2018-04921', edad: 8, sexo: 'M', enfermedad: 'Sospecha de Sarampión / Rubéola', cie10: 'B05.9', telefono: '9650-3341', hospitalizado: false, notificado: false },
  { id: 3, folio: 'SVS-2026-091', fecha: '2026-10-20', se: 42, paciente: 'Karla Patricia Orellana', dni: '0801-1988-02495', edad: 38, sexo: 'F', enfermedad: 'COVID-19 Confirmado PCR', cie10: 'U07.1', telefono: '9120-8452', hospitalizado: false, notificado: true },
  { id: 4, folio: 'SVS-2026-092', fecha: '2026-10-19', se: 42, paciente: 'José Roberto Banegas', dni: '0801-1960-03821', edad: 66, sexo: 'M', enfermedad: 'Meningitis Bacteriana Aguda', cie10: 'G00.9', telefono: '8940-2211', hospitalizado: true, notificado: true },
  { id: 5, folio: 'SVS-2026-093', fecha: '2026-10-18', se: 42, paciente: 'Dunia Marleny Flores', dni: '0801-2002-19402', edad: 24, sexo: 'F', enfermedad: 'Enfermedad de Chagas Aguda', cie10: 'B57.0', telefono: '9931-4820', hospitalizado: false, notificado: false },
];

export default function NotificacionSvsPage() {
  const [casos, setCasos] = useState<CasoNotificacionSVS[]>(mockCasosSVS);
  const [search, setSearch] = usePersistedState('cis_filter_svs_search', '');
  const [selectedSE, setSelectedSE] = usePersistedState('cis_filter_svs_se', 'Todas');
  const [filtroEstado, setFiltroEstado] = useState('Todos');

  const handleToggleNotificado = (id: number) => {
    setCasos(
      casos.map((c) =>
        c.id === id ? { ...c, notificado: !c.notificado } : c
      )
    );
  };

  const filtered = casos.filter((c) => {
    const matchSearch =
      c.paciente.toLowerCase().includes(search.toLowerCase()) ||
      c.dni.includes(search) ||
      c.enfermedad.toLowerCase().includes(search.toLowerCase()) ||
      c.cie10.toLowerCase().includes(search.toLowerCase());

    const matchSE = selectedSE === 'Todas' || c.se.toString() === selectedSE;
    const matchEstado =
      filtroEstado === 'Todos' ||
      (filtroEstado === 'Notificados' && c.notificado) ||
      (filtroEstado === 'Pendientes' && !c.notificado);

    return matchSearch && matchSE && matchEstado;
  });

  const totalCasos = casos.length;
  const notificados = casos.filter((c) => c.notificado).length;
  const pendientes = casos.filter((c) => !c.notificado).length;
  const hospitalizados = casos.filter((c) => c.hospitalizado).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1
            className="text-xl font-extrabold tracking-tight flex items-center gap-2"
            style={{ color: 'var(--text-primary)' }}
          >
            <ShieldAlert className="text-rose-500" />
            Notificación Epidemiológica Obligatoria (SNVS)
          </h1>
          <p className="text-xs text-slate-400">
            Vigilancia inmediata de patologías prioritarias sujetas a notificación nacional
          </p>
        </div>

        <button
          onClick={() => alert('Abriendo Ficha de Notificación Epidemiológica Inmediata...')}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-500/20 transition-all hover:scale-105"
        >
          <Plus size={15} />
          Nueva Ficha SVS
        </button>
      </div>

      {/* Grid de 5 Métricas en 1 Fila (Idéntico a notificacion_svs.blade.php) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-3.5 rounded-xl border flex items-center justify-between shadow-xs"
        >
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Casos</div>
            <div className="text-xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{totalCasos}</div>
          </div>
          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
            <FileText size={18} />
          </div>
        </div>

        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-3.5 rounded-xl border flex items-center justify-between shadow-xs"
        >
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Notificados</div>
            <div className="text-xl font-extrabold text-emerald-400">{notificados}</div>
          </div>
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
            <CheckCircle2 size={18} />
          </div>
        </div>

        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-3.5 rounded-xl border flex items-center justify-between shadow-xs"
        >
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Pendientes</div>
            <div className="text-xl font-extrabold text-amber-400">{pendientes}</div>
          </div>
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
            <Clock size={18} />
          </div>
        </div>

        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-3.5 rounded-xl border flex items-center justify-between shadow-xs"
        >
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Hospitalizados</div>
            <div className="text-xl font-extrabold text-rose-400">{hospitalizados}</div>
          </div>
          <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400">
            <Building size={18} />
          </div>
        </div>
      </div>

      {/* Barra Horizontal Estricta de Filtros */}
      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2.5 text-xs"
      >
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar paciente, DNI o CIE-10..."
              style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border outline-none text-xs"
            />
          </div>

          <select
            value={selectedSE}
            onChange={(e) => setSelectedSE(e.target.value)}
            style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
            className="px-2.5 py-1.5 rounded-lg border outline-none cursor-pointer"
          >
            <option value="Todas">Semana Epidemiológica</option>
            <option value="43">Semana 43 (Actual)</option>
            <option value="42">Semana 42</option>
            <option value="41">Semana 41</option>
          </select>

          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
            className="px-2.5 py-1.5 rounded-lg border outline-none cursor-pointer"
          >
            <option value="Todos">Todos los Estados</option>
            <option value="Notificados">Notificados</option>
            <option value="Pendientes">Pendientes</option>
          </select>
        </div>

        <button
          onClick={() => { setSearch(''); setSelectedSE('Todas'); setFiltroEstado('Todos'); }}
          className="p-1.5 rounded-lg border text-slate-400 hover:text-white"
          style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-subtle)' }}
          title="Restablecer"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Main Table */}
      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="rounded-2xl border overflow-hidden shadow-sm"
      >
        <div className="overflow-x-auto table-responsive-container">
          <table className="w-full text-left text-xs border-collapse table-custom-font">
            <thead>
              <tr
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
                className="border-b font-semibold uppercase text-[11px]"
              >
                <th className="py-3 px-3">Folio SVS</th>
                <th className="py-3 px-3">Fecha / SE</th>
                <th className="py-3 px-3">Paciente</th>
                <th className="py-3 px-3">Edad/Sexo</th>
                <th className="py-3 px-3">Enfermedad Vigilada</th>
                <th className="py-3 px-3">CIE-10</th>
                <th className="py-3 px-3">Teléfono</th>
                <th className="py-3 px-3">Estado SNVS</th>
                <th className="py-3 px-3 text-right">Ficha</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-blue-500/5 transition-colors">
                  <td className="py-2.5 px-3 font-mono font-bold text-rose-400 whitespace-nowrap">{c.folio}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-slate-300 font-mono text-[11px]">
                    {c.fecha} <span className="text-[10px] text-blue-400 font-bold">SE{c.se}</span>
                  </td>
                  <td className="py-2.5 px-3 font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <div>{c.paciente}</div>
                    <div className="text-[10px] font-mono text-slate-400">{c.dni}</div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {c.edad}a <span className="font-bold text-blue-400">{c.sexo}</span>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-200">
                    {c.enfermedad}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 text-[11px]">
                      {c.cie10}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-300 whitespace-nowrap">
                    {c.telefono}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <button
                      onClick={() => handleToggleNotificado(c.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
                        c.notificado
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/30 animate-pulse'
                      }`}
                    >
                      {c.notificado ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                      {c.notificado ? 'Notificado a Región' : 'Pendiente Notificar'}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => alert(`Imprimiendo Ficha Epidemiológica de ${c.paciente}`)}
                      className="text-xs text-blue-400 font-semibold hover:underline"
                    >
                      Ficha
                    </button>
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
