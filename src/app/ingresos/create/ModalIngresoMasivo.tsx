'use client';

import React, { useState, useEffect } from 'react';
import { Layers, X, Trash2, Check, Search, Calendar, User, IdCard, Sparkles } from 'lucide-react';
import CellDatePickerPopover from '@/components/CellDatePickerPopover';
import { ModalIngresoState, MedicoItem, ColoniaItem, DiagnosticoItem } from './types';
import {
  MESES_NOMBRES,
  buscarMedicoPorTexto,
  resolverTextoDiagnostico,
  parseDateString,
  formatDateMaskLive,
  finalizeDateMask,
  applyFechaNacimientoToRow,
  calcularConversionEdad,
  calcularRangos,
  calcularPgEmbYSm,
} from './utils';

interface ModalIngresoMasivoProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (data: ModalIngresoState) => void;
  medicosList: MedicoItem[];
  coloniasList: ColoniaItem[];
  diagnosticosList: DiagnosticoItem[];
  referenciasList: string[];
  onOpenBuscador: (type: 'medicos' | 'diagnosticos' | 'colonias' | 'referencias', callback?: (val: any) => void) => void;
}

export const defaultModalData: ModalIngresoState = {
  cantidad: 1,
  fecha: '',
  cm: '',
  medico: '',
  prof: '',
  identidad: '',
  nombre_paciente: '',
  fecha_nacimiento: '',
  telefono: '',
  etnia: 'MESTIZO',
  sexo: '',
  edad: '',
  tipo: '',
  cond: '',
  cod_col: '',
  colonia: '',
  referido_a: '',
  referido_de: '',
  pg_emb: '',
  jornada: '',
  cod_1: '', diagnostico_1: '', cond_1: '',
  cod_2: '', diagnostico_2: '', cond_2: '',
  cod_3: '', diagnostico_3: '', cond_3: '',
  cod_4: '', diagnostico_4: '', cond_4: '',
  cod_5: '', diagnostico_5: '', cond_5: '',
  cod_6: '', diagnostico_6: '', cond_6: '',
  cod_7: '', diagnostico_7: '', cond_7: '',
};

export default function ModalIngresoMasivo({
  isOpen,
  onClose,
  onApply,
  medicosList,
  coloniasList,
  diagnosticosList,
  referenciasList,
  onOpenBuscador,
}: ModalIngresoMasivoProps) {
  const [data, setData] = useState<ModalIngresoState>(defaultModalData);
  const [loadingDni, setLoadingDni] = useState(false);
  const [datePickerState, setDatePickerState] = useState<{
    isOpen: boolean;
    field: 'fecha' | 'fecha_nacimiento';
    anchorRect: DOMRect | null;
    initialDate: string;
  }>({
    isOpen: false,
    field: 'fecha',
    anchorRect: null,
    initialDate: '',
  });

  const formatDateMask = (raw: string, prevValue = ''): string => {
    const isDeleting = raw.length < prevValue.length;
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    if (digits.length === 0) return '';
    if (digits.length < 2) return digits;
    if (digits.length === 2) return isDeleting ? digits : `${digits}/`;
    if (digits.length < 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    if (digits.length === 4) {
      return isDeleting
        ? `${digits.slice(0, 2)}/${digits.slice(2)}`
        : `${digits.slice(0, 2)}/${digits.slice(2, 4)}/`;
    }
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
  };

  const handleOpenDatePicker = (
    field: 'fecha' | 'fecha_nacimiento',
    el: HTMLInputElement
  ) => {
    const rect = el.getBoundingClientRect();
    setDatePickerState({
      isOpen: true,
      field,
      anchorRect: rect,
      initialDate: data[field] || '',
    });
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem('modalIngresoData');
      if (saved) {
        setData(JSON.parse(saved));
      } else {
        // Set today's date formatted
        const now = new Date();
        const d = String(now.getDate()).padStart(2, '0');
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const y = now.getFullYear();
        setData((prev) => ({ ...prev, fecha: `${d}/${m}/${y}` }));
      }
    } catch {}
  }, [isOpen]);

  if (!isOpen) return null;

  const updateField = (field: keyof ModalIngresoState, value: any) => {
    setData((prev) => {
      const next = { ...prev, [field]: value };

      // Autocomplete CM -> Medico
      if (field === 'cm' && value) {
        const found = buscarMedicoPorTexto(value, medicosList);
        if (found) {
          next.cm = found.COD_MED;
          next.medico = found.NOM_MED;
          next.prof = found.ESPECIALIDAD;
          next.jornada = found.JORNADA || next.jornada;
        }
      }

      // Autocomplete Medico -> CM
      if (field === 'medico' && value) {
        const found = buscarMedicoPorTexto(value, medicosList);
        if (found) {
          next.cm = found.COD_MED;
          next.medico = found.NOM_MED;
          next.prof = found.ESPECIALIDAD;
          next.jornada = found.JORNADA || next.jornada;
        }
      }

      // Autocomplete Cod_Col -> Colonia
      if (field === 'cod_col' && value) {
        const found = coloniasList.find((c) => c.COD_COL.toString().trim() === value.toString().trim());
        if (found) next.colonia = found.COLONIA;
      }

      // Autocomplete Colonia -> Cod_Col
      if (field === 'colonia' && value) {
        const found = coloniasList.find((c) => c.COLONIA.toUpperCase() === value.toString().trim().toUpperCase());
        if (found) next.cod_col = found.COD_COL;
      }

      // Autocomplete Dx (excluyendo cod_col)
      if (String(field).startsWith('cod_') && field !== 'cod_col') {
        const num = String(field).replace('cod_', '');
        const descKey = `diagnostico_${num}` as keyof ModalIngresoState;
        const condKey = `cond_${num}` as keyof ModalIngresoState;
        if (value) {
          const upper = String(value).toUpperCase();
          (next as any)[field] = upper;
          const pat = resolverTextoDiagnostico(upper, diagnosticosList);
          (next as any)[descKey] = pat || 'DIAGNOSTICO NO EXISTE';
          const dxItem = diagnosticosList.find((d) => d.codigo.toUpperCase() === upper);
          const condDef = String(dxItem?.condicion_defecto || '').trim().toUpperCase();
          if ((condDef === 'N' || condDef === 'S') && !(next as any)[condKey]) {
            (next as any)[condKey] = condDef;
          }
        } else {
          (next as any)[descKey] = '';
          (next as any)[condKey] = '';
        }
      }

      // Recomputations
      calcularConversionEdad(next);
      calcularRangos(next as any);
      calcularPgEmbYSm(next as any, diagnosticosList);

      try {
        localStorage.setItem('modalIngresoData', JSON.stringify(next));
      } catch {}

      return next;
    });
  };

  const handleConsultarDni = async () => {
    if (!data.identidad.trim()) return;
    setLoadingDni(true);
    try {
      const res = await fetch(`/api/ingresos/buscar-identidad?q=${encodeURIComponent(data.identidad.trim())}`);
      const json = await res.json();
      if (json.success && json.encontrado && json.data) {
        const p = json.data;
        setData((prev) => {
          const next = {
            ...prev,
            nombre_paciente: p.nombre_paciente || prev.nombre_paciente,
            telefono: p.telefono || prev.telefono,
            fecha_nacimiento: p.fecha_nacimiento || prev.fecha_nacimiento,
            sexo: p.sexo ? (p.sexo.toUpperCase().startsWith('H') ? 'H' : 'M') : prev.sexo,
            edad: p.edad ? String(p.edad) : prev.edad,
            tipo: p.tipo || prev.tipo || 'A',
            colonia: p.colonia || prev.colonia,
          };
          if (p.colonia) {
            const foundCol = coloniasList.find((c) => c.COLONIA.toUpperCase() === p.colonia.toUpperCase());
            if (foundCol) next.cod_col = foundCol.COD_COL;
          }
          calcularConversionEdad(next);
          calcularRangos(next as any);
          return next;
        });
      }
    } catch (err) {
      console.warn(err);
    } finally {
      setLoadingDni(false);
    }
  };

  const handleCalcularEdadDesdeNacimiento = (fechaOverride?: string) => {
    const rawTarget = fechaOverride ?? data.fecha_nacimiento;
    if (!rawTarget) return;
    const normalized = finalizeDateMask(rawTarget, { isBirthDate: true });
    setData((prev) => {
      const next: any = { ...prev, fecha_nacimiento: normalized };
      applyFechaNacimientoToRow(next, normalized);
      try {
        localStorage.setItem('modalIngresoData', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleClear = () => {
    setData(defaultModalData);
    try {
      localStorage.removeItem('modalIngresoData');
    } catch {}
  };

  const handleApply = () => {
    onApply(data);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[2500] flex items-center justify-center p-3 bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-150">
      <div className="w-full max-w-4xl bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-[4px] border border-[var(--border-color)] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-600 text-white">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-100" />
            <h3 className="text-sm font-bold tracking-tight">Datos para Ingreso Masivo</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded text-white/80 hover:text-white hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[var(--bg-body)]">
          {/* Fila 1: Cantidad, Fecha, Medico, Sexo, Edad, Tipo, Cond */}
          <div className="grid grid-cols-12 gap-2 bg-[var(--bg-surface)] p-2.5 rounded-[4px] border border-[var(--border-color)]">
            <div className="col-span-1">
              <label className="block text-[10px] font-bold text-blue-600 dark:text-blue-400 mb-0.5">Cant.</label>
              <input
                type="number"
                min="1"
                max="200"
                value={data.cantidad}
                onChange={(e) => updateField('cantidad', Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full p-1 text-center font-bold text-sm rounded-[3px] border border-blue-500 bg-[var(--bg-body)]"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5">Fecha</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={data.fecha}
                onChange={(e) => updateField('fecha', formatDateMaskLive(e.target.value, data.fecha))}
                onBlur={() => {
                  if (data.fecha) {
                    updateField('fecha', finalizeDateMask(data.fecha, { isBirthDate: false }));
                  }
                }}
                onDoubleClick={(e) => handleOpenDatePicker('fecha', e.currentTarget)}
                placeholder="dd/mm/aaaa"
                title="Doble clic para abrir calendario o escriba dd/mm/aaaa"
                className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] text-center font-mono cursor-pointer"
              />
            </div>
            <div className="col-span-1">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5">Cód. Med</label>
              <input
                type="text"
                value={data.cm}
                onChange={(e) => updateField('cm', e.target.value.toUpperCase())}
                placeholder="COD"
                className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] text-center font-mono uppercase"
              />
            </div>
            <div className="col-span-4">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5">Nombre Médico</label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={data.medico}
                  onChange={(e) => updateField('medico', e.target.value.toUpperCase())}
                  placeholder="NOMBRE DEL PROFESIONAL"
                  className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] uppercase font-semibold"
                />
                <button
                  type="button"
                  onClick={() => onOpenBuscador('medicos', (m: MedicoItem) => {
                    updateField('cm', m.COD_MED);
                    updateField('medico', m.NOM_MED);
                    updateField('prof', m.ESPECIALIDAD);
                    updateField('jornada', m.JORNADA || '');
                  })}
                  className="px-2 py-1 rounded-[3px] border border-[var(--border-color)] hover:bg-[var(--bg-subtle)]"
                  title="Buscar Médico"
                >
                  <Search className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                </button>
              </div>
            </div>
            <div className="col-span-1">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5 text-center">Sexo</label>
              <input
                type="text"
                maxLength={1}
                value={data.sexo}
                onChange={(e) => {
                  const s = e.target.value.toUpperCase();
                  if (s === 'M' || s === 'H' || s === '') updateField('sexo', s);
                }}
                placeholder="M/H"
                className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] text-center font-bold uppercase"
              />
            </div>
            <div className="col-span-1">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5 text-center">Edad</label>
              <input
                type="text"
                value={data.edad}
                onChange={(e) => updateField('edad', e.target.value.replace(/\D/g, ''))}
                placeholder="0"
                className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] text-center font-bold"
              />
            </div>
            <div className="col-span-1">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5 text-center">Tipo</label>
              <input
                type="text"
                maxLength={1}
                value={data.tipo}
                onChange={(e) => {
                  const t = e.target.value.toUpperCase();
                  if (t === 'A' || t === 'M' || t === 'D' || t === '') updateField('tipo', t);
                }}
                placeholder="A/M/D"
                className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] text-center font-bold uppercase"
              />
            </div>
            <div className="col-span-1">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5 text-center">Cond</label>
              <input
                type="text"
                maxLength={1}
                value={data.cond}
                onChange={(e) => {
                  const c = e.target.value.toUpperCase();
                  if (c === 'N' || c === 'S' || c === '') updateField('cond', c);
                }}
                placeholder="N/S"
                className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] text-center font-bold uppercase"
              />
            </div>
          </div>

          {/* Fila 2: Paciente (DNI, Nombre, F. Nacimiento) */}
          <div className="grid grid-cols-12 gap-2 bg-[var(--bg-surface)] p-2.5 rounded-[4px] border border-[var(--border-color)]">
            <div className="col-span-3">
              <label className="block text-[10px] font-bold text-cyan-600 dark:text-cyan-400 mb-0.5 flex items-center gap-1">
                <IdCard className="w-3 h-3" /> DNI / Identidad
              </label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={data.identidad}
                  onChange={(e) => updateField('identidad', e.target.value)}
                  onBlur={handleConsultarDni}
                  placeholder="0000-0000-00000"
                  className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] text-center font-mono"
                />
                <button
                  type="button"
                  onClick={handleConsultarDni}
                  disabled={loadingDni}
                  className="px-2 py-1 rounded-[3px] bg-cyan-600 text-white hover:bg-cyan-700 disabled:opacity-50 text-[11px]"
                  title="Consultar en Padrón"
                >
                  {loadingDni ? '...' : <Search className="w-3 h-3" />}
                </button>
              </div>
            </div>
            <div className="col-span-6">
              <label className="block text-[10px] font-bold text-cyan-600 dark:text-cyan-400 mb-0.5 flex items-center gap-1">
                <User className="w-3 h-3" /> Nombre del Paciente
              </label>
              <input
                type="text"
                value={data.nombre_paciente}
                onChange={(e) => updateField('nombre_paciente', e.target.value.toUpperCase())}
                placeholder="NOMBRE COMPLETO DEL PACIENTE"
                className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] uppercase font-semibold"
              />
            </div>
            <div className="col-span-3">
              <label className="block text-[10px] font-bold text-cyan-600 dark:text-cyan-400 mb-0.5 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> F. Nacimiento
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={data.fecha_nacimiento}
                onChange={(e) => updateField('fecha_nacimiento', formatDateMaskLive(e.target.value, data.fecha_nacimiento))}
                onDoubleClick={(e) => handleOpenDatePicker('fecha_nacimiento', e.currentTarget)}
                onBlur={() => handleCalcularEdadDesdeNacimiento()}
                placeholder="dd/mm/aaaa"
                title="Doble clic para abrir calendario o escriba dd/mm/aaaa"
                className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] text-center font-mono cursor-pointer"
              />
            </div>
          </div>

          {/* Fila 3: Colonia, Referidos y PG EMB */}
          <div className="grid grid-cols-12 gap-2 bg-[var(--bg-surface)] p-2.5 rounded-[4px] border border-[var(--border-color)]">
            <div className="col-span-1">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5">Cod. Col</label>
              <input
                type="text"
                value={data.cod_col}
                onChange={(e) => updateField('cod_col', e.target.value.toUpperCase())}
                placeholder="COD"
                className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] text-center font-mono uppercase"
              />
            </div>
            <div className="col-span-4">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5">Colonia / Procedencia</label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={data.colonia}
                  onChange={(e) => updateField('colonia', e.target.value.toUpperCase())}
                  placeholder="NOMBRE DE LA COLONIA"
                  className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] uppercase"
                />
                <button
                  type="button"
                  onClick={() => onOpenBuscador('colonias', (c: ColoniaItem) => {
                    updateField('cod_col', c.COD_COL);
                    updateField('colonia', c.COLONIA);
                  })}
                  className="px-2 py-1 rounded-[3px] border border-[var(--border-color)] hover:bg-[var(--bg-subtle)]"
                  title="Buscar Colonia"
                >
                  <Search className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                </button>
              </div>
            </div>
            <div className="col-span-3">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5">Referido A</label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={data.referido_a}
                  onChange={(e) => updateField('referido_a', e.target.value.toUpperCase())}
                  placeholder="REFERIDO A"
                  className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] uppercase"
                />
                <button
                  type="button"
                  onClick={() => onOpenBuscador('referencias', (r: string) => updateField('referido_a', r))}
                  className="px-2 py-1 rounded-[3px] border border-[var(--border-color)] hover:bg-[var(--bg-subtle)]"
                >
                  <Search className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                </button>
              </div>
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] mb-0.5">Referido De</label>
              <div className="flex gap-1">
                <input
                  type="text"
                  value={data.referido_de}
                  onChange={(e) => updateField('referido_de', e.target.value.toUpperCase())}
                  placeholder="REFERIDO DE"
                  className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] uppercase"
                />
                <button
                  type="button"
                  onClick={() => onOpenBuscador('referencias', (r: string) => updateField('referido_de', r))}
                  className="px-2 py-1 rounded-[3px] border border-[var(--border-color)] hover:bg-[var(--bg-subtle)]"
                >
                  <Search className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                </button>
              </div>
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-bold text-amber-600 dark:text-amber-400 mb-0.5">PG EMB (Auto)</label>
              <input
                type="text"
                readOnly
                value={data.pg_emb || 'POBLACIONGENERAL'}
                className="w-full p-1 text-xs rounded-[3px] border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold uppercase text-center"
              />
            </div>
          </div>

          {/* Fila 4: Diagnósticos 1 a 7 */}
          <div className="bg-[var(--bg-surface)] p-2.5 rounded-[4px] border border-[var(--border-color)]">
            <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-[var(--border-color)]">
              <span className="text-xs font-bold text-[var(--text-primary)]">Diagnósticos AT-1 Principales (1 al 7)</span>
              <span className="text-[11px] text-[var(--text-secondary)]">El código autocompleta la patología y verifica reglas clínicas</span>
            </div>
            <div className="space-y-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                <div key={num} className="grid grid-cols-12 gap-1.5 items-center">
                  <div className="col-span-2 flex items-center gap-1">
                    <span className="text-[10px] font-bold text-[var(--text-secondary)] w-4 text-center">#{num}</span>
                    <input
                      type="text"
                      value={(data as any)[`cod_${num}`] || ''}
                      onChange={(e) => updateField(`cod_${num}` as any, e.target.value.toUpperCase())}
                      placeholder={`COD ${num}`}
                      className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] font-mono uppercase font-bold text-center"
                    />
                  </div>
                  <div className="col-span-8 flex gap-1">
                    <input
                      type="text"
                      value={(data as any)[`diagnostico_${num}`] || ''}
                      onChange={(e) => updateField(`diagnostico_${num}` as any, e.target.value.toUpperCase())}
                      placeholder={`Descripción diagnóstico ${num}...`}
                      className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] uppercase text-[var(--text-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => onOpenBuscador('diagnosticos', (diag: DiagnosticoItem) => {
                        updateField(`cod_${num}` as any, diag.codigo);
                        updateField(`diagnostico_${num}` as any, diag.patologia);
                        if (!(data as any)[`cond_${num}`]) updateField(`cond_${num}` as any, 'N');
                      })}
                      className="px-2 py-1 rounded-[3px] border border-[var(--border-color)] hover:bg-[var(--bg-subtle)]"
                      title="Buscar CIE-10"
                    >
                      <Search className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                    </button>
                  </div>
                  <div className="col-span-2">
                    <select
                      value={(data as any)[`cond_${num}`] || ''}
                      onChange={(e) => updateField(`cond_${num}` as any, e.target.value.toUpperCase())}
                      className="w-full p-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] font-bold text-center"
                    >
                      <option value="">COND</option>
                      <option value="N">N (Nuevo)</option>
                      <option value="S">S (Subs.)</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[var(--border-color)] bg-[var(--bg-subtle)] flex items-center justify-between">
          <button
            type="button"
            onClick={handleClear}
            className="px-3 py-1.5 text-xs font-semibold rounded-[3px] border border-amber-500 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Limpiar
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-medium rounded-[3px] border border-[var(--border-color)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-5 py-1.5 text-xs font-bold rounded-[3px] bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm"
            >
              <Check className="w-3.5 h-3.5" /> Ingresar ({data.cantidad} {data.cantidad === 1 ? 'fila' : 'filas'})
            </button>
          </div>
        </div>
      </div>

      <CellDatePickerPopover
        isOpen={datePickerState.isOpen}
        anchorRect={datePickerState.anchorRect}
        initialDate={datePickerState.initialDate}
        onSelectDate={(formatted) => {
          const targetField = datePickerState.field;
          updateField(targetField, formatted);
          if (targetField === 'fecha_nacimiento') {
            handleCalcularEdadDesdeNacimiento(formatted);
          }
          setDatePickerState((prev) => ({ ...prev, isOpen: false }));
        }}
        onClear={() => {
          updateField(datePickerState.field, '');
          setDatePickerState((prev) => ({ ...prev, isOpen: false }));
        }}
        onClose={() => setDatePickerState((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
