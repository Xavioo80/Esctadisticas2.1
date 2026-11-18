'use client';

import React, { useCallback, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Filter,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { sortMonthFilterItems } from '@/lib/at1SqlFilters';

export interface RightSidebarField {
  key: string;
  label: string;
}

export interface RightSidebarValueOption {
  val: string;
  count: number;
}

interface RightFilterSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  fields: RightSidebarField[];
  activeFilters: Record<string, string[]>;
  fetchFieldValues: (colKey: string) => Promise<RightSidebarValueOption[]>;
  onApply: (nextFilters: Record<string, string[]>) => void;
  periodKey?: string;
}

function cloneFilters(source: Record<string, string[]>): Record<string, string[]> {
  const cloned: Record<string, string[]> = {};
  for (const [k, arr] of Object.entries(source || {})) {
    if (Array.isArray(arr) && arr.length > 0) {
      cloned[k] = [...arr];
    }
  }
  return cloned;
}

function RightFilterSidebarContent({
  onClose,
  title = 'Filtros Laterales',
  subtitle = 'Selección múltiple por variable',
  fields,
  activeFilters,
  fetchFieldValues,
  onApply,
  periodKey = '',
}: Omit<RightFilterSidebarProps, 'isOpen'>) {
  const [draftFilters, setDraftFilters] = useState<Record<string, string[]>>(() =>
    cloneFilters(activeFilters)
  );
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});
  const [fieldSearch, setFieldSearch] = useState('');
  const [valueSearchByField, setValueSearchByField] = useState<Record<string, string>>({});
  const [valuesCache, setValuesCache] = useState<Record<string, RightSidebarValueOption[]>>({});
  const [loadingFields, setLoadingFields] = useState<Record<string, boolean>>({});
  const [errorFields, setErrorFields] = useState<Record<string, string>>({});

  const cacheKeyFor = useCallback(
    (colKey: string) => `${periodKey}::${colKey}`,
    [periodKey]
  );

  const loadValuesForField = useCallback(
    async (colKey: string) => {
      const cKey = cacheKeyFor(colKey);
      setLoadingFields((prev) => ({ ...prev, [cKey]: true }));
      setErrorFields((prev) => ({ ...prev, [cKey]: '' }));
      try {
        const vals = await fetchFieldValues(colKey);
        const list = Array.isArray(vals) ? vals : [];
        const sorted = colKey === 'mes' ? sortMonthFilterItems(list) : list;
        setValuesCache((prev) => ({ ...prev, [cKey]: sorted }));
      } catch {
        setErrorFields((prev) => ({ ...prev, [cKey]: 'Error al cargar opciones' }));
      } finally {
        setLoadingFields((prev) => ({ ...prev, [cKey]: false }));
      }
    },
    [cacheKeyFor, fetchFieldValues]
  );

  const toggleExpand = (colKey: string) => {
    const nextExpanded = !expandedKeys[colKey];
    setExpandedKeys((prev) => ({ ...prev, [colKey]: nextExpanded }));
    const cKey = cacheKeyFor(colKey);
    if (nextExpanded && !valuesCache[cKey] && !loadingFields[cKey]) {
      void loadValuesForField(colKey);
    }
  };

  const toggleValue = (colKey: string, val: string) => {
    setDraftFilters((prev) => {
      const current = prev[colKey] || [];
      const exists = current.includes(val);
      const updated = exists ? current.filter((v) => v !== val) : [...current, val];
      const next = { ...prev };
      if (updated.length > 0) {
        next[colKey] = updated;
      } else {
        delete next[colKey];
      }
      return next;
    });
  };

  const selectAllVisible = (colKey: string, visibleOptions: RightSidebarValueOption[]) => {
    const visibleVals = visibleOptions.map((o) => o.val);
    setDraftFilters((prev) => {
      const current = new Set(prev[colKey] || []);
      for (const v of visibleVals) current.add(v);
      return { ...prev, [colKey]: Array.from(current) };
    });
  };

  const clearField = (colKey: string) => {
    setDraftFilters((prev) => {
      const next = { ...prev };
      delete next[colKey];
      return next;
    });
  };

  const clearAll = () => {
    setDraftFilters({});
  };

  const handleApply = () => {
    onApply(cloneFilters(draftFilters));
    onClose();
  };

  const visibleFields = useMemo(() => {
    const q = fieldSearch.trim().toLowerCase();
    if (!q) return fields;
    return fields.filter(
      (f) => f.label.toLowerCase().includes(q) || f.key.toLowerCase().includes(q)
    );
  }, [fields, fieldSearch]);

  const totalSelectedValues = useMemo(
    () => Object.values(draftFilters).reduce((acc, arr) => acc + (arr?.length || 0), 0),
    [draftFilters]
  );

  const activeVariableCount = useMemo(
    () => Object.values(draftFilters).filter((arr) => arr && arr.length > 0).length,
    [draftFilters]
  );

  return (
    <div className="fixed inset-0 z-[95]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Right Drawer Panel */}
      <aside
        className="absolute top-0 right-0 bottom-0 flex w-full max-w-[420px] flex-col border-l border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
        style={{ animation: 'rightSidebarSlideIn 0.22s cubic-bezier(0.16, 1, 0.3, 1)' }}
      >
        <style>{`
          @keyframes rightSidebarSlideIn {
            from { transform: translateX(100%); opacity: 0.7; }
            to { transform: translateX(0); opacity: 1; }
          }
        `}</style>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight text-slate-900 dark:text-white">
                {title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            title="Cerrar panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Variable Search */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={fieldSearch}
              onChange={(e) => setFieldSearch(e.target.value)}
              placeholder="Buscar variable (ej. Médico, Diagnóstico, Sexo)..."
              className="w-full rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] py-2 pr-8 pl-9 text-sm text-[var(--input-text)] placeholder:text-[var(--input-placeholder)] outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
            {fieldSearch && (
              <button
                type="button"
                onClick={() => setFieldSearch('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{visibleFields.length} variables disponibles</span>
            {activeVariableCount > 0 && (
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {activeVariableCount} var. · {totalSelectedValues} selecciones
              </span>
            )}
          </div>
        </div>

        {/* Variables Accordion List */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {visibleFields.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No se encontraron variables con ese nombre.
            </div>
          ) : (
            visibleFields.map((field) => {
              const isExpanded = !!expandedKeys[field.key];
              const cKey = cacheKeyFor(field.key);
              const selectedArr = draftFilters[field.key] || [];
              const selectedSet = new Set(selectedArr);
              const options = valuesCache[cKey] || [];
              const isLoading = !!loadingFields[cKey];
              const loadError = errorFields[cKey];
              const valQuery = (valueSearchByField[field.key] || '').trim().toLowerCase();

              const filteredOptions = valQuery
                ? options.filter((o) =>
                    (o.val === '' ? '(vacío)' : o.val).toLowerCase().includes(valQuery)
                  )
                : options;

              return (
                <div
                  key={field.key}
                  className={`overflow-hidden rounded-xl border transition ${
                    selectedArr.length > 0
                      ? 'border-blue-300 bg-blue-50/30 dark:border-blue-500/40 dark:bg-blue-950/20'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-800/40'
                  }`}
                >
                  {/* Accordion Header */}
                  <button
                    type="button"
                    onClick={() => toggleExpand(field.key)}
                    className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/70"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {field.label}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {selectedArr.length > 0 && (
                        <span className="inline-flex items-center rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">
                          {selectedArr.length}
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Accordion Body */}
                  {isExpanded && (
                    <div className="border-t border-slate-200/80 bg-white px-3.5 py-3 dark:border-slate-700/70 dark:bg-slate-900/60">
                      {/* Inner Search + Quick Actions */}
                      <div className="mb-2 flex items-center gap-2">
                        <div className="relative flex-1">
                          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={valueSearchByField[field.key] || ''}
                            onChange={(e) =>
                              setValueSearchByField((prev) => ({
                                ...prev,
                                [field.key]: e.target.value,
                              }))
                            }
                            placeholder={`Filtrar ${field.label.toLowerCase()}...`}
                            className="w-full rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] py-1.5 pr-2.5 pl-8 text-sm text-[var(--input-text)] placeholder:text-[var(--input-placeholder)] outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="mb-2 flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() => selectAllVisible(field.key, filteredOptions)}
                          disabled={filteredOptions.length === 0}
                          className="font-medium text-blue-600 hover:underline disabled:opacity-40 dark:text-blue-400"
                        >
                          Seleccionar todo ({filteredOptions.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => clearField(field.key)}
                          disabled={selectedArr.length === 0}
                          className="font-medium text-rose-600 hover:underline disabled:opacity-40 dark:text-rose-400"
                        >
                          Limpiar
                        </button>
                      </div>

                      {/* Options List */}
                      {isLoading ? (
                        <div className="flex items-center justify-center gap-2 py-5 text-sm text-slate-500">
                          <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                          <span>Cargando opciones...</span>
                        </div>
                      ) : loadError ? (
                        <div className="py-3 text-center text-xs text-rose-500">
                          {loadError}{' '}
                          <button
                            type="button"
                            onClick={() => void loadValuesForField(field.key)}
                            className="underline font-semibold"
                          >
                            Reintentar
                          </button>
                        </div>
                      ) : filteredOptions.length === 0 ? (
                        <div className="py-4 text-center text-xs text-slate-400">
                          Sin valores disponibles para este período.
                        </div>
                      ) : (
                        <div className="max-h-52 space-y-1 overflow-y-auto pr-1">
                          {filteredOptions.map((opt) => {
                            const checked = selectedSet.has(opt.val);
                            const displayVal = opt.val === '' ? '(Vacío)' : opt.val;
                            return (
                              <label
                                key={`${field.key}::${opt.val}`}
                                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm transition ${
                                  checked
                                    ? 'bg-blue-50 text-blue-900 dark:bg-blue-500/15 dark:text-blue-100'
                                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/70'
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleValue(field.key, opt.val)}
                                    className="sr-only"
                                  />
                                  <span
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                                      checked
                                        ? 'border-blue-600 bg-blue-600 text-white'
                                        : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                                    }`}
                                  >
                                    {checked && <Check className="h-3 w-3 stroke-[3]" />}
                                  </span>
                                  <span className="truncate" title={displayVal}>
                                    {displayVal}
                                  </span>
                                </div>
                                <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                  {opt.count}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={clearAll}
              disabled={totalSelectedValues === 0}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              Limpiar
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
            >
              <Filter className="h-4 w-4" />
              Consultar{totalSelectedValues > 0 ? ` (${totalSelectedValues})` : ''}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

export default function RightFilterSidebar(props: RightFilterSidebarProps) {
  if (!props.isOpen) return null;
  return <RightFilterSidebarContent {...props} />;
}
