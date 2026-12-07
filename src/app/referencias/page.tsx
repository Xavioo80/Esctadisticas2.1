'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { showAlert, showConfirm } from '@/lib/swal';
import { ArrowLeftRight, Plus, Search, Pencil, Trash2, X, Building2, Phone } from 'lucide-react';

interface Referencia {
  id: number;
  nombre: string;
  tipo: string;
  direccion: string;
  telefono: string;
  email: string;
  contacto: string;
  estado: string;
}

export default function ReferenciasPage() {
  const [items, setItems] = useState<Referencia[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Referencia | null>(null);
  const [form, setForm] = useState({ nombre: '', tipo: 'HOSPITAL', direccion: '', telefono: '', email: '', contacto: '', estado: 'ACTIVO' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await fetch(`/api/referencias${qs}`);
      const json = await res.json();
      if (json.success) setItems(json.data || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm({ nombre: '', tipo: 'HOSPITAL', direccion: '', telefono: '', email: '', contacto: '', estado: 'ACTIVO' });
    setModalOpen(true);
  };

  const openEdit = (r: Referencia) => {
    setEditing(r);
    setForm({
      nombre: r.nombre || '',
      tipo: r.tipo || 'HOSPITAL',
      direccion: r.direccion || '',
      telefono: r.telefono || '',
      email: r.email || '',
      contacto: r.contacto || '',
      estado: r.estado || 'ACTIVO',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/referencias', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing ? { ...form, id: editing.id } : form),
      });
      const json = await res.json();
      if (json.success) {
        setModalOpen(false);
        load();
      } else {
        showAlert(json.message || 'No se pudo guardar');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (r: Referencia) => {
    const ok = await showConfirm(`¿Eliminar la referencia "${r.nombre}"?`);
    if (!ok) return;
    const res = await fetch(`/api/referencias?id=${r.id}`, { method: 'DELETE' });
    const json = await res.json();
    if (json.success) load();
    else showAlert(json.message || 'Error al eliminar');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <ArrowLeftRight className="text-purple-500" /> Catálogo de Referencias
          </h1>
          <p className="text-xs text-slate-400">Hospitales, centros de salud y establecimientos de referencia / contrarreferencia</p>
        </div>
        <button onClick={openNew} className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5">
          <Plus size={15} /> Nueva Referencia
        </button>
      </div>

      <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="p-3 rounded-xl border">
        <div className="relative max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar referencia por nombre, tipo o dirección..."
            style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs outline-none"
          />
        </div>
      </div>

      <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="rounded-xl border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-surface-elevated)', borderColor: 'var(--border-color)' }} className="border-b text-[10.5px] font-bold uppercase text-slate-400">
                <th className="px-3.5 py-2.5">Nombre</th>
                <th className="px-3.5 py-2.5">Tipo</th>
                <th className="px-3.5 py-2.5">Dirección</th>
                <th className="px-3.5 py-2.5">Teléfono / Contacto</th>
                <th className="px-3.5 py-2.5">Estado</th>
                <th className="px-3.5 py-2.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Cargando...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Sin referencias registradas.</td></tr>
              ) : items.map((r) => (
                <tr key={r.id} className="hover:bg-blue-500/5">
                  <td className="px-3.5 py-2.5 font-bold" style={{ color: 'var(--text-primary)' }}>
                    <span className="inline-flex items-center gap-1.5"><Building2 size={13} className="text-purple-400" /> {r.nombre}</span>
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-300">{r.tipo || '-'}</td>
                  <td className="px-3.5 py-2.5 text-slate-400">{r.direccion || '-'}</td>
                  <td className="px-3.5 py-2.5 text-slate-300">
                    {r.telefono && <span className="inline-flex items-center gap-1 mr-2"><Phone size={11} /> {r.telefono}</span>}
                    {r.contacto || ''}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.estado === 'INACTIVO' ? 'bg-slate-500/20 text-slate-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
                      {r.estado || 'ACTIVO'}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <button onClick={() => openEdit(r)} className="p-1.5 text-blue-400 hover:bg-blue-500/10 rounded"><Pencil size={13} /></button>
                    <button onClick={() => handleDelete(r)} className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded ml-1"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="w-full max-w-md rounded-2xl border overflow-hidden">
            <div className="px-5 py-3.5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
              <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>{editing ? 'Editar Referencia' : 'Nueva Referencia'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Nombre *</label>
                <input type="text" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none uppercase" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Tipo</label>
                  <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none">
                    <option value="HOSPITAL">HOSPITAL</option>
                    <option value="CIS">CIS</option>
                    <option value="UAPS">UAPS</option>
                    <option value="CLINICA">CLÍNICA</option>
                    <option value="OTRO">OTRO</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Teléfono</label>
                  <input type="text" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Dirección</label>
                <input type="text" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded-lg border text-slate-300" style={{ borderColor: 'var(--border-color)' }}>Cancelar</button>
                <button type="submit" disabled={saving} className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold">{saving ? 'Guardando...' : 'Guardar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
