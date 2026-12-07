'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Stethoscope, Search, Plus, Pencil, Trash2, X, Check, RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';

interface MedicoRow {
  id: number;
  COD_MED: string;
  NOM_MED: string;
  JORNADA: string | null;
  NOMINA: string | null;
  ESPECIALIDAD: string | null;
  MODALIDAD: string | null;
  FECHA_INGRESO: string | null;
  CORREO: string | null;
  TELEFONO: string | null;
  HORAS_CONTRATADAS: number | string | null;
  CONSULTAS: string | null;
  consultas_por_hora: number | string | null;
  consultas_dia: number | string | null;
  estado: string;
  observaciones: string | null;
}

const emptyForm: Omit<MedicoRow, 'id'> = {
  COD_MED: '',
  NOM_MED: '',
  JORNADA: '',
  NOMINA: '',
  ESPECIALIDAD: '',
  MODALIDAD: '',
  FECHA_INGRESO: '',
  CORREO: '',
  TELEFONO: '',
  HORAS_CONTRATADAS: '',
  CONSULTAS: '',
  consultas_por_hora: '',
  consultas_dia: '',
  estado: 'activo',
  observaciones: '',
};

export default function MedicosPage() {
  const [medicos, setMedicos] = useState<MedicoRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState<'todos' | 'activo' | 'inactivo'>('todos');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Omit<MedicoRow, 'id'>>(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadMedicos = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/medicos', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setMedicos(data.medicos || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedicos();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicos.filter((m) => {
      if (estadoFilter !== 'todos' && (m.estado || 'activo').toLowerCase() !== estadoFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (m.COD_MED || '').toLowerCase().includes(q) ||
        (m.NOM_MED || '').toLowerCase().includes(q) ||
        (m.ESPECIALIDAD || '').toLowerCase().includes(q) ||
        (m.JORNADA || '').toLowerCase().includes(q) ||
        (m.MODALIDAD || '').toLowerCase().includes(q)
      );
    });
  }, [medicos, search, estadoFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (m: MedicoRow) => {
    setEditingId(m.id);
    setForm({
      COD_MED: m.COD_MED || '',
      NOM_MED: m.NOM_MED || '',
      JORNADA: m.JORNADA || '',
      NOMINA: m.NOMINA || '',
      ESPECIALIDAD: m.ESPECIALIDAD || '',
      MODALIDAD: m.MODALIDAD || '',
      FECHA_INGRESO: m.FECHA_INGRESO || '',
      CORREO: m.CORREO || '',
      TELEFONO: m.TELEFONO || '',
      HORAS_CONTRATADAS: m.HORAS_CONTRATADAS ?? '',
      CONSULTAS: m.CONSULTAS || '',
      consultas_por_hora: m.consultas_por_hora ?? '',
      consultas_dia: m.consultas_dia ?? '',
      estado: m.estado || 'activo',
      observaciones: m.observaciones || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.COD_MED.trim() || !form.NOM_MED.trim()) {
      Swal.fire({ icon: 'warning', title: 'Campos requeridos', text: 'Código y Nombre del Médico son obligatorios.' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/medicos', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, ...form } : form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Error al guardar médico');
      }
      setModalOpen(false);
      await loadMedicos();
      Swal.fire({
        icon: 'success',
        title: editingId ? 'Médico actualizado' : 'Médico registrado',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: MedicoRow) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: '¿Eliminar médico?',
      text: `Se eliminará a "${m.NOM_MED}" (${m.COD_MED}) del catálogo.`,
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await fetch(`/api/medicos?id=${m.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'No se pudo eliminar');
      await loadMedicos();
      Swal.fire({ icon: 'success', title: 'Médico eliminado', timer: 1300, showConfirmButton: false });
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message });
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div
        className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl border"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
      >
        <div>
          <h1 className="text-xl font-extrabold tracking-tight flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Stethoscope className="text-teal-500" size={22} />
            Catálogo de Médicos
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Total registrados: <strong className="text-blue-600 dark:text-blue-400">{medicos.length}</strong> • En vista: <strong>{filtered.length}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar código, nombre, especialidad..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border w-64"
              style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs rounded-lg border"
            style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          >
            <option value="todos">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </select>

          <button
            onClick={loadMedicos}
            className="p-1.5 rounded-lg border hover:opacity-80"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
            title="Recargar"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
          >
            <Plus size={15} />
            Nuevo Médico
          </button>
        </div>
      </div>

      {/* Table */}
      <div
        className="rounded-xl border overflow-hidden shadow-sm"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
      >
        <div className="overflow-x-auto max-h-[calc(100vh-230px)]">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 border-b" style={{ borderColor: 'var(--border-color)' }}>
              <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <th className="px-3 py-2.5 w-10 text-center">#</th>
                <th className="px-3 py-2.5 w-24">Código</th>
                <th className="px-3 py-2.5">Nombre del Médico</th>
                <th className="px-3 py-2.5">Especialidad / Prof.</th>
                <th className="px-3 py-2.5">Jornada</th>
                <th className="px-3 py-2.5">Modalidad</th>
                <th className="px-3 py-2.5 text-center">Hrs</th>
                <th className="px-3 py-2.5 text-center">Cons/Día</th>
                <th className="px-3 py-2.5">Teléfono</th>
                <th className="px-3 py-2.5 text-center">Estado</th>
                <th className="px-3 py-2.5 text-center w-24">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {loading ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-slate-400">
                    Cargando catálogo de médicos...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-slate-400">
                    No se encontraron médicos con los filtros actuales.
                  </td>
                </tr>
              ) : (
                filtered.map((m, idx) => {
                  const isActivo = (m.estado || 'activo').toLowerCase() === 'activo';
                  return (
                    <tr key={m.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-3 py-2 text-center text-slate-400 font-mono">{idx + 1}</td>
                      <td className="px-3 py-2 font-mono font-bold text-blue-600 dark:text-blue-400">{m.COD_MED}</td>
                      <td className="px-3 py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>{m.NOM_MED}</td>
                      <td className="px-3 py-2" style={{ color: 'var(--text-secondary)' }}>{m.ESPECIALIDAD || '-'}</td>
                      <td className="px-3 py-2" style={{ color: 'var(--text-secondary)' }}>{m.JORNADA || '-'}</td>
                      <td className="px-3 py-2" style={{ color: 'var(--text-secondary)' }}>{m.MODALIDAD || '-'}</td>
                      <td className="px-3 py-2 text-center font-mono">{m.HORAS_CONTRATADAS ?? '-'}</td>
                      <td className="px-3 py-2 text-center font-mono">{m.consultas_dia ?? '-'}</td>
                      <td className="px-3 py-2 font-mono">{m.TELEFONO || '-'}</td>
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isActivo
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                          }`}
                        >
                          {m.estado || 'activo'}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openEdit(m)}
                            className="p-1.5 rounded border border-amber-300 text-amber-600 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-900/30"
                            title="Editar médico"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => handleDelete(m)}
                            className="p-1.5 rounded border border-rose-300 text-rose-600 hover:bg-rose-50 dark:border-rose-700 dark:text-rose-400 dark:hover:bg-rose-900/30"
                            title="Eliminar médico"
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

      {/* Modal Create / Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-[2600] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
          <form
            onSubmit={handleSave}
            className="w-full max-w-2xl rounded-xl border shadow-2xl overflow-hidden"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-blue-600 text-white">
              <h2 className="text-sm font-bold">{editingId ? 'Editar Médico' : 'Registrar Nuevo Médico'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 hover:bg-white/10 rounded">
                <X size={16} />
              </button>
            </div>

            <div className="p-4 grid grid-cols-12 gap-3 text-xs">
              <div className="col-span-3">
                <label className="block font-bold mb-1">Código *</label>
                <input
                  type="text"
                  required
                  value={form.COD_MED}
                  onChange={(e) => setForm({ ...form, COD_MED: e.target.value.toUpperCase() })}
                  className="w-full px-2.5 py-1.5 rounded border font-mono uppercase"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>
              <div className="col-span-9">
                <label className="block font-bold mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  required
                  value={form.NOM_MED}
                  onChange={(e) => setForm({ ...form, NOM_MED: e.target.value.toUpperCase() })}
                  className="w-full px-2.5 py-1.5 rounded border uppercase"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="col-span-6">
                <label className="block font-bold mb-1">Especialidad / Profesión</label>
                <input
                  type="text"
                  value={form.ESPECIALIDAD || ''}
                  onChange={(e) => setForm({ ...form, ESPECIALIDAD: e.target.value.toUpperCase() })}
                  className="w-full px-2.5 py-1.5 rounded border uppercase"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>
              <div className="col-span-3">
                <label className="block font-bold mb-1">Jornada</label>
                <input
                  type="text"
                  value={form.JORNADA || ''}
                  onChange={(e) => setForm({ ...form, JORNADA: e.target.value.toUpperCase() })}
                  placeholder="MATUTINA / VESPERTINA"
                  className="w-full px-2.5 py-1.5 rounded border uppercase"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>
              <div className="col-span-3">
                <label className="block font-bold mb-1">Estado</label>
                <select
                  value={form.estado}
                  onChange={(e) => setForm({ ...form, estado: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>

              <div className="col-span-4">
                <label className="block font-bold mb-1">Nómina</label>
                <input
                  type="text"
                  value={form.NOMINA || ''}
                  onChange={(e) => setForm({ ...form, NOMINA: e.target.value.toUpperCase() })}
                  className="w-full px-2.5 py-1.5 rounded border uppercase"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>
              <div className="col-span-4">
                <label className="block font-bold mb-1">Modalidad</label>
                <input
                  type="text"
                  value={form.MODALIDAD || ''}
                  onChange={(e) => setForm({ ...form, MODALIDAD: e.target.value.toUpperCase() })}
                  className="w-full px-2.5 py-1.5 rounded border uppercase"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>
              <div className="col-span-4">
                <label className="block font-bold mb-1">Teléfono</label>
                <input
                  type="text"
                  value={form.TELEFONO || ''}
                  onChange={(e) => setForm({ ...form, TELEFONO: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border font-mono"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="col-span-4">
                <label className="block font-bold mb-1">Horas Contratadas</label>
                <input
                  type="number"
                  step="0.5"
                  value={form.HORAS_CONTRATADAS ?? ''}
                  onChange={(e) => setForm({ ...form, HORAS_CONTRATADAS: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border font-mono"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>
              <div className="col-span-4">
                <label className="block font-bold mb-1">Consultas / Hora</label>
                <input
                  type="number"
                  step="0.5"
                  value={form.consultas_por_hora ?? ''}
                  onChange={(e) => setForm({ ...form, consultas_por_hora: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border font-mono"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>
              <div className="col-span-4">
                <label className="block font-bold mb-1">Consultas / Día</label>
                <input
                  type="number"
                  value={form.consultas_dia ?? ''}
                  onChange={(e) => setForm({ ...form, consultas_dia: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border font-mono"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="col-span-6">
                <label className="block font-bold mb-1">Correo</label>
                <input
                  type="email"
                  value={form.CORREO || ''}
                  onChange={(e) => setForm({ ...form, CORREO: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>
              <div className="col-span-6">
                <label className="block font-bold mb-1">Fecha de Ingreso</label>
                <input
                  type="date"
                  value={form.FECHA_INGRESO || ''}
                  onChange={(e) => setForm({ ...form, FECHA_INGRESO: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border font-mono"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="col-span-12">
                <label className="block font-bold mb-1">Observaciones</label>
                <textarea
                  rows={2}
                  value={form.observaciones || ''}
                  onChange={(e) => setForm({ ...form, observaciones: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-4 py-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs border"
                style={{ borderColor: 'var(--border-color)' }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
              >
                <Check size={14} />
                {saving ? 'Guardando...' : editingId ? 'Guardar Cambios' : 'Registrar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
