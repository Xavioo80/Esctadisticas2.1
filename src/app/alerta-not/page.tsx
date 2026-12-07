'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { showAlert, showConfirm } from '@/lib/swal';
import { Globe, Plus, ExternalLink, Trash2, Pencil, X } from 'lucide-react';

interface Enlace {
  id: number;
  titulo: string;
  url: string;
  icono: string;
  descripcion: string;
  orden: number;
  is_active: number;
}

export default function AlertaNotPage() {
  const [enlaces, setEnlaces] = useState<Enlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Enlace | null>(null);
  const [form, setForm] = useState({ titulo: '', url: '', descripcion: '', orden: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/alerta-not');
      const json = await res.json();
      if (json.success) setEnlaces(json.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/alerta-not', {
      method: editing ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editing ? { ...form, id: editing.id, is_active: 1 } : form),
    });
    const json = await res.json();
    if (json.success) {
      setModalOpen(false);
      load();
    } else showAlert(json.message || 'Error');
  };

  const handleDelete = async (item: Enlace) => {
    const ok = await showConfirm(`¿Eliminar el enlace "${item.titulo}"?`);
    if (!ok) return;
    await fetch(`/api/alerta-not?id=${item.id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Globe className="text-sky-500" /> Alerta Not — Portales y Servicios Externos
          </h1>
          <p className="text-xs text-slate-400">Accesos directos a plataformas SESAL, SNVS, boletines y portales epidemiológicos</p>
        </div>
        <button
          onClick={() => { setEditing(null); setForm({ titulo: '', url: 'https://', descripcion: '', orden: 0 }); setModalOpen(true); }}
          className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Plus size={15} /> Nuevo Enlace
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-400">Cargando enlaces...</div>
      ) : enlaces.length === 0 ? (
        <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="p-8 rounded-xl border text-center text-xs text-slate-400">
          No hay enlaces registrados en <code className="font-mono">alerta_not_enlaces</code>. Crea uno con el botón superior.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {enlaces.map((item) => (
            <div key={item.id} style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="p-4 rounded-xl border flex flex-col justify-between gap-3 shadow-xs">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>{item.titulo}</h2>
                  <div className="flex items-center gap-1">
                    <button onClick={() => { setEditing(item); setForm({ titulo: item.titulo, url: item.url, descripcion: item.descripcion || '', orden: item.orden || 0 }); setModalOpen(true); }} className="p-1 text-blue-400 hover:bg-blue-500/10 rounded"><Pencil size={13} /></button>
                    <button onClick={() => handleDelete(item)} className="p-1 text-rose-400 hover:bg-rose-500/10 rounded"><Trash2 size={13} /></button>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-1">{item.descripcion || 'Portal externo integrado'}</p>
              </div>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600/15 hover:bg-sky-600/25 text-sky-400 text-xs font-bold border border-sky-500/30"
              >
                Abrir Portal <ExternalLink size={13} />
              </a>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="w-full max-w-md rounded-2xl border overflow-hidden">
            <div className="px-5 py-3.5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
              <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>{editing ? 'Editar Enlace' : 'Nuevo Enlace'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Título *</label>
                <input type="text" required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">URL *</label>
                <input type="url" required value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-400 uppercase mb-1">Descripción</label>
                <textarea rows={2} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 rounded-lg border text-slate-300" style={{ borderColor: 'var(--border-color)' }}>Cancelar</button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
