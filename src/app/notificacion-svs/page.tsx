'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { showAlert, showConfirm } from '@/lib/swal';
import { usePersistedState } from '@/hooks/usePersistedFilters';
import {
  FileText,
  Search,
  CheckCircle2,
  Clock,
  Phone,
  RefreshCw,
  Plus,
  ShieldAlert,
  X,
  Trash2,
  Database,
  XCircle,
} from 'lucide-react';

interface CasoNotificacionSVS {
  id: number;
  registro_id: number | null;
  folio: string;
  ano: number;
  mes: string;
  se: number;
  fecha_consulta: string;
  fecha_inicio_sintomas: string;
  expediente: string;
  no_documento: string;
  nombres: string;
  apellidos: string;
  paciente: string;
  fecha_nacimiento: string;
  edad: number;
  tipo_edad: string;
  sexo: string;
  telefono: string;
  colonia: string;
  direccion: string;
  medico: string;
  diagnostico_consignado: string;
  enfermedad_svs: string;
  observaciones: string;
  estado_notificacion: string;
}

export default function NotificacionSvsPage() {
  const [casos, setCasos] = useState<CasoNotificacionSVS[]>([]);
  const [stats, setStats] = useState({ total: 0, notificados: 0, pendientes: 0, descartados: 0 });
  const [semanas, setSemanas] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [search, setSearch] = usePersistedState('cis_filter_svs_search', '');
  const [selectedSE, setSelectedSE] = usePersistedState('cis_filter_svs_se', 'Todas');
  const [filtroEstado, setFiltroEstado] = useState('Todos');

  // Modal Ver/Editar Ficha
  const [editingCaso, setEditingCaso] = useState<CasoNotificacionSVS | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Modal Nueva Ficha
  const [showNewModal, setShowNewModal] = useState(false);
  const [newForm, setNewForm] = useState({
    fecha_consulta: new Date().toISOString().slice(0, 10),
    fecha_inicio_sintomas: new Date().toISOString().slice(0, 10),
    se: '',
    no_documento: '',
    nombres: '',
    apellidos: '',
    edad: '',
    tipo_edad: 'A',
    sexo: 'M',
    telefono: '',
    colonia: '',
    medico: '',
    enfermedad_svs: '',
    diagnostico_consignado: '',
    observaciones: '',
    estado_notificacion: 'PENDIENTE',
  });
  const [savingNew, setSavingNew] = useState(false);

  const fetchCasos = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (selectedSE && selectedSE !== 'Todas') qs.set('se', selectedSE);
      if (filtroEstado && filtroEstado !== 'Todos') qs.set('estado', filtroEstado);

      const res = await fetch(`/api/notificacion-svs?${qs.toString()}`);
      const json = await res.json();
      if (json.success) {
        setCasos(json.data || []);
        if (json.stats) setStats(json.stats);
        if (Array.isArray(json.semanas)) setSemanas(json.semanas);
      }
    } catch (err) {
      console.error('Error cargando notificaciones SVS:', err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedSE, filtroEstado]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchCasos();
    }, 150);
    return () => clearTimeout(t);
  }, [fetchCasos]);

  const handleToggleNotificado = async (caso: CasoNotificacionSVS) => {
    const nextEstado = caso.estado_notificacion === 'NOTIFICADO' ? 'PENDIENTE' : 'NOTIFICADO';
    try {
      const res = await fetch('/api/notificacion-svs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: caso.id, estado_notificacion: nextEstado }),
      });
      const json = await res.json();
      if (json.success) {
        fetchCasos();
      } else {
        showAlert(json.message || 'No se pudo actualizar el estado');
      }
    } catch {
      showAlert('Error de conexión al actualizar estado');
    }
  };

  const handleSyncFromIngresos = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/notificacion-svs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync' }),
      });
      const json = await res.json();
      if (json.success) {
        showAlert(json.message || 'Sincronización completada');
        fetchCasos();
      } else {
        showAlert(json.message || 'Error al sincronizar');
      }
    } catch {
      showAlert('Error de conexión durante la sincronización');
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCaso) return;
    setSavingEdit(true);
    try {
      const res = await fetch('/api/notificacion-svs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingCaso.id,
          estado_notificacion: editingCaso.estado_notificacion,
          fecha_inicio_sintomas: editingCaso.fecha_inicio_sintomas,
          telefono: editingCaso.telefono,
          colonia: editingCaso.colonia,
          direccion: editingCaso.direccion,
          enfermedad_svs: editingCaso.enfermedad_svs,
          observaciones: editingCaso.observaciones,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setEditingCaso(null);
        fetchCasos();
      } else {
        showAlert(json.message || 'No se pudo guardar');
      }
    } catch {
      showAlert('Error de conexión al guardar');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCreateNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.enfermedad_svs.trim() && !newForm.diagnostico_consignado.trim()) {
      showAlert('Debe indicar la enfermedad vigilada.');
      return;
    }
    setSavingNew(true);
    try {
      const res = await fetch('/api/notificacion-svs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newForm),
      });
      const json = await res.json();
      if (json.success) {
        setShowNewModal(false);
        setNewForm({
          fecha_consulta: new Date().toISOString().slice(0, 10),
          fecha_inicio_sintomas: new Date().toISOString().slice(0, 10),
          se: '',
          no_documento: '',
          nombres: '',
          apellidos: '',
          edad: '',
          tipo_edad: 'A',
          sexo: 'M',
          telefono: '',
          colonia: '',
          medico: '',
          enfermedad_svs: '',
          diagnostico_consignado: '',
          observaciones: '',
          estado_notificacion: 'PENDIENTE',
        });
        fetchCasos();
      } else {
        showAlert(json.message || 'Error guardando ficha');
      }
    } catch {
      showAlert('Error de conexión al guardar ficha');
    } finally {
      setSavingNew(false);
    }
  };

  const handleDeleteCaso = async (caso: CasoNotificacionSVS) => {
    const ok = await showConfirm(`¿Eliminar la notificación ${caso.folio} (${caso.paciente}) de notificaciones_svs?`);
    if (!ok) return;
    try {
      const res = await fetch(`/api/notificacion-svs?id=${caso.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        fetchCasos();
      } else {
        showAlert(json.message || 'No se pudo eliminar');
      }
    } catch {
      showAlert('Error de conexión al eliminar');
    }
  };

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
            Tabla MySQL <code className="font-mono text-rose-400">notificaciones_svs</code> sincronizada automáticamente desde Ingresos AT-1 (Alertas, Diarreas, Dengue, etc.)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSyncFromIngresos}
            disabled={syncing}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-all disabled:opacity-60"
            title="Escanear registros_globales y sincronizar enfermedades de notificación obligatoria"
          >
            <Database size={14} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Sincronizando...' : 'Sincronizar Ingresos'}
          </button>

          <button
            onClick={() => setShowNewModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-500/20 transition-all"
          >
            <Plus size={15} />
            Nueva Ficha SVS
          </button>
        </div>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          className="p-3.5 rounded-xl border flex items-center justify-between shadow-xs"
        >
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Casos</div>
            <div className="text-xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{stats.total}</div>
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
            <div className="text-xl font-extrabold text-emerald-400">{stats.notificados}</div>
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
            <div className="text-xl font-extrabold text-amber-400">{stats.pendientes}</div>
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
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Descartados</div>
            <div className="text-xl font-extrabold text-slate-400">{stats.descartados}</div>
          </div>
          <div className="p-2 rounded-lg bg-slate-500/10 text-slate-400">
            <XCircle size={18} />
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="p-3 rounded-xl border flex flex-wrap items-center gap-2.5 shadow-xs"
      >
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar paciente, DNI, enfermedad, colonia o médico..."
            style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={selectedSE}
          onChange={(e) => setSelectedSE(e.target.value)}
          style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          className="px-3 py-1.5 rounded-lg border text-xs outline-none"
        >
          <option value="Todas">Semana Epidemiológica (Todas)</option>
          {semanas.map((s) => (
            <option key={s} value={String(s)}>
              SE {s}
            </option>
          ))}
        </select>

        <select
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
          style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          className="px-3 py-1.5 rounded-lg border text-xs outline-none"
        >
          <option value="Todos">Todos los Estados</option>
          <option value="Pendientes">Pendientes</option>
          <option value="Notificados">Notificados</option>
          <option value="Descartados">Descartados</option>
        </select>

        <button
          onClick={fetchCasos}
          style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
          className="p-1.5 rounded-lg border hover:bg-slate-500/10 transition-colors"
          title="Recargar tabla"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Tabla */}
      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="rounded-xl border overflow-hidden shadow-xs"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr
                style={{ backgroundColor: 'var(--bg-surface-elevated)', borderColor: 'var(--border-color)' }}
                className="border-b text-[10.5px] font-bold uppercase tracking-wider text-slate-400"
              >
                <th className="px-3.5 py-2.5">Folio SVS</th>
                <th className="px-3.5 py-2.5">Fecha / SE</th>
                <th className="px-3.5 py-2.5">Paciente</th>
                <th className="px-3.5 py-2.5">Edad / Sexo</th>
                <th className="px-3.5 py-2.5">Enfermedad Vigilada</th>
                <th className="px-3.5 py-2.5">Colonia / Médico</th>
                <th className="px-3.5 py-2.5">Teléfono</th>
                <th className="px-3.5 py-2.5">Estado SNVS</th>
                <th className="px-3.5 py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    Cargando notificaciones desde MySQL...
                  </td>
                </tr>
              ) : casos.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    No hay notificaciones SVS registradas con los filtros seleccionados. Ingresa pacientes con diagnósticos de alerta en Ingresos AT-1 o pulsa <strong>Sincronizar Ingresos</strong>.
                  </td>
                </tr>
              ) : (
                casos.map((c) => {
                  const isNotif = c.estado_notificacion === 'NOTIFICADO';
                  const isDesc = c.estado_notificacion === 'DESCARTADO';
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-blue-500/5 transition-colors"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <td className="px-3.5 py-2.5 font-mono font-bold text-slate-200 whitespace-nowrap">
                        {c.folio}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span className="font-mono text-slate-300">{c.fecha_consulta || '-'}</span>{' '}
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 font-bold text-[10px]">
                          SE{c.se}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                          {c.paciente}
                        </div>
                        <div className="text-[10.5px] font-mono text-slate-400">
                          {c.no_documento || c.expediente || 'Sin DNI'}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap font-mono">
                        <span>{c.edad}{c.tipo_edad ? c.tipo_edad.toLowerCase() : 'a'}</span>{' '}
                        <span className={c.sexo === 'M' || c.sexo === 'F' ? 'text-pink-400 font-bold' : 'text-blue-400 font-bold'}>
                          {c.sexo || '-'}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="font-bold text-rose-400">{c.enfermedad_svs}</div>
                        {c.diagnostico_consignado && c.diagnostico_consignado !== c.enfermedad_svs && (
                          <div className="text-[10px] text-slate-400">{c.diagnostico_consignado}</div>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="text-slate-300">{c.colonia || '-'}</div>
                        <div className="text-[10px] text-slate-400">{c.medico || ''}</div>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-slate-300 whitespace-nowrap">
                        {c.telefono ? (
                          <span className="inline-flex items-center gap-1">
                            <Phone size={11} className="text-slate-400" />
                            {c.telefono}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleNotificado(c)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-all cursor-pointer ${
                            isNotif
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                              : isDesc
                              ? 'bg-slate-500/15 text-slate-400 border-slate-500/30'
                              : 'bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/25'
                          }`}
                          title="Clic para alternar Pendiente / Notificado"
                        >
                          {isNotif ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                          {isNotif ? 'Notificado a Región' : isDesc ? 'Descartado' : 'Pendiente Notificar'}
                        </button>
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setEditingCaso({ ...c })}
                            className="px-2 py-1 rounded-md text-[11px] font-bold text-blue-400 hover:bg-blue-500/10"
                          >
                            Ficha
                          </button>
                          <button
                            onClick={() => handleDeleteCaso(c)}
                            className="p-1 rounded-md text-rose-400 hover:bg-rose-500/10"
                            title="Eliminar ficha"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Ver / Editar Ficha SVS */}
      {editingCaso && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
              <div>
                <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  Ficha Epidemiológica — {editingCaso.folio}
                </h2>
                <p className="text-[11px] text-slate-400">{editingCaso.paciente} ({editingCaso.no_documento || 'Sin DNI'})</p>
              </div>
              <button onClick={() => setEditingCaso(null)} className="p-1 text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Enfermedad Vigilada</label>
                  <input
                    type="text"
                    value={editingCaso.enfermedad_svs}
                    onChange={(e) => setEditingCaso({ ...editingCaso, enfermedad_svs: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Estado Notificación</label>
                  <select
                    value={editingCaso.estado_notificacion}
                    onChange={(e) => setEditingCaso({ ...editingCaso, estado_notificacion: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  >
                    <option value="PENDIENTE">PENDIENTE</option>
                    <option value="NOTIFICADO">NOTIFICADO</option>
                    <option value="DESCARTADO">DESCARTADO</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Fecha Inicio Síntomas</label>
                  <input
                    type="date"
                    value={editingCaso.fecha_inicio_sintomas?.slice(0, 10) || ''}
                    onChange={(e) => setEditingCaso({ ...editingCaso, fecha_inicio_sintomas: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={editingCaso.telefono}
                    onChange={(e) => setEditingCaso({ ...editingCaso, telefono: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Colonia / Dirección</label>
                  <input
                    type="text"
                    value={editingCaso.colonia}
                    onChange={(e) => setEditingCaso({ ...editingCaso, colonia: e.target.value, direccion: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Observaciones / Seguimiento</label>
                  <textarea
                    rows={3}
                    value={editingCaso.observaciones}
                    onChange={(e) => setEditingCaso({ ...editingCaso, observaciones: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCaso(null)}
                  className="px-3.5 py-1.5 rounded-lg border text-slate-300"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold"
                >
                  {savingEdit ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nueva Ficha SVS */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
              <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Nueva Ficha de Notificación SVS
              </h2>
              <button onClick={() => setShowNewModal(false)} className="p-1 text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateNew} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Fecha Consulta</label>
                  <input
                    type="date"
                    value={newForm.fecha_consulta}
                    onChange={(e) => setNewForm({ ...newForm, fecha_consulta: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Semana Epi (SE)</label>
                  <input
                    type="number"
                    value={newForm.se}
                    onChange={(e) => setNewForm({ ...newForm, se: e.target.value })}
                    placeholder="Ej. 49"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">DNI / Identidad</label>
                  <input
                    type="text"
                    value={newForm.no_documento}
                    onChange={(e) => setNewForm({ ...newForm, no_documento: e.target.value })}
                    placeholder="0801-XXXX-XXXXX"
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={newForm.telefono}
                    onChange={(e) => setNewForm({ ...newForm, telefono: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Nombres</label>
                  <input
                    type="text"
                    value={newForm.nombres}
                    onChange={(e) => setNewForm({ ...newForm, nombres: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Apellidos</label>
                  <input
                    type="text"
                    value={newForm.apellidos}
                    onChange={(e) => setNewForm({ ...newForm, apellidos: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Edad / Sexo</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={newForm.edad}
                      onChange={(e) => setNewForm({ ...newForm, edad: e.target.value })}
                      placeholder="Edad"
                      style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                      className="w-20 px-2 py-1.5 rounded-lg border outline-none"
                    />
                    <select
                      value={newForm.sexo}
                      onChange={(e) => setNewForm({ ...newForm, sexo: e.target.value })}
                      style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                      className="flex-1 px-2 py-1.5 rounded-lg border outline-none"
                    >
                      <option value="H">H (Hombre)</option>
                      <option value="M">M (Mujer)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Colonia</label>
                  <input
                    type="text"
                    value={newForm.colonia}
                    onChange={(e) => setNewForm({ ...newForm, colonia: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Enfermedad Vigilada (SNVS) *</label>
                  <input
                    type="text"
                    required
                    value={newForm.enfermedad_svs}
                    onChange={(e) => setNewForm({ ...newForm, enfermedad_svs: e.target.value, diagnostico_consignado: e.target.value })}
                    placeholder="Ej. DIARREA SIN SANGRE, DENGUE CON SIGNOS DE ALARMA, SARAMPION..."
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Observaciones</label>
                  <textarea
                    rows={2}
                    value={newForm.observaciones}
                    onChange={(e) => setNewForm({ ...newForm, observaciones: e.target.value })}
                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-3.5 py-1.5 rounded-lg border text-slate-300"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingNew}
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold"
                >
                  {savingNew ? 'Guardando...' : 'Registrar Ficha'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
