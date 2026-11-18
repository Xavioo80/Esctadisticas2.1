'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePersistedState } from '@/hooks/usePersistedFilters';
import Swal, { showSuccess, showError, showConfirm } from '@/lib/sweetalert';

export interface DiagnosticoItem {
  id: number;
  codigo: string;
  patologia: string;
  auxiliar: string | null;
  secundario: string | null;
  categoria: string;
  edad_minima: number | null;
  edad_maxima: number | null;
  tipo_edad: string;
  sexo_permitido: string;
  requiere_embarazo: number | boolean;
  es_pediatrico: number | boolean;
  es_adulto: number | boolean;
  notas_validacion: string | null;
}

const CATEGORIAS_PREDEFINIDAS = [
  { value: 'AT2-R', label: 'AT2-R' },
  { value: 'MORBILIDAD', label: 'MORBILIDAD' },
  { value: 'SM1', label: 'SM1' },
  { value: 'SM03', label: 'SALUD MENTAL SM03' },
  { value: 'SM07', label: 'SALUD MENTAL SM07' },
  { value: 'SM3-07 OBVERSO', label: 'SM3-07 OBVERSO' },
  { value: 'SM3-07 REVERSO', label: 'SM3-07 REVERSO' },
  { value: 'SM2', label: 'SM2' },
  { value: 'ITS', label: 'ITS' },
  { value: 'IRA', label: 'IRA' },
  { value: 'IRAS', label: 'IRAS' },
  { value: 'DENGUE', label: 'DENGUE' },
  { value: 'ARBOVIROSIS', label: 'ARBOVIROSIS' },
  { value: 'EMB/ADOLES', label: 'EMB/ADOLES' },
  { value: 'ETNIA', label: 'ETNIA' },
  { value: 'OTRAS PATOLOGIAS', label: 'OTRAS PATOLOGIAS' },
];

export default function DiagnosticosPage() {
  const [diagnosticos, setDiagnosticos] = useState<DiagnosticoItem[]>([]);
  const [categorias, setCategorias] = useState<string[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [ultimoCodigo, setUltimoCodigo] = useState<number>(0);
  const [siguienteCodigo, setSiguienteCodigo] = useState<string>('1');
  const [loading, setLoading] = useState<boolean>(true);

  const [search, setSearch] = usePersistedState<string>('cis_filter_diagnosticos_search', '');
  const [categoriaFiltrar, setCategoriaFiltrar] = useState<string>('TODAS');

  // Modal Crear / Editar Diagnóstico
  const [formModalOpen, setFormModalOpen] = useState<boolean>(false);
  const [editingDiag, setEditingDiag] = useState<DiagnosticoItem | null>(null);
  const [formCodigo, setFormCodigo] = useState<string>('');
  const [formAuxiliar, setFormAuxiliar] = useState<string>('');
  const [formPatologia, setFormPatologia] = useState<string>('');
  const [formSecundario, setFormSecundario] = useState<string>('');
  const [formCategoria, setFormCategoria] = useState<string>('');
  const [savingForm, setSavingForm] = useState<boolean>(false);

  // Modal Condicionamiento Individual
  const [condModalOpen, setCondModalOpen] = useState<boolean>(false);
  const [condDiag, setCondDiag] = useState<DiagnosticoItem | null>(null);
  const [condEdadMin, setCondEdadMin] = useState<string>('');
  const [condEdadMax, setCondEdadMax] = useState<string>('');
  const [condTipoEdad, setCondTipoEdad] = useState<string>('A');
  const [condSexo, setCondSexo] = useState<string>('ambos');
  const [condEmbarazo, setCondEmbarazo] = useState<boolean>(false);
  const [condPediatrico, setCondPediatrico] = useState<boolean>(false);
  const [condAdulto, setCondAdulto] = useState<boolean>(false);
  const [condNotas, setCondNotas] = useState<string>('');
  const [savingCond, setSavingCond] = useState<boolean>(false);

  const cargarDiagnosticos = useCallback(async (q: string, cat: string) => {
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('search', q.trim());
      if (cat && cat !== 'TODAS') params.set('categoria', cat);

      const res = await fetch(`/api/diagnosticos?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setDiagnosticos(data.diagnosticos || []);
        setTotal(data.total ?? (data.diagnosticos?.length || 0));
        if (data.categorias && data.categorias.length > 0) {
          setCategorias(data.categorias);
        }
        if (data.ultimoCodigo !== undefined) {
          setUltimoCodigo(data.ultimoCodigo);
        }
        if (data.siguienteCodigo !== undefined) {
          setSiguienteCodigo(String(data.siguienteCodigo));
        }
      }
    } catch (error) {
      console.error('Error al realizar la búsqueda de diagnósticos:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarDiagnosticos(search, categoriaFiltrar);
    }, 200);
    return () => clearTimeout(timer);
  }, [search, categoriaFiltrar, cargarDiagnosticos]);

  const limpiarFiltros = () => {
    setSearch('');
    setCategoriaFiltrar('TODAS');
  };

  // --- NUEVO CIE-10 / EDITAR ---
  const abrirModalNuevo = () => {
    setEditingDiag(null);
    setFormCodigo(siguienteCodigo);
    setFormAuxiliar('');
    setFormPatologia('');
    setFormSecundario('');
    setFormCategoria('');
    setFormModalOpen(true);
  };

  const abrirModalEditar = (diag: DiagnosticoItem) => {
    setEditingDiag(diag);
    setFormCodigo(diag.codigo || '');
    setFormAuxiliar(diag.auxiliar || '');
    setFormPatologia(diag.patologia || '');
    setFormSecundario(diag.secundario || '');
    setFormCategoria(diag.categoria || '');
    setFormModalOpen(true);
  };

  const guardarDiagnosticoForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCodigo.trim() || !formPatologia.trim() || !formCategoria.trim()) {
      showError('Campos requeridos', 'Código, Patología y Categoría son obligatorios.');
      return;
    }

    setSavingForm(true);
    try {
      const method = editingDiag ? 'PUT' : 'POST';
      const payload = {
        id: editingDiag?.id,
        codigo: formCodigo.trim(),
        auxiliar: formAuxiliar.trim() || null,
        patologia: formPatologia.trim(),
        secundario: formSecundario.trim() || null,
        categoria: formCategoria.trim(),
      };

      const res = await fetch('/api/diagnosticos', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        setFormModalOpen(false);
        await cargarDiagnosticos(search, categoriaFiltrar);
        showSuccess(
          editingDiag ? 'Actualizado' : 'Guardado',
          data.message || (editingDiag ? 'Diagnóstico actualizado correctamente' : 'Diagnóstico agregado correctamente')
        );
      } else {
        showError('Error', data.message || 'No se pudo guardar el diagnóstico');
      }
    } catch (err: any) {
      showError('Error', err?.message || 'Error al guardar el diagnóstico');
    } finally {
      setSavingForm(false);
    }
  };

  // --- ELIMINAR ---
  const eliminarDiagnostico = async (diag: DiagnosticoItem) => {
    const confirmed = await showConfirm(
      '¿Eliminar diagnóstico?',
      `¿Está seguro de eliminar el diagnóstico [${diag.codigo}] ${diag.patologia}?`,
      'Sí, eliminar',
      'Cancelar'
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/diagnosticos?id=${diag.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        await cargarDiagnosticos(search, categoriaFiltrar);
        showSuccess('Eliminado', 'Diagnóstico eliminado correctamente');
      } else {
        showError('Error', data.message || 'No se pudo eliminar el diagnóstico');
      }
    } catch {
      showError('Error', 'Error al eliminar el diagnóstico');
    }
  };

  // --- CONDICIONAMIENTO INDIVIDUAL ---
  const abrirModalCondicionamiento = (diag: DiagnosticoItem) => {
    setCondDiag(diag);
    setCondEdadMin(diag.edad_minima !== null && diag.edad_minima !== undefined ? String(diag.edad_minima) : '');
    setCondEdadMax(diag.edad_maxima !== null && diag.edad_maxima !== undefined ? String(diag.edad_maxima) : '');
    setCondTipoEdad(diag.tipo_edad || 'A');
    setCondSexo(diag.sexo_permitido || 'ambos');
    setCondEmbarazo(Boolean(diag.requiere_embarazo));
    setCondPediatrico(Boolean(diag.es_pediatrico));
    setCondAdulto(Boolean(diag.es_adulto));
    setCondNotas(diag.notas_validacion || '');
    setCondModalOpen(true);
  };

  const guardarCondicionamiento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!condDiag) return;

    setSavingCond(true);
    try {
      const res = await fetch('/api/diagnosticos/condicionamientos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: condDiag.id,
          edad_minima: condEdadMin !== '' ? Number(condEdadMin) : null,
          edad_maxima: condEdadMax !== '' ? Number(condEdadMax) : null,
          tipo_edad: condTipoEdad || 'A',
          sexo_permitido: condSexo || 'ambos',
          requiere_embarazo: condEmbarazo,
          es_pediatrico: condPediatrico,
          es_adulto: condAdulto,
          notas_validacion: condNotas,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCondModalOpen(false);
        await cargarDiagnosticos(search, categoriaFiltrar);
        showSuccess('Guardado', 'Condicionamiento actualizado correctamente');
      } else {
        showError('Error', data.message || 'No se pudo guardar el condicionamiento');
      }
    } catch {
      showError('Error', 'No se pudo guardar el condicionamiento');
    } finally {
      setSavingCond(false);
    }
  };

  // --- NORMALIZAR ---
  const ejecutarNormalizacion = async () => {
    const result = await Swal.fire({
      title: '¿Sincronizar Códigos Históricos?',
      text: 'Este proceso buscará diagnósticos antiguos que tengan el nombre correcto pero código desactualizado, y los unificará al código maestro actual de esta tabla. ¿Desea continuar?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, iniciar sincronización',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#343a40',
    });

    if (!result.isConfirmed) return;

    Swal.fire({
      title: 'Normalizando...',
      html: 'Esto puede tardar unos minutos dependiendo del volumen de datos históricos.',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const res = await fetch('/api/diagnosticos/normalizar', {
        method: 'POST',
      });
      const response = await res.json();
      if (response.success) {
        Swal.fire({
          icon: 'success',
          title: 'Proceso Completado',
          text: response.message,
        });
      } else {
        Swal.fire('Error', response.message || 'Error al normalizar', 'error');
      }
    } catch {
      Swal.fire('Error', 'Error en el servidor al procesar la normalización.', 'error');
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
      <style jsx global>{`
        .diag-filter-container {
          background: #f8fafc;
          border-bottom: 1px solid #e2e8f0;
          padding: 8px 16px;
        }
        .dark .diag-filter-container {
          background: #0f172a;
          border-bottom: 1px solid #1e293b;
        }
        .diag-compact-input {
          height: 36px !important;
          font-size: 13px !important;
          border-radius: 6px !important;
          border: 1px solid #cbd5e1 !important;
          background-color: #fff !important;
          color: #1e293b !important;
        }
        .dark .diag-compact-input {
          border-color: #334155 !important;
          background-color: #1e293b !important;
          color: #f1f5f9 !important;
        }
        select.diag-compact-input {
          font-size: 12.5px !important;
          font-weight: 600 !important;
        }
        .diag-compact-input:focus {
          border-color: #3b82f6 !important;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1) !important;
          outline: none !important;
        }
        table.diag-compact-table {
          font-family: var(--font-family-global, 'Outfit', 'Segoe UI', sans-serif) !important;
          font-size: var(--table-font-size, 14px) !important;
          border-collapse: separate !important;
          border-spacing: 0 !important;
          width: 100% !important;
        }
        table.diag-compact-table thead th {
          background: #f1f5f9 !important;
          color: #475569 !important;
          font-weight: 700 !important;
          text-transform: uppercase !important;
          font-size: var(--table-th-font-size, 12px) !important;
          letter-spacing: 0.05em !important;
          padding: 10px 14px !important;
          border-bottom: 2px solid #e2e8f0 !important;
          border-right: 1px solid #e2e8f0 !important;
          position: sticky;
          top: 0;
          z-index: 10;
        }
        .dark table.diag-compact-table thead th {
          background: #1e293b !important;
          color: #94a3b8 !important;
          border-bottom: 2px solid #334155 !important;
          border-right: 1px solid #334155 !important;
        }
        table.diag-compact-table thead th:last-child {
          border-right: none !important;
        }
        table.diag-compact-table tbody td {
          padding: 7px 14px !important;
          vertical-align: middle !important;
          border-bottom: 1px solid #e2e8f0 !important;
          border-right: 1px solid #e2e8f0 !important;
          color: #1e293b !important;
        }
        .dark table.diag-compact-table tbody td {
          border-bottom: 1px solid #1e293b !important;
          border-right: 1px solid #1e293b !important;
          color: #e2e8f0 !important;
        }
        table.diag-compact-table tbody td:last-child {
          border-right: none !important;
        }
        table.diag-compact-table tbody tr:hover {
          background-color: #f8fafc !important;
        }
        .dark table.diag-compact-table tbody tr:hover {
          background-color: rgba(30, 41, 59, 0.6) !important;
        }
        .diag-code-badge {
          background: #eff6ff;
          color: #1d4ed8;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-weight: 700;
          font-size: 13px;
          padding: 2px 8px;
          border-radius: 4px;
          border: 1px solid #dbeafe;
          display: inline-block;
        }
        .dark .diag-code-badge {
          background: rgba(59, 130, 246, 0.15);
          color: #60a5fa;
          border-color: rgba(59, 130, 246, 0.3);
        }
        .diag-category-tag {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          padding: 2px 8px;
          border-radius: 10px;
          background: #f1f5f9;
          color: #64748b;
          display: inline-block;
        }
        .dark .diag-category-tag {
          background: #1e293b;
          color: #94a3b8;
        }
      `}</style>

      {/* Header bar identical to estadisticas1.7-main */}
      <div
        className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-5 py-3.5 shrink-0"
      >
        <div className="shrink-0">
          <h2 className="font-bold text-xl text-slate-900 dark:text-white leading-none mb-1">
            Catálogo de Diagnósticos
          </h2>
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-[0.2em] m-0">
            Codificación CIE-10 y Reglas
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={ejecutarNormalizacion}
            className="font-semibold flex items-center px-3.5 rounded h-9 text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all uppercase cursor-pointer"
          >
            <svg className="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            Normalizar
          </button>

          <Link
            href="/diagnosticos/condicionamientos"
            className="font-semibold flex items-center px-3.5 rounded h-9 text-xs bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/30 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-all uppercase"
          >
            <svg className="w-3.5 h-3.5 mr-1.5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
            Reglas Globales
          </Link>

          <button
            type="button"
            onClick={abrirModalNuevo}
            className="font-semibold flex items-center px-3.5 rounded h-9 text-xs bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-500/30 hover:bg-blue-100 dark:hover:bg-blue-500/25 transition-all uppercase cursor-pointer"
          >
            <svg className="w-3.5 h-3.5 mr-1.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Nuevo CIE-10
          </button>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="w-full flex-1 flex flex-col px-4 sm:px-5 pt-3 pb-3 overflow-hidden">
        {/* Barra de Filtros */}
        <div className="diag-filter-container flex flex-wrap items-center gap-4 shadow-sm shrink-0 rounded-t-xl border border-slate-200 dark:border-slate-800 border-b-0">
          <div className="flex flex-1 items-center gap-4">
            <div className="flex-1 max-w-md relative">
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="diag-compact-input w-full px-4"
                placeholder="Buscar por nombre o código..."
                autoComplete="off"
              />
            </div>

            <div className="w-64">
              <select
                value={categoriaFiltrar}
                onChange={e => setCategoriaFiltrar(e.target.value)}
                className="diag-compact-input w-full px-2 uppercase"
              >
                <option value="TODAS">TODAS LAS CATEGORÍAS</option>
                {categorias.map(cat => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 flex items-center justify-end">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mr-4">
                {total} ENCONTRADOS
              </span>
              {(search.trim() !== '' || (categoriaFiltrar && categoriaFiltrar !== 'TODAS')) && (
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  className="inline-flex items-center text-[10px] font-bold text-red-500 hover:text-red-700 uppercase cursor-pointer"
                  title="Limpiar Filtros"
                >
                  <svg className="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                  Limpiar
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tabla */}
        <div className="flex-1 overflow-hidden pb-4">
          <div className="bg-white dark:bg-slate-900 rounded-b-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-full">
            <div className="overflow-y-auto flex-1 relative scroll-smooth table-responsive-container">
              <table className="diag-compact-table table-custom-font">
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Código</th>
                    <th style={{ width: '80px' }}>Aux</th>
                    <th>Patología / Diagnóstico</th>
                    <th style={{ width: '150px' }}>Categoría</th>
                    <th style={{ width: '120px' }} className="text-right">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-slate-400 font-semibold italic">
                        Cargando catálogo de diagnósticos...
                      </td>
                    </tr>
                  ) : diagnosticos.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-slate-400 font-semibold italic">
                        No se encontraron diagnósticos
                      </td>
                    </tr>
                  ) : (
                    diagnosticos.map(diagnostico => (
                      <tr key={diagnostico.id}>
                        <td>
                          <span className="diag-code-badge">{diagnostico.codigo}</span>
                        </td>
                        <td className="text-slate-400 font-semibold">{diagnostico.auxiliar || ''}</td>
                        <td className="font-semibold text-slate-700 dark:text-slate-200 uppercase text-xs">
                          {diagnostico.patologia}
                        </td>
                        <td>
                          {diagnostico.categoria ? (
                            <span className="diag-category-tag">{diagnostico.categoria}</span>
                          ) : null}
                        </td>
                        <td className="text-right">
                          <div className="flex justify-end space-x-1">
                            {/* Editar */}
                            <button
                              type="button"
                              onClick={() => abrirModalEditar(diagnostico)}
                              className="p-1 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 rounded transition-colors cursor-pointer"
                              title="Editar"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                                />
                              </svg>
                            </button>

                            {/* Configurar Reglas */}
                            <button
                              type="button"
                              onClick={() => abrirModalCondicionamiento(diagnostico)}
                              className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded transition-colors cursor-pointer"
                              title="Configurar Reglas"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                                />
                              </svg>
                            </button>

                            {/* Eliminar */}
                            <button
                              type="button"
                              onClick={() => eliminarDiagnostico(diagnostico)}
                              className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded transition-colors cursor-pointer"
                              title="Eliminar"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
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
        </div>
      </div>

      {/* ── MODAL CREAR / EDITAR DIAGNÓSTICO ──────────────────────── */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-black text-lg text-slate-900 dark:text-white">
                {editingDiag ? 'Editar Diagnóstico' : 'Crear Nuevo Diagnóstico'}
              </h3>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={guardarDiagnosticoForm} className="p-6 space-y-6">
              {!editingDiag && (
                <div className="p-3.5 rounded-md border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 text-xs">
                  <p>
                    Último código usado: <strong>{ultimoCodigo || 'Ninguno'}</strong> | Siguiente código sugerido:{' '}
                    <strong>{siguienteCodigo}</strong>
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Código:
                  </label>
                  <input
                    type="text"
                    value={formCodigo}
                    onChange={e => setFormCodigo(e.target.value)}
                    maxLength={20}
                    required
                    className="w-full h-9 px-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Auxiliar:
                  </label>
                  <input
                    type="text"
                    value={formAuxiliar}
                    onChange={e => setFormAuxiliar(e.target.value)}
                    placeholder="Opcional"
                    className="w-full h-9 px-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div className="col-span-1 md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Patología:
                  </label>
                  <input
                    type="text"
                    value={formPatologia}
                    onChange={e => setFormPatologia(e.target.value)}
                    required
                    className="w-full h-9 px-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Secundario:
                  </label>
                  <input
                    type="text"
                    value={formSecundario}
                    onChange={e => setFormSecundario(e.target.value)}
                    className="w-full h-9 px-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Categoría:
                  </label>
                  <select
                    value={formCategoria}
                    onChange={e => setFormCategoria(e.target.value)}
                    required
                    className="w-full h-9 px-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                  >
                    <option value="">Seleccione...</option>
                    {CATEGORIAS_PREDEFINIDAS.map(c => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                    {categorias
                      .filter(cat => !CATEGORIAS_PREDEFINIDAS.some(p => p.value === cat))
                      .map(cat => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="inline-flex items-center px-4 py-2 bg-gray-200 dark:bg-slate-800 border border-transparent rounded-md font-semibold text-xs text-gray-800 dark:text-slate-200 uppercase tracking-widest hover:bg-gray-300 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="inline-flex items-center px-4 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700 transition cursor-pointer"
                >
                  {savingForm ? 'Guardando...' : editingDiag ? 'Actualizar' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL CONDICIONAMIENTOS INDIVIDUAL ───────────────────── */}
      {condModalOpen && condDiag && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-[600px] overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 text-center">
              <h3 className="text-xl font-bold text-slate-800 dark:text-white">Condicionamientos</h3>
            </div>

            <form onSubmit={guardarCondicionamiento} className="p-6 space-y-4 text-left text-xs">
              <h5 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
                <span className="diag-code-badge">{condDiag.codigo}</span>
                <span>{condDiag.patologia}</span>
              </h5>

              {/* Rango de Edad */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Rango de Edad:
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Edad Mínima</label>
                    <div className="flex">
                      <input
                        type="number"
                        min={0}
                        max={120}
                        value={condEdadMin}
                        onChange={e => setCondEdadMin(e.target.value)}
                        placeholder="Ej: 0"
                        className="flex-1 h-8 px-2.5 rounded-l border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                      />
                      <select
                        value={condTipoEdad}
                        onChange={e => setCondTipoEdad(e.target.value)}
                        className="h-8 px-2 rounded-r border border-l-0 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none"
                      >
                        <option value="A">Años</option>
                        <option value="M">Meses</option>
                        <option value="D">Días</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Edad Máxima</label>
                    <div className="flex">
                      <input
                        type="number"
                        min={0}
                        max={120}
                        value={condEdadMax}
                        onChange={e => setCondEdadMax(e.target.value)}
                        placeholder="Ej: 120"
                        className="flex-1 h-8 px-2.5 rounded-l border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                      />
                      <select
                        value={condTipoEdad}
                        onChange={e => setCondTipoEdad(e.target.value)}
                        className="h-8 px-2 rounded-r border border-l-0 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none"
                      >
                        <option value="A">Años</option>
                        <option value="M">Meses</option>
                        <option value="D">Días</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sexo Permitido */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Sexo Permitido:
                </label>
                <select
                  value={condSexo}
                  onChange={e => setCondSexo(e.target.value)}
                  className="w-full h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                >
                  <option value="ambos">Ambos</option>
                  <option value="H">Solo Hombres</option>
                  <option value="M">Solo Mujeres</option>
                </select>
              </div>

              {/* Condiciones Especiales */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Condiciones Especiales:
                </label>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={condEmbarazo}
                      onChange={e => setCondEmbarazo(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span className="text-slate-700 dark:text-slate-300">Requiere Embarazo</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={condPediatrico}
                      onChange={e => setCondPediatrico(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span className="text-slate-700 dark:text-slate-300">
                      Es Pediátrico (exclusivo de niños)
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={condAdulto}
                      onChange={e => setCondAdulto(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span className="text-slate-700 dark:text-slate-300">
                      Es de Adultos (exclusivo de adultos)
                    </span>
                  </label>
                </div>
              </div>

              {/* Notas */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Notas:
                </label>
                <textarea
                  rows={3}
                  value={condNotas}
                  onChange={e => setCondNotas(e.target.value)}
                  placeholder="Notas adicionales..."
                  className="w-full p-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-center gap-3 pt-3">
                <button
                  type="submit"
                  disabled={savingCond}
                  className="px-5 py-2 rounded font-semibold text-white text-xs transition cursor-pointer"
                  style={{ backgroundColor: '#28a745' }}
                >
                  {savingCond ? 'Guardando...' : 'Guardar'}
                </button>
                <button
                  type="button"
                  onClick={() => setCondModalOpen(false)}
                  className="px-5 py-2 rounded font-semibold text-white text-xs transition cursor-pointer"
                  style={{ backgroundColor: '#6c757d' }}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
