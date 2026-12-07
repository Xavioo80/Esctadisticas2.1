'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Search,
  Save,
  ArrowLeft,
  Sliders,
  FileText,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  X,
  Filter,
} from 'lucide-react';
import Swal, { showSuccess, showError, showConfirm } from '@/lib/sweetalert';

interface DiagnosticoCond {
  id: number;
  codigo: string;
  patologia: string;
  categoria: string;
  edad_minima: number;
  edad_maxima: number;
  tipo_edad: string;
  sexo_permitido: string;
  requiere_embarazo: number | boolean;
  es_pediatrico: number | boolean;
  es_adulto: number | boolean;
  condicion_defecto?: string;
  notas_validacion: string;
}

export default function CondicionamientosPage() {
  const [loading, setLoading] = useState(true);
  const [diagnosticos, setDiagnosticos] = useState<DiagnosticoCond[]>([]);
  const [categorias, setCategorias] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [reglasFilter, setReglasFilter] = useState(''); // 'con' | 'sin' | ''
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedRowId, setSavedRowId] = useState<number | null>(null);

  // Modal Condiciones Especiales
  const [modalCondOpen, setModalCondOpen] = useState(false);
  const [selectedDiag, setSelectedDiag] = useState<DiagnosticoCond | null>(null);
  const [condEmbarazo, setCondEmbarazo] = useState(false);
  const [condPediatrico, setCondPediatrico] = useState(false);
  const [condAdulto, setCondAdulto] = useState(false);

  // Modal Notas
  const [modalNotasOpen, setModalNotasOpen] = useState(false);
  const [notasTexto, setNotasTexto] = useState('');

  const fetchDiagnosticos = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/diagnosticos/condicionamientos');
      const data = await res.json();
      if (data.success) {
        setDiagnosticos(data.diagnosticos || []);
        setCategorias(data.categorias || []);
      }
    } catch (err) {
      console.error('Error fetching condicionamientos:', err);
      showError('Error', 'No se pudieron cargar los condicionamientos de diagnósticos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiagnosticos();
  }, []);

  const handleFieldChange = (id: number, field: keyof DiagnosticoCond, val: any) => {
    setDiagnosticos(prev =>
      prev.map(d => {
        if (d.id === id) {
          const updated = { ...d, [field]: val };
          // If changing tipo_edad on one, sync it
          if (field === 'tipo_edad') {
            updated.tipo_edad = val;
          }
          return updated;
        }
        return d;
      })
    );
  };

  const handleGuardarFila = async (diag: DiagnosticoCond) => {
    setSavingId(diag.id);
    try {
      const res = await fetch('/api/diagnosticos/condicionamientos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(diag),
      });
      const data = await res.json();
      if (data.success) {
        setSavedRowId(diag.id);
        setTimeout(() => setSavedRowId(null), 1500);
      } else {
        showError('Error al guardar', data.message);
      }
    } catch (err: any) {
      console.error(err);
      showError('Error', 'No se pudo guardar la regla');
    } finally {
      setSavingId(null);
    }
  };

  const handleRestablecerFila = async (diag: DiagnosticoCond) => {
    const confirm = await showConfirm(
      '¿Restablecer Fila?',
      `Se restablecerán los límites de edad y reglas para ${diag.codigo} a sus valores predeterminados (0 a 150 años, Ambos sexos).`,
      'Sí, restablecer',
      'Cancelar'
    );
    if (!confirm) return;

    const resetDiag: DiagnosticoCond = {
      ...diag,
      edad_minima: 0,
      edad_maxima: 150,
      tipo_edad: 'A',
      sexo_permitido: 'ambos',
      requiere_embarazo: 0,
      es_pediatrico: 0,
      es_adulto: 0,
      condicion_defecto: '',
      notas_validacion: '',
    };

    setDiagnosticos(prev => prev.map(d => (d.id === diag.id ? resetDiag : d)));
    await handleGuardarFila(resetDiag);
    showSuccess('Fila Restablecida', `Reglas de ${diag.codigo} restauradas.`);
  };

  const handleOpenCondiciones = (diag: DiagnosticoCond) => {
    setSelectedDiag(diag);
    setCondEmbarazo(Boolean(diag.requiere_embarazo));
    setCondPediatrico(Boolean(diag.es_pediatrico));
    setCondAdulto(Boolean(diag.es_adulto));
    setModalCondOpen(true);
  };

  const handleSaveCondiciones = () => {
    if (!selectedDiag) return;
    const updated: DiagnosticoCond = {
      ...selectedDiag,
      requiere_embarazo: condEmbarazo ? 1 : 0,
      es_pediatrico: condPediatrico ? 1 : 0,
      es_adulto: condAdulto ? 1 : 0,
    };
    setDiagnosticos(prev => prev.map(d => (d.id === selectedDiag.id ? updated : d)));
    setModalCondOpen(false);
    handleGuardarFila(updated);
  };

  const handleOpenNotas = (diag: DiagnosticoCond) => {
    setSelectedDiag(diag);
    setNotasTexto(diag.notas_validacion || '');
    setModalNotasOpen(true);
  };

  const handleSaveNotas = () => {
    if (!selectedDiag) return;
    const updated: DiagnosticoCond = {
      ...selectedDiag,
      notas_validacion: notasTexto.trim(),
    };
    setDiagnosticos(prev => prev.map(d => (d.id === selectedDiag.id ? updated : d)));
    setModalNotasOpen(false);
    handleGuardarFila(updated);
  };

  const handleGuardarTodos = async () => {
    Swal.fire({
      title: 'Guardando todas las reglas...',
      html: '<p class="text-xs text-slate-400">Actualizando catálogo maestro y sincronizando validaciones...</p>',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      const res = await fetch('/api/diagnosticos/condicionamientos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ condicionamientos: diagnosticos }),
      });
      const data = await res.json();
      Swal.close();

      if (data.success) {
        showSuccess('¡Guardado con Éxito!', `${data.guardados} diagnósticos actualizados correctamente.`);
      } else {
        showError('Error al guardar', data.message);
      }
    } catch (err: any) {
      Swal.close();
      console.error(err);
      showError('Error de red', 'Ocurrió un error al guardar los condicionamientos masivos');
    }
  };

  const filteredDiagnosticos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return diagnosticos.filter(d => {
      if (q) {
        const matchesCode = (d.codigo || '').toLowerCase().includes(q);
        const matchesName = (d.patologia || '').toLowerCase().includes(q);
        if (!matchesCode && !matchesName) return false;
      }

      if (catFilter && d.categoria !== catFilter) {
        return false;
      }

      if (reglasFilter) {
        const tieneVal =
          Number(d.edad_minima) !== 0 ||
          Number(d.edad_maxima) !== 150 ||
          d.sexo_permitido !== 'ambos' ||
          Boolean(d.requiere_embarazo) ||
          Boolean(d.es_pediatrico) ||
          Boolean(d.es_adulto) ||
          Boolean(d.notas_validacion);

        if (reglasFilter === 'con' && !tieneVal) return false;
        if (reglasFilter === 'sin' && tieneVal) return false;
      }

      return true;
    });
  }, [diagnosticos, search, catFilter, reglasFilter]);

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 p-3 sm:p-4 gap-3">
      {/* ── Header ────────────────────────────────────────────── */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-white leading-none">
                Condicionamientos y Reglas de Diagnósticos
              </h1>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                {filteredDiagnosticos.length} Diagnósticos
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Reglas epidemiológicas: límites de edad mínima/máxima, sexo permitido y condiciones especiales
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGuardarTodos}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Guardar Todos los Cambios</span>
          </button>
          <Link
            href="/diagnosticos"
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a Diagnósticos</span>
          </Link>
        </div>
      </header>

      {/* ── Toolbar / Filtros ─────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs shrink-0">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          {/* Búsqueda */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar por código CIE o nombre..."
              className="w-full h-8.5 pl-9 pr-3 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30"
            />
          </div>

          {/* Categoría */}
          <div className="min-w-[180px]">
            <select
              value={catFilter}
              onChange={e => setCatFilter(e.target.value)}
              className="w-full h-8.5 px-2.5 text-xs font-semibold rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500 uppercase"
            >
              <option value="">TODAS LAS CATEGORÍAS</option>
              {categorias.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Reglas / Validaciones */}
          <div className="min-w-[170px]">
            <select
              value={reglasFilter}
              onChange={e => setReglasFilter(e.target.value)}
              className="w-full h-8.5 px-2.5 text-xs font-semibold rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500 uppercase"
            >
              <option value="">TODAS LAS REGLAS</option>
              <option value="con">CON VALIDACIONES</option>
              <option value="sin">SIN VALIDACIONES</option>
            </select>
          </div>
        </div>
      </div>

      {loading && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/40 backdrop-blur-xs animate-overlay-fade pointer-events-none">
          <div className="flex items-center gap-3 px-5 py-3.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl shadow-2xl text-xs font-semibold animate-modal-enter">
            <span className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></span>
            <span>Cargando matriz de condicionamientos...</span>
          </div>
        </div>
      )}

      {/* ── Tabla Principal de Condicionamientos ─────────────── */}
      <div className="flex-1 overflow-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs relative custom-scrollbar table-responsive-container">
        <table className="w-full border-collapse text-xs select-text table-row-hover table-custom-font">
          <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 backdrop-blur-sm">
            <tr>
              <th className="py-2 px-3 text-center w-20 font-bold border-r border-slate-200 dark:border-slate-700">
                Código
              </th>
              <th className="py-2 px-3 text-left font-bold border-r border-slate-200 dark:border-slate-700">
                Diagnóstico
              </th>
              <th className="py-2 px-3 text-center w-32 font-bold border-r border-slate-200 dark:border-slate-700">
                Categoría
              </th>
              <th className="py-2 px-3 text-center w-40 font-bold border-r border-slate-200 dark:border-slate-700">
                Edad Mínima
              </th>
              <th className="py-2 px-3 text-center w-40 font-bold border-r border-slate-200 dark:border-slate-700">
                Edad Máxima
              </th>
              <th className="py-2 px-3 text-center w-28 font-bold border-r border-slate-200 dark:border-slate-700">
                Sexo
              </th>
              <th className="py-2 px-3 text-center w-32 font-bold border-r border-slate-200 dark:border-slate-700" title="Valor automático de Condición (N/S) al escribir este código en Ingresos">
                Cond. Defecto
              </th>
              <th className="py-2 px-3 text-center w-36 font-bold">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredDiagnosticos.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  No se encontraron diagnósticos con los filtros aplicados.
                </td>
              </tr>
            ) : (
              filteredDiagnosticos.map(d => {
                const isSaved = savedRowId === d.id;
                const hasSpecialCond = Boolean(d.requiere_embarazo || d.es_pediatrico || d.es_adulto);
                const hasNotas = Boolean(d.notas_validacion);

                return (
                  <tr
                    key={d.id}
                    className={`transition-colors ${
                      isSaved
                        ? 'bg-emerald-500/15'
                        : ''
                    }`}
                  >
                    {/* Código */}
                    <td className="py-1.5 px-3 text-center border-r border-slate-200 dark:border-slate-800">
                      <span className="font-mono font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] border border-blue-500/20">
                        {d.codigo}
                      </span>
                    </td>

                    {/* Patología */}
                    <td className="py-1.5 px-3 font-semibold uppercase text-slate-900 dark:text-slate-100 border-r border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-1.5">
                        <span>{d.patologia}</span>
                        {hasSpecialCond && (
                          <span
                            className="w-2 h-2 rounded-full bg-cyan-500 shrink-0"
                            title="Tiene condiciones especiales"
                          />
                        )}
                        {hasNotas && (
                          <span
                            className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                            title="Tiene notas de validación"
                          />
                        )}
                      </div>
                    </td>

                    {/* Categoría */}
                    <td className="py-1.5 px-3 text-center border-r border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 uppercase">
                        {d.categoria || 'GENERAL'}
                      </span>
                    </td>

                    {/* Edad Mínima */}
                    <td className="py-1.5 px-2 text-center border-r border-slate-200 dark:border-slate-800">
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={150}
                          value={d.edad_minima ?? 0}
                          onChange={e => handleFieldChange(d.id, 'edad_minima', e.target.value)}
                          className="w-13 h-7 text-center font-bold rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs outline-none focus:border-blue-500"
                        />
                        <select
                          value={d.tipo_edad || 'A'}
                          onChange={e => handleFieldChange(d.id, 'tipo_edad', e.target.value)}
                          className="h-7 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 px-1 outline-none"
                        >
                          <option value="A">Años</option>
                          <option value="M">Meses</option>
                          <option value="D">Días</option>
                        </select>
                      </div>
                    </td>

                    {/* Edad Máxima */}
                    <td className="py-1.5 px-2 text-center border-r border-slate-200 dark:border-slate-800">
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={150}
                          value={d.edad_maxima ?? 150}
                          onChange={e => handleFieldChange(d.id, 'edad_maxima', e.target.value)}
                          className="w-13 h-7 text-center font-bold rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs outline-none focus:border-blue-500"
                        />
                        <select
                          value={d.tipo_edad || 'A'}
                          onChange={e => handleFieldChange(d.id, 'tipo_edad', e.target.value)}
                          className="h-7 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 px-1 outline-none"
                        >
                          <option value="A">Años</option>
                          <option value="M">Meses</option>
                          <option value="D">Días</option>
                        </select>
                      </div>
                    </td>

                    {/* Sexo Permitido */}
                    <td className="py-1.5 px-2 text-center border-r border-slate-200 dark:border-slate-800">
                      <select
                        value={d.sexo_permitido || 'ambos'}
                        onChange={e => handleFieldChange(d.id, 'sexo_permitido', e.target.value)}
                        className="h-7 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 px-1.5 outline-none uppercase"
                      >
                        <option value="ambos">Ambos</option>
                        <option value="H">Masculino</option>
                        <option value="M">Femenino</option>
                      </select>
                    </td>

                    {/* Condición por Defecto (Vacío / N / S) */}
                    <td className="py-1.5 px-2 text-center border-r border-slate-200 dark:border-slate-800">
                      <select
                        value={d.condicion_defecto || ''}
                        onChange={e => handleFieldChange(d.id, 'condicion_defecto', e.target.value)}
                        className="h-7 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 px-1.5 outline-none"
                      >
                        <option value="">Vacío (Manual)</option>
                        <option value="N">N (Nuevo)</option>
                        <option value="S">S (Subs.)</option>
                      </select>
                    </td>

                    {/* Acciones */}
                    <td className="py-1.5 px-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        {/* Condiciones Especiales Modal */}
                        <button
                          type="button"
                          onClick={() => handleOpenCondiciones(d)}
                          title="Condiciones Especiales"
                          className={`w-7 h-7 rounded flex items-center justify-center transition ${
                            hasSpecialCond
                              ? 'bg-cyan-500/20 text-cyan-500 hover:bg-cyan-500/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-cyan-500'
                          }`}
                        >
                          <Sliders className="w-3.5 h-3.5" />
                        </button>

                        {/* Notas Modal */}
                        <button
                          type="button"
                          onClick={() => handleOpenNotas(d)}
                          title="Notas de Validación"
                          className={`w-7 h-7 rounded flex items-center justify-center transition ${
                            hasNotas
                              ? 'bg-amber-500/20 text-amber-500 hover:bg-amber-500/30'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-amber-500'
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>

                        {/* Guardar Fila */}
                        <button
                          type="button"
                          onClick={() => handleGuardarFila(d)}
                          disabled={savingId === d.id}
                          title="Guardar fila"
                          className="w-7 h-7 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 flex items-center justify-center transition"
                        >
                          <Save className="w-3.5 h-3.5" />
                        </button>

                        {/* Restablecer Fila */}
                        <button
                          type="button"
                          onClick={() => handleRestablecerFila(d)}
                          title="Restablecer a valores iniciales"
                          className="w-7 h-7 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500/25 flex items-center justify-center transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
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

      {/* ── Modal Condiciones Especiales ────────────────────────── */}
      {modalCondOpen && selectedDiag && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-overlay-fade">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-modal-enter">
            {/* Header */}
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    Condiciones Especiales - {selectedDiag.codigo}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate max-w-[280px]">
                    {selectedDiag.patologia}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalCondOpen(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-3 text-xs">
              <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 cursor-pointer hover:border-cyan-500/50 transition">
                <input
                  type="checkbox"
                  checked={condEmbarazo}
                  onChange={e => setCondEmbarazo(e.target.checked)}
                  className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500"
                />
                <div>
                  <strong className="block text-slate-900 dark:text-white font-bold">
                    Requiere Embarazo
                  </strong>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Exige marcar o verificar condición de embarazo en el registro
                  </span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 cursor-pointer hover:border-cyan-500/50 transition">
                <input
                  type="checkbox"
                  checked={condPediatrico}
                  onChange={e => setCondPediatrico(e.target.checked)}
                  className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500"
                />
                <div>
                  <strong className="block text-slate-900 dark:text-white font-bold">
                    Es Pediátrico
                  </strong>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Aplica exclusivamente al rango de atención de pediatría
                  </span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 cursor-pointer hover:border-cyan-500/50 transition">
                <input
                  type="checkbox"
                  checked={condAdulto}
                  onChange={e => setCondAdulto(e.target.checked)}
                  className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500"
                />
                <div>
                  <strong className="block text-slate-900 dark:text-white font-bold">
                    Es Adulto Mayor
                  </strong>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Diagnóstico vinculado al programa de Adulto Mayor
                  </span>
                </div>
              </label>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 bg-slate-100 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalCondOpen(false)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveCondiciones}
                className="px-4 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition"
              >
                Guardar Condiciones
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Notas de Validación ───────────────────────────── */}
      {modalNotasOpen && selectedDiag && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-overlay-fade">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-modal-enter">
            {/* Header */}
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    Notas de Validación - {selectedDiag.codigo}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate max-w-[280px]">
                    {selectedDiag.patologia}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalNotasOpen(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-2 text-xs">
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                Notas, excepciones o advertencias al registrar este diagnóstico:
              </label>
              <textarea
                rows={4}
                value={notasTexto}
                onChange={e => setNotasTexto(e.target.value)}
                placeholder="Escriba notas, excepciones o criterios clínicos de validación..."
                className="w-full p-3 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30"
              />
            </div>

            {/* Footer */}
            <div className="px-5 py-3 bg-slate-100 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalNotasOpen(false)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveNotas}
                className="px-4 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition"
              >
                Guardar Notas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
