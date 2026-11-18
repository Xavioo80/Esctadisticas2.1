'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, X, Check, Stethoscope, UserCheck, MapPin, ArrowLeftRight } from 'lucide-react';
import { MedicoItem, DiagnosticoItem, ColoniaItem } from './types';

interface ModalBuscadoresProps {
  type: 'medicos' | 'diagnosticos' | 'colonias' | 'referencias' | null;
  onClose: () => void;
  medicosList: MedicoItem[];
  diagnosticosList: DiagnosticoItem[];
  coloniasList: ColoniaItem[];
  referenciasList: string[];
  onSelectMedico: (medico: MedicoItem) => void;
  onSelectDiagnostico: (diagnostico: DiagnosticoItem) => void;
  onSelectColonia: (colonia: ColoniaItem) => void;
  onSelectReferencia: (referencia: string) => void;
}

export default function ModalBuscadores({
  type,
  onClose,
  medicosList,
  diagnosticosList,
  coloniasList,
  referenciasList,
  onSelectMedico,
  onSelectDiagnostico,
  onSelectColonia,
  onSelectReferencia,
}: ModalBuscadoresProps) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedItemRef = useRef<HTMLDivElement>(null);

  // Filtrado de listas con useMemo
  const filteredMedicos = useMemo(() => {
    if (type !== 'medicos') return [];
    const q = search.trim().toUpperCase();
    return medicosList
      .filter((m) => {
        return (
          !q ||
          (m.COD_MED && m.COD_MED.toUpperCase().includes(q)) ||
          (m.NOM_MED && m.NOM_MED.toUpperCase().includes(q)) ||
          (m.ESPECIALIDAD && m.ESPECIALIDAD.toUpperCase().includes(q))
        );
      })
      .slice(0, 50);
  }, [type, search, medicosList]);

  const filteredDiagnosticos = useMemo(() => {
    if (type !== 'diagnosticos') return [];
    const q = search.trim().toUpperCase();
    return diagnosticosList
      .filter((d) => {
        return (
          !q ||
          (d.codigo && d.codigo.toUpperCase().includes(q)) ||
          (d.auxiliar && d.auxiliar.toUpperCase().includes(q)) ||
          (d.patologia && d.patologia.toUpperCase().includes(q))
        );
      })
      .slice(0, 60);
  }, [type, search, diagnosticosList]);

  const filteredColonias = useMemo(() => {
    if (type !== 'colonias') return [];
    const q = search.trim().toUpperCase();
    return coloniasList
      .filter((c) => {
        return (
          !q ||
          (c.COD_COL && c.COD_COL.toUpperCase().includes(q)) ||
          (c.COLONIA && c.COLONIA.toUpperCase().includes(q))
        );
      })
      .slice(0, 60);
  }, [type, search, coloniasList]);

  const filteredReferencias = useMemo(() => {
    if (type !== 'referencias') return [];
    const q = search.trim().toUpperCase();
    return referenciasList
      .filter((r) => !q || r.toUpperCase().includes(q))
      .slice(0, 60);
  }, [type, search, referenciasList]);

  // Cantidad de elementos actuales en pantalla
  const currentTotal = useMemo(() => {
    if (type === 'medicos') return filteredMedicos.length;
    if (type === 'diagnosticos') return filteredDiagnosticos.length;
    if (type === 'colonias') return filteredColonias.length;
    if (type === 'referencias') return filteredReferencias.length;
    return 0;
  }, [type, filteredMedicos.length, filteredDiagnosticos.length, filteredColonias.length, filteredReferencias.length]);

  // Al abrir el modal o cambiar búsqueda, resetear y enfocar
  useEffect(() => {
    setSearch('');
    setSelectedIndex(0);
    if (type) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [type]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [search]);

  // Desplazar automáticamente al elemento seleccionado
  useEffect(() => {
    if (selectedItemRef.current) {
      selectedItemRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  // Cerrar con Escape global
  useEffect(() => {
    if (!type) return;
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleGlobalKey, true);
    return () => window.removeEventListener('keydown', handleGlobalKey, true);
  }, [type, onClose]);

  if (!type) return null;

  // Ejecutar selección según tipo
  const handleConfirmSelection = (indexToSelect: number) => {
    if (indexToSelect < 0 || indexToSelect >= currentTotal) return;

    if (type === 'medicos' && filteredMedicos[indexToSelect]) {
      onSelectMedico(filteredMedicos[indexToSelect]);
      onClose();
    } else if (type === 'diagnosticos' && filteredDiagnosticos[indexToSelect]) {
      onSelectDiagnostico(filteredDiagnosticos[indexToSelect]);
      onClose();
    } else if (type === 'colonias' && filteredColonias[indexToSelect]) {
      onSelectColonia(filteredColonias[indexToSelect]);
      onClose();
    } else if (type === 'referencias' && filteredReferencias[indexToSelect]) {
      onSelectReferencia(filteredReferencias[indexToSelect]);
      onClose();
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (currentTotal > 0) {
        setSelectedIndex((prev) => Math.min(prev + 1, currentTotal - 1));
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (currentTotal > 0) {
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      handleConfirmSelection(selectedIndex);
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[2600] flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl lg:max-w-5xl bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-xl border border-[var(--border-color)] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-color)] bg-[var(--bg-subtle)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-blue-500/10 text-blue-600 dark:text-blue-400">
              {type === 'medicos' && <UserCheck className="w-5 h-5" />}
              {type === 'diagnosticos' && <Stethoscope className="w-5 h-5" />}
              {type === 'colonias' && <MapPin className="w-5 h-5" />}
              {type === 'referencias' && <ArrowLeftRight className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight">
                {type === 'medicos' && 'Buscar Médico (Alt+M)'}
                {type === 'diagnosticos' && 'Buscar Diagnóstico CIE-10 / AT-1 (Alt+D)'}
                {type === 'colonias' && 'Buscar Colonia / Procedencia (Alt+C)'}
                {type === 'referencias' && 'Buscar Referencia Hospitalaria (Alt+R)'}
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {type === 'medicos' && 'Directorio de profesionales médicos activos'}
                {type === 'diagnosticos' && 'Catálogo oficial de patologías y códigos'}
                {type === 'colonias' && 'Listado de aldeas, caseríos y colonias'}
                {type === 'referencias' && 'Establecimientos y hospitales de referencia'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] flex items-center justify-center text-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search input */}
        <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-surface)] shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder={
                type === 'medicos'
                  ? 'Buscar por código, nombre o especialidad... (↑ ↓ para navegar, Enter para seleccionar)'
                  : type === 'diagnosticos'
                  ? 'Buscar por código CIE-10, auxiliar o descripción... (↑ ↓ para navegar, Enter para seleccionar)'
                  : type === 'colonias'
                  ? 'Buscar por código o nombre de colonia... (↑ ↓ para navegar, Enter para seleccionar)'
                  : 'Buscar hospital o centro de salud... (↑ ↓ para navegar, Enter para seleccionar)'
              }
              className="w-full pl-10 pr-9 py-2.5 text-sm rounded-lg border border-[var(--border-color)] bg-[var(--bg-body)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-blue-500/40 uppercase"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2">
          {type === 'medicos' && (
            <div className="space-y-1">
              {filteredMedicos.length === 0 ? (
                <div className="p-4 text-center text-xs text-[var(--text-secondary)]">
                  No se encontraron médicos coincidentes
                </div>
              ) : (
                filteredMedicos.map((m, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <div
                      key={m.COD_MED || m.NOM_MED}
                      ref={isSelected ? selectedItemRef : undefined}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => handleConfirmSelection(idx)}
                      className={`flex items-center justify-between p-2 rounded-[4px] cursor-pointer border transition-colors ${
                        isSelected
                          ? 'bg-blue-500/15 border-blue-500 shadow-sm'
                          : 'border-transparent hover:bg-blue-500/10 hover:border-blue-500/30'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="px-2 py-0.5 rounded-[3px] text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          {m.COD_MED}
                        </span>
                        <div className="truncate">
                          <div className="text-xs font-semibold truncate uppercase">{m.NOM_MED}</div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate">
                            {m.ESPECIALIDAD || 'MÉDICO GENERAL'} {m.JORNADA ? `• ${m.JORNADA}` : ''}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConfirmSelection(idx);
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-[3px] flex items-center gap-1 shrink-0 ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-blue-600/90 hover:bg-blue-600 text-white'
                        }`}
                      >
                        <Check className="w-3 h-3" /> Seleccionar
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {type === 'diagnosticos' && (
            <div className="space-y-1">
              {filteredDiagnosticos.length === 0 ? (
                <div className="p-4 text-center text-xs text-[var(--text-secondary)]">
                  No se encontraron diagnósticos coincidentes
                </div>
              ) : (
                filteredDiagnosticos.map((d, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <div
                      key={d.codigo + '_' + idx}
                      ref={isSelected ? selectedItemRef : undefined}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => handleConfirmSelection(idx)}
                      className={`flex items-center justify-between p-2 rounded-[4px] cursor-pointer border transition-colors ${
                        isSelected
                          ? 'bg-emerald-500/15 border-emerald-500 shadow-sm'
                          : 'border-transparent hover:bg-emerald-500/10 hover:border-emerald-500/30'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-2 py-0.5 rounded-[3px] text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shrink-0">
                          {d.codigo}
                        </span>
                        {d.auxiliar && (
                          <span className="px-1.5 py-0.5 rounded-[3px] text-[10px] bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 shrink-0">
                            {d.auxiliar}
                          </span>
                        )}
                        <span className="text-xs font-medium truncate uppercase" title={d.patologia}>
                          {d.patologia}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConfirmSelection(idx);
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-[3px] flex items-center gap-1 shrink-0 ml-2 ${
                          isSelected
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-emerald-600/90 hover:bg-emerald-600 text-white'
                        }`}
                      >
                        <Check className="w-3 h-3" /> Seleccionar
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {type === 'colonias' && (
            <div className="space-y-1">
              {filteredColonias.length === 0 ? (
                <div className="p-4 text-center text-xs text-[var(--text-secondary)]">
                  No se encontraron colonias coincidentes
                </div>
              ) : (
                filteredColonias.map((c, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <div
                      key={c.COD_COL + c.COLONIA + '_' + idx}
                      ref={isSelected ? selectedItemRef : undefined}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => handleConfirmSelection(idx)}
                      className={`flex items-center justify-between p-2 rounded-[4px] cursor-pointer border transition-colors ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-500 shadow-sm'
                          : 'border-transparent hover:bg-amber-500/10 hover:border-amber-500/30'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-2 py-0.5 rounded-[3px] text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 shrink-0">
                          {c.COD_COL}
                        </span>
                        <span className="text-xs font-medium truncate uppercase" title={c.COLONIA}>
                          {c.COLONIA}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConfirmSelection(idx);
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-[3px] flex items-center gap-1 shrink-0 ml-2 ${
                          isSelected
                            ? 'bg-amber-500 text-slate-900 shadow-sm'
                            : 'bg-amber-500/90 hover:bg-amber-500 text-slate-900'
                        }`}
                      >
                        <Check className="w-3 h-3" /> Seleccionar
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {type === 'referencias' && (
            <div className="space-y-1">
              {filteredReferencias.length === 0 ? (
                <div className="p-4 text-center text-xs text-[var(--text-secondary)]">
                  No se encontraron referencias coincidentes
                </div>
              ) : (
                filteredReferencias.map((r, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <div
                      key={r + '_' + idx}
                      ref={isSelected ? selectedItemRef : undefined}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => handleConfirmSelection(idx)}
                      className={`flex items-center justify-between p-2 rounded-[4px] cursor-pointer border transition-colors ${
                        isSelected
                          ? 'bg-purple-500/15 border-purple-500 shadow-sm'
                          : 'border-transparent hover:bg-purple-500/10 hover:border-purple-500/30'
                      }`}
                    >
                      <span className="text-xs font-medium truncate uppercase">{r}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConfirmSelection(idx);
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-[3px] flex items-center gap-1 shrink-0 ml-2 ${
                          isSelected
                            ? 'bg-purple-600 text-white shadow-sm'
                            : 'bg-purple-600/90 hover:bg-purple-600 text-white'
                        }`}
                      >
                        <Check className="w-3 h-3" /> Seleccionar
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-[var(--border-color)] bg-[var(--bg-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] text-[10px] font-mono">↑</kbd>{' '}
              <kbd className="px-1.5 py-0.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] text-[10px] font-mono">↓</kbd> navegar
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] text-[10px] font-mono">Enter</kbd> seleccionar
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] text-[10px] font-mono">Esc</kbd> cerrar
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded-[3px] border border-[var(--border-color)] hover:bg-[var(--bg-surface)]"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
