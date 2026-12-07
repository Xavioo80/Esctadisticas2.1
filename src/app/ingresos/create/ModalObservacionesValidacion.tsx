'use client';

import React from 'react';
import { AlertTriangle, X, Check, Crosshair, Trash2, ShieldAlert } from 'lucide-react';

export interface ObservacionItem {
  fila: number;
  index: number;
  errores: { msg: string; field: string }[];
}

interface ModalObservacionesValidacionProps {
  isOpen: boolean;
  observaciones: ObservacionItem[];
  onClose: () => void;
  onConfirmForceSave: () => void;
  onFocusCell: (rowIndex: number, field: string) => void;
  onClearFieldError: (rowIndex: number, field: string) => void;
}

export default function ModalObservacionesValidacion({
  isOpen,
  observaciones,
  onClose,
  onConfirmForceSave,
  onFocusCell,
  onClearFieldError,
}: ModalObservacionesValidacionProps) {
  if (!isOpen) return null;

  const totalErrores = observaciones.reduce((acc, curr) => acc + curr.errores.length, 0);

  return (
    <div className="fixed inset-0 z-[2700] flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-4xl bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-xl border border-amber-500/40 shadow-2xl flex flex-col max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-amber-500/10 border-b border-amber-500/20 text-amber-600 dark:text-amber-400">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold tracking-tight">
                OBSERVACIONES DE VALIDACIÓN CLÍNICA ({totalErrores})
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Inconsistencias detectadas en condicionamientos de diagnósticos y datos obligatorios
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[var(--bg-body)]">
          {observaciones.map((obs) => (
            <div
              key={obs.index}
              className="p-2.5 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-sm"
            >
              <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-[var(--border-color)]">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-200 dark:bg-slate-800 text-[var(--text-secondary)]">
                  FILA #{obs.fila}
                </span>
                <span className="text-[11px] font-bold text-red-500">
                  {obs.errores.length} {obs.errores.length === 1 ? 'observación' : 'observaciones'}
                </span>
              </div>

              <div className="space-y-1.5">
                {obs.errores.map((err, errIdx) => (
                  <div
                    key={errIdx}
                    className="flex items-center justify-between p-2 rounded-[3px] bg-red-500/10 border border-red-500/20 border-l-2 border-l-red-500 gap-2"
                  >
                    <span className="text-xs text-[var(--text-primary)] font-medium leading-tight">
                      {String(err.msg || '')
                        .split(/(<b>.*?<\/b>)/gi)
                        .map((part, pIdx) => {
                          const boldMatch = part.match(/^<b>(.*?)<\/b>$/i);
                          if (boldMatch) {
                            return <strong key={pIdx} className="font-bold">{boldMatch[1]}</strong>;
                          }
                          return <React.Fragment key={pIdx}>{part}</React.Fragment>;
                        })}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onFocusCell(obs.index, err.field);
                          onClose();
                        }}
                        className="px-2 py-0.5 text-[10px] font-bold rounded-[3px] border border-blue-500 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 flex items-center gap-1"
                        title="Ir a celda y editar"
                      >
                        <Crosshair className="w-3 h-3" /> Ir a Celda
                      </button>
                      <button
                        type="button"
                        onClick={() => onClearFieldError(obs.index, err.field)}
                        className="px-2 py-0.5 text-[10px] font-bold rounded-[3px] border border-red-500 text-red-600 dark:text-red-400 hover:bg-red-500/10 flex items-center gap-1"
                        title="Limpiar valor de esta celda"
                      >
                        <Trash2 className="w-3 h-3" /> Limpiar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Warning banner */}
          <div className="p-3 rounded-[4px] bg-amber-500/10 border border-amber-500/30 text-xs text-[var(--text-secondary)] flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <strong className="text-amber-600 dark:text-amber-400 block mb-0.5">
                Condicionamientos pendientes de resolución
              </strong>
              Se detectaron datos que no cumplen las reglas de consistencia clínica del AT-1. Puede regresar a la cuadrícula interactiva para corregirlos o proceder a forzar el guardado bajo su responsabilidad.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[var(--border-color)] bg-[var(--bg-subtle)] flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-[3px] border border-[var(--border-color)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          >
            Volver a Corregir
          </button>
          <button
            type="button"
            onClick={onConfirmForceSave}
            className="px-5 py-1.5 text-xs font-bold rounded-[3px] bg-red-600 hover:bg-red-700 text-white flex items-center gap-1.5 shadow-sm uppercase tracking-wider"
          >
            Guardar de Todos Modos
          </button>
        </div>
      </div>
    </div>
  );
}
