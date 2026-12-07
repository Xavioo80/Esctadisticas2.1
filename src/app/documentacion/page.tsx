'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { showAlert, showConfirm } from '@/lib/swal';
import { Folder, FileText, Upload, FolderPlus, Download, Trash2, ExternalLink } from 'lucide-react';

interface Categoria {
  id: number;
  nombre: string;
  color: string;
}

interface Documento {
  id: number;
  nombre_original: string;
  ruta: string;
  extension: string;
  tamano: number;
  descripcion: string;
  categoria_id: number | null;
  created_at: string;
}

export default function DocumentacionPage() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [selectedCat, setSelectedCat] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/documentacion');
      const json = await res.json();
      if (json.success) {
        setCategorias(json.categorias || []);
        setDocumentos(json.documentos || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleNewFolder = async () => {
    const nombre = window.prompt('Nombre de la nueva carpeta:');
    if (!nombre || !nombre.trim()) return;
    const res = await fetch('/api/documentacion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'categoria', nombre: nombre.trim() }),
    });
    const json = await res.json();
    if (json.success) load();
    else showAlert(json.message || 'Error creando carpeta');
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (selectedCat) fd.append('categoria_id', String(selectedCat));
      const res = await fetch('/api/documentacion', { method: 'POST', body: fd });
      const json = await res.json();
      if (json.success) load();
      else showAlert(json.message || 'Error subiendo archivo');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleDeleteDoc = async (doc: Documento) => {
    const ok = await showConfirm(`¿Eliminar el documento "${doc.nombre_original}"?`);
    if (!ok) return;
    await fetch(`/api/documentacion?entity=documento&id=${doc.id}`, { method: 'DELETE' });
    load();
  };

  const visibleDocs = selectedCat === null ? documentos : documentos.filter((d) => d.categoria_id === selectedCat);

  const fmtSize = (b: number) => {
    if (!b) return '0 KB';
    if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Folder className="text-blue-500" /> Biblioteca de Documentación
          </h1>
          <p className="text-xs text-slate-400">Normativas, guías, formatos oficiales y archivos almacenados en MySQL y disco local</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleNewFolder} className="px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5" style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
            <FolderPlus size={14} /> Nueva Carpeta
          </button>
          <input ref={fileRef} type="file" onChange={handleUpload} className="hidden" />
          <button onClick={() => fileRef.current?.click()} disabled={uploading} className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5">
            <Upload size={14} /> {uploading ? 'Subiendo...' : 'Subir Archivo'}
          </button>
        </div>
      </div>

      {/* Carpetas */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCat(null)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${selectedCat === null ? 'bg-blue-600 text-white border-blue-600' : 'text-slate-400'}`}
          style={selectedCat !== null ? { borderColor: 'var(--border-color)' } : undefined}
        >
          Todos ({documentos.length})
        </button>
        {categorias.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCat(c.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${selectedCat === c.id ? 'bg-blue-600 text-white border-blue-600' : 'text-slate-300'}`}
            style={selectedCat !== c.id ? { borderColor: 'var(--border-color)' } : undefined}
          >
            <Folder size={13} /> {c.nombre}
          </button>
        ))}
      </div>

      {/* Lista de documentos */}
      <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="rounded-xl border overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr style={{ backgroundColor: 'var(--bg-surface-elevated)', borderColor: 'var(--border-color)' }} className="border-b text-[10.5px] font-bold uppercase text-slate-400">
              <th className="px-4 py-2.5">Documento</th>
              <th className="px-4 py-2.5">Tipo</th>
              <th className="px-4 py-2.5">Tamaño</th>
              <th className="px-4 py-2.5">Fecha</th>
              <th className="px-4 py-2.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Cargando...</td></tr>
            ) : visibleDocs.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No hay documentos en esta carpeta.</td></tr>
            ) : visibleDocs.map((d) => (
              <tr key={d.id} className="hover:bg-blue-500/5">
                <td className="px-4 py-2.5 font-bold" style={{ color: 'var(--text-primary)' }}>
                  <span className="inline-flex items-center gap-2"><FileText size={14} className="text-blue-400" /> {d.nombre_original}</span>
                </td>
                <td className="px-4 py-2.5 uppercase font-mono text-slate-400">{d.extension || '-'}</td>
                <td className="px-4 py-2.5 font-mono text-slate-400">{fmtSize(d.tamano)}</td>
                <td className="px-4 py-2.5 font-mono text-slate-400">{d.created_at ? String(d.created_at).slice(0, 10) : '-'}</td>
                <td className="px-4 py-2.5 text-right">
                  <a href={d.ruta} target="_blank" rel="noopener noreferrer" className="inline-flex p-1.5 text-blue-400 hover:bg-blue-500/10 rounded" title="Ver"><ExternalLink size={13} /></a>
                  <a href={d.ruta} download={d.nombre_original} className="inline-flex p-1.5 text-emerald-400 hover:bg-emerald-500/10 rounded ml-1" title="Descargar"><Download size={13} /></a>
                  <button onClick={() => handleDeleteDoc(d)} className="inline-flex p-1.5 text-rose-400 hover:bg-rose-500/10 rounded ml-1" title="Eliminar"><Trash2 size={13} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
