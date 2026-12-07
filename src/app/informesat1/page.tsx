'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import ExcelColumnFilter from '@/components/ExcelColumnFilter';
import CellDatePickerPopover from '@/components/CellDatePickerPopover';
import EditDiagnosticoModal, { DiagnosticoRowData } from '@/components/EditDiagnosticoModal';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  FileText,
  Search,
  Download,
  RotateCcw,
  Maximize2,
  FileSpreadsheet,
  Loader2,
  Pencil,
  SlidersHorizontal
} from 'lucide-react';
import RightFilterSidebar, { RightSidebarField } from '@/components/RightFilterSidebar';
import { matchesClientColumnFilter } from '@/lib/at1SqlFilters';

const INFORMES_SIDEBAR_FILTER_FIELDS: RightSidebarField[] = [
  { key: 'ano', label: 'Años' },
  { key: 'mes', label: 'Meses' },
  { key: 'medico', label: 'Médicos' },
  { key: 'se', label: 'Semana Epidemiológica' },
  { key: 'sexo', label: 'Sexo' },
  { key: 'rango', label: 'Rangos' },
  { key: 'colonia', label: 'Colonias' },
  { key: 'diagnostico', label: 'Diagnóstico' },
  { key: 'cond', label: 'Condición de Paciente' },
  { key: 'condicion', label: 'Condición de Diagnósticos' },
  { key: 'pg_emb', label: 'Población General o Emb.' },
];

export interface FilaInformesAt1 {
  id: number;
  registro_id?: number | string;
  diag_index?: number;
  numero: string;
  cm: string;
  medico: string;
  prof: string;
  fecha: string;
  se: string;
  exp: string;
  nombre_paciente: string;
  identidad: string;
  telefono: string;
  fecha_nacimiento: string;
  etnia: string;
  sexo: string;
  edad: string;
  tipo: string;
  rango: string;
  colonia: string;
  num_diag: string; // D1, D2...
  cod_cie: string;
  diagnostico: string;
  condicion: string;
  sg: string;
  referido_a: string;
  referido_de: string;
  pg_emb: string;
  jornada: string;
  ano: string;
  mes: string;
}

const INFORMES_COLUMNS = [
  'numero', 'cm', 'medico', 'prof', 'fecha', 'se', 'exp', 'nombre_paciente',
  'identidad', 'telefono', 'fecha_nacimiento', 'etnia', 'sexo', 'edad', 'tipo',
  'rango', 'colonia', 'num_diag', 'cod_cie', 'diagnostico', 'condicion', 'sg',
  'referido_a', 'referido_de', 'pg_emb', 'jornada', 'ano', 'mes'
];

export default function InformesAt1Page() {
  const [availableYears, setAvailableYears] = useState<string[]>(['2027', '2026', '2025', '2024']);
  const [selectedYears, setSelectedYears] = useState<string[]>([]);
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [filas, setFilas] = useState<FilaInformesAt1[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [periodTotal, setPeriodTotal] = useState<number>(0);

  // Estado del Modal de Edición / Eliminación de Diagnóstico
  const [editDiagRecord, setEditDiagRecord] = useState<DiagnosticoRowData | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [filtersReady, setFiltersReady] = useState(false);

  // Inicialización dinámica de períodos y restauración de filtros guardados
  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{ selectedYears?: string[]; selectedMonths?: string[]; search?: string }>('cis_filters_informesat1');
    const hasSavedYears = Array.isArray(saved?.selectedYears) && saved.selectedYears.length > 0;
    const hasSavedMonths = Array.isArray(saved?.selectedMonths) && saved.selectedMonths.length > 0;

    if (hasSavedYears) setSelectedYears(saved!.selectedYears!);
    if (hasSavedMonths) setSelectedMonths(saved!.selectedMonths!);
    if (typeof saved?.search === 'string') setSearch(saved.search);

    async function initPeriodos() {
      try {
        const res = await fetch('/api/informesat1?action=periodos');
        const data = await res.json();
        if (isMounted && data.success) {
          if (data.availableYears && data.availableYears.length > 0) {
            setAvailableYears(data.availableYears);
          }
          if (!hasSavedYears) {
            if (data.latestYear) {
              setSelectedYears([data.latestYear]);
            } else if (data.availableYears && data.availableYears.length > 0) {
              setSelectedYears([data.availableYears[0]]);
            } else {
              setSelectedYears(['2027']);
            }
          }
          if (!hasSavedMonths) {
            if (data.latestMonth) {
              setSelectedMonths([data.latestMonth]);
            } else {
              setSelectedMonths(['ENERO']);
            }
          }
        }
      } catch (err) {
        console.error('Error cargando periodos dinámicos en informesat1:', err);
        if (isMounted) {
          if (!hasSavedYears) setSelectedYears(['2027']);
          if (!hasSavedMonths) setSelectedMonths(['ENERO']);
        }
      } finally {
        if (isMounted) setFiltersReady(true);
      }
    }
    initPeriodos();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_informesat1', { selectedYears, selectedMonths, search });
  }, [filtersReady, selectedYears, selectedMonths, search]);

  // Navegación por celdas con direccionales (Arrow Keys)
  const [focusedCell, setFocusedCell] = useState<{ rowIdx: number; colIdx: number } | null>(null);

  // Popover de Date Picker al hacer doble click en fecha o fecha de nacimiento
  const [datePickerState, setDatePickerState] = useState<{
    isOpen: boolean;
    anchorRect: DOMRect | null;
    initialDate: string;
    recordId: number;
    field: 'fecha' | 'fecha_nacimiento';
  }>({
    isOpen: false,
    anchorRect: null,
    initialDate: '',
    recordId: 0,
    field: 'fecha',
  });

  // Filtros de columna estilo Excel y ordenamiento
  const [columnFilters, setColumnFilters] = useState<Record<string, string[]>>({});
  const [isRightFilterOpen, setIsRightFilterOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fetchSeqRef = useRef(0);
  const fetchAbortRef = useRef<AbortController | null>(null);

  const fetchFilas = useCallback(async (targetPage = 1, append = false) => {
    if (selectedYears.length === 0) return;
    const seq = ++fetchSeqRef.current;
    if (!append && fetchAbortRef.current) {
      fetchAbortRef.current.abort();
    }
    const controller = new AbortController();
    if (!append) fetchAbortRef.current = controller;

    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      const p = new URLSearchParams();
      if (selectedYears.length) p.set('anos', selectedYears.join(','));
      if (selectedMonths.length) p.set('meses', selectedMonths.join(','));
      if (search) p.set('search', search);
      if (Object.keys(columnFilters).length > 0) {
        p.set('colFilters', JSON.stringify(columnFilters));
      }
      p.set('limit', '200');
      p.set('page', String(targetPage));
      if (append) p.set('skipCount', '1');

      const res = await fetch(`/api/informesat1?${p.toString()}`, {
        signal: append ? undefined : controller.signal,
      });
      const json = await res.json();
      if (seq !== fetchSeqRef.current) return;
      if (json.success) {
        const incoming: FilaInformesAt1[] = json.filas || json.data || [];
        if (append) {
          setFilas((prev) => {
            const seen = new Set(prev.map((r) => r.id));
            return [...prev, ...incoming.filter((r) => !seen.has(r.id))];
          });
        } else {
          setFilas(incoming);
        }
        setCurrentPage(targetPage);
        if (typeof json.total === 'number') {
          setTotalCount(json.total);
        }
        if (typeof json.periodTotal === 'number') {
          setPeriodTotal(json.periodTotal);
        } else if (typeof json.total === 'number') {
          setPeriodTotal(json.total);
        }
        if (json.availableYears && json.availableYears.length > 0) {
          setAvailableYears(json.availableYears);
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      console.error('Error fetching informesat1:', err);
    } finally {
      if (seq === fetchSeqRef.current) {
        if (append) {
          setLoadingMore(false);
        } else {
          setLoading(false);
        }
      }
    }
  }, [selectedYears, selectedMonths, search, columnFilters]);

  useEffect(() => {
    if (selectedYears.length > 0) {
      fetchFilas(1, false);
    }
  }, [fetchFilas, selectedYears]);

  const handleLoadMore = useCallback(() => {
    if (loading || loadingMore || filas.length >= totalCount) return;
    fetchFilas(currentPage + 1, true);
  }, [loading, loadingMore, filas.length, totalCount, currentPage, fetchFilas]);

  const handleTableScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 180) {
      handleLoadMore();
    }
  }, [handleLoadMore]);

  const fetchColumnFilterValues = useCallback(async (colKey: string): Promise<Array<{ val: string; count: number }>> => {
    const p = new URLSearchParams();
    p.set('action', 'filterValues');
    p.set('col', colKey);
    if (selectedYears.length && !selectedYears.includes('Todos')) p.set('anos', selectedYears.join(','));
    if (selectedMonths.length && !selectedMonths.includes('Todos')) p.set('meses', selectedMonths.join(','));
    if (search) p.set('search', search);
    const otherFilters = { ...columnFilters };
    delete otherFilters[colKey];
    if (Object.keys(otherFilters).length > 0) {
      p.set('colFilters', JSON.stringify(otherFilters));
    }
    const res = await fetch(`/api/informesat1?${p.toString()}`);
    const json = await res.json();
    return json.success && Array.isArray(json.values) ? json.values : [];
  }, [selectedYears, selectedMonths, search, columnFilters]);

  const fetchSidebarFilterValues = useCallback(async (colKey: string): Promise<Array<{ val: string; count: number }>> => {
    const p = new URLSearchParams();
    p.set('action', 'filterValues');
    p.set('col', colKey);
    if (selectedYears.length > 0) p.set('anos', selectedYears.join(','));
    if (selectedMonths.length > 0) p.set('meses', selectedMonths.join(','));
    if (search.trim()) p.set('search', search.trim());
    const otherFilters = { ...columnFilters };
    delete otherFilters[colKey];
    if (Object.keys(otherFilters).length > 0) {
      p.set('colFilters', JSON.stringify(otherFilters));
    }
    const res = await fetch(`/api/informesat1?${p.toString()}`);
    const json = await res.json();
    return json.success && Array.isArray(json.values) ? json.values : [];
  }, [selectedYears, selectedMonths, search, columnFilters]);

  // Manejador para abrir el Modal de Edición solo de Diagnóstico
  const handleOpenEdit = (fila: FilaInformesAt1) => {
    setEditDiagRecord({
      id: fila.id,
      registro_id: fila.registro_id,
      diag_index: fila.diag_index,
      num_diag: fila.num_diag,
      numero: fila.numero,
      fecha: fila.fecha,
      nombre_paciente: fila.nombre_paciente,
      cod_cie: fila.cod_cie || '',
      diagnostico: fila.diagnostico || '',
      condicion: fila.condicion || '',
    });
    setIsEditModalOpen(true);
  };

  const fetchAllFilteredForExport = async (): Promise<FilaInformesAt1[]> => {
    const p = new URLSearchParams();
    if (selectedYears.length) p.set('anos', selectedYears.join(','));
    if (selectedMonths.length) p.set('meses', selectedMonths.join(','));
    if (search) p.set('search', search);
    if (Object.keys(columnFilters).length > 0) {
      p.set('colFilters', JSON.stringify(columnFilters));
    }
    p.set('export', '1');

    const res = await fetch(`/api/informesat1?${p.toString()}`);
    const json = await res.json();
    const rows: FilaInformesAt1[] = json.success ? (json.filas || json.data || []) : [];
    if (!sortConfig) return rows;

    return [...rows].sort((a, b) => {
      const aVal = String((a as unknown as Record<string, unknown>)[sortConfig.key] || '');
      const bVal = String((b as unknown as Record<string, unknown>)[sortConfig.key] || '');
      if (aVal === bVal) return 0;
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true });
      return sortConfig.direction === 'asc' ? cmp : -cmp;
    });
  };

  const handleExportXLSX = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const exportRows = await fetchAllFilteredForExport();
      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Informes_AT1');
      XLSX.writeFile(wb, `Informes_AT1_Segmentado_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (err) {
      console.error('Error exporting XLSX:', err);
    } finally {
      setExporting(false);
    }
  };

  const handleExportCSV = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const exportRows = await fetchAllFilteredForExport();
      const ws = XLSX.utils.json_to_sheet(exportRows);
      const csv = XLSX.utils.sheet_to_csv(ws);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Informes_AT1_Segmentado_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error exporting CSV:', err);
    } finally {
      setExporting(false);
    }
  };

  const handleApplyColumnFilter = (columnKey: string, selectedValues: string[] | null) => {
    setColumnFilters((prev) => {
      const next = { ...prev };
      if (!selectedValues || selectedValues.length === 0) {
        delete next[columnKey];
      } else {
        next[columnKey] = selectedValues;
      }
      return next;
    });
  };

  const handleSort = (columnKey: string, direction: 'asc' | 'desc') => {
    setSortConfig({ key: columnKey, direction });
  };

  const handleClearAllColumnFilters = () => {
    setColumnFilters({});
    setSortConfig(null);
  };

  // Función auxiliar para parsear fechas de forma segura (DD/MM/YYYY o YYYY-MM-DD)
  const parseDateToTime = (d: any): number => {
    if (!d) return 0;
    if (d instanceof Date) return d.getTime();
    const s = String(d).trim();
    if (s.includes('/')) {
      const parts = s.split('/');
      if (parts.length === 3) {
        return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`).getTime() || 0;
      }
    }
    return new Date(s).getTime() || 0;
  };

  const filteredFilas = useMemo(() => {
    let result = [...filas];

    // Aplicar filtros por columna
    const activeKeys = Object.keys(columnFilters);
    if (activeKeys.length > 0) {
      result = result.filter((row: any) => {
        return activeKeys.every((colKey) => {
          const allowed = columnFilters[colKey];
          if (!allowed || allowed.length === 0) return true;
          return matchesClientColumnFilter(colKey, row[colKey], allowed);
        });
      });
    }

    // Aplicar ordenamiento
    if (sortConfig) {
      const { key, direction } = sortConfig;
      result.sort((a: any, b: any) => {
        const valA = a[key] !== undefined && a[key] !== null ? String(a[key]) : '';
        const valB = b[key] !== undefined && b[key] !== null ? String(b[key]) : '';
        const cmp = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' });
        return direction === 'asc' ? cmp : -cmp;
      });
    } else {
      // ORDEN POR DEFECTO ESTRICTO:
      // 1. Fecha: de la última a la primera (DESC)
      // 2. Médico: alfabético (ASC)
      // 3. N° de registro: de menor a mayor numérico (ASC)
      result.sort((a: any, b: any) => {
        const timeA = parseDateToTime(a.fecha);
        const timeB = parseDateToTime(b.fecha);
        if (timeA !== timeB) {
          return timeB - timeA; // DESC (última a primera)
        }

        const medA = (a.medico || '').toString().trim();
        const medB = (b.medico || '').toString().trim();
        const medCmp = medA.localeCompare(medB, undefined, { sensitivity: 'base' }); // ASC
        if (medCmp !== 0) return medCmp;

        const numA = parseFloat(String(a.numero).replace(/[^\d.-]/g, '')) || 0;
        const numB = parseFloat(String(b.numero).replace(/[^\d.-]/g, '')) || 0;
        if (numA !== numB) {
          return numA - numB; // ASC (menor a mayor)
        }
        return String(a.numero || '').localeCompare(String(b.numero || ''), undefined, { numeric: true });
      });
    }

    return result;
  }, [filas, columnFilters, sortConfig]);

  // Manejador de doble click para datepicker en fecha o fecha de nacimiento
  const handleCellDoubleClick = (e: React.MouseEvent, record: FilaInformesAt1, field: 'fecha' | 'fecha_nacimiento') => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setDatePickerState({
      isOpen: true,
      anchorRect: rect,
      initialDate: record[field] || '',
      recordId: record.id,
      field,
    });
  };

  // Manejador de guardado desde el DatePicker (persiste en MySQL y actualiza estado)
  const handleDateSelect = async (formattedDate: string) => {
    const { recordId, field } = datePickerState;
    setDatePickerState((prev) => ({ ...prev, isOpen: false }));
    if (!recordId || !field) return;

    const prevSnapshot = filas;
    setFilas((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, [field]: formattedDate } : r))
    );

    const targetFila = filas.find((r) => r.id === recordId);
    try {
      const res = await fetch('/api/informesat1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update-date',
          id: recordId,
          registro_id: targetFila?.registro_id,
          field,
          date: formattedDate,
        }),
      });
      if (!res.ok) {
        setFilas(prevSnapshot);
      }
    } catch (err) {
      console.error('Error updating date:', err);
      setFilas(prevSnapshot);
    }
  };

  // Desplazamiento con las direccionales (Arrow Keys: Up, Down, Left, Right)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
        return;
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
        if (!focusedCell) {
          if (filteredFilas.length > 0) {
            setFocusedCell({ rowIdx: 0, colIdx: 0 });
          }
          return;
        }

        e.preventDefault();
        let { rowIdx, colIdx } = focusedCell;

        if (e.key === 'ArrowUp') {
          rowIdx = Math.max(0, rowIdx - 1);
        } else if (e.key === 'ArrowDown') {
          rowIdx = Math.min(filteredFilas.length - 1, rowIdx + 1);
        } else if (e.key === 'ArrowLeft') {
          colIdx = Math.max(0, colIdx - 1);
          if (colIdx === 1) colIdx = 0; // Omitir columna oculta CM
        } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
          colIdx = Math.min(INFORMES_COLUMNS.length - 1, colIdx + 1);
          if (colIdx === 1) colIdx = 2; // Omitir columna oculta CM
        }

        setFocusedCell({ rowIdx, colIdx });

        const cellEl = document.getElementById(`inf-cell-${rowIdx}-${colIdx}`);
        if (cellEl) {
          cellEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      } else if (e.key === 'Enter' && focusedCell) {
        const colKey = INFORMES_COLUMNS[focusedCell.colIdx];
        const record = filteredFilas[focusedCell.rowIdx];
        if (record && (colKey === 'fecha' || colKey === 'fecha_nacimiento')) {
          const cellEl = document.getElementById(`inf-cell-${focusedCell.rowIdx}-${focusedCell.colIdx}`);
          if (cellEl) {
            const rect = cellEl.getBoundingClientRect();
            setDatePickerState({
              isOpen: true,
              anchorRect: rect,
              initialDate: record[colKey as 'fecha' | 'fecha_nacimiento'] || '',
              recordId: record.id,
              field: colKey as 'fecha' | 'fecha_nacimiento',
            });
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusedCell, filteredFilas]);

  const activeYearText =
    selectedYears.length === 0 || selectedYears.includes('Todos')
      ? 'Todos los Años'
      : selectedYears.join(', ');
  const isAllMonthsSelected = selectedMonths.length === 0 || selectedMonths.includes('Todos');
  const periodSummaryLabel = isAllMonthsSelected
    ? selectedYears.includes('Todos') || selectedYears.length === 0
      ? 'Total Datos Históricos'
      : `Total Datos del Año ${activeYearText}`
    : `Total Datos de ${selectedMonths.join(', ')}${
        !selectedYears.includes('Todos') && selectedYears.length > 0 ? ` ${activeYearText}` : ''
      }`;
  const hasNarrowingFilter = search.trim().length > 0 || Object.keys(columnFilters).length > 0;
  const effectivePeriodTotal = Math.max(periodTotal, totalCount);

  return (
    <div className="h-full flex-1 min-h-0 overflow-hidden flex flex-col p-2 sm:p-2.5 space-y-2 font-sans select-none text-slate-800 dark:text-slate-100 bg-[var(--bg-primary)]">

      {/* ========================================================================= */}
      {/* TOOLBAR INTEGRADO CON EL DISEÑO DE TABLES.PHP DEL OTRO PROYECTO           */}
      {/* ========================================================================= */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2.5 flex-shrink-0 shadow-sm">

        {/* Título de Informes AT1 */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-sky-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
            <FileText size={18} />
          </div>
          <div>
            <h2 className="page-title text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-tight flex items-center gap-1.5 flex-wrap">
              Informes AT1
              <span className="page-title-addon text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                (Segmentado por Diagnóstico)
              </span>
            </h2>
            <div className="page-subtitle text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
              <span>
                {periodSummaryLabel}:{' '}
                <strong className="text-slate-900 dark:text-white font-bold">
                  {effectivePeriodTotal.toLocaleString()}
                </strong>
              </span>
              {hasNarrowingFilter && (
                <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-blue-300 font-bold">
                  Filtrados: {totalCount.toLocaleString()} de {effectivePeriodTotal.toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Barra de Filtros y Búsqueda Rápida */}
        <div className="flex items-center gap-2 flex-wrap">

          {/* Búsqueda rápida */}
          <div className="relative w-44">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Búsqueda rápida..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') fetchFilas(); }}
              className="w-full h-8 pl-8 pr-2.5 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500 shadow-2xs"
            />
          </div>

          {/* Selector Año Dinámico */}
          <select
            value={selectedYears[0] || ''}
            onChange={(e) => setSelectedYears([e.target.value])}
            className="h-8 px-2.5 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 shadow-2xs cursor-pointer"
          >
            <option value="Todos">Todos los Años</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>Año {yr}</option>
            ))}
          </select>

          {/* Selector Mes Dinámico */}
          <select
            value={selectedMonths[0] || 'Todos'}
            onChange={(e) => setSelectedMonths([e.target.value])}
            className="h-8 px-2.5 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 shadow-2xs cursor-pointer"
          >
            <option value="Todos">Todos los Meses</option>
            {['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          {/* Botones Consultar & Reset */}
          <button
            type="button"
            onClick={() => fetchFilas(1, false)}
            className="h-8 px-3.5 rounded-md bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Search size={13} /> Consultar
          </button>
          <button
            type="button"
            onClick={() => {
              if (availableYears.length > 0) setSelectedYears([availableYears[0]]);
              setSelectedMonths(['Todos']);
              setSearch('');
            }}
            className="h-8 w-8 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-2xs"
            title="Restablecer"
          >
            <RotateCcw size={13} />
          </button>

          {/* Botón Limpiar Filtros Excel si hay alguno activo */}
          {Object.keys(columnFilters).length > 0 && (
            <button
              type="button"
              onClick={handleClearAllColumnFilters}
              className="h-8 px-2.5 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
              title="Limpiar todos los filtros de encabezado Excel"
            >
              <RotateCcw size={12} /> Limpiar ({Object.keys(columnFilters).length})
            </button>
          )}

          {/* Botón Filtros Laterales (Right Sidebar) */}
          <button
            type="button"
            onClick={() => setIsRightFilterOpen(true)}
            className={`h-8 px-2.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
              Object.keys(columnFilters).length > 0
                ? 'bg-blue-600 border-blue-500 text-white hover:bg-blue-500'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
            title="Abrir panel lateral de filtros múltiples"
          >
            <SlidersHorizontal size={13} />
            <span>Filtros Laterales</span>
            {Object.keys(columnFilters).length > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[10px] font-bold">
                {Object.keys(columnFilters).length}
              </span>
            )}
          </button>

          {/* Separador vertical */}
          <div className="h-5 w-[1px] bg-slate-200 dark:bg-slate-800 mx-0.5" />

          {/* Botón CSV */}
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={exporting}
            className="h-8 px-2.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
            title="Exportar todo lo filtrado a CSV"
          >
            {exporting ? <Loader2 size={13} className="animate-spin" /> : <FileSpreadsheet size={13} />} CSV
          </button>

          {/* Botón XLSX */}
          <button
            type="button"
            onClick={handleExportXLSX}
            disabled={exporting}
            className="h-8 px-2.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-white text-xs font-bold flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
            title="Exportar todo lo filtrado a Excel (.xlsx)"
          >
            {exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} XLSX
          </button>

          {/* Botón Pantalla Completa */}
          <button
            type="button"
            onClick={() => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen();
              } else {
                document.exitFullscreen();
              }
            }}
            className="h-8 w-8 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-2xs"
            title="Pantalla Completa"
          >
            <Maximize2 size={13} />
          </button>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* TABLA PRINCIPAL EXCEL INFORMES AT1 (CON DESPLAZAMIENTO POR DIRECCIONALES) */}
      {/* ========================================================================= */}
      <div className="relative flex-1 min-h-0 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl overflow-hidden shadow-xl flex flex-col table-responsive-container">
        {loading && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-white/75 dark:bg-slate-900/75 backdrop-blur-[1px]">
            <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg">
              <Loader2 size={26} className="animate-spin text-blue-500" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Cargando informes AT1...</span>
            </div>
          </div>
        )}
        {!loading && filteredFilas.length === 0 && (
          <div className="absolute inset-0 top-9 z-30 flex items-center justify-center pointer-events-none px-4">
            <div className="text-center text-slate-500 dark:text-slate-400">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No se encontraron diagnósticos para los filtros seleccionados</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Prueba seleccionando otro período o limpiando los filtros de columna.</p>
            </div>
          </div>
        )}
        <div onScroll={handleTableScroll} className="overflow-x-auto overflow-y-auto flex-1 custom-scrollbar">
          <table className="w-full text-left text-xs border-collapse font-sans table-crosshair table-custom-font bg-white dark:bg-slate-900">
            <thead className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 font-bold uppercase text-[9px] tracking-wider sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 select-none">
              <tr>
                <th data-col-label="#" style={{ left: '0px' }} className="sticky-frozen-left py-2 px-2 text-center w-[42px] min-w-[42px] max-w-[42px] whitespace-nowrap">#</th>
                <th data-col-label="N°" style={{ left: '42px' }} className="sticky-frozen-left py-2 px-2.5 w-[56px] min-w-[56px] max-w-[56px] whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>N°</span>
                    <ExcelColumnFilter columnKey="numero" columnTitle="N°" records={filas} activeValues={columnFilters['numero']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="hidden py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>CM</span>
                    <ExcelColumnFilter columnKey="cm" columnTitle="CM" records={filas} activeValues={columnFilters['cm']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th data-col-label="MÉDICO" style={{ left: '98px' }} className="sticky-frozen-left sticky-frozen-divider py-2 px-3 w-[190px] min-w-[190px] max-w-[190px] whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>MÉDICO</span>
                    <ExcelColumnFilter columnKey="medico" columnTitle="Médico" records={filas} activeValues={columnFilters['medico']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>PROF</span>
                    <ExcelColumnFilter columnKey="prof" columnTitle="Profesión" records={filas} activeValues={columnFilters['prof']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>FECHA</span>
                    <ExcelColumnFilter columnKey="fecha" columnTitle="Fecha" records={filas} activeValues={columnFilters['fecha']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>SE</span>
                    <ExcelColumnFilter columnKey="se" columnTitle="Semana Epi" records={filas} activeValues={columnFilters['se']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>EXP</span>
                    <ExcelColumnFilter columnKey="exp" columnTitle="Expediente" records={filas} activeValues={columnFilters['exp']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>PACIENTE</span>
                    <ExcelColumnFilter columnKey="nombre_paciente" columnTitle="Paciente" records={filas} activeValues={columnFilters['nombre_paciente']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>IDENTIDAD</span>
                    <ExcelColumnFilter columnKey="identidad" columnTitle="Identidad / DNI" records={filas} activeValues={columnFilters['identidad']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>TELÉFONO</span>
                    <ExcelColumnFilter columnKey="telefono" columnTitle="Teléfono" records={filas} activeValues={columnFilters['telefono']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>F. NACIMIENTO</span>
                    <ExcelColumnFilter columnKey="fecha_nacimiento" columnTitle="Fecha Nacimiento" records={filas} activeValues={columnFilters['fecha_nacimiento']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>ETNIA</span>
                    <ExcelColumnFilter columnKey="etnia" columnTitle="Etnia" records={filas} activeValues={columnFilters['etnia']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>SEXO</span>
                    <ExcelColumnFilter columnKey="sexo" columnTitle="Sexo" records={filas} activeValues={columnFilters['sexo']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>EDAD</span>
                    <ExcelColumnFilter columnKey="edad" columnTitle="Edad" records={filas} activeValues={columnFilters['edad']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>TIPO</span>
                    <ExcelColumnFilter columnKey="tipo" columnTitle="Tipo Edad" records={filas} activeValues={columnFilters['tipo']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>RANGO</span>
                    <ExcelColumnFilter columnKey="rango" columnTitle="Rango" records={filas} activeValues={columnFilters['rango']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>COLONIA</span>
                    <ExcelColumnFilter columnKey="colonia" columnTitle="Colonia" records={filas} activeValues={columnFilters['colonia']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>

                {/* Columnas Destacadas en Cyan de Diagnóstico */}
                <th className="py-2 px-2.5 text-center whitespace-nowrap bg-sky-950/80 text-sky-300 border-x border-sky-800/40">
                  <div className="flex items-center justify-center gap-1">
                    <span>N° DIAG</span>
                    <ExcelColumnFilter columnKey="num_diag" columnTitle="N° Diagnóstico" records={filas} activeValues={columnFilters['num_diag']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap bg-sky-950/80 text-sky-300 border-r border-sky-800/40">
                  <div className="flex items-center justify-between gap-1">
                    <span>CÓDIGO CIE-10</span>
                    <ExcelColumnFilter columnKey="cod_cie" columnTitle="Código CIE-10" records={filas} activeValues={columnFilters['cod_cie']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-4 whitespace-nowrap bg-sky-950/80 text-sky-300 border-r border-sky-800/40 min-w-[240px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>DIAGNÓSTICO</span>
                    <ExcelColumnFilter columnKey="diagnostico" columnTitle="Diagnóstico" records={filas} activeValues={columnFilters['diagnostico']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap bg-sky-950/80 text-sky-300 border-r border-sky-800/40">
                  <div className="flex items-center justify-center gap-1">
                    <span>COND</span>
                    <ExcelColumnFilter columnKey="condicion" columnTitle="Condición" records={filas} activeValues={columnFilters['condicion']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>

                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>SG</span>
                    <ExcelColumnFilter columnKey="sg" columnTitle="SG" records={filas} activeValues={columnFilters['sg']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>REF. ENVIADA</span>
                    <ExcelColumnFilter columnKey="referido_a" columnTitle="Ref. Enviada" records={filas} activeValues={columnFilters['referido_a']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>REF. RECIBIDA</span>
                    <ExcelColumnFilter columnKey="referido_de" columnTitle="Ref. Recibida" records={filas} activeValues={columnFilters['referido_de']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>POBLACIÓN GENERAL</span>
                    <ExcelColumnFilter columnKey="pg_emb" columnTitle="Población General" records={filas} activeValues={columnFilters['pg_emb']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>JORNADA</span>
                    <ExcelColumnFilter columnKey="jornada" columnTitle="Jornada" records={filas} activeValues={columnFilters['jornada']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>AÑO</span>
                    <ExcelColumnFilter columnKey="ano" columnTitle="Año" records={filas} activeValues={columnFilters['ano']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>MES</span>
                    <ExcelColumnFilter columnKey="mes" columnTitle="Mes" records={filas} activeValues={columnFilters['mes']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">ID</th>
                <th className="sticky-col-actions py-2 px-2.5 text-center whitespace-nowrap sticky right-0 bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-200 z-30 border-l border-slate-200 dark:border-slate-800">ACCIONES</th>
              </tr>
            </thead>
            <tbody className="font-medium bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
              {filteredFilas.length > 0 && (
                filteredFilas.map((r, idx) => {
                  const getCellProps = (colIdx: number) => {
                    const isFocused = focusedCell?.rowIdx === idx && focusedCell?.colIdx === colIdx;
                    return {
                      id: `inf-cell-${idx}-${colIdx}`,
                      tabIndex: 0,
                      onClick: () => setFocusedCell({ rowIdx: idx, colIdx }),
                      className: `cursor-pointer transition-all whitespace-nowrap ${isFocused ? 'excel-cell-active outline-none' : ''
                        }`,
                    };
                  };

                  return (
                    <tr key={r.id || idx} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors bg-white dark:bg-slate-900">
                      <td style={{ left: '0px' }} className="sticky-frozen-left py-1.5 px-2 text-center text-[10px] text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap w-[42px] min-w-[42px] max-w-[42px]">{idx + 1}</td>
                      <td {...getCellProps(0)} style={{ left: '42px' }} className={`sticky-frozen-left py-1.5 px-2.5 text-slate-800 dark:text-white font-mono font-bold text-[11px] whitespace-nowrap w-[56px] min-w-[56px] max-w-[56px] ${getCellProps(0).className}`}>
                        {r.numero}
                      </td>
                      <td {...getCellProps(1)} className={`hidden py-1.5 px-2.5 text-slate-600 dark:text-slate-200 font-mono text-[10px] whitespace-nowrap ${getCellProps(1).className}`}>
                        {r.cm}
                      </td>
                      <td
                        {...getCellProps(2)}
                        style={{ left: '98px' }}
                        data-full-text={r.medico || ''}
                        title={r.medico || ''}
                        className={`sticky-frozen-left sticky-frozen-divider py-1.5 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap truncate w-[190px] min-w-[190px] max-w-[190px] ${getCellProps(2).className}`}
                      >
                        {r.medico}
                      </td>
                      <td {...getCellProps(3)} className={`py-1.5 px-2.5 text-[10px] text-slate-600 dark:text-slate-200 whitespace-nowrap ${getCellProps(3).className}`}>
                        {r.prof}
                      </td>

                      {/* Fecha: Doble clic para Date Picker */}
                      <td
                        {...getCellProps(4)}
                        onDoubleClick={(e) => handleCellDoubleClick(e, r, 'fecha')}
                        className={`py-1.5 px-2.5 font-mono text-slate-900 dark:text-white font-bold text-[11px] whitespace-nowrap hover:text-blue-600 dark:hover:text-blue-400 ${getCellProps(4).className}`}
                        title="Doble clic para ver en Date Picker"
                      >
                        {r.fecha}
                      </td>

                      <td {...getCellProps(5)} className={`py-1.5 px-2 text-center text-cyan-600 dark:text-cyan-300 font-bold font-mono text-[10px] whitespace-nowrap ${getCellProps(5).className}`}>
                        {r.se}
                      </td>
                      <td {...getCellProps(6)} className={`py-1.5 px-2.5 font-mono text-blue-600 dark:text-sky-300 font-semibold whitespace-nowrap ${getCellProps(6).className}`}>
                        {r.exp}
                      </td>
                      <td
                        {...getCellProps(7)}
                        data-full-text={r.nombre_paciente || ''}
                        title={r.nombre_paciente || ''}
                        className={`py-1.5 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap truncate max-w-[200px] ${getCellProps(7).className}`}
                      >
                        {r.nombre_paciente}
                      </td>
                      <td {...getCellProps(8)} className={`py-1.5 px-3 font-mono text-emerald-600 dark:text-emerald-300 font-bold text-[11px] whitespace-nowrap ${getCellProps(8).className}`}>
                        {r.identidad}
                      </td>
                      <td {...getCellProps(9)} className={`py-1.5 px-2.5 text-[10px] text-slate-600 dark:text-slate-200 font-mono whitespace-nowrap ${getCellProps(9).className}`}>
                        {r.telefono}
                      </td>

                      {/* Fecha Nacimiento: Doble clic para Date Picker */}
                      <td
                        {...getCellProps(10)}
                        onDoubleClick={(e) => handleCellDoubleClick(e, r, 'fecha_nacimiento')}
                        className={`py-1.5 px-2.5 text-[10px] text-slate-700 dark:text-slate-200 font-mono hover:text-blue-600 dark:hover:text-blue-400 whitespace-nowrap ${getCellProps(10).className}`}
                        title="Doble clic para ver en Date Picker"
                      >
                        {r.fecha_nacimiento}
                      </td>

                      <td {...getCellProps(11)} className={`py-1.5 px-2 text-center text-[11px] text-slate-800 dark:text-slate-100 font-medium whitespace-nowrap ${getCellProps(11).className}`}>
                        {r.etnia}
                      </td>
                      <td {...getCellProps(12)} className={`py-1.5 px-2 text-center font-bold text-slate-900 dark:text-white whitespace-nowrap ${getCellProps(12).className}`}>
                        {r.sexo}
                      </td>
                      <td {...getCellProps(13)} className={`py-1.5 px-2 text-center font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap ${getCellProps(13).className}`}>
                        {r.edad}
                      </td>
                      <td {...getCellProps(14)} className={`py-1.5 px-2 text-center text-[10px] text-slate-800 dark:text-slate-100 font-medium whitespace-nowrap ${getCellProps(14).className}`}>
                        {r.tipo}
                      </td>
                      {/* Rango: estrictamente en una sola fila sin saltos */}
                      <td {...getCellProps(15)} className={`py-1.5 px-2.5 text-center text-[10px] font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap ${getCellProps(15).className}`}>
                        {r.rango}
                      </td>
                      <td {...getCellProps(16)} data-full-text={r.colonia || ''} title={r.colonia || ''} className={`py-1.5 px-3 text-[11px] text-slate-900 dark:text-slate-100 whitespace-nowrap truncate max-w-[160px] ${getCellProps(16).className}`}>
                        {r.colonia}
                      </td>

                      {/* Diagnóstico resaltado */}
                      <td {...getCellProps(17)} className={`py-1.5 px-2.5 text-center bg-blue-50/70 dark:bg-sky-950/40 border-x border-slate-200 dark:border-sky-800/30 whitespace-nowrap ${getCellProps(17).className}`}>
                        <span className="px-1.5 py-0.5 rounded font-extrabold text-[10px] bg-blue-100 dark:bg-sky-900/60 text-blue-700 dark:text-sky-300 font-mono">
                          {r.num_diag}
                        </span>
                      </td>
                      <td {...getCellProps(18)} className={`py-1.5 px-2.5 font-mono font-extrabold text-blue-700 dark:text-sky-300 bg-blue-50/70 dark:bg-sky-950/40 border-r border-slate-200 dark:border-sky-800/30 whitespace-nowrap ${getCellProps(18).className}`}>
                        {r.cod_cie}
                      </td>
                      <td {...getCellProps(19)} data-full-text={r.diagnostico || ''} title={r.diagnostico || ''} className={`py-1.5 px-4 font-semibold text-slate-900 dark:text-slate-100 bg-blue-50/70 dark:bg-sky-950/40 border-r border-slate-200 dark:border-sky-800/30 whitespace-nowrap truncate max-w-[260px] ${getCellProps(19).className}`}>
                        {r.diagnostico}
                      </td>
                      <td {...getCellProps(20)} className={`py-1.5 px-2 text-center font-bold text-amber-600 dark:text-amber-400 bg-blue-50/70 dark:bg-sky-950/40 border-r border-slate-200 dark:border-sky-800/30 whitespace-nowrap ${getCellProps(20).className}`}>
                        {r.condicion}
                      </td>

                      <td {...getCellProps(21)} className={`py-1.5 px-2 text-center text-[10px] text-slate-600 dark:text-slate-200 whitespace-nowrap ${getCellProps(21).className}`}>
                        {r.sg}
                      </td>
                      <td {...getCellProps(22)} className={`py-1.5 px-2.5 text-[10px] text-slate-700 dark:text-slate-100 whitespace-nowrap ${getCellProps(22).className}`}>
                        {r.referido_a}
                      </td>
                      <td {...getCellProps(23)} className={`py-1.5 px-2.5 text-[10px] text-slate-700 dark:text-slate-100 whitespace-nowrap ${getCellProps(23).className}`}>
                        {r.referido_de}
                      </td>
                      <td {...getCellProps(24)} className={`py-1.5 px-2 text-center text-[10px] text-slate-600 dark:text-slate-200 whitespace-nowrap ${getCellProps(24).className}`}>
                        {r.pg_emb}
                      </td>
                      <td {...getCellProps(25)} className={`py-1.5 px-2.5 text-[10px] text-amber-600 dark:text-amber-400 font-semibold whitespace-nowrap ${getCellProps(25).className}`}>
                        {r.jornada}
                      </td>
                      <td {...getCellProps(26)} className={`py-1.5 px-2 text-center text-[10px] text-slate-600 dark:text-slate-200 whitespace-nowrap ${getCellProps(26).className}`}>
                        {r.ano}
                      </td>
                      <td {...getCellProps(27)} className={`py-1.5 px-2 text-center text-[10px] text-slate-600 dark:text-slate-200 whitespace-nowrap ${getCellProps(27).className}`}>
                        {r.mes}
                      </td>
                      <td className="py-1.5 px-2 text-center font-mono text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">{r.id}</td>

                      {/* Sticky Actions Ultra Compact Opaque */}
                      <td className="sticky-col-actions px-1.5 text-center whitespace-nowrap sticky right-0 z-10 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <div className="flex items-center justify-center gap-1 leading-none">
                          <button
                            onClick={() => handleOpenEdit(r)}
                            className="btn-crud-edit p-1 rounded inline-flex items-center justify-center transition-colors cursor-pointer leading-none shadow-xs"
                            title="Editar o Eliminar Diagnóstico"
                          >
                            <Pencil size={11} />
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

        {/* Footer con conteo tipo Excel y total dinámico del período */}
        <div className="px-4 py-2 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400 flex-shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span>
              Se encontraron{' '}
              <strong className="text-slate-900 dark:text-white font-bold">
                {totalCount.toLocaleString()}
              </strong>{' '}
              de{' '}
              <strong className="text-slate-900 dark:text-white font-bold">
                {effectivePeriodTotal.toLocaleString()}
              </strong>{' '}
              registros
              {filteredFilas.length < totalCount && (
                <span className="ml-1.5 text-slate-500 dark:text-slate-400">
                  (En vista: {filteredFilas.length.toLocaleString()})
                </span>
              )}
            </span>
            {Object.keys(columnFilters).length > 0 && (
              <span className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
                {Object.keys(columnFilters).length} filtro(s) de columna
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold border border-slate-300/70 dark:border-slate-700">
              {periodSummaryLabel}:{' '}
              <strong className="text-slate-900 dark:text-white font-bold">
                {effectivePeriodTotal.toLocaleString()}
              </strong>
            </span>
            {loadingMore && (
              <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-semibold">
                <Loader2 size={12} className="animate-spin" /> Cargando siguientes 200...
              </span>
            )}
            {!loading && filas.length < totalCount && (
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Cargar 200 más ({Math.min(200, totalCount - filas.length)} restantes de {(totalCount - filas.length).toLocaleString()})
              </button>
            )}
          </div>
        </div>

      </div>

      {/* Popover Date Picker en Celda */}
      <CellDatePickerPopover
        isOpen={datePickerState.isOpen}
        anchorRect={datePickerState.anchorRect}
        initialDate={datePickerState.initialDate}
        onSelectDate={handleDateSelect}
        onClear={() => handleDateSelect('')}
        onClose={() => setDatePickerState((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Modal Editar / Eliminar Solo Diagnóstico */}
      <EditDiagnosticoModal
        isOpen={isEditModalOpen}
        record={editDiagRecord}
        onClose={() => setIsEditModalOpen(false)}
        onUpdated={(updated) => {
          setFilas((prev) =>
            prev.map((item) =>
              item.id === updated.id
                ? {
                    ...item,
                    cod_cie: updated.cod_cie,
                    diagnostico: updated.diagnostico,
                    condicion: updated.condicion,
                  }
                : item
            )
          );
        }}
        onDeleted={(deletedId) => {
          setFilas((prev) => prev.filter((item) => item.id !== deletedId));
          setTotalCount((prev) => Math.max(0, prev - 1));
        }}
      />

      {/* Panel Lateral Derecho de Filtros Múltiples */}
      <RightFilterSidebar
        isOpen={isRightFilterOpen}
        onClose={() => setIsRightFilterOpen(false)}
        title="Filtros Laterales — Informes AT1"
        subtitle="Selecciona múltiples opciones por variable (toda la BD) y presiona Consultar"
        fields={INFORMES_SIDEBAR_FILTER_FIELDS}
        activeFilters={columnFilters}
        fetchFieldValues={fetchSidebarFilterValues}
        onApply={(nextFilters) => {
          if (Object.keys(nextFilters).length > 0) {
            setSelectedYears(nextFilters.ano?.length ? nextFilters.ano : ['Todos']);
            setSelectedMonths(nextFilters.mes?.length ? nextFilters.mes : ['Todos']);
          }
          setColumnFilters(nextFilters);
        }}
        periodKey="all"
      />

    </div>
  );
}
