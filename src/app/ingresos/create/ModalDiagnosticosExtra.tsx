'use client';

import React, { useState, useEffect } from 'react';
import { Stethoscope, X, Plus, Trash2, Check, Search } from 'lucide-react';
import { RowData, ExtraSlot, DiagnosticoItem } from './types';
import { resolverTextoDiagnostico } from './utils';

interface ModalDiagnosticosExtraProps {
  isOpen: boolean;
  onClose: () => void;
  row: RowData | null;
  rowIndex: number;
  diagnosticosList: DiagnosticoItem[];
  onSave: (slots: { num: number; cod: string; diagnostico: string; cond: string }[]) => void;
  onOpenSearchForSlot: (slotNum: number) => void;
}

export default function ModalDiagnosticosExtra({
  isOpen,
  onClose,
  row,
  rowIndex,
  diagnosticosList,
  onSave,
  onOpenSearchForSlot,
}: ModalDiagnosticosExtraProps) {
  const [slots, setSlots] = useState<ExtraSlot[]>([]);

  useEffect(() => {
    if (!isOpen || !row) return;

    const initialSlots: ExtraSlot[] = [];
    let hasAny = false;

    for (let i = 8; i <= 20; i++) {
      const cod = (row[`cod_${i}`] || '').toString().trim();
      const diagnostico = (row[`diagnostico_${i}`] || '').toString().trim();
      const cond = (row[`cond_${i}`] || 'N').toString().trim().toUpperCase();
      const isVisible = i === 8 || !!(cod || diagnostico);

      if (cod || diagnostico) hasAny = true;

      initialSlots.push({
        num: i,
        cod,
        diagnostico,
        cond: cond || 'N',
        visible: isVisible,
      });
    }

    if (!hasAny && initialSlots.length > 0) {
      initialSlots[0].visible = true;
    }

    setSlots(initialSlots);
  }, [isOpen, row]);

  if (!isOpen || !row) return null;

  const handleCodChange = (index: number, val: string) => {
    const updated = [...slots];
    const upper = val.toUpperCase();
    updated[index].cod = upper;
    const patologia = resolverTextoDiagnostico(upper, diagnosticosList);
    if (patologia) {
      updated[index].diagnostico = patologia;
    }
    if (!updated[index].cond) {
      updated[index].cond = 'N';
    }
    setSlots(updated);
  };

  const handleDiagChange = (index: number, val: string) => {
    const updated = [...slots];
    updated[index].diagnostico = val.toUpperCase();
    setSlots(updated);
  };

  const handleCondChange = (index: number, val: string) => {
    const upper = val.toUpperCase();
    if (upper === 'N' || upper === 'S' || upper === '') {
      const updated = [...slots];
      updated[index].cond = upper;
      setSlots(updated);
    }
  };

  const handleClearSlot = (index: number) => {
    const updated = [...slots];
    updated[index].cod = '';
    updated[index].diagnostico = '';
    updated[index].cond = 'N';
    if (updated[index].num > 8) {
      updated[index].visible = false;
    }
    setSlots(updated);
  };

  const handleShowNext = () => {
    const updated = [...slots];
    const nextHidden = updated.find((s) => !s.visible);
    if (nextHidden) {
      nextHidden.visible = true;
      setSlots(updated);
    }
  };

  const handleClearAll = () => {
    const updated = slots.map((s, idx) => ({
      ...s,
      cod: '',
      diagnostico: '',
      cond: 'N',
      visible: idx === 0,
    }));
    setSlots(updated);
  };

  const handleApply = () => {
    const activeData = slots.map((s) => ({
      num: s.num,
      cod: s.cod.trim(),
      diagnostico: s.diagnostico.trim(),
      cond: (s.cod || s.diagnostico) ? (s.cond || 'N') : '',
    }));
    onSave(activeData);
    onClose();
  };

  const activeCount = slots.filter((s) => s.cod.trim() || s.diagnostico.trim()).length;

  return (
    <div className="fixed inset-0 z-[2500] flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-5xl bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-xl border border-[var(--border-color)] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-teal-700 to-cyan-700 text-white">
          <div className="flex items-center gap-2.5">
            <Stethoscope className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-sm font-bold tracking-tight">
                Diagnósticos Adicionales (Posiciones 8 a 20)
              </h3>
              <p className="text-[11px] text-teal-100">
                Atención extendida para pacientes con comorbilidades múltiples
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-white/80 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Patient Summary Card */}
        <div className="p-3 border-b border-[var(--border-color)] bg-[var(--bg-subtle)] flex items-center justify-between">
          <div className="text-xs">
            <span className="font-bold text-blue-600 dark:text-blue-400 mr-2">
              Fila #{rowIndex + 1}:
            </span>
            <span className="font-bold uppercase text-[var(--text-primary)]">
              {row.nombre_paciente || 'PACIENTE SIN NOMBRE'}
            </span>
            {row.identidad && (
              <span className="ml-2 px-2 py-0.5 rounded text-[11px] bg-slate-200 dark:bg-slate-800 text-[var(--text-secondary)] font-mono">
                {row.identidad}
              </span>
            )}
          </div>
          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
            {activeCount} de 13 slots utilizados
          </span>
        </div>

        {/* Body Table */}
        <div className="flex-1 overflow-y-auto p-3">
          <table className="w-full text-xs border border-[var(--border-color)]">
            <thead>
              <tr className="bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-b border-[var(--border-color)] text-[11px]">
                <th className="py-1.5 px-2 text-center w-12 font-bold">#</th>
                <th className="py-1.5 px-2 text-left w-36 font-bold">CÓDIGO CIE-10</th>
                <th className="py-1.5 px-2 text-left font-bold">DIAGNÓSTICO / PATOLOGÍA</th>
                <th className="py-1.5 px-2 text-center w-20 font-bold">COND.</th>
                <th className="py-1.5 px-2 text-center w-12 font-bold">✕</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {slots
                .filter((s) => s.visible)
                .map((slot, index) => (
                  <tr key={slot.num} className="hover:bg-[var(--bg-surface-hover)]">
                    <td className="py-1.5 px-2 text-center font-bold font-mono text-[var(--text-secondary)] bg-[var(--bg-subtle)]">
                      #{slot.num}
                    </td>
                    <td className="p-1">
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={slot.cod}
                          onChange={(e) => handleCodChange(slot.num - 8, e.target.value)}
                          placeholder={`COD ${slot.num}`}
                          className="w-full px-2 py-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] uppercase font-semibold text-[var(--text-primary)]"
                        />
                        <button
                          type="button"
                          onClick={() => onOpenSearchForSlot(slot.num)}
                          title="Buscar en catálogo CIE-10"
                          className="p-1 rounded-[3px] border border-[var(--border-color)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] shrink-0"
                        >
                          <Search className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="p-1">
                      <input
                        type="text"
                        value={slot.diagnostico}
                        onChange={(e) => handleDiagChange(slot.num - 8, e.target.value)}
                        placeholder={`Descripción diagnóstica slot ${slot.num}...`}
                        className="w-full px-2 py-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] uppercase text-[var(--text-primary)]"
                      />
                    </td>
                    <td className="p-1 text-center">
                      <select
                        value={slot.cond}
                        onChange={(e) => handleCondChange(slot.num - 8, e.target.value)}
                        className="w-full px-1.5 py-1 text-xs rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-body)] font-bold text-center text-[var(--text-primary)]"
                      >
                        <option value="N">N</option>
                        <option value="S">S</option>
                      </select>
                    </td>
                    <td className="p-1 text-center">
                      <button
                        type="button"
                        onClick={() => handleClearSlot(slot.num - 8)}
                        title="Limpiar slot"
                        className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>

          <div className="flex items-center justify-between mt-3">
            <button
              type="button"
              onClick={handleShowNext}
              disabled={slots.every((s) => s.visible)}
              className="px-3 py-1.5 text-xs font-semibold rounded-[3px] border border-blue-600 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 disabled:opacity-50 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Agregar Otro Diagnóstico (hasta 20)
            </button>

            <button
              type="button"
              onClick={handleClearAll}
              className="px-3 py-1.5 text-xs font-semibold rounded-[3px] border border-red-500 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Limpiar Todo
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[var(--border-color)] bg-[var(--bg-subtle)] flex items-center justify-end gap-2">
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
            className="px-4 py-1.5 text-xs font-bold rounded-[3px] bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm"
          >
            <Check className="w-3.5 h-3.5" /> Guardar y Aplicar
          </button>
        </div>
      </div>
    </div>
  );
}
