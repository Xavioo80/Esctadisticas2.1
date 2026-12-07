'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { showAlert, showConfirm } from '@/lib/swal';
import { StickyNote, CheckSquare, Plus, Pin, Trash2, CheckCircle2, Circle, X } from 'lucide-react';

interface Nota {
  id: number;
  titulo: string;
  contenido: string;
  etiqueta: string;
  color: string;
  pinned: number;
  updated_at: string;
}

interface Tarea {
  id: number;
  titulo: string;
  descripcion: string;
  fecha_limite: string | null;
  prioridad: string;
  estado: string;
}

export default function NotasPage() {
  const [tab, setTab] = useState<'notas' | 'tareas'>('notas');
  const [notas, setNotas] = useState<Nota[]>([]);
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [notaForm, setNotaForm] = useState({ titulo: '', contenido: '', etiqueta: 'General' });
  const [tareaForm, setTareaForm] = useState({ titulo: '', descripcion: '', fecha_limite: '', prioridad: 'media' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/notas');
      const json = await res.json();
      if (json.success) {
        setNotas(json.notas || []);
        setTareas(json.tareas || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = tab === 'notas' ? { entity: 'nota', ...notaForm } : { entity: 'tarea', ...tareaForm };
    const res = await fetch('/api/notas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (json.success) {
      setShowModal(false);
      setNotaForm({ titulo: '', contenido: '', etiqueta: 'General' });
      setTareaForm({ titulo: '', descripcion: '', fecha_limite: '', prioridad: 'media' });
      load();
    } else showAlert(json.message || 'Error guardando');
  };

  const togglePin = async (n: Nota) => {
    await fetch('/api/notas', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'nota', id: n.id, pinned: !n.pinned }),
    });
    load();
  };

  const toggleTareaEstado = async (t: Tarea) => {
    const next = t.estado === 'completada' ? 'pendiente' : 'completada';
    await fetch('/api/notas', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'tarea', id: t.id, estado: next }),
    });
    load();
  };

  const handleDelete = async (entity: 'nota' | 'tarea', id: number, titulo: string) => {
    const ok = await showConfirm(`¿Eliminar "${titulo}"?`);
    if (!ok) return;
    await fetch(`/api/notas?entity=${entity}&id=${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <StickyNote className="text-amber-500" /> Bloc de Notas y Gestor de Tareas
          </h1>
          <p className="text-xs text-slate-400">Persistido en MySQL (`notas` y `tareas`)</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border overflow-hidden text-xs font-bold" style={{ borderColor: 'var(--border-color)' }}>
            <button onClick={() => setTab('notas')} className={`px-3 py-1.5 flex items-center gap-1 ${tab === 'notas' ? 'bg-amber-600 text-white' : 'text-slate-400'}`}>
              <StickyNote size={13} /> Notas ({notas.length})
            </button>
            <button onClick={() => setTab('tareas')} className={`px-3 py-1.5 flex items-center gap-1 ${tab === 'tareas' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
              <CheckSquare size={13} /> Tareas ({tareas.length})
            </button>
          </div>
          <button onClick={() => setShowModal(true)} className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1">
            <Plus size={14} /> {tab === 'notas' ? 'Nueva Nota' : 'Nueva Tarea'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-400">Cargando...</div>
      ) : tab === 'notas' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {notas.length === 0 ? (
            <div className="col-span-full p-8 text-center text-xs text-slate-400 rounded-xl border" style={{ borderColor: 'var(--border-color)' }}>
              Sin notas guardadas.
            </div>
          ) : notas.map((n) => (
            <div key={n.id} style={{ backgroundColor: 'var(--bg-surface)', borderColor: n.pinned ? '#f59e0b' : 'var(--border-color)' }} className="p-4 rounded-xl border flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>{n.titulo}</h2>
                  <div className="flex items-center gap-1">
                    <button onClick={() => togglePin(n)} className={`p-1 rounded ${n.pinned ? 'text-amber-400' : 'text-slate-500 hover:text-amber-400'}`} title="Fijar"><Pin size={13} /></button>
                    <button onClick={() => handleDelete('nota', n.id, n.titulo)} className="p-1 text-rose-400 hover:bg-rose-500/10 rounded"><Trash2 size={13} /></button>
                  </div>
                </div>
                <p className="text-xs text-slate-300 mt-2 whitespace-pre-wrap">{n.contenido}</p>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-bold">{n.etiqueta || 'General'}</span>
                <span>{n.updated_at ? String(n.updated_at).slice(0, 10) : ''}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="rounded-xl border divide-y" >
          {tareas.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">Sin tareas registradas.</div>
          ) : tareas.map((t) => {
            const done = t.estado === 'completada';
            return (
              <div key={t.id} className="p-3.5 flex items-center justify-between gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-start gap-3">
                  <button onClick={() => toggleTareaEstado(t)} className={`mt-0.5 ${done ? 'text-emerald-400' : 'text-slate-400 hover:text-emerald-400'}`}>
                    {done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  </button>
                  <div>
                    <div className={`text-xs font-bold ${done ? 'line-through text-slate-500' : ''}`} style={!done ? { color: 'var(--text-primary)' } : undefined}>{t.titulo}</div>
                    {t.descripcion && <div className="text-[11px] text-slate-400 mt-0.5">{t.descripcion}</div>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-[10.5px]">
                  {t.fecha_limite && <span className="font-mono text-slate-400">{String(t.fecha_limite).slice(0, 10)}</span>}
                  <span className={`px-2 py-0.5 rounded-full font-bold uppercase ${t.prioridad === 'alta' ? 'bg-rose-500/15 text-rose-400' : t.prioridad === 'baja' ? 'bg-slate-500/15 text-slate-400' : 'bg-amber-500/15 text-amber-400'}`}>
                    {t.prioridad || 'media'}
                  </span>
                  <button onClick={() => handleDelete('tarea', t.id, t.titulo)} className="p-1 text-rose-400 hover:bg-rose-500/10 rounded"><Trash2 size={13} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="w-full max-w-md rounded-2xl border overflow-hidden">
            <div className="px-5 py-3.5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
              <h2 className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>{tab === 'notas' ? 'Nueva Nota' : 'Nueva Tarea'}</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3 text-xs">
              {tab === 'notas' ? (
                <>
                  <input type="text" required placeholder="Título de la nota" value={notaForm.titulo} onChange={(e) => setNotaForm({ ...notaForm, titulo: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none" />
                  <select value={notaForm.etiqueta} onChange={(e) => setNotaForm({ ...notaForm, etiqueta: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none">
                    <option value="General">General</option>
                    <option value="Urgente">Urgente</option>
                    <option value="Recordatorio">Recordatorio</option>
                    <option value="SESAL">SESAL</option>
                    <option value="Epidemiología">Epidemiología</option>
                    <option value="Estadísticas">Estadísticas</option>
                  </select>
                  <textarea rows={4} placeholder="Contenido..." value={notaForm.contenido} onChange={(e) => setNotaForm({ ...notaForm, contenido: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none" />
                </>
              ) : (
                <>
                  <input type="text" required placeholder="Título de la tarea" value={tareaForm.titulo} onChange={(e) => setTareaForm({ ...tareaForm, titulo: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none" />
                  <textarea rows={3} placeholder="Descripción..." value={tareaForm.descripcion} onChange={(e) => setTareaForm({ ...tareaForm, descripcion: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none" />
                  <div className="grid grid-cols-2 gap-3">
                    <input type="date" value={tareaForm.fecha_limite} onChange={(e) => setTareaForm({ ...tareaForm, fecha_limite: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none" />
                    <select value={tareaForm.prioridad} onChange={(e) => setTareaForm({ ...tareaForm, prioridad: e.target.value })} style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="w-full px-3 py-1.5 rounded-lg border outline-none">
                      <option value="baja">Prioridad Baja</option>
                      <option value="media">Prioridad Media</option>
                      <option value="alta">Prioridad Alta</option>
                    </select>
                  </div>
                </>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-3 py-1.5 rounded-lg border text-slate-300" style={{ borderColor: 'var(--border-color)' }}>Cancelar</button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
