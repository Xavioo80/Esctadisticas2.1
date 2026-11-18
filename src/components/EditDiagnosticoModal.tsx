'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { X, Save, Trash2, Stethoscope, Loader2, AlertTriangle, Search } from 'lucide-react';
import { DiagnosticoItem, ValidacionDiagnostico } from '@/app/ingresos/create/types';
import { resolverTextoDiagnostico } from '@/app/ingresos/create/utils';
import ModalBuscadores from '@/app/ingresos/create/ModalBuscadores';
import { validateDiagnosticoAgainstCondicionamientos } from '@/lib/condicionamientosValidation';

export interface DiagnosticoRowData {
  id: number | string;
  registro_id?: number | string;
  diag_index?: number;
  num_diag?: string;
  numero?: string;
  fecha?: string;
  nombre_paciente?: string;
  cod_cie: string;
  diagnostico: string;
  condicion: string;
}

interface EditDiagnosticoModalProps {
  isOpen: boolean;
  record: DiagnosticoRowData | null;
  onClose: () => void;
  onUpdated: (updated: { id: number | string; cod_cie: string; diagnostico: string; condicion: string }) => void;
  onDeleted: (deletedId: number | string) => void;
}

export default function EditDiagnosticoModal({
  isOpen,
  record,
  onClose,
  onUpdated,
  onDeleted,
}: EditDiagnosticoModalProps) {
  const [codCie, setCodCie] = useState('');
  const [diagnostico, setDiagnostico] = useState('');
  const [condicion, setCondicion] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [diagnosticosList, setDiagnosticosList] = useState<DiagnosticoItem[]>([]);
  const [validacionesDiagnosticos, setValidacionesDiagnosticos] = useState<ValidacionDiagnostico[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [patientCtx, setPatientCtx] = useState<{ sexo?: string; edad?: string | number; tipo?: string; pg_emb?: string }>({});
  const [showBuscador, setShowBuscador] = useState(false);
  const [ignoreCondWarnings, setIgnoreCondWarnings] = useState(false);

  useEffect(() => {
    if (isOpen && record) {
      setCodCie(record.cod_cie || '');
      setDiagnostico(record.diagnostico || '');
      setCondicion(record.condicion || '');
      setConfirmDelete(false);
      setErrorMsg(null);
      setIgnoreCondWarnings(false);
    }
  }, [isOpen, record]);

  useEffect(() => {
    if (!isOpen || catalogLoaded) return;
    let active = true;
    fetch('/api/ingresos/catalogo')
      .then((res) => res.json())
      .then((json) => {
        if (!active || !json.success) return;
        setDiagnosticosList(json.diagnosticos || []);
        setValidacionesDiagnosticos(json.validacionesDiagnosticos || []);
        setCatalogLoaded(true);
      })
      .catch((err) => console.warn('Error cargando catálogo Dx:', err));
    return () => {
      active = false;
    };
  }, [isOpen, catalogLoaded]);

  useEffect(() => {
    if (!isOpen || !record?.registro_id) {
      setPatientCtx({});
      return;
    }
    let active = true;
    fetch(`/api/registrosat1?id=${encodeURIComponent(String(record.registro_id))}`)
      .then((res) => res.json())
      .then((json) => {
        if (!active || !json.success || !json.record) return;
        setPatientCtx({
          sexo: json.record.sexo,
          edad: json.record.edad,
          tipo: json.record.tipo,
          pg_emb: json.record.pg_emb,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, record?.registro_id]);

  const condicionamientoWarnings = useMemo(() => {
    if (!codCie.trim() || validacionesDiagnosticos.length === 0) return [];
    return validateDiagnosticoAgainstCondicionamientos({
      codigo: codCie,
      sexo: patientCtx.sexo,
      edad: patientCtx.edad,
      tipo: patientCtx.tipo,
      pg_emb: patientCtx.pg_emb,
      validaciones: validacionesDiagnosticos,
    });
  }, [codCie, patientCtx, validacionesDiagnosticos]);

  if (!isOpen || !record) return null;

  const diagIndex =
    record.diag_index ||
    (record.num_diag ? Number(String(record.num_diag).replace(/^D/i, '')) : 1) ||
    1;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || deleting) return;
    if (!codCie.trim() && !diagnostico.trim()) {
      setErrorMsg('Debe ingresar el código CIE-10 o el nombre del diagnóstico.');
      return;
    }
    if (condicionamientoWarnings.length > 0 && !ignoreCondWarnings) {
      setErrorMsg('Existen advertencias de condicionamientos. Corrija el diagnóstico o confirme guardar de todas formas.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/informesat1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update-diagnostico',
          id: record.id,
          registro_id: record.registro_id,
          diag_index: diagIndex,
          cod_cie: codCie.trim(),
          diagnostico: diagnostico.trim(),
          condicion: condicion.trim().toUpperCase(),
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.message || 'No se pudo actualizar el diagnóstico.');
        return;
      }
      onUpdated({
        id: record.id,
        cod_cie: codCie.trim(),
        diagnostico: diagnostico.trim(),
        condicion: condicion.trim().toUpperCase(),
      });
      onClose();
    } catch (err) {
      console.error('Error al actualizar diagnóstico:', err);
      setErrorMsg('Error de conexión al guardar.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (saving || deleting) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/informesat1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete-diagnostico',
          id: record.id,
          registro_id: record.registro_id,
          diag_index: diagIndex,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.message || 'No se pudo eliminar el diagnóstico.');
        return;
      }
      onDeleted(record.id);
      onClose();
    } catch (err) {
      console.error('Error al eliminar diagnóstico:', err);
      setErrorMsg('Error de conexión al eliminar.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Stethoscope size={17} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                Editar Diagnóstico
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-extrabold bg-blue-100 dark:bg-sky-900/60 text-blue-700 dark:text-sky-300">
                  D{diagIndex}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {record.nombre_paciente || 'Paciente'} {record.fecha ? `• ${record.fecha}` : ''} {record.numero ? `• N° ${record.numero}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="p-5 space-y-4">
          {errorMsg && (
            <div className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Código CIE-10
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={codCie}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setCodCie(val);
                    if (val.trim() && diagnosticosList.length > 0) {
                      const pat = resolverTextoDiagnostico(val.trim(), diagnosticosList);
                      if (pat) setDiagnostico(pat);
                    }
                  }}
                  placeholder="Ej. 55"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono font-bold text-blue-700 dark:text-sky-300 focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                />
                <button
                  type="button"
                  onClick={() => setShowBuscador(true)}
                  title="Buscar diagnóstico CIE-10"
                  className="px-2.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Search size={14} />
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                Condición
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={condicion}
                  onChange={(e) => setCondicion(e.target.value)}
                  placeholder="S / N"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-bold text-amber-600 dark:text-amber-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {['S', 'N'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setCondicion(opt)}
                    className={`px-3 py-2 rounded-lg text-xs font-extrabold border cursor-pointer transition-colors ${
                      condicion.trim().toUpperCase() === opt
                        ? 'bg-amber-500 border-amber-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
              Diagnóstico
            </label>
            <input
              type="text"
              value={diagnostico}
              onChange={(e) => setDiagnostico(e.target.value.toUpperCase())}
              placeholder="Nombre del diagnóstico..."
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
            />
          </div>

          {condicionamientoWarnings.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-amber-800 dark:text-amber-300 text-xs space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle size={14} className="shrink-0 text-amber-500" />
                <span>Validación de Condicionamientos:</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {condicionamientoWarnings.map((w, idx) => (
                  <li key={idx}>
                    {w.message}
                    {w.notas ? <span className="opacity-80"> ({w.notas})</span> : null}
                  </li>
                ))}
              </ul>
              <label className="flex items-center gap-2 pt-1 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={ignoreCondWarnings}
                  onChange={(e) => setIgnoreCondWarnings(e.target.checked)}
                  className="rounded border-amber-400"
                />
                <span>Confirmar guardar ignorando advertencia</span>
              </label>
            </div>
          )}

          {/* Confirmación de eliminación */}
          {confirmDelete && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 space-y-2">
              <div className="flex items-start gap-2 text-rose-700 dark:text-rose-300 text-xs">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>
                  Solo se eliminará este diagnóstico (<strong>D{diagIndex}</strong>: código, diagnóstico y condición) en Informes AT1 y Registros AT1. El resto del registro del paciente permanecerá intacto.
                </span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                >
                  No, cancelar
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-3 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                  Sí, eliminar diagnóstico
                </button>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={saving || deleting}
                className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 size={13} /> Eliminar Diagnóstico
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving || deleting}
                className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || deleting}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                Guardar Cambios
              </button>
            </div>
          </div>
        </form>
      </div>

      <ModalBuscadores
        type={showBuscador ? 'diagnosticos' : null}
        onClose={() => setShowBuscador(false)}
        medicosList={[]}
        diagnosticosList={diagnosticosList}
        coloniasList={[]}
        referenciasList={[]}
        onSelectMedico={() => {}}
        onSelectDiagnostico={(d) => {
          setCodCie(d.codigo);
          setDiagnostico(d.patologia);
          if (!condicion) setCondicion('N');
        }}
        onSelectColonia={() => {}}
        onSelectReferencia={() => {}}
      />
    </div>
  );
}

