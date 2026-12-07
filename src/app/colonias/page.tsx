'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Search, Plus, Pencil, Trash2, X, Check, RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';

interface ColoniaRow {
  id: number;
  COD_COL: string | null;
  COLONIA: string;
}

export default function ColoniasPage() {
  const [colonias, setColonias] = useState<ColoniaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [codCol, setCodCol] = useState('');
  const [colonia, setColonia] = useState('');
  const [saving, setSaving] = useState(false);

  const loadColonias = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/colonias', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setColonias(data.colonias || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadColonias();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return colonias;
    return colonias.filter(
      (c) =>
        (c.COD_COL || '').toLowerCase().includes(q) ||
        (c.COLONIA || '').toLowerCase().includes(q)
    );
  }, [colonias, search]);

  const openCreate = () => {
    setEditingId(null);
    setCodCol('');
    setColonia('');
    setModalOpen(true);
  };

  const openEdit = (c: ColoniaRow) => {
    setEditingId(c.id);
    setCodCol(c.COD_COL || '');
    setColonia(c.COLONIA || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!colonia.trim()) {
      Swal.fire({ icon: 'warning', title: 'Campo requerido', text: 'El nombre de la colonia es obligatorio.' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/colonias', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, COD_COL: codCol, COLONIA: colonia } : { COD_COL: codCol, COLONIA: colonia }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Error al guardar colonia');
      setModalOpen(false);
      await loadColonias();
      Swal.fire({
        icon: 'success',
        title: editingId ? 'Colonia actualizada' : 'Colonia registrada',
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: ColoniaRow) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: '¿Eliminar colonia?',
      text: `Se eliminará "${c.COLONIA}" (${c.COD_COL || 'Sin código'}) del catálogo.`,
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!confirm.isConfirmed) return;

    try {
      const res = await fetch(`/api/colonias?id=${c.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'No se pudo eliminar');
      await loadColonias();
      Swal.fire({ icon: 'success', title: 'Colonia eliminada', timer: 1300, showConfirmButton: false });
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.message });
    }
  };

  return (
    <div className="space-y-4">
      <div
        className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl border"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
      >
        <div>
          <h1 className="text-xl font-extrabold tracking-tight flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <MapPin className="text-emerald-500" size={22} />
            Catálogo de Colonias y Procedencias
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Total registradas: <strong className="text-emerald-600 dark:text-emerald-400">{colonias.length}</strong> • En vista: <strong>{filtered.length}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar código o nombre de colonia..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border w-64"
              style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <button
            onClick={loadColonias}
            className="p-1.5 rounded-lg border hover:opacity-80"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
            title="Recargar"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
          >
            <Plus size={15} />
            Nueva Colonia
          </button>
        </div>
      </div>

      <div
        className="rounded-xl border overflow-hidden shadow-sm"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
      >
        <div className="overflow-x-auto max-h-[calc(100vh-230px)]">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 border-b" style={{ borderColor: 'var(--border-color)' }}>
              <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <th className="px-3 py-2.5 w-12 text-center">#</th>
                <th className="px-3 py-2.5 w-32">Código</th>
                <th className="px-3 py-2.5">Nombre de Colonia / Procedencia</th>
                <th className="px-3 py-2.5 text-center w-28">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-slate-400">
                    Cargando catálogo de colonias...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-slate-400">
                    No se encontraron colonias.
                  </td>
                </tr>
              ) : (
                filtered.map((c, idx) => (
                  <tr key={c.id} className="hover:bg-emerald-50/40 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-3 py-2 text-center text-slate-400 font-mono">{idx + 1}</td>
                    <td className="px-3 py-2 font-mono font-bold text-emerald-600 dark:text-emerald-400">{c.COD_COL || '-'}</td>
                    <td className="px-3 py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>{c.COLONIA}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => openEdit(c)}
                          className="p-1.5 rounded border border-amber-300 text-amber-600 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-900/30"
                          title="Editar colonia"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => handleDelete(c)}
                          className="p-1.5 rounded border border-rose-300 text-rose-600 hover:bg-rose-50 dark:border-rose-700 dark:text-rose-400 dark:hover:bg-rose-900/30"
                          title="Eliminar colonia"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[2600] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-xl border shadow-2xl overflow-hidden"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-emerald-600 text-white">
              <h2 className="text-sm font-bold">{editingId ? 'Editar Colonia' : 'Nueva Colonia'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 hover:bg-white/10 rounded">
                <X size={16} />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Código de Colonia</label>
                <input
                  type="text"
                  value={codCol}
                  onChange={(e) => setCodCol(e.target.value.toUpperCase())}
                  placeholder="Ej. 01"
                  className="w-full px-2.5 py-1.5 rounded border font-mono uppercase"
                  style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Nombre de la Colonia *</label>
                <input
                  type="text"
                  required
                  value={colonia}
                  onChange={(e) => setColonia(e.target.value.toUpperCase())}
                  placeholder="Ej. COLONIA KENNEDY"
                  className="w-full px-2.5 py-1.5 rounded border uppercase"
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
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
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
