'use client';

import React, { useState } from 'react';
import { FolderOpen, FileText, Download, Upload, Plus, Folder, Search } from 'lucide-react';

interface DocItem {
  id: number;
  nombre: string;
  categoria: string;
  tamanio: string;
  fecha: string;
  tipo: 'pdf' | 'xlsx' | 'docx';
}

const mockDocumentos: DocItem[] = [
  { id: 1, nombre: 'Manual_Normativo_Vigilancia_Epidemiologica_2026.pdf', categoria: 'Normativas Oficiales', tamanio: '4.2 MB', fecha: '2026-01-10', tipo: 'pdf' },
  { id: 2, nombre: 'Catalogo_Nacional_CIE10_Actualizado.xlsx', categoria: 'Catálogos Clínicos', tamanio: '1.8 MB', fecha: '2026-02-14', tipo: 'xlsx' },
  { id: 3, nombre: 'Guia_Llenado_Formato_AT1_Ambulatorio.pdf', categoria: 'Manuales de Captura', tamanio: '850 KB', fecha: '2026-03-01', tipo: 'pdf' },
  { id: 4, nombre: 'Protocolo_Manejo_Tuberculosis_TB9.pdf', categoria: 'Normativas Oficiales', tamanio: '2.1 MB', fecha: '2026-04-18', tipo: 'pdf' },
  { id: 5, nombre: 'Plantilla_Oficial_Consolidado_Horas_Medico.xlsx', categoria: 'Plantillas Excel', tamanio: '520 KB', fecha: '2026-05-20', tipo: 'xlsx' },
];

export default function DocumentacionPage() {
  const [search, setSearch] = useState('');
  const [categoriaSel, setCategoriaSel] = useState('Todas');

  const filtered = mockDocumentos.filter((d) => {
    const matchSearch = d.nombre.toLowerCase().includes(search.toLowerCase());
    const matchCat = categoriaSel === 'Todas' || d.categoria === categoriaSel;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5"
            style={{ color: 'var(--text-primary)' }}
          >
            <FolderOpen className="text-blue-500" />
            Gestor Documental & Normativas Sanitarias
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Repositorio de circulares, manuales de llenado AT1/AT2 y normativas oficiales
          </p>
        </div>

        <button
          onClick={() => alert('Abriendo cargador de nuevo documento normativo...')}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-105"
        >
          <Upload size={16} />
          Subir Documento
        </button>
      </div>

      <div
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
        className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div className="relative max-w-sm w-full">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre de archivo..."
            style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
            className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-400">Categoría:</span>
          <select
            value={categoriaSel}
            onChange={(e) => setCategoriaSel(e.target.value)}
            style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
            className="px-2.5 py-1.5 rounded-lg border outline-none cursor-pointer"
          >
            <option value="Todas">Todas las categorías</option>
            <option value="Normativas Oficiales">Normativas Oficiales</option>
            <option value="Catálogos Clínicos">Catálogos Clínicos</option>
            <option value="Manuales de Captura">Manuales de Captura</option>
            <option value="Plantillas Excel">Plantillas Excel</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((doc) => (
          <div
            key={doc.id}
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="p-5 rounded-2xl border shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold text-xs uppercase font-mono">
                  {doc.tipo}
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-300">
                  {doc.tamanio}
                </span>
              </div>
              <h3 className="font-bold text-xs leading-snug mb-1" style={{ color: 'var(--text-primary)' }}>
                {doc.nombre}
              </h3>
              <p className="text-[11px] text-blue-400 font-medium mb-3">{doc.categoria}</p>
            </div>

            <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="text-[10px] text-slate-500 font-mono">{doc.fecha}</span>
              <button
                onClick={() => alert(`Iniciando descarga de ${doc.nombre}...`)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 transition-colors"
              >
                <Download size={13} />
                Descargar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
