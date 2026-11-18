'use client';

import React, { useState, useEffect, useRef, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Save,
  Check,
  UserCheck,
  Stethoscope,
  MapPin,
  ExternalLink,
  Trash2,
  Calendar,
  Layers,
  Plus
} from 'lucide-react';
import { RowData, MedicoItem, DiagnosticoItem, ColoniaItem, ValidacionDiagnostico } from '@/app/ingresos/create/types';
import {
  getEpidemiologicalWeek,
  parseDateString,
  calcularConversionEdad,
  calcularRangos,
  calcularPgEmbYSm,
  detectarEmbarazo,
  resolverDiagnosticoSaludMental,
  applyFechaNacimientoToRow,
  applyIngresoCellMutation,
} from '@/app/ingresos/create/utils';
import ModalBuscadores from '@/app/ingresos/create/ModalBuscadores';
import ModalObservacionesValidacion, { ObservacionItem } from '@/app/ingresos/create/ModalObservacionesValidacion';

interface PageProps {
  params: Promise<{
    fecha: string;
    medico: string;
  }>;
}

export default function DetallesMedicoPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const router = useRouter();
  const fechaParam = decodeURIComponent(resolvedParams.fecha);
  const medicoParam = decodeURIComponent(resolvedParams.medico);

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<RowData[]>([]);
  const [activeRow, setActiveRow] = useState<number>(0);
  const [activeCol, setActiveCol] = useState<string>('identidad');
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [medicoNombre, setMedicoNombre] = useState(medicoParam);
  const [fechaDisplay, setFechaDisplay] = useState(fechaParam);

  // Catálogos
  const [medicosList, setMedicosList] = useState<MedicoItem[]>([]);
  const [diagnosticosList, setDiagnosticosList] = useState<DiagnosticoItem[]>([]);
  const [coloniasList, setColoniasList] = useState<ColoniaItem[]>([]);
  const [referenciasList, setReferenciasList] = useState<string[]>([]);
  const [validacionesList, setValidacionesList] = useState<ValidacionDiagnostico[]>([]);

  // Modales
  const [modalBuscador, setModalBuscador] = useState<'medicos' | 'diagnosticos' | 'colonias' | 'referencias' | null>(null);
  const [activeDiagnosticSlot, setActiveDiagnosticSlot] = useState<number>(1);
  const [validationObservations, setValidationObservations] = useState<ObservacionItem[]>([]);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [toastNotification, setToastNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const identidadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!toastNotification) return;
    const t = setTimeout(() => setToastNotification(null), 3500);
    return () => clearTimeout(t);
  }, [toastNotification]);

  useEffect(() => {
    return () => {
      if (identidadTimerRef.current) clearTimeout(identidadTimerRef.current);
    };
  }, []);

  // Estadísticas del lote
  const [stats, setStats] = useState({
    total: 0,
    porJornada: {} as Record<string, number>,
  });

  // Cargar catálogo de referencias y datos de la fecha/médico
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        // 1. Cargar catálogo
        const catRes = await fetch('/api/ingresos/catalogo');
        if (catRes.ok) {
          const cat = await catRes.json();
          if (cat.success) {
            setMedicosList(cat.medicos || []);
            setDiagnosticosList(cat.diagnosticos || []);
            setColoniasList(cat.colonias || []);
            setReferenciasList((cat.referencias || []).map((r: any) => typeof r === 'string' ? r : r.nombre));
            setValidacionesList(cat.validacionesDiagnosticos || cat.validaciones || []);
          }
        }

        // 2. Cargar detalles de este médico en esta fecha (soportando ?ids=... de un envío específico)
        const idsParam =
          typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('ids') : null;
        const detRes = await fetch(
          `/api/ingresos/detalles?fecha=${encodeURIComponent(fechaParam)}&medico=${encodeURIComponent(medicoParam)}${
            idsParam ? `&ids=${encodeURIComponent(idsParam)}` : ''
          }`
        );
        if (detRes.ok) {
          const det = await detRes.json();
          if (det.success) {
            setRows(det.registros || []);
            setMedicoNombre(det.medicoNombre || medicoParam);
            if (det.registros?.[0]?.fecha) {
              setFechaDisplay(det.registros[0].fecha);
            }
            setStats({
              total: det.estadisticas?.total_registros || det.registros?.length || 0,
              porJornada: det.estadisticas?.por_jornada || {},
            });
          }
        }
      } catch (err) {
        console.error('Error loading doctor details:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [fechaParam, medicoParam]);

  // Manejador de teclado para atajos Alt+M, Alt+D, Alt+C, Alt+R
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) {
        const key = e.key.toUpperCase();
        if (key === 'M') {
          e.preventDefault();
          setModalBuscador('medicos');
        } else if (key === 'D') {
          e.preventDefault();
          setModalBuscador('diagnosticos');
        } else if (key === 'C') {
          e.preventDefault();
          setModalBuscador('colonias');
        } else if (key === 'R') {
          e.preventDefault();
          setModalBuscador('referencias');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Búsqueda automática de DNI (compatible con 13 dígitos en tiempo real y al salir del campo)
  const lookupIdentidadAndApply = async (rowIndex: number, rawDni?: string) => {
    const dniSource = rawDni ?? rows[rowIndex]?.identidad;
    if (!dniSource) return;
    const cleanDni = String(dniSource).replace(/\D/g, '');
    if (cleanDni.length < 5) return;

    try {
      const res = await fetch(`/api/ingresos/buscar-identidad?identidad=${encodeURIComponent(String(dniSource).trim())}`);
      if (!res.ok) return;
      const json = await res.json();
      const p = json.data || json.paciente || (json.encontrado ? json : null);
      if (json.success && json.encontrado !== false && p && (p.nombre_paciente || p.nombre_completo)) {
        setHasChanges(true);
        setRows((prev) => {
          const copy = [...prev];
          if (!copy[rowIndex]) return prev;
          const updated = { ...copy[rowIndex] };
          const nombre = p.nombre_paciente || p.nombre_completo;
          if (nombre) updated.nombre_paciente = String(nombre).toUpperCase();
          if (p.telefono) updated.telefono = String(p.telefono);
          if (p.sexo) updated.sexo = String(p.sexo).toUpperCase().startsWith('H') ? 'H' : 'M';
          if (p.fecha_nacimiento) updated.fecha_nacimiento = String(p.fecha_nacimiento);
          if (p.edad !== undefined && p.edad !== null && p.edad !== '') {
            updated.edad = String(p.edad);
            if (p.tipo) updated.tipo = String(p.tipo).toUpperCase();
          } else if (updated.fecha_nacimiento) {
            applyFechaNacimientoToRow(updated, updated.fecha_nacimiento);
          }
          if (p.etnia) updated.etnia = String(p.etnia).toUpperCase();
          if (p.colonia) updated.colonia = String(p.colonia).toUpperCase();
          if (p.cod_col) {
            updated.cod_col = String(p.cod_col).toUpperCase();
          } else if (updated.colonia) {
            const foundCol = coloniasList.find((c) => c.COLONIA.toUpperCase() === updated.colonia.toUpperCase());
            if (foundCol) updated.cod_col = foundCol.COD_COL;
          }

          calcularConversionEdad(updated);
          calcularRangos(updated);
          calcularPgEmbYSm(updated, diagnosticosList);

          copy[rowIndex] = updated;
          return copy;
        });
        setToastNotification({
          message: `✅ Paciente encontrado: ${p.nombre_paciente || p.nombre_completo} (${json.origen || 'BD'})`,
          type: 'success',
        });
      }
    } catch (e) {
      console.warn('Error al autocompletar DNI:', e);
    }
  };

  // Actualizar una celda específica con toda la lógica de Ingresos Create
  const handleCellChange = (rowIndex: number, field: string, value: any) => {
    setHasChanges(true);
    let pendingLookupDni: string | undefined;
    let pendingWarning: string | undefined;

    setRows((prev) => {
      const copy = [...prev];
      if (!copy[rowIndex]) return prev;

      const result = applyIngresoCellMutation(copy[rowIndex], field, String(value ?? ''), {
        medicosList,
        coloniasList,
        diagnosticosList,
        validacionesList,
      });
      if (result.reject) return prev;

      pendingLookupDni = result.lookupDni;
      pendingWarning = result.warning;
      copy[rowIndex] = result.row;
      return copy;
    });

    if (pendingWarning) {
      setToastNotification({ message: `⚠️ ${pendingWarning}`, type: 'error' });
    }
    if (pendingLookupDni) {
      if (identidadTimerRef.current) clearTimeout(identidadTimerRef.current);
      const targetDni = pendingLookupDni;
      identidadTimerRef.current = setTimeout(() => {
        lookupIdentidadAndApply(rowIndex, targetDni);
      }, 120);
    }
  };

  const handleDniBlur = async (rowIndex: number) => {
    await lookupIdentidadAndApply(rowIndex);
  };

  // Eliminar una fila individualmente
  const handleEliminarFila = async (index: number) => {
    const row = rows[index];
    if (!confirm(`¿Eliminar la fila #${row.numero || index + 1} (${row.nombre_paciente || 'Sin paciente'})? Esta acción es permanente.`)) {
      return;
    }

    if (row.id) {
      try {
        const res = await fetch(`/api/ingresos/${row.id}`, { method: 'DELETE' });
        const data = await res.json();
        if (!data.success) {
          alert(data.message || 'Error al eliminar el registro');
          return;
        }
      } catch (err) {
        alert('Error de conexión al eliminar');
        return;
      }
    }

    setRows((prev) => {
      const copy = prev.filter((_, i) => i !== index);
      return copy.map((r, i) => ({ ...r, numero: i + 1 }));
    });
    setStats((s) => ({ ...s, total: Math.max(0, s.total - 1) }));
    setHasChanges(true);
  };

  // Validaciones antes de guardar
  const validarTabla = (): ObservacionItem[] => {
    const obs: ObservacionItem[] = [];
    rows.forEach((r, idx) => {
      const filaNum = r.numero || idx + 1;
      const issues: { msg: string; field: string }[] = [];

      if (!r.fecha) issues.push({ field: 'fecha', msg: 'Falta la Fecha de atención' });
      if (!r.cm && !r.medico) issues.push({ field: 'medico', msg: 'Falta el Médico asignado' });
      if (!r.identidad) issues.push({ field: 'identidad', msg: 'Falta el DNI / Identidad' });

      for (let k = 1; k <= 7; k++) {
        const cod = r[`cod_${k}`];
        const cond = r[`cond_${k}`];
        if (cod && !cond) issues.push({ field: `cond_${k}`, msg: `Dx #${k} (${cod}) no tiene Condición` });
        if (!cod && cond) issues.push({ field: `cod_${k}`, msg: `Tiene Condición pero falta Código Dx #${k}` });

        if (cod && validacionesList.length > 0) {
          const rule = validacionesList.find((v) => v.codigo.toUpperCase() === String(cod).toUpperCase());
          if (rule) {
            if (rule.sexo_permitido && rule.sexo_permitido !== 'ambos' && r.sexo) {
              if (rule.sexo_permitido === 'H' && r.sexo !== 'H') {
                issues.push({ field: `cod_${k}`, msg: `Dx ${cod} es exclusivo de pacientes HOMBRES` });
              }
              if ((rule.sexo_permitido === 'M' || rule.sexo_permitido === 'F') && r.sexo !== 'M') {
                issues.push({ field: `cod_${k}`, msg: `Dx ${cod} es exclusivo de pacientes MUJERES` });
              }
            }
            if (rule.requiere_embarazo && r.pg_emb !== 'EMBARAZADA') {
              issues.push({ field: `cod_${k}`, msg: `Dx ${cod} requiere paciente EMBARAZADA (PG_EMB)` });
            }
          }
        }
      }

      if (issues.length > 0) {
        obs.push({ index: idx, fila: filaNum, errores: issues });
      }
    });
    return obs;
  };

  // Guardar cambios en lote
  const handleGuardarCambios = async (forzar = false) => {
    if (!forzar) {
      const obs = validarTabla();
      if (obs.length > 0) {
        setValidationObservations(obs);
        setShowValidationModal(true);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch('/api/ingresos/update-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows }),
      });

      const data = await res.json();
      if (data.success) {
        setHasChanges(false);
        setShowValidationModal(false);
        alert(`¡Guardado exitoso! ${data.message}`);
      } else {
        alert(`Error al guardar: ${data.message || 'Verifique los datos'}`);
      }
    } catch (err: any) {
      alert(`Error de conexión: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSelectMedico = (m: MedicoItem) => {
    if (activeRow >= 0 && activeRow < rows.length) {
      handleCellChange(activeRow, 'cm', m.COD_MED);
      handleCellChange(activeRow, 'medico', m.NOM_MED);
      handleCellChange(activeRow, 'prof', m.ESPECIALIDAD || 'MEDICO');
      if (m.JORNADA) handleCellChange(activeRow, 'jornada', m.JORNADA);
    }
    setModalBuscador(null);
  };

  const handleSelectDiagnostico = (d: DiagnosticoItem) => {
    if (activeRow >= 0 && activeRow < rows.length) {
      handleCellChange(activeRow, `cod_${activeDiagnosticSlot}`, d.codigo);
      handleCellChange(activeRow, `diagnostico_${activeDiagnosticSlot}`, d.patologia);
    }
    setModalBuscador(null);
  };

  const handleSelectColonia = (c: ColoniaItem) => {
    if (activeRow >= 0 && activeRow < rows.length) {
      handleCellChange(activeRow, 'cod_col', c.COD_COL);
      handleCellChange(activeRow, 'colonia', c.COLONIA);
    }
    setModalBuscador(null);
  };

  const handleSelectReferencia = (r: string) => {
    if (activeRow >= 0 && activeRow < rows.length) {
      handleCellChange(activeRow, 'referido_a', r);
    }
    setModalBuscador(null);
  };

  return (
    <div className="h-full min-h-0 flex flex-col bg-[var(--bg-primary)] rounded-lg border border-[var(--border-color)] overflow-hidden font-sans text-xs">
      
      {/* ENCABEZADO */}
      <div className="bg-[var(--bg-surface)] border-b border-[var(--border-color)] px-4 py-2.5 flex items-center justify-between shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/ingresos"
            className="h-8 px-3 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-all cursor-pointer font-medium"
          >
            <ArrowLeft size={13} />
            <span>Volver a Lotes</span>
          </Link>

          <div className="h-4 w-[1px] bg-[var(--border-color)]" />

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[3px] bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400 flex items-center justify-center font-bold shadow-xs">
              <Stethoscope size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-[var(--text-primary)] leading-tight">
                  Detalles Médico: {medicoNombre}
                </h1>
                <span className="px-2 py-0.5 rounded-[3px] bg-blue-500/10 text-blue-700 dark:text-blue-300 font-semibold text-[10px] border border-blue-500/20">
                  {fechaDisplay}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] font-normal leading-none mt-0.5">
                Edición directa y sincronizada en tiempo real con la base de datos sanitaria
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-[3px] bg-[var(--bg-surface-elevated)] border border-[var(--border-color)] shadow-xs">
            <span className="text-[11px] text-[var(--text-muted)] font-medium">Total Atenciones:</span>
            <span className="text-xs font-bold text-[var(--text-primary)]">{rows.length}</span>
          </div>

          <button
            type="button"
            onClick={() => handleGuardarCambios(false)}
            disabled={saving}
            className={`h-8 px-4 rounded-[3px] flex items-center gap-1.5 font-medium transition-all shadow-sm cursor-pointer ${
              hasChanges
                ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/20'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20'
            }`}
          >
            {saving ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : hasChanges ? (
              <Save size={14} />
            ) : (
              <Check size={14} />
            )}
            <span>{hasChanges ? 'Guardar Cambios' : 'Cambios Guardados'}</span>
          </button>
        </div>
      </div>

      {/* TABLA SPREADSHEET */}
      <div className="flex-1 min-h-0 overflow-auto custom-scrollbar table-responsive-container relative border-b border-[var(--border-color)] bg-[var(--bg-primary)]">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full space-y-2 text-[var(--text-muted)]">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs">Cargando registros del médico...</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full space-y-3 text-[var(--text-muted)]">
            <Layers size={36} className="opacity-40" />
            <p className="text-sm font-medium">No se encontraron atenciones registradas para este médico en esta fecha.</p>
            <Link
              href={`/ingresos/create?fecha=${fechaParam}&medico=${encodeURIComponent(medicoParam)}`}
              className="px-3 py-1.5 rounded-[3px] bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium flex items-center gap-1.5 shadow-sm"
            >
              <Plus size={13} />
              <span>Registrar Paciente Ahora</span>
            </Link>
          </div>
        ) : (
          <table className="w-full border-collapse text-[11.5px] select-text table-crosshair table-custom-font">
            <thead className="sticky top-0 z-20 bg-[var(--bg-surface-elevated)] border-b-2 border-[var(--border-color)] text-[var(--text-secondary)] uppercase font-bold tracking-wider text-[10px]">
              <tr>
                <th className="sticky-frozen-left sticky left-0 z-30 bg-[var(--bg-surface-elevated)] w-10 min-w-10 text-center px-1 py-1.5 border-r border-[var(--border-color)]">
                  #
                </th>
                <th className="w-14 min-w-14 px-1.5 py-1.5 border-r border-[var(--border-subtle)] text-center">N°</th>
                <th className="w-16 min-w-16 px-1.5 py-1.5 border-r border-[var(--border-subtle)] text-center">CM</th>
                <th className="w-48 min-w-48 px-2 py-1.5 border-r border-[var(--border-subtle)] text-left">Médico</th>
                <th className="w-24 min-w-24 px-1.5 py-1.5 border-r border-[var(--border-subtle)] text-center">Fecha</th>
                <th className="w-12 min-w-12 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center">SE</th>
                <th className="w-20 min-w-20 px-1.5 py-1.5 border-r border-[var(--border-subtle)] text-left">Exp</th>
                <th className="w-36 min-w-36 px-2 py-1.5 border-r border-[var(--border-subtle)] text-left">Identidad</th>
                <th className="w-64 min-w-64 px-2 py-1.5 border-r border-[var(--border-subtle)] text-left">Nombre Paciente</th>
                <th className="w-24 min-w-24 px-1.5 py-1.5 border-r border-[var(--border-subtle)] text-left">Teléfono</th>
                <th className="w-24 min-w-24 px-1.5 py-1.5 border-r border-[var(--border-subtle)] text-center">F. Nac</th>
                <th className="w-12 min-w-12 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center">Sexo</th>
                <th className="w-12 min-w-12 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center">Edad</th>
                <th className="w-12 min-w-12 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center">Tipo</th>
                <th className="w-32 min-w-32 px-2 py-1.5 border-r border-[var(--border-subtle)] text-left">Rango</th>
                <th className="w-16 min-w-16 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center">Cod Col</th>
                <th className="w-48 min-w-48 px-2 py-1.5 border-r border-[var(--border-subtle)] text-left">Colonia</th>
                <th className="w-16 min-w-16 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center bg-blue-500/5">Cod 1</th>
                <th className="w-56 min-w-56 px-2 py-1.5 border-r border-[var(--border-subtle)] text-left bg-blue-500/5">Diagnóstico 1</th>
                <th className="w-14 min-w-14 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center bg-blue-500/5">Cond 1</th>
                <th className="w-16 min-w-16 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center">Cod 2</th>
                <th className="w-56 min-w-56 px-2 py-1.5 border-r border-[var(--border-subtle)] text-left">Diagnóstico 2</th>
                <th className="w-14 min-w-14 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center">Cond 2</th>
                <th className="w-16 min-w-16 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center">Cod 3</th>
                <th className="w-56 min-w-56 px-2 py-1.5 border-r border-[var(--border-subtle)] text-left">Diagnóstico 3</th>
                <th className="w-14 min-w-14 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center">Cond 3</th>
                <th className="w-28 min-w-28 px-2 py-1.5 border-r border-[var(--border-subtle)] text-left">Referido A</th>
                <th className="w-32 min-w-32 px-2 py-1.5 border-r border-[var(--border-subtle)] text-center">PG / EMB</th>
                <th className="w-24 min-w-24 px-1.5 py-1.5 border-r border-[var(--border-subtle)] text-center">Jornada</th>
                <th className="w-14 min-w-14 px-1 py-1.5 border-r border-[var(--border-subtle)] text-center">SM</th>
                <th className="sticky-col-actions sticky right-0 z-30 bg-[var(--bg-surface-elevated)] w-14 min-w-14 px-1 py-1.5 text-center border-l border-[var(--border-color)]">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {rows.map((row, idx) => {
                const isSelected = activeRow === idx;
                return (
                  <tr
                    key={row.id || idx}
                    onClick={() => setActiveRow(idx)}
                    className={`transition-colors ${
                      isSelected ? 'bg-blue-500/10 dark:bg-blue-500/15' : 'hover:bg-[var(--bg-surface-hover)]'
                    }`}
                  >
                    <td className={`sticky left-0 z-10 text-center font-bold px-1 py-1 border-r border-[var(--border-color)] text-[11px] ${
                      isSelected ? 'bg-blue-600 text-white' : 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]'
                    }`}>
                      {idx + 1}
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center font-mono">
                      <input
                        type="text"
                        value={row.numero || idx + 1}
                        onChange={(e) => handleCellChange(idx, 'numero', e.target.value)}
                        className="w-full bg-transparent text-center focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center font-mono">
                      <input
                        type="text"
                        value={row.cm || ''}
                        onChange={(e) => handleCellChange(idx, 'cm', e.target.value)}
                        className="w-full bg-transparent text-center focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)]">
                      <input
                        type="text"
                        value={row.medico || ''}
                        onChange={(e) => handleCellChange(idx, 'medico', e.target.value)}
                        className="w-full bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5 truncate"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center font-mono">
                      <input
                        type="text"
                        value={row.fecha || ''}
                        onChange={(e) => handleCellChange(idx, 'fecha', e.target.value)}
                        placeholder="DD/MM/AAAA"
                        className="w-full bg-transparent text-center focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center font-mono text-[var(--text-muted)]">
                      {row.se || '-'}
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)]">
                      <input
                        type="text"
                        value={row.exp || ''}
                        onChange={(e) => handleCellChange(idx, 'exp', e.target.value)}
                        className="w-full bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] font-mono">
                      <input
                        type="text"
                        value={row.identidad || ''}
                        onChange={(e) => handleCellChange(idx, 'identidad', e.target.value)}
                        onBlur={() => handleDniBlur(idx)}
                        className="w-full bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)]">
                      <input
                        type="text"
                        value={row.nombre_paciente || ''}
                        onChange={(e) => handleCellChange(idx, 'nombre_paciente', e.target.value)}
                        className="w-full bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5 truncate uppercase font-medium"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] font-mono">
                      <input
                        type="text"
                        value={row.telefono || ''}
                        onChange={(e) => handleCellChange(idx, 'telefono', e.target.value)}
                        className="w-full bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center font-mono">
                      <input
                        type="text"
                        value={row.fecha_nacimiento || ''}
                        onChange={(e) => handleCellChange(idx, 'fecha_nacimiento', e.target.value)}
                        placeholder="DD/MM/AAAA"
                        className="w-full bg-transparent text-center focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center">
                      <select
                        value={row.sexo || 'M'}
                        onChange={(e) => handleCellChange(idx, 'sexo', e.target.value)}
                        className="w-full bg-transparent text-center font-bold focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] py-0.5"
                      >
                        <option value="M">M</option>
                        <option value="H">H</option>
                      </select>
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center font-mono">
                      <input
                        type="number"
                        value={row.edad ?? ''}
                        onChange={(e) => handleCellChange(idx, 'edad', e.target.value)}
                        className="w-full bg-transparent text-center focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5 font-bold"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center">
                      <select
                        value={row.tipo || 'A'}
                        onChange={(e) => handleCellChange(idx, 'tipo', e.target.value)}
                        className="w-full bg-transparent text-center font-bold focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] py-0.5"
                      >
                        <option value="A">A</option>
                        <option value="M">M</option>
                        <option value="D">D</option>
                      </select>
                    </td>

                    <td className="px-2 py-0.5 border-r border-[var(--border-subtle)] text-[10.5px] text-[var(--text-muted)] truncate">
                      {row.rango || '-'}
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center font-mono">
                      <input
                        type="text"
                        value={row.cod_col || ''}
                        onChange={(e) => handleCellChange(idx, 'cod_col', e.target.value)}
                        className="w-full bg-transparent text-center focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)]">
                      <input
                        type="text"
                        value={row.colonia || ''}
                        onChange={(e) => handleCellChange(idx, 'colonia', e.target.value)}
                        className="w-full bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5 truncate uppercase"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] font-mono text-center bg-blue-500/5">
                      <input
                        type="text"
                        value={row.cod_1 || ''}
                        onChange={(e) => handleCellChange(idx, 'cod_1', e.target.value)}
                        onDoubleClick={() => {
                          setActiveDiagnosticSlot(1);
                          setModalBuscador('diagnosticos');
                        }}
                        className="w-full bg-transparent text-center font-bold text-blue-600 dark:text-blue-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>
                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] bg-blue-500/5">
                      <input
                        type="text"
                        value={row.diagnostico_1 || ''}
                        onChange={(e) => handleCellChange(idx, 'diagnostico_1', e.target.value)}
                        className="w-full bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5 truncate uppercase text-[10.5px]"
                      />
                    </td>
                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center bg-blue-500/5">
                      <select
                        value={row.cond_1 || ''}
                        onChange={(e) => handleCellChange(idx, 'cond_1', e.target.value)}
                        className="w-full bg-transparent text-center font-bold focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] py-0.5"
                      >
                        <option value="">-</option>
                        <option value="N">N</option>
                        <option value="S">S</option>
                      </select>
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] font-mono text-center">
                      <input
                        type="text"
                        value={row.cod_2 || ''}
                        onChange={(e) => handleCellChange(idx, 'cod_2', e.target.value)}
                        onDoubleClick={() => {
                          setActiveDiagnosticSlot(2);
                          setModalBuscador('diagnosticos');
                        }}
                        className="w-full bg-transparent text-center font-bold text-blue-600 dark:text-blue-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>
                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)]">
                      <input
                        type="text"
                        value={row.diagnostico_2 || ''}
                        onChange={(e) => handleCellChange(idx, 'diagnostico_2', e.target.value)}
                        className="w-full bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5 truncate uppercase text-[10.5px]"
                      />
                    </td>
                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center">
                      <select
                        value={row.cond_2 || ''}
                        onChange={(e) => handleCellChange(idx, 'cond_2', e.target.value)}
                        className="w-full bg-transparent text-center font-bold focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] py-0.5"
                      >
                        <option value="">-</option>
                        <option value="N">N</option>
                        <option value="S">S</option>
                      </select>
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] font-mono text-center">
                      <input
                        type="text"
                        value={row.cod_3 || ''}
                        onChange={(e) => handleCellChange(idx, 'cod_3', e.target.value)}
                        onDoubleClick={() => {
                          setActiveDiagnosticSlot(3);
                          setModalBuscador('diagnosticos');
                        }}
                        className="w-full bg-transparent text-center font-bold text-blue-600 dark:text-blue-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5"
                      />
                    </td>
                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)]">
                      <input
                        type="text"
                        value={row.diagnostico_3 || ''}
                        onChange={(e) => handleCellChange(idx, 'diagnostico_3', e.target.value)}
                        className="w-full bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5 truncate uppercase text-[10.5px]"
                      />
                    </td>
                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center">
                      <select
                        value={row.cond_3 || ''}
                        onChange={(e) => handleCellChange(idx, 'cond_3', e.target.value)}
                        className="w-full bg-transparent text-center font-bold focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] py-0.5"
                      >
                        <option value="">-</option>
                        <option value="N">N</option>
                        <option value="S">S</option>
                      </select>
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)]">
                      <input
                        type="text"
                        value={row.referido_a || ''}
                        onChange={(e) => handleCellChange(idx, 'referido_a', e.target.value)}
                        className="w-full bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] px-1 py-0.5 truncate uppercase"
                      />
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center font-semibold text-[10.5px]">
                      <span className={row.pg_emb === 'EMBARAZADA' ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-[var(--text-muted)]'}>
                        {row.pg_emb || 'POBLACION GENERAL'}
                      </span>
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center">
                      <select
                        value={row.jornada || 'MATUTINA'}
                        onChange={(e) => handleCellChange(idx, 'jornada', e.target.value)}
                        className="w-full bg-transparent text-center focus:bg-white dark:focus:bg-slate-900 focus:outline-none rounded-[2px] py-0.5 text-[10.5px]"
                      >
                        <option value="MATUTINA">MATUTINA</option>
                        <option value="VESPERTINA">VESPERTINA</option>
                        <option value="NOCTURNA">NOCTURNA</option>
                        <option value="JORNADA EXTENDIDA">JORNADA EXTENDIDA</option>
                      </select>
                    </td>

                    <td className="px-1 py-0.5 border-r border-[var(--border-subtle)] text-center font-mono font-bold text-purple-600 dark:text-purple-400">
                      {row.sm || '-'}
                    </td>

                    <td className="sticky-col-actions sticky right-0 z-10 px-1 py-0.5 text-center bg-white dark:bg-[#0f172a] border-l border-[var(--border-color)]">
                      <button
                        type="button"
                        onClick={() => handleEliminarFila(idx)}
                        className="btn-crud-delete p-1 rounded-[2px] hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-600 transition-colors cursor-pointer"
                        title="Eliminar fila"
                      >
                        <Trash2 size={12} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* BARRA INFERIOR */}
      <div className="bg-[var(--bg-surface)] border-t border-[var(--border-color)] px-4 py-2 flex items-center justify-between shrink-0 shadow-xs">
        <div className="flex items-center gap-2">
          <Link
            href="/ingresos"
            className="h-8 px-3 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-all cursor-pointer font-medium"
          >
            <ArrowLeft size={13} />
            <span>Volver</span>
          </Link>

          <button
            type="button"
            onClick={() => handleGuardarCambios(false)}
            disabled={saving}
            className={`h-8 px-4 rounded-[3px] flex items-center gap-1.5 font-medium transition-all shadow-sm cursor-pointer ${
              hasChanges
                ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/20'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20'
            }`}
          >
            {saving ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : hasChanges ? (
              <Save size={14} />
            ) : (
              <Check size={14} />
            )}
            <span>{hasChanges ? 'Guardar Cambios' : 'Cambios Guardados'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setModalBuscador('medicos')}
            className="h-8 px-3 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <UserCheck size={13} className="text-indigo-500" />
            <span>Médicos (Alt+M)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveDiagnosticSlot(1);
              setModalBuscador('diagnosticos');
            }}
            className="h-8 px-3 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Stethoscope size={13} className="text-blue-500" />
            <span>Diagnósticos (Alt+D)</span>
          </button>

          <button
            type="button"
            onClick={() => setModalBuscador('colonias')}
            className="h-8 px-3 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <MapPin size={13} className="text-emerald-500" />
            <span>Colonias (Alt+C)</span>
          </button>

          <button
            type="button"
            onClick={() => setModalBuscador('referencias')}
            className="h-8 px-3 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <ExternalLink size={13} className="text-purple-500" />
            <span>Referencias (Alt+R)</span>
          </button>
        </div>
      </div>

      {modalBuscador && (
        <ModalBuscadores
          type={modalBuscador}
          onClose={() => setModalBuscador(null)}
          medicosList={medicosList}
          diagnosticosList={diagnosticosList}
          coloniasList={coloniasList}
          referenciasList={referenciasList}
          onSelectMedico={handleSelectMedico}
          onSelectDiagnostico={handleSelectDiagnostico}
          onSelectColonia={handleSelectColonia}
          onSelectReferencia={handleSelectReferencia}
        />
      )}

      {showValidationModal && (
        <ModalObservacionesValidacion
          isOpen={showValidationModal}
          observaciones={validationObservations}
          onClose={() => setShowValidationModal(false)}
          onConfirmForceSave={() => handleGuardarCambios(true)}
          onFocusCell={(rowIdx: number, colField: string) => {
            setActiveRow(rowIdx);
            setActiveCol(colField);
            setShowValidationModal(false);
          }}
          onClearFieldError={(rowIdx: number, colField: string) => {
            handleCellChange(rowIdx, colField, '');
          }}
        />
      )}

      {toastNotification && (
        <div
          className={`fixed bottom-4 right-4 z-[95] px-4 py-2.5 rounded-xl shadow-2xl border text-xs font-bold flex items-center gap-2 ${
            toastNotification.type === 'error'
              ? 'bg-rose-600 text-white border-rose-500'
              : 'bg-emerald-600 text-white border-emerald-500'
          }`}
        >
          <span>{toastNotification.message}</span>
        </div>
      )}

    </div>
  );
}
