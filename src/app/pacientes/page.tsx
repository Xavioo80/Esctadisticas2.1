'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { usePersistedState } from '@/hooks/usePersistedFilters';
import {
  Users,
  Search,
  Plus,
  RefreshCw,
  X,
  Save,
  Pencil,
  Trash2,
} from 'lucide-react';
import Swal from 'sweetalert2';

interface Paciente {
  id: number;
  expediente: string;
  nombre_completo: string;
  dni: string;
  edad: number;
  sexo: string;
  colonia: string;
  telefono: string;
  fecha_nacimiento: string;
  created_at: string;
}

export default function PacientesPage() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = usePersistedState('cis_filter_pacientes_search', '');
  const [filterSexo, setFilterSexo] = usePersistedState('cis_filter_pacientes_sexo', 'Todos');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = {
    nombre_completo: '',
    dni: '',
    expediente: '',
    edad: '',
    sexo: 'M',
    colonia: '',
    telefono: '',
    fecha_nacimiento: '',
  };

  const [form, setForm] = useState(emptyForm);

  const normalizeDateForInput = (val?: string | null) => {
    if (!val) return '';
    const trimmed = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
    const m = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const handleOpenEdit = (paciente: Paciente) => {
    setEditingId(paciente.id);
    setForm({
      nombre_completo: paciente.nombre_completo || '',
      dni: paciente.dni || '',
      expediente: paciente.expediente || '',
      edad: paciente.edad ? String(paciente.edad) : '',
      sexo: paciente.sexo || 'M',
      colonia: paciente.colonia || '',
      telefono: paciente.telefono || '',
      fecha_nacimiento: normalizeDateForInput(paciente.fecha_nacimiento),
    });
    setShowModal(true);
  };

  const fetchPacientes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        sexo: filterSexo,
        limit: '90',
      });
      const res = await fetch(`/api/pacientes?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setPacientes(json.data || []);
        setTotalCount(json.total || (json.data ? json.data.length : 0));
      }
    } catch (error) {
      console.error('Error cargando pacientes:', error);
    } finally {
      setLoading(false);
    }
  }, [search, filterSexo]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPacientes();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchPacientes]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre_completo.trim()) {
      Swal.fire({ icon: 'warning', title: 'Nombre requerido', text: 'Ingresa el nombre completo del paciente.' });
      return;
    }
    setSaving(true);
    try {
      const isEditing = editingId !== null;
      const res = await fetch('/api/pacientes', {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isEditing ? { ...form, id: editingId } : form),
      });
      const json = await res.json();
      if (json.success) {
        Swal.fire({
          icon: 'success',
          title: isEditing ? 'Paciente Actualizado' : 'Paciente Registrado',
          text: isEditing
            ? 'Los datos del paciente se actualizaron correctamente.'
            : 'El expediente se guardó en la base de datos.',
          timer: 1500,
          showConfirmButton: false,
        });
        setShowModal(false);
        setEditingId(null);
        setForm(emptyForm);
        fetchPacientes();
      } else {
        Swal.fire({ icon: 'error', title: 'Error', text: json.error || 'No se pudo guardar el paciente.' });
      }
    } catch {
      Swal.fire({ icon: 'error', title: 'Error de red', text: 'No se pudo conectar con el servidor.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePaciente = async (paciente: Paciente) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: '¿Eliminar paciente?',
      text: `Se eliminará permanentemente a ${paciente.nombre_completo || 'SIN NOMBRE'} (${paciente.dni || 'Sin DNI'}) de Pacientes BD.`,
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await fetch(`/api/pacientes?id=${paciente.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        Swal.fire({ icon: 'success', title: 'Eliminado', text: 'El paciente fue eliminado.', timer: 1300, showConfirmButton: false });
        fetchPacientes();
      } else {
        Swal.fire({ icon: 'error', title: 'Error', text: json.error || 'No se pudo eliminar.' });
      }
    } catch {
      Swal.fire({ icon: 'error', title: 'Error de red', text: 'No se pudo conectar con el servidor.' });
    }
  };

  return (
    <div className="h-full flex-1 min-h-0 overflow-hidden flex flex-col p-2 sm:p-3 space-y-2.5 bg-[var(--bg-primary)]">
      {/* Header + Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-surface)] px-4 py-3 rounded-xl border border-[var(--border-color)] shadow-xs flex-shrink-0">
        <div>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight flex items-center gap-2 text-slate-900 dark:text-white">
            <Users size={19} className="text-blue-500" />
            Directorio General de Pacientes
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400">
              {totalCount.toLocaleString()} en BD
            </span>
          </h1>
          <p className="text-[11px] mt-0.5 text-slate-500 dark:text-slate-400">
            Padrón unificado de expedientes médicos, identidades (DNI) y datos demográficos en tiempo real
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-60 sm:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar nombre, DNI, exp. o colonia..."
              className="w-full h-8 text-xs pl-8 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <select
            value={filterSexo}
            onChange={(e) => setFilterSexo(e.target.value)}
            className="h-8 text-xs px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 outline-none cursor-pointer font-medium"
          >
            <option value="Todos">Todos los sexos</option>
            <option value="M">Mujer / Femenino (M)</option>
            <option value="H">Hombre / Masculino (H)</option>
            <option value="F">Femenino (F)</option>
          </select>

          <button
            type="button"
            onClick={fetchPacientes}
            className="h-8 w-8 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
            title="Actualizar lista"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin text-blue-500' : ''} />
          </button>

          <button
            type="button"
            onClick={async () => {
              const r = await fetch('/api/pacientes/resync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'recalcular_edades' }),
              });
              const j = await r.json();
              Swal.fire({ icon: j.success ? 'success' : 'error', title: 'Recalcular Edades', text: j.message || 'Listo' });
              if (j.success) fetchPacientes();
            }}
            className="h-8 flex items-center gap-1 px-2.5 rounded-lg text-xs font-bold border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-all cursor-pointer"
            title="Recalcular edades desde fecha de nacimiento"
          >
            Recalcular Edades
          </button>

          <button
            type="button"
            onClick={async () => {
              const { value: dni } = await Swal.fire({
                title: 'Consultar y Sincronizar desde SNVS / SESAL',
                input: 'text',
                inputPlaceholder: 'Ej. 0801-1990-12345',
                showCancelButton: true,
                confirmButtonText: 'Consultar SESAL',
                cancelButtonText: 'Cancelar',
              });
              if (!dni) return;
              Swal.fire({ title: 'Consultando SNVS / SESAL...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
              const r = await fetch('/api/pacientes/resync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'resync', dni }),
              });
              const j = await r.json();
              Swal.fire({ icon: j.success ? 'success' : 'warning', title: j.success ? 'Sincronizado' : 'Aviso', text: j.message });
              if (j.success) fetchPacientes();
            }}
            className="h-8 flex items-center gap-1 px-2.5 rounded-lg text-xs font-bold border border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition-all cursor-pointer"
            title="Buscar DNI en portal SNVS / SESAL y guardar en BD"
          >
            Buscar en SNVS
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="h-8 flex items-center gap-1.5 px-3 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-all cursor-pointer"
          >
            <Plus size={15} />
            Registrar Paciente
          </button>
        </div>
      </div>

      {/* Tabla de Pacientes */}
      <div className="relative flex-1 min-h-0 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl overflow-hidden shadow-sm flex flex-col table-responsive-container">
        <div className="overflow-auto flex-1 custom-scrollbar">
          <table className="w-full text-left text-xs border-collapse table-crosshair table-custom-font bg-white dark:bg-slate-900">
            <thead className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 font-bold uppercase text-[10px] tracking-wider sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800 select-none">
              <tr>
                <th className="py-2.5 px-3 text-center w-12 border-r border-slate-200 dark:border-slate-800">#</th>
                <th className="py-2.5 px-3 whitespace-nowrap border-r border-slate-200 dark:border-slate-800">Expediente</th>
                <th className="py-2.5 px-3 whitespace-nowrap border-r border-slate-200 dark:border-slate-800">Nombre Completo</th>
                <th className="py-2.5 px-3 whitespace-nowrap border-r border-slate-200 dark:border-slate-800">Identidad (DNI)</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap border-r border-slate-200 dark:border-slate-800">Sexo</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap border-r border-slate-200 dark:border-slate-800">Edad</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap border-r border-slate-200 dark:border-slate-800">F. Nacimiento</th>
                <th className="py-2.5 px-3 whitespace-nowrap border-r border-slate-200 dark:border-slate-800">Colonia / Domicilio</th>
                <th className="py-2.5 px-3 whitespace-nowrap border-r border-slate-200 dark:border-slate-800">Teléfono</th>
                <th className="py-2.5 px-3 text-center whitespace-nowrap border-r border-slate-200 dark:border-slate-800">Estado</th>
                <th className="sticky-col-actions py-2.5 px-2.5 text-center whitespace-nowrap sticky right-0 z-30 bg-slate-100 dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading && pacientes.length === 0 ? (
                Array.from({ length: 10 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td colSpan={11} className="py-3 px-4">
                      <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : pacientes.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    No se encontraron pacientes que coincidan con tu búsqueda.
                  </td>
                </tr>
              ) : (
                pacientes.map((paciente, idx) => {
                  const isFemale = paciente.sexo === 'M' || paciente.sexo === 'F';
                  return (
                    <tr
                      key={paciente.id}
                      className="hover:bg-blue-50/60 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-400 dark:text-slate-500 border-r border-slate-100 dark:border-slate-800/80">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 font-mono font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap border-r border-slate-100 dark:border-slate-800/80">
                        {paciente.expediente || 'S/E'}
                      </td>
                      <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap border-r border-slate-100 dark:border-slate-800/80">
                        {paciente.nombre_completo || 'SIN NOMBRE'}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700 dark:text-slate-200 whitespace-nowrap border-r border-slate-100 dark:border-slate-800/80">
                        {paciente.dni || '-'}
                      </td>
                      <td className="py-2 px-3 text-center whitespace-nowrap border-r border-slate-100 dark:border-slate-800/80">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-5 rounded font-bold text-[10px] ${
                            isFemale
                              ? 'bg-pink-500/15 text-pink-600 dark:text-pink-400'
                              : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {paciente.sexo || '-'}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap border-r border-slate-100 dark:border-slate-800/80">
                        {paciente.edad ? `${paciente.edad} años` : '-'}
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap border-r border-slate-100 dark:border-slate-800/80">
                        {paciente.fecha_nacimiento || '-'}
                      </td>
                      <td className="py-2 px-3 text-slate-700 dark:text-slate-200 whitespace-nowrap max-w-[220px] truncate border-r border-slate-100 dark:border-slate-800/80" title={paciente.colonia || ''}>
                        {paciente.colonia || '-'}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap border-r border-slate-100 dark:border-slate-800/80">
                        {paciente.telefono || '-'}
                      </td>
                      <td className="py-2 px-3 text-center whitespace-nowrap border-r border-slate-100 dark:border-slate-800/80">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          Activo
                        </span>
                      </td>
                      <td className="sticky-col-actions px-2 text-center whitespace-nowrap sticky right-0 z-10 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(paciente)}
                            className="btn-crud-edit p-1.5 rounded inline-flex items-center justify-center transition-colors cursor-pointer leading-none shadow-xs"
                            title="Editar Paciente"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePaciente(paciente)}
                            className="p-1.5 rounded inline-flex items-center justify-center bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500/25 transition-colors cursor-pointer leading-none shadow-xs"
                            title="Eliminar Paciente"
                          >
                            <Trash2 size={12} />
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

        {/* Footer */}
        <div className="px-4 py-2 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 flex-shrink-0">
          <span>
            Mostrando <strong>{pacientes.length}</strong> de <strong>{totalCount.toLocaleString()}</strong> pacientes en BD
          </span>
        </div>
      </div>

      {/* Modal Registrar Paciente */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-modal-enter">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <Users size={19} className="text-blue-600" />
                {editingId !== null ? 'Editar Paciente' : 'Registrar Nuevo Paciente'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nombre Completo del Paciente *
                </label>
                <input
                  type="text"
                  required
                  value={form.nombre_completo}
                  onChange={(e) => setForm({ ...form, nombre_completo: e.target.value })}
                  placeholder="EJ. MARIA FERNANDA LOPEZ"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white uppercase"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Identidad (DNI)
                  </label>
                  <input
                    type="text"
                    value={form.dni}
                    onChange={(e) => setForm({ ...form, dni: e.target.value })}
                    placeholder="0801-1990-12345"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    N° Expediente
                  </label>
                  <input
                    type="text"
                    value={form.expediente}
                    onChange={(e) => setForm({ ...form, expediente: e.target.value })}
                    placeholder="EXP-001"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Edad (Años)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={form.edad}
                    onChange={(e) => setForm({ ...form, edad: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Sexo
                  </label>
                  <select
                    value={form.sexo}
                    onChange={(e) => setForm({ ...form, sexo: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                  >
                    <option value="M">M (Mujer)</option>
                    <option value="F">F (Femenino)</option>
                    <option value="H">H (Hombre)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Fecha Nacimiento
                  </label>
                  <input
                    type="date"
                    value={form.fecha_nacimiento}
                    onChange={(e) => setForm({ ...form, fecha_nacimiento: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Colonia / Domicilio
                  </label>
                  <input
                    type="text"
                    value={form.colonia}
                    onChange={(e) => setForm({ ...form, colonia: e.target.value })}
                    placeholder="COL. KENNEDY"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Teléfono
                  </label>
                  <input
                    type="text"
                    value={form.telefono}
                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                    placeholder="9999-9999"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Save size={14} />
                  {saving ? 'Guardando...' : editingId !== null ? 'Guardar Cambios' : 'Guardar Paciente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
