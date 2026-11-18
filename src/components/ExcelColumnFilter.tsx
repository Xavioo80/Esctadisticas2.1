'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Filter, ArrowUpAZ, ArrowDownZA, Search, Check, RotateCcw, X, Loader2, ChevronDown, ChevronRight } from 'lucide-react';
import { sortMonthFilterItems } from '@/lib/at1SqlFilters';

const MONTH_NAMES_ES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

function parseDateParts(raw: string): { year: string; monthIdx: number; monthName: string; day: string } | null {
  const s = (raw || '').trim();
  if (!s || s === '-') return null;
  let d = '', m = 0, y = '';
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    d = dmy[1].padStart(2, '0');
    m = parseInt(dmy[2], 10);
    y = dmy[3];
  } else {
    const ymd = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
    if (ymd) {
      y = ymd[1];
      m = parseInt(ymd[2], 10);
      d = ymd[3].padStart(2, '0');
    }
  }
  if (!y || m < 1 || m > 12 || !d) return null;
  return {
    year: y,
    monthIdx: m,
    monthName: MONTH_NAMES_ES[m - 1] || String(m),
    day: d,
  };
}

interface ExcelColumnFilterProps {
  columnKey: string;
  columnTitle: string;
  records: any[];
  activeValues?: string[] | null;
  onApplyFilter: (columnKey: string, selectedValues: string[] | null) => void;
  onSort?: (columnKey: string, direction: 'asc' | 'desc') => void;
  fetchDistinctValues?: (columnKey: string) => Promise<Array<{ val: string; count: number }>>;
}

export default function ExcelColumnFilter({
  columnKey,
  columnTitle,
  records,
  activeValues,
  onApplyFilter,
  onSort,
  fetchDistinctValues,
}: ExcelColumnFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [tempSelected, setTempSelected] = useState<Set<string>>(new Set());
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [remoteStats, setRemoteStats] = useState<Array<{ val: string; label: string; count: number }> | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [expandedDateGroups, setExpandedDateGroups] = useState<Record<string, boolean>>({});

  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isDateColumn = columnKey === 'fecha' || columnKey === 'fecha_nacimiento';

  useEffect(() => {
    setMounted(true);
  }, []);

  // Compute distinct values and counts for this column across all records (or remote stats)
  const localDistinctStats = useMemo(() => {
    const counts = new Map<string, number>();
    records.forEach((r) => {
      const val = r[columnKey] !== undefined && r[columnKey] !== null ? String(r[columnKey]).trim() : '';
      counts.set(val, (counts.get(val) || 0) + 1);
    });

    const list = Array.from(counts.entries()).map(([val, count]) => ({
      val,
      label: val === '' ? '(Vacío)' : val,
      count,
    }));

    // Sort alphabetically (or chronologically for months), keeping '(Vacío)' at the end
    if (columnKey === 'mes') {
      return sortMonthFilterItems(list);
    }
    list.sort((a, b) => {
      if (a.val === '') return 1;
      if (b.val === '') return -1;
      return a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' });
    });

    return list;
  }, [records, columnKey]);

  const distinctStats = useMemo(() => {
    if (fetchDistinctValues && remoteStats !== null) {
      return remoteStats;
    }
    return localDistinctStats;
  }, [fetchDistinctValues, remoteStats, localDistinctStats]);

  // Distinct string values array
  const allDistinctValues = useMemo(() => distinctStats.map((item) => item.val), [distinctStats]);

  // When opening popover, initialize tempSelected and optionally fetch all distinct values from DB
  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const popWidth = 260;
      let left = rect.left - 120;
      if (left + popWidth > window.innerWidth - 10) {
        left = window.innerWidth - popWidth - 10;
      }
      if (left < 10) left = 10;

      let top = rect.bottom + 4;
      if (top + 340 > window.innerHeight - 10) {
        top = Math.max(10, rect.top - 344);
      }

      setPopoverPos({ top, left });
      setSearchTerm('');

      // If already active filter applied, use that set; else check all
      if (activeValues !== undefined && activeValues !== null) {
        setTempSelected(new Set(activeValues));
      } else {
        setTempSelected(new Set(allDistinctValues));
      }
      setIsOpen(true);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);

      if (fetchDistinctValues) {
        setLoadingRemote(true);
        fetchDistinctValues(columnKey)
          .then((items) => {
            const list = items.map((item) => ({
              val: item.val,
              label: item.val === '' ? '(Vacío)' : item.val,
              count: item.count,
            }));
            const sortedList =
              columnKey === 'mes'
                ? sortMonthFilterItems(list)
                : list.sort((a, b) => {
                    if (a.val === '') return 1;
                    if (b.val === '') return -1;
                    return a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' });
                  });
            setRemoteStats(sortedList);
            if (activeValues === undefined || activeValues === null) {
              setTempSelected(new Set(sortedList.map((i) => i.val)));
            }
          })
          .catch((err) => {
            console.error('Error cargando opciones del filtro:', err);
          })
          .finally(() => {
            setLoadingRemote(false);
          });
      }
    } else {
      setIsOpen(false);
    }
  };

  // Click outside to close
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        isOpen &&
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  // Filter list based on search term (for date columns, also match day/month/year)
  const visibleItems = useMemo(() => {
    if (!searchTerm.trim()) return distinctStats;
    const term = searchTerm.trim().toLowerCase();
    return distinctStats.filter((item) => {
      if (item.label.toLowerCase().includes(term)) return true;
      if (isDateColumn) {
        const parts = parseDateParts(item.val);
        if (parts) {
          return (
            parts.day.toLowerCase().includes(term) ||
            String(parseInt(parts.day, 10)) === term ||
            parts.monthName.toLowerCase().includes(term) ||
            parts.year.includes(term)
          );
        }
      }
      return false;
    });
  }, [distinctStats, searchTerm, isDateColumn]);

  // Excel-style Date Tree for fecha / fecha_nacimiento
  const dateTree = useMemo(() => {
    if (!isDateColumn) return null;
    const yearsMap = new Map<
      string,
      Map<number, { monthName: string; days: Array<{ val: string; day: string; count: number }> }>
    >();
    const nonDateItems: Array<{ val: string; label: string; count: number }> = [];

    for (const item of visibleItems) {
      const parts = parseDateParts(item.val);
      if (!parts) {
        nonDateItems.push(item);
        continue;
      }
      if (!yearsMap.has(parts.year)) yearsMap.set(parts.year, new Map());
      const monthsMap = yearsMap.get(parts.year)!;
      if (!monthsMap.has(parts.monthIdx)) {
        monthsMap.set(parts.monthIdx, { monthName: parts.monthName, days: [] });
      }
      monthsMap.get(parts.monthIdx)!.days.push({
        val: item.val,
        day: parts.day,
        count: item.count,
      });
    }

    const years = Array.from(yearsMap.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([year, monthsMap]) => {
        const months = Array.from(monthsMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([monthIdx, mObj]) => {
            mObj.days.sort((a, b) => parseInt(a.day, 10) - parseInt(b.day, 10));
            return {
              monthIdx,
              monthName: mObj.monthName,
              days: mObj.days,
              vals: mObj.days.map((d) => d.val),
              totalCount: mObj.days.reduce((acc, d) => acc + d.count, 0),
            };
          });
        const vals = months.flatMap((m) => m.vals);
        return {
          year,
          months,
          vals,
          totalCount: months.reduce((acc, m) => acc + m.totalCount, 0),
        };
      });

    return { years, nonDateItems };
  }, [isDateColumn, visibleItems]);

  const handleToggleDateGroup = (vals: string[]) => {
    setTempSelected((prev) => {
      const next = new Set(prev);
      const allSelected = vals.every((v) => next.has(v));
      if (allSelected) {
        vals.forEach((v) => next.delete(v));
      } else {
        vals.forEach((v) => next.add(v));
      }
      return next;
    });
  };

  // "Seleccionar Todo" state for visible items
  const isAllVisibleSelected = useMemo(() => {
    if (visibleItems.length === 0) return false;
    return visibleItems.every((item) => tempSelected.has(item.val));
  }, [visibleItems, tempSelected]);

  const handleToggleAll = () => {
    setTempSelected((prev) => {
      const next = new Set(prev);
      if (isAllVisibleSelected) {
        // Deselect all visible
        visibleItems.forEach((item) => next.delete(item.val));
      } else {
        // Select all visible
        visibleItems.forEach((item) => next.add(item.val));
      }
      return next;
    });
  };

  const handleToggleItem = (val: string) => {
    setTempSelected((prev) => {
      const next = new Set(prev);
      if (next.has(val)) next.delete(val);
      else next.add(val);
      return next;
    });
  };

  const handleApply = () => {
    // If all distinct values are selected, remove filter
    if (tempSelected.size === allDistinctValues.length) {
      onApplyFilter(columnKey, null);
    } else {
      onApplyFilter(columnKey, Array.from(tempSelected));
    }
    setIsOpen(false);
  };

  const handleClear = () => {
    onApplyFilter(columnKey, null);
    setIsOpen(false);
  };

  const isFilterActive = Array.isArray(activeValues);

  const popoverContent = isOpen && mounted ? (
    <div
      ref={popoverRef}
      style={{
        position: 'fixed',
        top: `${popoverPos.top}px`,
        left: `${popoverPos.left}px`,
        width: '270px',
        maxHeight: '380px',
        zIndex: 99999,
        transformOrigin: 'top center',
        animation: 'excelFilterDropDown 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      }}
      className="excel-filter-popover bg-white dark:bg-[#152342] text-slate-800 dark:text-slate-100 rounded-lg shadow-2xl border border-slate-300 dark:border-slate-700/80 p-3 select-none text-xs flex flex-col font-sans"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-slate-700/80">
        <div className="flex items-center gap-1.5 min-w-0">
          <Filter size={13} className="text-blue-500 shrink-0" />
          <span className="font-bold text-xs truncate uppercase tracking-wider text-slate-800 dark:text-slate-100">
            {columnTitle}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X size={13} />
        </button>
      </div>

      {/* Sort Buttons */}
      {onSort && (
        <div className="flex flex-col gap-1 mb-2.5 pb-2 border-b border-slate-200 dark:border-slate-700/80">
          <button
            type="button"
            onClick={() => {
              onSort(columnKey, 'asc');
              setIsOpen(false);
            }}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800/80 text-[11px] text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors text-left cursor-pointer"
          >
            <ArrowUpAZ size={13} className="text-blue-500 shrink-0" />
            <span>Ordenar de A a Z</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSort(columnKey, 'desc');
              setIsOpen(false);
            }}
            className="flex items-center gap-2 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800/80 text-[11px] text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors text-left cursor-pointer"
          >
            <ArrowDownZA size={13} className="text-indigo-400 shrink-0" />
            <span>Ordenar de Z a A</span>
          </button>
        </div>
      )}

      {/* Search Input */}
      <div className="relative mb-2">
        <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (searchTerm.trim()) {
                const matchedVals = visibleItems.map((i) => i.val);
                if (matchedVals.length === allDistinctValues.length) {
                  onApplyFilter(columnKey, null);
                } else {
                  onApplyFilter(columnKey, matchedVals);
                }
                setIsOpen(false);
              } else {
                handleApply();
              }
            } else if (e.key === 'Escape') {
              setIsOpen(false);
            }
          }}
          placeholder={isDateColumn ? 'Buscar día, mes o año (Enter)...' : 'Buscar y presionar Enter...'}
          className="w-full pl-7 pr-2 py-1.5 bg-slate-100 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 rounded text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Checklist Container */}
      <div className="flex-1 overflow-y-auto max-h-44 border border-slate-200 dark:border-slate-700/80 rounded bg-slate-50/50 dark:bg-slate-900/60 p-1.5 custom-scrollbar text-[11px] space-y-0.5">
        {/* Select All */}
        <label className="flex items-center gap-2 px-1.5 py-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-1 mb-1">
          <input
            type="checkbox"
            checked={isAllVisibleSelected}
            onChange={handleToggleAll}
            className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-0 cursor-pointer w-3.5 h-3.5"
          />
          <span>(Seleccionar Todo)</span>
        </label>

        {/* List of distinct items */}
        {loadingRemote ? (
          <div className="flex items-center justify-center gap-2 py-4 text-slate-500 dark:text-slate-400 text-[11px]">
            <Loader2 size={13} className="animate-spin text-blue-500" />
            <span>Cargando todos los valores...</span>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="text-center py-3 text-slate-400 italic text-[10px]">
            No hay coincidencias
          </div>
        ) : isDateColumn && dateTree ? (
          <div className="space-y-1">
            {dateTree.years.map((yr) => {
              const yearKey = `y:${yr.year}`;
              const isYearExpanded = expandedDateGroups[yearKey] !== false; // expandido por defecto
              const yearAllChecked = yr.vals.every((v) => tempSelected.has(v));
              return (
                <div key={yr.year} className="space-y-0.5">
                  <div className="flex items-center justify-between px-1 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800/80">
                    <div className="flex items-center gap-1 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDateGroups((prev) => ({
                            ...prev,
                            [yearKey]: !isYearExpanded,
                          }))
                        }
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {isYearExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                      </button>
                      <label className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-800 dark:text-slate-100">
                        <input
                          type="checkbox"
                          checked={yearAllChecked}
                          onChange={() => handleToggleDateGroup(yr.vals)}
                          className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-0 cursor-pointer w-3.5 h-3.5"
                        />
                        <span>{yr.year}</span>
                      </label>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{yr.totalCount}</span>
                  </div>

                  {isYearExpanded && (
                    <div className="pl-4 space-y-0.5">
                      {yr.months.map((mo) => {
                        const monthKey = `m:${yr.year}-${mo.monthIdx}`;
                        const isMonthExpanded = expandedDateGroups[monthKey] !== false; // expandido por defecto
                        const monthAllChecked = mo.vals.every((v) => tempSelected.has(v));
                        return (
                          <div key={monthKey} className="space-y-0.5">
                            <div className="flex items-center justify-between px-1 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800/80">
                              <div className="flex items-center gap-1 min-w-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedDateGroups((prev) => ({
                                      ...prev,
                                      [monthKey]: !isMonthExpanded,
                                    }))
                                  }
                                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                >
                                  {isMonthExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                </button>
                                <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700 dark:text-slate-200">
                                  <input
                                    type="checkbox"
                                    checked={monthAllChecked}
                                    onChange={() => handleToggleDateGroup(mo.vals)}
                                    className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-0 cursor-pointer w-3.5 h-3.5"
                                  />
                                  <span>{mo.monthName}</span>
                                </label>
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono">{mo.totalCount}</span>
                            </div>

                            {isMonthExpanded && (
                              <div className="pl-5 space-y-0.5">
                                {mo.days.map((d) => {
                                  const checked = tempSelected.has(d.val);
                                  return (
                                    <label
                                      key={d.val}
                                      className="flex items-center justify-between gap-1.5 px-1.5 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer text-slate-700 dark:text-slate-200"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => handleToggleItem(d.val)}
                                          className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-0 cursor-pointer w-3.5 h-3.5 shrink-0"
                                        />
                                        <span className="font-mono font-bold">{d.day}</span>
                                      </div>
                                      <span className="text-[10px] text-slate-400 font-mono shrink-0">
                                        {d.count}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            {dateTree.nonDateItems.map((item, idx) => {
              const checked = tempSelected.has(item.val);
              return (
                <label
                  key={`nd-${idx}`}
                  className="flex items-center justify-between gap-1.5 px-1.5 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer text-slate-700 dark:text-slate-200"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleItem(item.val)}
                      className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-0 cursor-pointer w-3.5 h-3.5 shrink-0"
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono shrink-0">{item.count}</span>
                </label>
              );
            })}
          </div>
        ) : (
          visibleItems.map((item, idx) => {
            const checked = tempSelected.has(item.val);
            return (
              <label
                key={idx}
                className="flex items-center justify-between gap-1.5 px-1.5 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleItem(item.val)}
                    className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-0 cursor-pointer w-3.5 h-3.5 shrink-0"
                  />
                  <span className="truncate">{item.label}</span>
                </div>
                <span className="text-[10px] text-slate-400 dark:text-slate-400 font-mono shrink-0">
                  {item.count}
                </span>
              </label>
            );
          })
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-slate-200 dark:border-slate-700/80 text-[11px]">
        <button
          type="button"
          onClick={handleClear}
          className="px-2 py-1 rounded text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium transition-colors cursor-pointer"
        >
          Borrar Filtro
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1"
          >
            <Check size={12} /> ACEPTAR
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {/* Trigger Button in TH */}
      <button
        ref={buttonRef}
        type="button"
        onClick={handleOpen}
        className={`excel-filter-trigger inline-flex items-center justify-center ml-1 p-1 rounded-md transition-all cursor-pointer ${
          isFilterActive
            ? 'excel-filter-trigger-active bg-blue-100 text-blue-600 ring-1 ring-blue-300/80 dark:bg-blue-500/25 dark:text-blue-300 dark:ring-blue-400/40'
            : isOpen
            ? 'excel-filter-trigger-open bg-slate-200/80 text-blue-600 dark:bg-slate-800 dark:text-blue-400'
            : 'excel-filter-trigger-idle bg-transparent text-slate-400 hover:text-blue-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-blue-400 dark:hover:bg-slate-800/70'
        }`}
        title={`Filtrar / Ordenar: ${columnTitle}`}
      >
        <Filter
          size={11}
          strokeWidth={isFilterActive ? 2.25 : 1.75}
          className={isFilterActive ? 'fill-current' : ''}
        />
      </button>

      {/* Render popover via portal in document.body to avoid table styling conflicts */}
      {mounted && popoverContent ? createPortal(popoverContent, document.body) : null}
    </>
  );
}
