'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  X,
  Save,
  Stethoscope,
  User,
  Calendar,
  Share2,
  AlertCircle,
  Search,
  AlertTriangle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import {
  MedicoItem,
  DiagnosticoItem,
  ColoniaItem,
  ValidacionDiagnostico,
} from '@/app/ingresos/create/types';
import {
  parseDateString,
  buscarMedicoPorTexto,
  resolverTextoDiagnostico,
  calcularConversionEdad,
  calcularRangos,
  calcularPgEmbYSm,
} from '@/app/ingresos/create/utils';
import ModalBuscadores from '@/app/ingresos/create/ModalBuscadores';
import { validateDiagnosticoAgainstCondicionamientos } from '@/lib/condicionamientosValidation';

export interface RegistroCompletoData {
  id: number;
  registro_id?: number;
  ano?: string | number;
  mes?: string;
  numero: number | string;
  cm?: string;
  medico: string;
  prof?: string;
  fecha: string;
  se?: number | string;
  exp?: string;
  identidad?: string;
  nombre_paciente: string;
  telefono?: string;
  fecha_nacimiento?: string;
  etnia?: string;
  sexo: string;
  edad: number | string;
  tipo: string;
  rango?: string;
  rango_2?: string;
  rango_3?: string;
  rango_4?: string;
  rango_5?: string;
  cond?: string;
  cod_col?: string;
  colonia?: string;
  // 7 Diagnósticos
  cod_1?: string;
  diagnostico_1?: string;
  cond_1?: string;
  sg?: string;
  cod_2?: string;
  diagnostico_2?: string;
  cond_2?: string;
  cod_3?: string;
  diagnostico_3?: string;
  cond_3?: string;
  cod_4?: string;
  diagnostico_4?: string;
  cond_4?: string;
  cod_5?: string;
  diagnostico_5?: string;
  cond_5?: string;
  cod_6?: string;
  diagnostico_6?: string;
  cond_6?: string;
  cod_7?: string;
  diagnostico_7?: string;
  cond_7?: string;
  // Referencias & Especiales
  referido_a?: string;
  referido_de?: string;
  pg_emb?: string;
  jornada?: string;
  sm?: string;
  sg2?: string;
  [key: string]: any;
}

interface EditRegistroModalProps {
  isOpen: boolean;
  record: RegistroCompletoData | null;
  onClose: () => void;
  onSaveSuccess: (updatedRecord: RegistroCompletoData) => void;
}

interface PacienteLookupResult {
  id: number;
  nombre_completo?: string;
  nombre?: string;
  dni?: string;
  expediente?: string;
  no_expediente?: string;
  fecha_nacimiento?: string;
  colonia?: string;
  cod_col?: string;
  telefono?: string;
  edad?: number | string;
  sexo?: string;
  etnia?: string;
}

function formatBirthDateToDisplay(raw: string | undefined | null): string {
  if (!raw) return '';
  const s = String(raw).trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  return s;
}

function normalizeSexoVal(raw: any): 'H' | 'M' | '' {
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'H' || s === 'MASCULINO' || s === 'HOMBRE') return 'H';
  if (s === 'M' || s === 'FEMENINO' || s === 'MUJER' || s === 'F') return 'M';
  return '';
}

function computeAgeFromBirthDateStr(val: string): { edad: string; tipo: string } | null {
  const clean = val.replace(/\D/g, '');
  if (clean.length !== 8) return null;
  let d = 0, m = 0, y = 0;
  if (/^\d{4}-\d{2}-\d{2}/.test(val)) {
    const parts = val.slice(0, 10).split('-');
    y = parseInt(parts[0], 10);
    m = parseInt(parts[1], 10) - 1;
    d = parseInt(parts[2], 10);
  } else {
    d = parseInt(clean.substring(0, 2), 10);
    m = parseInt(clean.substring(2, 4), 10) - 1;
    y = parseInt(clean.substring(4, 8), 10);
  }
  if (isNaN(y) || y < 1900 || m < 0 || m > 11 || d < 1 || d > 31) return null;
  const birthDate = new Date(y, m, d);
  if (isNaN(birthDate.getTime())) return null;
  const now = new Date();
  const diffDias = Math.floor((now.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDias < 0) return null;
  if (diffDias < 30) {
    return { edad: String(diffDias), tipo: 'D' };
  }
  let months = (now.getFullYear() - birthDate.getFullYear()) * 12 + (now.getMonth() - birthDate.getMonth());
  if (now.getDate() < birthDate.getDate()) months--;
  if (months < 12) {
    return { edad: String(Math.max(1, months)), tipo: 'M' };
  }
  let years = now.getFullYear() - birthDate.getFullYear();
  const mDiff = now.getMonth() - birthDate.getMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < birthDate.getDate())) years--;
  return { edad: String(Math.max(1, years)), tipo: 'A' };
}

export default function EditRegistroModal({
  isOpen,
  record,
  onClose,
  onSaveSuccess,
}: EditRegistroModalProps) {
  const [formData, setFormData] = useState<RegistroCompletoData | null>(null);
  const [activeTab, setActiveTab] = useState<'diagnosticos' | 'paciente' | 'atencion' | 'referencias'>('diagnosticos');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const [ignoreCondWarnings, setIgnoreCondWarnings] = useState(false);

  // Catálogos para directivas
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [medicosList, setMedicosList] = useState<MedicoItem[]>([]);
  const [coloniasList, setColoniasList] = useState<ColoniaItem[]>([]);
  const [diagnosticosList, setDiagnosticosList] = useState<DiagnosticoItem[]>([]);
  const [referenciasList, setReferenciasList] = useState<string[]>([]);
  const [validacionesDiagnosticos, setValidacionesDiagnosticos] = useState<ValidacionDiagnostico[]>([]);

  // Buscador de Paciente por ID / Exp / Nombre
  const [patientQuery, setPatientQuery] = useState('');
  const [patientResults, setPatientResults] = useState<PacienteLookupResult[]>([]);
  const [searchingPatient, setSearchingPatient] = useState(false);
  const [searchingDni, setSearchingDni] = useState(false);
  const dniTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Buscadores modales (medicos, diagnosticos, colonias, referencias)
  const [buscadorType, setBuscadorType] = useState<'medicos' | 'diagnosticos' | 'colonias' | 'referencias' | null>(null);
  const [buscadorTarget, setBuscadorTarget] = useState<string>('');

  useEffect(() => {
    if (record) {
      setFormData({ ...record });
      setErrorMessage('');
      setStatusNotice('');
      setIgnoreCondWarnings(false);
      setPatientQuery('');
      setPatientResults([]);
    }
  }, [record]);

  useEffect(() => {
    if (!isOpen || catalogLoaded) return;
    let active = true;
    fetch('/api/ingresos/catalogo')
      .then((res) => res.json())
      .then((json) => {
        if (!active || !json.success) return;
        setMedicosList(json.medicos || []);
        setColoniasList(json.colonias || []);
        setDiagnosticosList(json.diagnosticos || []);
        setReferenciasList(json.referencias || []);
        setValidacionesDiagnosticos(json.validacionesDiagnosticos || []);
        setCatalogLoaded(true);
      })
      .catch((err) => console.warn('Error cargando catálogos:', err));
    return () => {
      active = false;
    };
  }, [isOpen, catalogLoaded]);

  // Validaciones de condicionamientos en tiempo real
  const condicionamientoWarnings = useMemo(() => {
    if (!formData || validacionesDiagnosticos.length === 0) return [];
    const allWarnings: ReturnType<typeof validateDiagnosticoAgainstCondicionamientos> = [];
    for (let i = 1; i <= 7; i++) {
      const cod = formData[`cod_${i}`];
      if (!cod || !String(cod).trim()) continue;
      const w = validateDiagnosticoAgainstCondicionamientos({
        codigo: String(cod),
        diagIndex: i,
        sexo: formData.sexo,
        edad: formData.edad,
        tipo: formData.tipo,
        pg_emb: formData.pg_emb,
        validaciones: validacionesDiagnosticos,
      });
      allWarnings.push(...w);
    }
    return allWarnings;
  }, [formData, validacionesDiagnosticos]);

  const applyRangosToRow = useCallback((row: RegistroCompletoData) => {
    const edadObj = {
      edad: row.edad ?? '',
      tipo: row.tipo || 'A',
      rango: row.rango,
      rango_2: row.rango_2,
      rango_3: row.rango_3,
      rango_4: row.rango_4,
      rango_5: row.rango_5,
    };
    calcularConversionEdad(edadObj);
    calcularRangos(edadObj);
    row.edad = edadObj.edad;
    row.tipo = edadObj.tipo;
    row.rango = edadObj.rango || '';
    row.rango_2 = edadObj.rango_2 || '';
    row.rango_3 = edadObj.rango_3 || '';
    row.rango_4 = edadObj.rango_4 || '';
    row.rango_5 = edadObj.rango_5 || '';
  }, []);

  const handleBuscarIdentidad = useCallback(
    async (dniRaw: string) => {
      const clean = (dniRaw || '').replace(/\D/g, '');
      if (clean.length < 8) {
        setStatusNotice('Ingrese al menos 8 dígitos para buscar por Identidad.');
        return;
      }
      setSearchingDni(true);
      setStatusNotice('');
      try {
        const res = await fetch(`/api/ingresos/buscar-identidad?identidad=${encodeURIComponent(dniRaw.trim())}`);
        const json = await res.json();
        if (json.success && json.encontrado && json.data) {
          const d = json.data;
          setFormData((prev) => {
            if (!prev) return prev;
            const next: RegistroCompletoData = {
              ...prev,
              exp: d.exp || prev.exp,
              nombre_paciente: d.nombre_paciente || prev.nombre_paciente,
              fecha_nacimiento: d.fecha_nacimiento || prev.fecha_nacimiento,
              telefono: d.telefono || prev.telefono,
              etnia: d.etnia || prev.etnia || 'MESTIZO',
              edad: d.edad !== undefined && d.edad !== '' ? d.edad : prev.edad,
              tipo: d.tipo || prev.tipo || 'A',
              sexo: d.sexo || prev.sexo,
              colonia: d.colonia || prev.colonia,
              cod_col: d.cod_col || prev.cod_col,
            };
            if (!next.cod_col && next.colonia && coloniasList.length > 0) {
              const colMatch = coloniasList.find(
                (c) => c.COLONIA.toUpperCase() === String(next.colonia).toUpperCase()
              );
              if (colMatch) next.cod_col = colMatch.COD_COL;
            }
            applyRangosToRow(next);
            return next;
          });
          setStatusNotice(`Paciente encontrado por Identidad (${json.fuente || 'BD'}).`);
        } else {
          setStatusNotice('No se encontró paciente registrado con esa Identidad.');
        }
      } catch {
        setStatusNotice('Error al consultar Identidad.');
      } finally {
        setSearchingDni(false);
      }
    },
    [applyRangosToRow, coloniasList]
  );

  const handleSearchPatientByIdOrText = async () => {
    const q = patientQuery.trim();
    if (!q) return;
    setSearchingPatient(true);
    setStatusNotice('');
    try {
      const res = await fetch(`/api/pacientes?search=${encodeURIComponent(q)}&limit=15`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setPatientResults(json.data);
        if (json.data.length === 0) {
          setStatusNotice(`Sin pacientes que coincidan con "${q}".`);
        }
      }
    } catch {
      setStatusNotice('Error al buscar pacientes.');
    } finally {
      setSearchingPatient(false);
    }
  };

  const handleSelectPatient = (p: PacienteLookupResult) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const fnFmt = formatBirthDateToDisplay(p.fecha_nacimiento);
      const calcAge = fnFmt ? computeAgeFromBirthDateStr(fnFmt) : null;
      const next: RegistroCompletoData = {
        ...prev,
        exp: p.expediente || p.no_expediente || prev.exp || '',
        identidad: p.dni || prev.identidad || '',
        nombre_paciente: (p.nombre_completo || p.nombre || prev.nombre_paciente || '').toUpperCase(),
        telefono: p.telefono || prev.telefono || '',
        fecha_nacimiento: fnFmt || prev.fecha_nacimiento || '',
        etnia: (p.etnia || prev.etnia || 'MESTIZO').toUpperCase(),
        sexo: normalizeSexoVal(p.sexo) || prev.sexo || 'M',
        edad: calcAge ? calcAge.edad : (p.edad !== undefined && p.edad !== null ? String(p.edad) : prev.edad),
        tipo: calcAge ? calcAge.tipo : (prev.tipo || 'A'),
        colonia: (p.colonia || prev.colonia || '').toUpperCase(),
        cod_col: p.cod_col || prev.cod_col || '',
      };
      if (!next.cod_col && next.colonia && coloniasList.length > 0) {
        const colMatch = coloniasList.find(
          (c) => c.COLONIA.toUpperCase() === String(next.colonia).toUpperCase()
        );
        if (colMatch) next.cod_col = colMatch.COD_COL;
      }
      applyRangosToRow(next);
      return next;
    });
    setPatientResults([]);
    setStatusNotice(`Paciente #${p.id} aplicado al registro.`);
  };

  if (!isOpen || !formData) return null;

  const handleChange = (field: keyof RegistroCompletoData, value: any) => {
    setFormData((prev) => {
      if (!prev) return prev;
      const next: RegistroCompletoData = { ...prev, [field]: value };

      // 1. FECHA -> Año, Mes, SE
      if (field === 'fecha' && value) {
        const parsed = parseDateString(String(value));
        if (parsed) {
          next.fecha = parsed.formatted;
          next.ano = String(parsed.ano);
          next.mes = parsed.mes;
          next.se = parsed.se;
        }
      }

      // 2. FECHA NACIMIENTO -> Edad, Tipo y Rangos
      if (field === 'fecha_nacimiento' && value) {
        const calcAge = computeAgeFromBirthDateStr(String(value));
        if (calcAge) {
          next.edad = calcAge.edad;
          next.tipo = calcAge.tipo;
          applyRangosToRow(next);
        }
      }

      // 3. EDAD / TIPO -> Conversión y Rangos
      if (field === 'edad' || field === 'tipo') {
        if (field === 'edad') next.edad = String(value).replace(/\D/g, '');
        if (field === 'tipo') next.tipo = String(value).toUpperCase();
        applyRangosToRow(next);
      }

      // 4. CM / MÉDICO -> Autocompletado de médico, profesión y jornada
      if ((field === 'cm' || field === 'medico') && value && medicosList.length > 0) {
        const found = buscarMedicoPorTexto(String(value), medicosList);
        if (found) {
          next.cm = found.COD_MED;
          next.medico = found.NOM_MED;
          next.prof = found.ESPECIALIDAD;
          next.jornada = found.JORNADA || next.jornada;
        }
      }

      // 5. IDENTIDAD -> Auto-formato 13 dígitos y búsqueda
      if (field === 'identidad') {
        const clean = String(value).replace(/\D/g, '');
        if (clean.length === 13) {
          const formatted = `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 13)}`;
          next.identidad = formatted;
          if (dniTimerRef.current) clearTimeout(dniTimerRef.current);
          dniTimerRef.current = setTimeout(() => {
            void handleBuscarIdentidad(formatted);
          }, 180);
        }
      }

      // 6. COD_COL / COLONIA -> Sincronización bidireccional
      if (field === 'cod_col' && value && coloniasList.length > 0) {
        const found = coloniasList.find((c) => c.COD_COL.toString().trim() === String(value).trim());
        if (found) next.colonia = found.COLONIA;
      }
      if (field === 'colonia' && value && coloniasList.length > 0) {
        const found = coloniasList.find(
          (c) => c.COLONIA.toUpperCase() === String(value).trim().toUpperCase()
        );
        if (found) next.cod_col = found.COD_COL;
      }

      // 7. COD_1..7 -> Resolución de diagnóstico + PG_EMB / SM
      if (String(field).startsWith('cod_') && !String(field).includes('cod_col')) {
        const num = String(field).replace('cod_', '');
        const diagKey = `diagnostico_${num}`;
        const condKey = `cond_${num}`;
        const upper = String(value || '').toUpperCase().trim();
        next[field] = upper;
        if (upper) {
          const pat = resolverTextoDiagnostico(upper, diagnosticosList);
          if (pat) {
            next[diagKey] = pat;
          } else if (diagnosticosList.length > 0) {
            next[diagKey] = 'DIAGNOSTICO NO EXISTE';
          }
          if (!next[condKey]) next[condKey] = 'N';
        } else {
          next[diagKey] = '';
        }
        calcularPgEmbYSm(next, diagnosticosList);
      }

      if (String(field).startsWith('diagnostico_')) {
        calcularPgEmbYSm(next, diagnosticosList);
      }

      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    if (condicionamientoWarnings.length > 0 && !ignoreCondWarnings) {
      setErrorMessage(
        'Existen advertencias según la tabla de condicionamientos. Corrija los datos o marque la casilla para guardar de todas formas.'
      );
      return;
    }

    setIsSaving(true);
    setErrorMessage('');

    try {
      const targetId = formData.registro_id || formData.id;
      const res = await fetch('/api/registrosat1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update-full',
          ...formData,
          id: targetId,
        }),
      });

      const json = await res.json();
      if (json.success) {
        onSaveSuccess(formData);
        onClose();
      } else {
        setErrorMessage(json.message || 'Error al guardar los cambios.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error de conexión con el servidor.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-2 sm:p-4 animate-fadeIn select-none font-sans text-sm">
        <div
          className="bg-white dark:bg-[#111c34] text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-800 rounded-xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden"
          style={{ animation: 'scaleInPopover 0.2s cubic-bezier(0.16, 1, 0.3, 1)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#152342] flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                <Stethoscope size={18} />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">
                  Editar Registro AT1 #{formData.registro_id || formData.id}
                  <span className="ml-2 text-xs font-mono font-normal text-blue-600 dark:text-blue-400">
                    (N° {formData.numero || 'S/N'})
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Paciente: <strong>{formData.nombre_paciente || 'Sin nombre'}</strong> · Dr. {formData.medico || 'Sin médico'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60 px-4 pt-1 gap-2 flex-shrink-0 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('diagnosticos')}
              className={`flex items-center gap-1.5 py-2 px-3 border-b-2 font-bold text-xs transition-all cursor-pointer shrink-0 ${
                activeTab === 'diagnosticos'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Stethoscope size={14} />
              <span>7 Diagnósticos (CIE-10)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('paciente')}
              className={`flex items-center gap-1.5 py-2 px-3 border-b-2 font-bold text-xs transition-all cursor-pointer shrink-0 ${
                activeTab === 'paciente'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <User size={14} />
              <span>Datos del Paciente</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('atencion')}
              className={`flex items-center gap-1.5 py-2 px-3 border-b-2 font-bold text-xs transition-all cursor-pointer shrink-0 ${
                activeTab === 'atencion'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Calendar size={14} />
              <span>Atención Médica</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('referencias')}
              className={`flex items-center gap-1.5 py-2 px-3 border-b-2 font-bold text-xs transition-all cursor-pointer shrink-0 ${
                activeTab === 'referencias'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Share2 size={14} />
              <span>Referencias & Especiales</span>
            </button>
          </div>

          {/* Alerts */}
          {errorMessage && (
            <div className="mx-5 mt-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center gap-2 text-xs font-medium">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {statusNotice && (
            <div className="mx-5 mt-2 p-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-700 dark:text-blue-300 flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="shrink-0" />
                {statusNotice}
              </span>
              <button type="button" onClick={() => setStatusNotice('')} className="text-slate-400 hover:text-slate-600">
                <X size={13} />
              </button>
            </div>
          )}

          {condicionamientoWarnings.length > 0 && (
            <div className="mx-5 mt-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-xs space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle size={15} className="shrink-0 text-amber-500" />
                <span>Validación de Condicionamientos ({condicionamientoWarnings.length}):</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {condicionamientoWarnings.map((w, idx) => (
                  <li key={idx}>
                    {w.diagIndex ? <strong>Dx {w.diagIndex}: </strong> : null}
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
                <span>Confirmar guardar ignorando advertencias de condicionamientos</span>
              </label>
            </div>
          )}

          {/* Modal Form Body */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 custom-scrollbar space-y-4">
            {/* TAB 1: 7 DIAGNÓSTICOS CIE-10 */}
            {activeTab === 'diagnosticos' && (
              <div className="space-y-3">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Edite los 7 diagnósticos. Puede escribir el código CIE-10 o usar el buscador para autocompletar y validar condicionamientos.
                </div>

                {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                  const codKey = `cod_${num}` as keyof RegistroCompletoData;
                  const diagKey = `diagnostico_${num}` as keyof RegistroCompletoData;
                  const condKey = `cond_${num}` as keyof RegistroCompletoData;

                  return (
                    <div
                      key={num}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 grid grid-cols-12 gap-2.5 items-center"
                    >
                      <div className="col-span-1 flex items-center justify-center font-extrabold text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-950/60 rounded py-1 px-1.5 text-center">
                        Dx {num}
                      </div>

                      <div className="col-span-3 sm:col-span-2">
                        <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">
                          CÓDIGO
                        </label>
                        <div className="flex gap-1">
                          <input
                            type="text"
                            value={formData[codKey] || ''}
                            onChange={(e) => handleChange(codKey, e.target.value.toUpperCase())}
                            placeholder="CIE-10"
                            className="w-full h-8 px-2 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold uppercase focus:ring-1 focus:ring-blue-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setBuscadorTarget(String(num));
                              setBuscadorType('diagnosticos');
                            }}
                            title={`Buscar diagnóstico ${num}`}
                            className="h-8 px-2 rounded bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Search size={13} />
                          </button>
                        </div>
                      </div>

                      <div className={num === 1 ? 'col-span-5 sm:col-span-6' : 'col-span-6 sm:col-span-7'}>
                        <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">
                          DESCRIPCIÓN DE PATOLOGÍA / DIAGNÓSTICO
                        </label>
                        <input
                          type="text"
                          value={formData[diagKey] || ''}
                          onChange={(e) => handleChange(diagKey, e.target.value.toUpperCase())}
                          placeholder={`Descripción Diagnóstico ${num}`}
                          className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      <div className="col-span-2">
                        <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">
                          CONDICIÓN
                        </label>
                        <select
                          value={formData[condKey] || 'N'}
                          onChange={(e) => handleChange(condKey, e.target.value)}
                          className="w-full h-8 px-1.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold"
                        >
                          <option value="N">N (Nuevo)</option>
                          <option value="S">S (Subsiguiente)</option>
                          <option value="C">C (Control)</option>
                        </select>
                      </div>

                      {num === 1 && (
                        <div className="col-span-1">
                          <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5 text-center">
                            SG
                          </label>
                          <input
                            type="text"
                            value={formData.sg || ''}
                            onChange={(e) => handleChange('sg', e.target.value)}
                            placeholder="SG"
                            className="w-full h-8 px-1 text-center rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 2: DATOS DEL PACIENTE */}
            {activeTab === 'paciente' && (
              <div className="space-y-4">
                {/* Búsqueda rápida de paciente por ID / Expediente / Nombre */}
                <div className="p-3 rounded-lg border border-blue-200 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-950/20 space-y-2">
                  <label className="text-[11px] font-bold text-blue-700 dark:text-blue-300 block">
                    BUSCAR PACIENTE POR ID, EXPEDIENTE O NOMBRE:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={patientQuery}
                      onChange={(e) => setPatientQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleSearchPatientByIdOrText();
                        }
                      }}
                      placeholder="Ej. 1045, A900, DNI o Nombre..."
                      className="flex-1 h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSearchPatientByIdOrText()}
                      disabled={searchingPatient}
                      className="h-8 px-3 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {searchingPatient ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
                      Buscar Paciente
                    </button>
                  </div>
                  {patientResults.length > 0 && (
                    <div className="max-h-40 overflow-y-auto rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                      {patientResults.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectPatient(p)}
                          className="w-full px-3 py-1.5 text-left text-xs hover:bg-blue-50 dark:hover:bg-blue-900/30 flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="font-bold truncate">
                            <span className="text-blue-600 dark:text-blue-400 font-mono">#{p.id}</span> · {p.nombre_completo || p.nombre}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500 shrink-0">
                            Exp: {p.expediente || '-'} · DNI: {p.dni || '-'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      NOMBRE COMPLETO DEL PACIENTE:
                    </label>
                    <input
                      type="text"
                      value={formData.nombre_paciente || ''}
                      onChange={(e) => handleChange('nombre_paciente', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      N° IDENTIDAD (DNI):
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={formData.identidad || ''}
                        onChange={(e) => handleChange('identidad', e.target.value)}
                        placeholder="0000-0000-00000"
                        className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => void handleBuscarIdentidad(formData.identidad || '')}
                        disabled={searchingDni}
                        title="Buscar paciente por Identidad (DNI)"
                        className="h-8 px-2 rounded bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {searchingDni ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      EXPEDIENTE:
                    </label>
                    <input
                      type="text"
                      value={formData.exp || ''}
                      onChange={(e) => handleChange('exp', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      TELÉFONO:
                    </label>
                    <input
                      type="text"
                      value={formData.telefono || ''}
                      onChange={(e) => handleChange('telefono', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      FECHA NACIMIENTO:
                    </label>
                    <input
                      type="text"
                      value={formData.fecha_nacimiento || ''}
                      onChange={(e) => handleChange('fecha_nacimiento', e.target.value)}
                      placeholder="DD/MM/YYYY"
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      SEXO:
                    </label>
                    <select
                      value={formData.sexo || 'M'}
                      onChange={(e) => handleChange('sexo', e.target.value)}
                      className="w-full h-8 px-2 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold"
                    >
                      <option value="M">M (Femenino)</option>
                      <option value="H">H (Masculino)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      EDAD:
                    </label>
                    <input
                      type="number"
                      value={formData.edad ?? ''}
                      onChange={(e) => handleChange('edad', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      TIPO EDAD:
                    </label>
                    <select
                      value={formData.tipo || 'A'}
                      onChange={(e) => handleChange('tipo', e.target.value)}
                      className="w-full h-8 px-2 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    >
                      <option value="A">A (Años)</option>
                      <option value="M">M (Meses)</option>
                      <option value="D">D (Días)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      RANGO EDAD (AUTO):
                    </label>
                    <input
                      type="text"
                      value={formData.rango || ''}
                      onChange={(e) => handleChange('rango', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      ETNIA:
                    </label>
                    <input
                      type="text"
                      value={formData.etnia || ''}
                      onChange={(e) => handleChange('etnia', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      CÓD. COLONIA:
                    </label>
                    <input
                      type="text"
                      value={formData.cod_col || ''}
                      onChange={(e) => handleChange('cod_col', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      COLONIA / PROCEDENCIA:
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={formData.colonia || ''}
                        onChange={(e) => handleChange('colonia', e.target.value)}
                        className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setBuscadorTarget('colonia');
                          setBuscadorType('colonias');
                        }}
                        title="Buscar colonia"
                        className="h-8 px-2.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Search size={13} /> Buscar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: ATENCIÓN MÉDICA */}
            {activeTab === 'atencion' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      N° REGISTRO (ORDEN):
                    </label>
                    <input
                      type="number"
                      value={formData.numero ?? ''}
                      onChange={(e) => handleChange('numero', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      CENTRO MÉDICO (CM):
                    </label>
                    <input
                      type="text"
                      value={formData.cm || ''}
                      onChange={(e) => handleChange('cm', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      FECHA DE ATENCIÓN:
                    </label>
                    <input
                      type="text"
                      value={formData.fecha || ''}
                      onChange={(e) => handleChange('fecha', e.target.value)}
                      placeholder="DD/MM/YYYY"
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      SEMANA EPI (SE - AUTO):
                    </label>
                    <input
                      type="number"
                      value={formData.se ?? ''}
                      onChange={(e) => handleChange('se', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      MÉDICO TRATANTE:
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={formData.medico || ''}
                        onChange={(e) => handleChange('medico', e.target.value)}
                        className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setBuscadorTarget('medico');
                          setBuscadorType('medicos');
                        }}
                        title="Buscar médico"
                        className="h-8 px-2.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Search size={13} /> Buscar
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      PROFESIÓN / ESPECIALIDAD:
                    </label>
                    <input
                      type="text"
                      value={formData.prof || ''}
                      onChange={(e) => handleChange('prof', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      JORNADA:
                    </label>
                    <input
                      type="text"
                      value={formData.jornada || ''}
                      onChange={(e) => handleChange('jornada', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      CONDICIÓN PACIENTE:
                    </label>
                    <input
                      type="text"
                      value={formData.cond || ''}
                      onChange={(e) => handleChange('cond', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      PERÍODO:
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={formData.mes || ''}
                        onChange={(e) => handleChange('mes', e.target.value)}
                        placeholder="MES"
                        className="w-1/2 h-8 px-2 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase font-bold"
                      />
                      <input
                        type="text"
                        value={formData.ano || ''}
                        onChange={(e) => handleChange('ano', e.target.value)}
                        placeholder="AÑO"
                        className="w-1/2 h-8 px-2 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: REFERENCIAS Y ESPECIALES */}
            {activeTab === 'referencias' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      REFERIDO A (REF. ENVIADA):
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={formData.referido_a || ''}
                        onChange={(e) => handleChange('referido_a', e.target.value)}
                        className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setBuscadorTarget('referido_a');
                          setBuscadorType('referencias');
                        }}
                        title="Buscar referencia enviada"
                        className="h-8 px-2.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Search size={13} /> Buscar
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      REFERIDO DE (REF. RECIBIDA):
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={formData.referido_de || ''}
                        onChange={(e) => handleChange('referido_de', e.target.value)}
                        className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setBuscadorTarget('referido_de');
                          setBuscadorType('referencias');
                        }}
                        title="Buscar referencia recibida"
                        className="h-8 px-2.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Search size={13} /> Buscar
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      POBLACIÓN GRAL / EMB:
                    </label>
                    <input
                      type="text"
                      value={formData.pg_emb || ''}
                      onChange={(e) => handleChange('pg_emb', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      SALUD MENTAL (SM):
                    </label>
                    <input
                      type="text"
                      value={formData.sm || ''}
                      onChange={(e) => handleChange('sm', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      SG2:
                    </label>
                    <input
                      type="text"
                      value={formData.sg2 || ''}
                      onChange={(e) => handleChange('sg2', e.target.value)}
                      className="w-full h-8 px-2.5 rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white uppercase"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      RANGO_2 A RANGO_5:
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        placeholder="R2"
                        value={formData.rango_2 || ''}
                        onChange={(e) => handleChange('rango_2', e.target.value)}
                        className="w-1/4 h-8 px-1 text-center rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        placeholder="R3"
                        value={formData.rango_3 || ''}
                        onChange={(e) => handleChange('rango_3', e.target.value)}
                        className="w-1/4 h-8 px-1 text-center rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        placeholder="R4"
                        value={formData.rango_4 || ''}
                        onChange={(e) => handleChange('rango_4', e.target.value)}
                        className="w-1/4 h-8 px-1 text-center rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        placeholder="R5"
                        value={formData.rango_5 || ''}
                        onChange={(e) => handleChange('rango_5', e.target.value)}
                        className="w-1/4 h-8 px-1 text-center rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Controls */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold transition-colors cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold transition-all shadow-md active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <Save size={15} />
                <span>{isSaving ? 'Guardando...' : 'Guardar Todos los Cambios'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Modal Buscadores Compartido (Médicos, Diagnósticos, Colonias, Referencias) */}
      <ModalBuscadores
        type={buscadorType}
        onClose={() => setBuscadorType(null)}
        medicosList={medicosList}
        diagnosticosList={diagnosticosList}
        coloniasList={coloniasList}
        referenciasList={referenciasList}
        onSelectMedico={(m) => {
          setFormData((prev) =>
            prev
              ? {
                  ...prev,
                  cm: m.COD_MED,
                  medico: m.NOM_MED,
                  prof: m.ESPECIALIDAD,
                  jornada: m.JORNADA || prev.jornada,
                }
              : prev
          );
        }}
        onSelectDiagnostico={(d) => {
          const num = buscadorTarget || '1';
          setFormData((prev) => {
            if (!prev) return prev;
            const next = {
              ...prev,
              [`cod_${num}`]: d.codigo,
              [`diagnostico_${num}`]: d.patologia,
              [`cond_${num}`]: prev[`cond_${num}`] || 'N',
            };
            calcularPgEmbYSm(next, diagnosticosList);
            return next;
          });
        }}
        onSelectColonia={(c) => {
          setFormData((prev) =>
            prev
              ? {
                  ...prev,
                  cod_col: c.COD_COL,
                  colonia: c.COLONIA,
                }
              : prev
          );
        }}
        onSelectReferencia={(ref) => {
          const field = buscadorTarget === 'referido_de' ? 'referido_de' : 'referido_a';
          setFormData((prev) => (prev ? { ...prev, [field]: ref } : prev));
        }}
      />
    </>
  );
}
