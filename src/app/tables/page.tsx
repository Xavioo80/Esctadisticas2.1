'use client';
import { showAlert, showConfirm, showToast } from '@/lib/swal';
import { invalidateClientCache } from '@/lib/client-cache';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import ExcelColumnFilter from '@/components/ExcelColumnFilter';
import CellDatePickerPopover from '@/components/CellDatePickerPopover';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  Table as TableIcon,
  Search,
  Download,
  RotateCcw,
  Plus,
  Maximize2,
  Trash2,
  CheckSquare,
  Square,
  Pencil,
  FileSpreadsheet,
  X,
  Loader2,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  LayoutGrid,
  AlignJustify,
  Rows3,
} from 'lucide-react';
import EditRegistroModal, { RegistroCompletoData } from '@/components/EditRegistroModal';
import RightFilterSidebar, { RightSidebarField } from '@/components/RightFilterSidebar';
import { matchesClientColumnFilter } from '@/lib/at1SqlFilters';

const REGISTROS_SIDEBAR_FILTER_FIELDS: RightSidebarField[] = [
  { key: 'ano', label: 'Años' },
  { key: 'mes', label: 'Meses' },
  { key: 'medico', label: 'Médicos' },
  { key: 'se', label: 'Semana Epidemiológica' },
  { key: 'sexo', label: 'Sexo' },
  { key: 'rango', label: 'Rangos' },
  { key: 'colonia', label: 'Colonias' },
  { key: 'any_diagnostico', label: 'Diagnóstico' },
  { key: 'cond', label: 'Condición de Paciente' },
  { key: 'any_cond', label: 'Condición de Diagnósticos' },
  { key: 'pg_emb', label: 'Población General o Emb.' },
];

const FILTER_LABELS: Record<string, string> = {
  numero: 'N°',
  cm: 'CM',
  medico: 'Médico',
  prof: 'Profesión',
  fecha: 'Fecha',
  se: 'SE',
  exp: 'Expediente',
  nombre_paciente: 'Paciente',
  identidad: 'Identidad',
  telefono: 'Teléfono',
  fecha_nacimiento: 'F. Nacimiento',
  etnia: 'Etnia',
  sexo: 'Sexo',
  edad: 'Edad',
  tipo: 'Tipo',
  rango: 'Rango',
  colonia: 'Colonia',
  any_cod: 'CIE-10',
  any_diagnostico: 'Diagnóstico',
  any_cond: 'Condición Dx',
  cond: 'Condición',
  pg_emb: 'Población',
  jornada: 'Jornada',
  ano: 'Año',
  mes: 'Mes',
};

export type RegistroAT1 = RegistroCompletoData;

const TABLE_COLUMNS = [
  'numero', 'fecha', 'nombre_paciente', 'cm', 'medico', 'prof', 'se', 'exp', 'identidad',
  'telefono', 'fecha_nacimiento', 'etnia', 'sexo', 'edad', 'tipo', 'rango', 'colonia',
  // Dx 1
  'cod_1', 'diagnostico_1', 'cond_1',
  // Dx 2
  'cod_2', 'diagnostico_2', 'cond_2',
  // Dx 3
  'cod_3', 'diagnostico_3', 'cond_3',
  // Dx 4
  'cod_4', 'diagnostico_4', 'cond_4',
  // Dx 5
  'cod_5', 'diagnostico_5', 'cond_5',
  // Dx 6
  'cod_6', 'diagnostico_6', 'cond_6',
  // Dx 7
  'cod_7', 'diagnostico_7', 'cond_7',
  'sg', 'referido_a', 'referido_de', 'pg_emb', 'jornada', 'ano', 'mes'
];

const PAGE_SIZE = 200;

export default function RegistrosAT1Page() {
  const [availableYears, setAvailableYears] = useState<string[]>(['2027', '2026', '2025', '2024']);
  const [selectedYears, setSelectedYears] = useState<string[]>([]);
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [multiSelectActive, setMultiSelectActive] = useState(false);
  const [editRecord, setEditRecord] = useState<RegistroAT1 | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [registros, setRegistros] = useState<RegistroAT1[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [periodTotal, setPeriodTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [filtersReady, setFiltersReady] = useState(false);

  // Vista compacta o expandida (1 clic) y vista móvil (tarjetas vs tabla)
  const [tableDensity, setTableDensity] = useState<'compact' | 'expanded'>('compact');
  const [mobileViewMode, setMobileViewMode] = useState<'cards' | 'table'>('cards');
  const [pageJumpInput, setPageJumpInput] = useState('1');
  const tableScrollRef = useRef<HTMLDivElement | null>(null);

  // Filtros de columna estilo Excel y ordenamiento
  const [columnFilters, setColumnFilters] = useState<Record<string, string[]>>({});
  const [isRightFilterOpen, setIsRightFilterOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fetchSeqRef = useRef(0);
  const fetchAbortRef = useRef<AbortController | null>(null);

  // Inicialización dinámica de períodos, filtros guardados y query params (ej. desde Sala Situacional)
  useEffect(() => {
    let isMounted = true;

    async function initPeriodos() {
      let savedDensity: 'compact' | 'expanded' | null = null;
      try {
        const rawDensity = localStorage.getItem('cis_tables_density');
        if (rawDensity === 'expanded' || rawDensity === 'compact') {
          savedDensity = rawDensity;
        }
      } catch {
        // ignore
      }

      const saved = readSavedFilters<{ selectedYears?: string[]; selectedMonths?: string[]; search?: string }>('cis_filters_tables');
      const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const urlSearch = urlParams?.get('search');
      const urlAno = urlParams?.get('ano');
      const urlMes = urlParams?.get('mes');
      const urlDiag = urlParams?.get('diagnostico');
      const urlCod = urlParams?.get('cod');
      const urlColonia = urlParams?.get('colonia');
      const urlSexo = urlParams?.get('sexo');
      const urlJornada = urlParams?.get('jornada');

      const hasUrlFilters = Boolean(urlAno || urlMes || urlDiag || urlCod || urlColonia || urlSexo || urlJornada);
      const hasSavedYears = !urlAno && Array.isArray(saved?.selectedYears) && saved.selectedYears.length > 0;
      const hasSavedMonths = !urlMes && Array.isArray(saved?.selectedMonths) && saved.selectedMonths.length > 0;

      const initialColFilters: Record<string, string[]> = {};
      if (urlCod) initialColFilters.any_cod = [urlCod];
      if (urlDiag) initialColFilters.any_diagnostico = [urlDiag];
      if (urlColonia) initialColFilters.colonia = [urlColonia];
      if (urlSexo && urlSexo !== 'Todos') initialColFilters.sexo = [urlSexo];
      if (urlJornada && urlJornada !== 'Todos') initialColFilters.jornada = [urlJornada];

      try {
        const res = await fetch('/api/registrosat1?action=periodos');
        const data = await res.json();
        if (!isMounted) return;

        if (savedDensity) setTableDensity(savedDensity);
        if (urlSearch !== null && urlSearch !== undefined) {
          setSearch(urlSearch);
        } else if (!hasUrlFilters && typeof saved?.search === 'string') {
          setSearch(saved.search);
        }
        if (Object.keys(initialColFilters).length > 0) {
          setColumnFilters(initialColFilters);
        }

        if (data.success) {
          if (data.availableYears && data.availableYears.length > 0) {
            setAvailableYears(data.availableYears);
          }
          if (urlAno) {
            setSelectedYears([urlAno]);
          } else if (hasSavedYears) {
            setSelectedYears(saved!.selectedYears!);
          } else if (data.latestYear) {
            setSelectedYears([data.latestYear]);
          } else if (data.availableYears && data.availableYears.length > 0) {
            setSelectedYears([data.availableYears[0]]);
          } else {
            setSelectedYears(['2027']);
          }

          if (urlMes) {
            setSelectedMonths([urlMes === 'Todos' ? 'Todos' : urlMes.toUpperCase()]);
          } else if (hasSavedMonths) {
            setSelectedMonths(saved!.selectedMonths!);
          } else if (data.latestMonth) {
            setSelectedMonths([data.latestMonth]);
          } else {
            setSelectedMonths(['ENERO']);
          }
        }
      } catch (err) {
        console.error('Error cargando periodos dinámicos:', err);
        if (isMounted) {
          if (savedDensity) setTableDensity(savedDensity);
          if (Object.keys(initialColFilters).length > 0) setColumnFilters(initialColFilters);
          setSelectedYears(urlAno ? [urlAno] : hasSavedYears ? saved!.selectedYears! : ['2027']);
          setSelectedMonths(urlMes ? [urlMes === 'Todos' ? 'Todos' : urlMes.toUpperCase()] : hasSavedMonths ? saved!.selectedMonths! : ['ENERO']);
        }
      } finally {
        if (isMounted) setFiltersReady(true);
      }
    }
    void initPeriodos();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_tables', { selectedYears, selectedMonths, search });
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

  const fetchRegistros = useCallback(async (targetPage = 1, append = false) => {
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

      const res = await fetch(`/api/registrosat1?${p.toString()}`, {
        signal: append ? undefined : controller.signal,
      });
      const json = await res.json();
      if (seq !== fetchSeqRef.current) return;
      if (json.success) {
        const incoming: RegistroAT1[] = json.registros || json.data || [];
        if (append) {
          setRegistros((prev) => {
            const seen = new Set(prev.map((r) => r.id));
            return [...prev, ...incoming.filter((r) => !seen.has(r.id))];
          });
        } else {
          setRegistros(incoming);
        }
        setCurrentPage(targetPage);
        setPageJumpInput(String(targetPage));
        const resolvedTotal =
          typeof json.total === 'number'
            ? json.total
            : typeof json.pagination?.total === 'number'
            ? json.pagination.total
            : undefined;
        if (typeof resolvedTotal === 'number') {
          setTotalCount(resolvedTotal);
        }
        if (typeof json.periodTotal === 'number') {
          setPeriodTotal(json.periodTotal);
        } else if (typeof resolvedTotal === 'number') {
          setPeriodTotal(resolvedTotal);
        }
        if (json.availableYears && json.availableYears.length > 0) {
          setAvailableYears(json.availableYears);
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      console.error('Error fetching registros:', err);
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
    if (selectedYears.length === 0) return;
    const timer = setTimeout(() => {
      void fetchRegistros(1, false);
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchRegistros, selectedYears]);

  const handleLoadMore = useCallback(() => {
    if (loading || loadingMore || registros.length >= totalCount) return;
    fetchRegistros(currentPage + 1, true);
  }, [loading, loadingMore, registros.length, totalCount, currentPage, fetchRegistros]);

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
    const res = await fetch(`/api/registrosat1?${p.toString()}`);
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
    const res = await fetch(`/api/registrosat1?${p.toString()}`);
    const json = await res.json();
    return json.success && Array.isArray(json.values) ? json.values : [];
  }, [selectedYears, selectedMonths, search, columnFilters]);

  const handleSelectAll = () => {
    if (selectedIds.length === registros.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(registros.map((r) => r.id));
    }
  };

  const handleToggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleDeleteSelected = async () => {
    if (!(await showConfirm(`¿Eliminar los ${selectedIds.length} registros seleccionados?`))) return;
    try {
      await fetch('/api/registrosat1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete-multiple', ids: selectedIds }),
      });
      setRegistros(registros.filter((r) => !selectedIds.includes(r.id)));
      setSelectedIds([]);
      invalidateClientCache();
      showToast(`Se eliminaron ${selectedIds.length} registros`, 'success');
    } catch (err) {
      console.error('Error al eliminar registros:', err);
      showToast('Error al eliminar los registros seleccionados', 'error');
    }
  };

  const fetchAllFilteredForExport = async (): Promise<RegistroAT1[]> => {
    const p = new URLSearchParams();
    if (selectedYears.length) p.set('anos', selectedYears.join(','));
    if (selectedMonths.length) p.set('meses', selectedMonths.join(','));
    if (search) p.set('search', search);
    if (Object.keys(columnFilters).length > 0) {
      p.set('colFilters', JSON.stringify(columnFilters));
    }
    p.set('export', '1');

    const res = await fetch(`/api/registrosat1?${p.toString()}`);
    const json = await res.json();
    const rows: RegistroAT1[] = json.success ? (json.registros || json.data || []) : [];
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
      XLSX.utils.book_append_sheet(wb, ws, 'Registros_AT1');
      XLSX.writeFile(wb, `Registros_Globales_AT1_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (err) {
      console.error('Error exporting XLSX:', err);
    } finally {
      setExporting(false);
    }
  };

  const handleExportCSV = async () => {
    await handleExportXLSX();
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
  const parseDateToTime = (d: unknown): number => {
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

  const filteredRegistros = useMemo(() => {
    let result = [...registros];

    // Aplicar filtros por columna
    const activeKeys = Object.keys(columnFilters);
    if (activeKeys.length > 0) {
      result = result.filter((row: RegistroAT1) => {
        const rec = row as unknown as Record<string, unknown>;
        return activeKeys.every((colKey) => {
          const allowed = columnFilters[colKey];
          if (!allowed || allowed.length === 0) return true;
          if (colKey === 'any_cod') {
            return [1, 2, 3, 4, 5, 6, 7].some((i) =>
              matchesClientColumnFilter(colKey, rec[`cod_${i}`], allowed)
            );
          }
          if (colKey === 'any_diagnostico') {
            return [1, 2, 3, 4, 5, 6, 7].some((i) =>
              matchesClientColumnFilter(colKey, rec[`diagnostico_${i}`], allowed)
            );
          }
          if (colKey === 'any_cond') {
            return [1, 2, 3, 4, 5, 6, 7].some((i) =>
              matchesClientColumnFilter(colKey, rec[`cond_${i}`], allowed)
            );
          }
          return matchesClientColumnFilter(colKey, rec[colKey], allowed);
        });
      });
    }

    // Aplicar ordenamiento
    if (sortConfig) {
      const { key, direction } = sortConfig;
      result.sort((a: RegistroAT1, b: RegistroAT1) => {
        const recA = a as unknown as Record<string, unknown>;
        const recB = b as unknown as Record<string, unknown>;
        const valA = recA[key] !== undefined && recA[key] !== null ? String(recA[key]) : '';
        const valB = recB[key] !== undefined && recB[key] !== null ? String(recB[key]) : '';
        const cmp = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' });
        return direction === 'asc' ? cmp : -cmp;
      });
    } else {
      // ORDEN POR DEFECTO ESTRICTO:
      // 1. Fecha: de la última a la primera (DESC)
      // 2. Médico: alfabético (ASC)
      // 3. N° de registro: de menor a mayor numérico (ASC)
      result.sort((a: RegistroAT1, b: RegistroAT1) => {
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
  }, [registros, columnFilters, sortConfig]);

  // Manejador de doble click para datepicker en fecha o fecha de nacimiento
  const handleCellDoubleClick = (e: React.MouseEvent, record: RegistroAT1, field: 'fecha' | 'fecha_nacimiento') => {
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

  // Manejador de guardado desde el DatePicker
  const handleDateSelect = async (formattedDate: string) => {
    const { recordId, field } = datePickerState;
    setRegistros((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, [field]: formattedDate } : r))
    );
    setDatePickerState((prev) => ({ ...prev, isOpen: false }));

    try {
      const res = await fetch('/api/registrosat1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update-date',
          id: recordId,
          field,
          date: formattedDate,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        showAlert(json.message || 'No se pudo actualizar la fecha.', 'error');
      } else {
        invalidateClientCache();
        showToast('Fecha actualizada correctamente', 'success');
      }
    } catch (err: unknown) {
      console.error('Error al actualizar fecha:', err);
      const message = err instanceof Error ? err.message : 'Error de conexión al actualizar fecha.';
      showAlert(message, 'error');
    }
  };

  // Desplazamiento con las direccionales (Arrow Keys: Up, Down, Left, Right)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || isEditModalOpen) {
        return;
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
        if (!focusedCell) {
          if (filteredRegistros.length > 0) {
            setFocusedCell({ rowIdx: 0, colIdx: 0 });
          }
          return;
        }

        e.preventDefault();
        let { rowIdx, colIdx } = focusedCell;

        if (e.key === 'ArrowUp') {
          rowIdx = Math.max(0, rowIdx - 1);
        } else if (e.key === 'ArrowDown') {
          rowIdx = Math.min(filteredRegistros.length - 1, rowIdx + 1);
        } else if (e.key === 'ArrowLeft') {
          colIdx = Math.max(0, colIdx - 1);
          if (colIdx === 1) colIdx = 0; // Omitir columna oculta CM
        } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
          colIdx = Math.min(TABLE_COLUMNS.length - 1, colIdx + 1);
          if (colIdx === 1) colIdx = 2; // Omitir columna oculta CM
        }

        setFocusedCell({ rowIdx, colIdx });

        const cellEl = document.getElementById(`rg-cell-${rowIdx}-${colIdx}`);
        if (cellEl) {
          cellEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      } else if (e.key === 'Enter' && focusedCell) {
        const colKey = TABLE_COLUMNS[focusedCell.colIdx];
        const record = filteredRegistros[focusedCell.rowIdx];
        if (record && (colKey === 'fecha' || colKey === 'fecha_nacimiento')) {
          const cellEl = document.getElementById(`rg-cell-${focusedCell.rowIdx}-${focusedCell.colIdx}`);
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
  }, [focusedCell, filteredRegistros, isEditModalOpen]);

  const toggleTableDensity = () => {
    setTableDensity((prev) => {
      const next = prev === 'compact' ? 'expanded' : 'compact';
      try {
        localStorage.setItem('cis_tables_density', next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const handleGoToPage = (target: number) => {
    const clamped = Math.max(1, Math.min(totalPages, Math.floor(target)));
    setPageJumpInput(String(clamped));
    fetchRegistros(clamped, false);
    if (tableScrollRef.current) {
      tableScrollRef.current.scrollTop = 0;
    }
  };

  const handleRemoveColumnFilter = (colKey: string) => {
    setColumnFilters((prev) => {
      const next = { ...prev };
      delete next[colKey];
      return next;
    });
  };

  const cellPadY = tableDensity === 'expanded' ? 'py-2.5' : 'py-1.5';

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
  const checkboxOffsetPx = multiSelectActive ? 36 : 0;

  return (
    <div className="h-full flex-1 min-h-0 overflow-hidden flex flex-col p-2 sm:p-2.5 space-y-2 font-sans select-none text-slate-800 dark:text-slate-100 bg-[var(--bg-primary)]">
      
      {/* ========================================================================= */}
      {/* TOOLBAR INTEGRADO CON EL DISEÑO DE TABLES.PHP DEL OTRO PROYECTO           */}
      {/* ========================================================================= */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2.5 flex-shrink-0 shadow-sm">
        
        {/* Título de Registros de Atención AT1 con Ícono degradado */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
            <TableIcon size={18} />
          </div>
          <div>
            <h2 className="page-title text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
              Registros de Atención AT1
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

        {/* Barra de Filtros y Acciones */}
        <div className="flex items-center gap-2 flex-wrap">
          
          {/* Búsqueda rápida */}
          <div className="relative w-44">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Búsqueda rápida..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') fetchRegistros(); }}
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

          {/* Botón Consultar (Estilo btn-toolbar-consultar de tables.php) */}
          <button
            type="button"
            onClick={() => fetchRegistros(1, false)}
            className="h-8 px-3.5 rounded-md bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Search size={13} /> Consultar
          </button>

          {/* Botón Restablecer Período (Estilo btn-toolbar-reset de tables.php) */}
          <button
            type="button"
            onClick={() => {
              if (availableYears.length > 0) setSelectedYears([availableYears[0]]);
              setSelectedMonths(['Todos']);
              setSearch('');
            }}
            className="h-8 w-8 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-2xs"
            title="Restablecer período"
          >
            <RotateCcw size={13} />
          </button>

          {/* Botón Limpiar Filtros Excel (Estilo btn-toolbar-clear de tables.php) */}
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

          {/* Toggle Vista Compacta / Expandida en un clic */}
          <button
            type="button"
            onClick={toggleTableDensity}
            className={`h-8 px-2.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
              tableDensity === 'expanded'
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
            title={tableDensity === 'compact' ? 'Cambiar a vista expandida' : 'Cambiar a vista compacta'}
          >
            {tableDensity === 'compact' ? <Rows3 size={13} /> : <AlignJustify size={13} />}
            <span className="hidden sm:inline">{tableDensity === 'compact' ? 'Compacta' : 'Expandida'}</span>
          </button>

          {/* Toggle Tarjetas / Tabla en móvil (< md) */}
          <button
            type="button"
            onClick={() => setMobileViewMode((prev) => (prev === 'cards' ? 'table' : 'cards'))}
            className="md:hidden h-8 px-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Alternar entre tarjetas resumidas y tabla horizontal"
          >
            {mobileViewMode === 'cards' ? <TableIcon size={13} /> : <LayoutGrid size={13} />}
            <span>{mobileViewMode === 'cards' ? 'Ver Tabla' : 'Ver Tarjetas'}</span>
          </button>

          {/* Botón Selección Múltiple */}
          <button
            type="button"
            onClick={() => {
              setMultiSelectActive(!multiSelectActive);
              if (multiSelectActive) setSelectedIds([]);
            }}
            className={`h-8 px-2.5 rounded-md border text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-2xs ${
              multiSelectActive
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <CheckSquare size={13} /> Selección
          </button>

          {/* Botón Eliminar seleccionados */}
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleDeleteSelected}
              className="h-8 px-2.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm cursor-pointer"
            >
              <Trash2 size={13} /> Eliminar ({selectedIds.length})
            </button>
          )}

          {/* Botón Agregar (Estilo btn-toolbar-add de tables.php) */}
          <Link
            href="/ingresos/create"
            className="h-8 px-3 rounded-md bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center gap-1 shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Plus size={13} /> Agregar
          </Link>

          {/* Botón CSV (Estilo btn-toolbar-csv de tables.php) */}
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

          {/* Botón Pantalla Completa (Estilo btn-toolbar-fullscreen de tables.php) */}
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
      {/* INDICADORES VISIBLES DE FILTROS ACTIVOS (LIMPIAR POR SEPARADO)            */}
      {/* ========================================================================= */}
      {(search.trim().length > 0 || Object.keys(columnFilters).length > 0) && (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl px-3 py-1.5 flex items-center gap-1.5 flex-wrap flex-shrink-0 shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
            Filtros activos:
          </span>
          {search.trim().length > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/12 text-blue-700 dark:text-blue-300 border border-blue-500/25">
              <span>Búsqueda: &ldquo;{search.trim()}&rdquo;</span>
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Quitar filtro de búsqueda"
                className="hover:text-rose-500 cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          )}
          {Object.entries(columnFilters).map(([colKey, values]) => {
            const label = FILTER_LABELS[colKey] || colKey.toUpperCase();
            const preview = values.length <= 2 ? values.join(', ') : `${values.slice(0, 2).join(', ')} +${values.length - 2}`;
            return (
              <span
                key={colKey}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25"
                title={`${label}: ${values.join(', ')}`}
              >
                <span className="max-w-[200px] truncate">
                  {label}: {preview}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveColumnFilter(colKey)}
                  aria-label={`Quitar filtro de ${label}`}
                  className="hover:text-rose-500 cursor-pointer"
                >
                  <X size={11} />
                </button>
              </span>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setSearch('');
              handleClearAllColumnFilters();
            }}
            className="ml-auto text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
          >
            Limpiar todos
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TABLA PRINCIPAL REGISTROS AT1 (CON DESPLAZAMIENTO POR DIRECCIONALES)       */}
      {/* ========================================================================= */}
      <div className="relative flex-1 min-h-0 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl overflow-hidden shadow-xl flex flex-col table-responsive-container">
        {loading && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-white/75 dark:bg-slate-900/75 backdrop-blur-[1px]">
            <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg">
              <Loader2 size={26} className="animate-spin text-blue-500" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Cargando registros AT1...</span>
            </div>
          </div>
        )}
        {!loading && filteredRegistros.length === 0 && (
          <div className="absolute inset-0 top-9 z-30 flex items-center justify-center pointer-events-none px-4">
            <div className="text-center text-slate-500 dark:text-slate-400">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No se encontraron registros para los filtros seleccionados</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Prueba seleccionando otro período o limpiando los filtros de columna.</p>
            </div>
          </div>
        )}

        {/* Guía de desplazamiento horizontal en móvil cuando está en modo tabla */}
        {mobileViewMode === 'table' && (
          <div className="md:hidden px-3 py-1.5 bg-blue-50/90 dark:bg-blue-950/40 border-b border-blue-200/70 dark:border-blue-900/50 flex items-center justify-between text-[11px] text-blue-700 dark:text-blue-300 shrink-0">
            <span className="font-medium">Columnas clave fijas • Desliza para ver más</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => tableScrollRef.current?.scrollBy({ left: -240, behavior: 'smooth' })}
                aria-label="Desplazar tabla a la izquierda"
                className="p-1 rounded bg-white/80 dark:bg-slate-800 border border-blue-200 dark:border-slate-700 cursor-pointer"
              >
                <ChevronLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => tableScrollRef.current?.scrollBy({ left: 240, behavior: 'smooth' })}
                aria-label="Desplazar tabla a la derecha"
                className="p-1 rounded bg-white/80 dark:bg-slate-800 border border-blue-200 dark:border-slate-700 cursor-pointer"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}

        {/* Vista de Tarjetas Resumidas por Paciente en pantallas pequeñas (< md) */}
        {mobileViewMode === 'cards' && (
          <div className="md:hidden flex-1 overflow-y-auto p-2.5 space-y-2.5 custom-scrollbar">
            {filteredRegistros.map((r, idx) => {
              const extraDxCount = [r.cod_2, r.cod_3, r.cod_4, r.cod_5, r.cod_6, r.cod_7].filter(Boolean).length;
              return (
                <div
                  key={r.id || idx}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-2xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200">
                          #{r.numero || idx + 1}
                        </span>
                        <span>{r.fecha}</span>
                        {r.se && <span className="text-cyan-600 dark:text-cyan-400 font-bold">SE {r.se}</span>}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate mt-1">
                        {r.nombre_paciente || 'Sin nombre'}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => { setEditRecord({ ...r }); setIsEditModalOpen(true); }}
                        className="btn-crud-edit p-1.5 rounded-lg inline-flex items-center justify-center cursor-pointer"
                        aria-label="Editar registro"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if ((await showConfirm(`¿Eliminar registro #${r.id}?`))) {
                            try {
                              await fetch(`/api/registrosat1?id=${r.id}`, { method: 'DELETE' });
                              setRegistros((prev) => prev.filter((item) => item.id !== r.id));
                              invalidateClientCache();
                              showToast('Registro eliminado', 'success');
                            } catch (err) {
                              console.error('Error al eliminar:', err);
                              showToast('Error al eliminar el registro', 'error');
                            }
                          }
                        }}
                        className="btn-crud-delete p-1.5 rounded-lg inline-flex items-center justify-center cursor-pointer"
                        aria-label="Eliminar registro"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <div className="truncate"><span className="text-slate-400">DNI:</span> <span className="font-mono font-semibold">{r.identidad || '-'}</span></div>
                    <div className="truncate"><span className="text-slate-400">Sexo/Edad:</span> <strong>{r.sexo || '-'}</strong> • {r.edad ?? '-'} {r.tipo || ''}</div>
                    <div className="truncate col-span-2"><span className="text-slate-400">Médico:</span> <strong>{r.medico || '-'}</strong></div>
                    <div className="truncate col-span-2"><span className="text-slate-400">Colonia:</span> {r.colonia || '-'}</div>
                  </div>

                  {(r.cod_1 || r.diagnostico_1) && (
                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                      <div className="min-w-0 flex items-center gap-1.5">
                        {r.cod_1 && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-500/12 text-blue-700 dark:text-blue-300 font-mono font-bold shrink-0">
                            {r.cod_1}
                          </span>
                        )}
                        <span className="truncate text-slate-800 dark:text-slate-200 font-medium">
                          {r.diagnostico_1 || '-'}
                        </span>
                      </div>
                      {extraDxCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold shrink-0">
                          +{extraDxCount} Dx
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div
          ref={tableScrollRef}
          onScroll={handleTableScroll}
          className={`${mobileViewMode === 'cards' ? 'hidden md:block' : 'block'} overflow-x-auto overflow-y-auto flex-1 custom-scrollbar`}
        >
          <table className={`w-full text-left border-collapse font-sans table-crosshair table-custom-font bg-white dark:bg-slate-900 ${tableDensity === 'expanded' ? 'text-[13px]' : 'text-xs'}`}>
            <thead className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 font-bold uppercase text-[9px] tracking-wider sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 select-none">
              <tr>
                {multiSelectActive && (
                  <th style={{ left: '0px' }} className="sticky-frozen-left py-2 px-2 text-center w-[36px] min-w-[36px] max-w-[36px] whitespace-nowrap">
                    <button onClick={handleSelectAll} className="text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-white cursor-pointer">
                      {selectedIds.length === filteredRegistros.length && filteredRegistros.length > 0 ? (
                        <CheckSquare size={14} className="text-blue-500" />
                      ) : (
                        <Square size={14} />
                      )}
                    </button>
                  </th>
                )}
                <th data-col-label="#" style={{ left: `${checkboxOffsetPx}px` }} className="sticky-frozen-left py-2 px-2 text-center w-[42px] min-w-[42px] max-w-[42px] whitespace-nowrap">#</th>
                <th data-col-label="N°" style={{ left: `${checkboxOffsetPx + 42}px` }} className="sticky-frozen-left py-2 px-2.5 w-[56px] min-w-[56px] max-w-[56px] whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>N°</span>
                    <ExcelColumnFilter columnKey="numero" columnTitle="N°" records={registros} activeValues={columnFilters['numero']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th data-col-label="FECHA" style={{ left: `${checkboxOffsetPx + 98}px` }} className="sticky-frozen-left py-2 px-2.5 w-[96px] min-w-[96px] max-w-[96px] whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>FECHA</span>
                    <ExcelColumnFilter columnKey="fecha" columnTitle="Fecha" records={registros} activeValues={columnFilters['fecha']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th data-col-label="PACIENTE" style={{ left: `${checkboxOffsetPx + 194}px` }} className="sticky-frozen-left sticky-frozen-divider py-2 px-3 w-[200px] min-w-[200px] max-w-[200px] whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>PACIENTE</span>
                    <ExcelColumnFilter columnKey="nombre_paciente" columnTitle="Paciente" records={registros} activeValues={columnFilters['nombre_paciente']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="hidden py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>CM</span>
                    <ExcelColumnFilter columnKey="cm" columnTitle="CM" records={registros} activeValues={columnFilters['cm']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>MÉDICO</span>
                    <ExcelColumnFilter columnKey="medico" columnTitle="Médico" records={registros} activeValues={columnFilters['medico']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>PROF</span>
                    <ExcelColumnFilter columnKey="prof" columnTitle="Profesión" records={registros} activeValues={columnFilters['prof']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>SE</span>
                    <ExcelColumnFilter columnKey="se" columnTitle="Semana Epi" records={registros} activeValues={columnFilters['se']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>EXP</span>
                    <ExcelColumnFilter columnKey="exp" columnTitle="Expediente" records={registros} activeValues={columnFilters['exp']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>IDENTIDAD</span>
                    <ExcelColumnFilter columnKey="identidad" columnTitle="Identidad / DNI" records={registros} activeValues={columnFilters['identidad']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>TELÉFONO</span>
                    <ExcelColumnFilter columnKey="telefono" columnTitle="Teléfono" records={registros} activeValues={columnFilters['telefono']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>F. NACIMIENTO</span>
                    <ExcelColumnFilter columnKey="fecha_nacimiento" columnTitle="Fecha Nacimiento" records={registros} activeValues={columnFilters['fecha_nacimiento']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>ETNIA</span>
                    <ExcelColumnFilter columnKey="etnia" columnTitle="Etnia" records={registros} activeValues={columnFilters['etnia']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>SEXO</span>
                    <ExcelColumnFilter columnKey="sexo" columnTitle="Sexo" records={registros} activeValues={columnFilters['sexo']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>EDAD</span>
                    <ExcelColumnFilter columnKey="edad" columnTitle="Edad" records={registros} activeValues={columnFilters['edad']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>TIPO</span>
                    <ExcelColumnFilter columnKey="tipo" columnTitle="Tipo Edad" records={registros} activeValues={columnFilters['tipo']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>RANGO</span>
                    <ExcelColumnFilter columnKey="rango" columnTitle="Rango" records={registros} activeValues={columnFilters['rango']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>COLONIA</span>
                    <ExcelColumnFilter columnKey="colonia" columnTitle="Colonia" records={registros} activeValues={columnFilters['colonia']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                
                {/* Diagnóstico 1 */}
                <th className="py-2 px-2.5 whitespace-nowrap bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300">
                  <div className="flex items-center justify-between gap-1">
                    <span>CÓD 1</span>
                    <ExcelColumnFilter columnKey="cod_1" columnTitle="Código 1" records={registros} activeValues={columnFilters['cod_1']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300 min-w-[200px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>DIAGNÓSTICO 1</span>
                    <ExcelColumnFilter columnKey="diagnostico_1" columnTitle="Diagnóstico 1" records={registros} activeValues={columnFilters['diagnostico_1']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300">
                  <div className="flex items-center justify-center gap-1">
                    <span>COND 1</span>
                    <ExcelColumnFilter columnKey="cond_1" columnTitle="Condición 1" records={registros} activeValues={columnFilters['cond_1']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>

                {/* Diagnóstico 2 */}
                <th className="py-2 px-2.5 whitespace-nowrap bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300">
                  <div className="flex items-center justify-between gap-1">
                    <span>CÓD 2</span>
                    <ExcelColumnFilter columnKey="cod_2" columnTitle="Código 2" records={registros} activeValues={columnFilters['cod_2']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300 min-w-[200px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>DIAGNÓSTICO 2</span>
                    <ExcelColumnFilter columnKey="diagnostico_2" columnTitle="Diagnóstico 2" records={registros} activeValues={columnFilters['diagnostico_2']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300">
                  <div className="flex items-center justify-center gap-1">
                    <span>COND 2</span>
                    <ExcelColumnFilter columnKey="cond_2" columnTitle="Condición 2" records={registros} activeValues={columnFilters['cond_2']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>

                {/* Diagnóstico 3 */}
                <th className="py-2 px-2.5 whitespace-nowrap bg-purple-100 dark:bg-purple-950/60 text-purple-900 dark:text-purple-300">
                  <div className="flex items-center justify-between gap-1">
                    <span>CÓD 3</span>
                    <ExcelColumnFilter columnKey="cod_3" columnTitle="Código 3" records={registros} activeValues={columnFilters['cod_3']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap bg-purple-100 dark:bg-purple-950/60 text-purple-900 dark:text-purple-300 min-w-[200px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>DIAGNÓSTICO 3</span>
                    <ExcelColumnFilter columnKey="diagnostico_3" columnTitle="Diagnóstico 3" records={registros} activeValues={columnFilters['diagnostico_3']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap bg-purple-100 dark:bg-purple-950/60 text-purple-900 dark:text-purple-300">
                  <div className="flex items-center justify-center gap-1">
                    <span>COND 3</span>
                    <ExcelColumnFilter columnKey="cond_3" columnTitle="Condición 3" records={registros} activeValues={columnFilters['cond_3']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>

                {/* Diagnóstico 4 */}
                <th className="py-2 px-2.5 whitespace-nowrap bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300">
                  <div className="flex items-center justify-between gap-1">
                    <span>CÓD 4</span>
                    <ExcelColumnFilter columnKey="cod_4" columnTitle="Código 4" records={registros} activeValues={columnFilters['cod_4']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 min-w-[200px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>DIAGNÓSTICO 4</span>
                    <ExcelColumnFilter columnKey="diagnostico_4" columnTitle="Diagnóstico 4" records={registros} activeValues={columnFilters['diagnostico_4']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300">
                  <div className="flex items-center justify-center gap-1">
                    <span>COND 4</span>
                    <ExcelColumnFilter columnKey="cond_4" columnTitle="Condición 4" records={registros} activeValues={columnFilters['cond_4']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>

                {/* Diagnóstico 5 */}
                <th className="py-2 px-2.5 whitespace-nowrap bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300">
                  <div className="flex items-center justify-between gap-1">
                    <span>CÓD 5</span>
                    <ExcelColumnFilter columnKey="cod_5" columnTitle="Código 5" records={registros} activeValues={columnFilters['cod_5']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 min-w-[200px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>DIAGNÓSTICO 5</span>
                    <ExcelColumnFilter columnKey="diagnostico_5" columnTitle="Diagnóstico 5" records={registros} activeValues={columnFilters['diagnostico_5']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300">
                  <div className="flex items-center justify-center gap-1">
                    <span>COND 5</span>
                    <ExcelColumnFilter columnKey="cond_5" columnTitle="Condición 5" records={registros} activeValues={columnFilters['cond_5']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>

                {/* Diagnóstico 6 */}
                <th className="py-2 px-2.5 whitespace-nowrap bg-cyan-100 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-300">
                  <div className="flex items-center justify-between gap-1">
                    <span>CÓD 6</span>
                    <ExcelColumnFilter columnKey="cod_6" columnTitle="Código 6" records={registros} activeValues={columnFilters['cod_6']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap bg-cyan-100 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-300 min-w-[200px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>DIAGNÓSTICO 6</span>
                    <ExcelColumnFilter columnKey="diagnostico_6" columnTitle="Diagnóstico 6" records={registros} activeValues={columnFilters['diagnostico_6']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap bg-cyan-100 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-300">
                  <div className="flex items-center justify-center gap-1">
                    <span>COND 6</span>
                    <ExcelColumnFilter columnKey="cond_6" columnTitle="Condición 6" records={registros} activeValues={columnFilters['cond_6']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>

                {/* Diagnóstico 7 */}
                <th className="py-2 px-2.5 whitespace-nowrap bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-300">
                  <div className="flex items-center justify-between gap-1">
                    <span>CÓD 7</span>
                    <ExcelColumnFilter columnKey="cod_7" columnTitle="Código 7" records={registros} activeValues={columnFilters['cod_7']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-3 whitespace-nowrap bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-300 min-w-[200px]">
                  <div className="flex items-center justify-between gap-1">
                    <span>DIAGNÓSTICO 7</span>
                    <ExcelColumnFilter columnKey="diagnostico_7" columnTitle="Diagnóstico 7" records={registros} activeValues={columnFilters['diagnostico_7']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-300">
                  <div className="flex items-center justify-center gap-1">
                    <span>COND 7</span>
                    <ExcelColumnFilter columnKey="cond_7" columnTitle="Condición 7" records={registros} activeValues={columnFilters['cond_7']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>

                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>SG</span>
                    <ExcelColumnFilter columnKey="sg" columnTitle="SG" records={registros} activeValues={columnFilters['sg']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>REF. ENVIADA</span>
                    <ExcelColumnFilter columnKey="referido_a" columnTitle="Ref. Enviada" records={registros} activeValues={columnFilters['referido_a']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>REF. RECIBIDA</span>
                    <ExcelColumnFilter columnKey="referido_de" columnTitle="Ref. Recibida" records={registros} activeValues={columnFilters['referido_de']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>POBLACIÓN GENERAL</span>
                    <ExcelColumnFilter columnKey="pg_emb" columnTitle="Población General" records={registros} activeValues={columnFilters['pg_emb']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2.5 whitespace-nowrap">
                  <div className="flex items-center justify-between gap-1">
                    <span>JORNADA</span>
                    <ExcelColumnFilter columnKey="jornada" columnTitle="Jornada" records={registros} activeValues={columnFilters['jornada']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>AÑO</span>
                    <ExcelColumnFilter columnKey="ano" columnTitle="Año" records={registros} activeValues={columnFilters['ano']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="py-2 px-2 text-center whitespace-nowrap">
                  <div className="flex items-center justify-center gap-1">
                    <span>MES</span>
                    <ExcelColumnFilter columnKey="mes" columnTitle="Mes" records={registros} activeValues={columnFilters['mes']} onApplyFilter={handleApplyColumnFilter} onSort={handleSort} fetchDistinctValues={fetchColumnFilterValues} />
                  </div>
                </th>
                <th className="sticky-col-actions py-2 px-2.5 text-center whitespace-nowrap sticky right-0 bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 z-30 border-l border-slate-200 dark:border-slate-800">ACCIONES</th>
              </tr>
            </thead>
            <tbody className="font-medium bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
              {filteredRegistros.length > 0 && (
                filteredRegistros.map((r, idx) => {
                  const getCellProps = (colIdx: number) => {
                    const isFocused = focusedCell?.rowIdx === idx && focusedCell?.colIdx === colIdx;
                    return {
                      id: `rg-cell-${idx}-${colIdx}`,
                      tabIndex: 0,
                      onClick: () => setFocusedCell({ rowIdx: idx, colIdx }),
                      className: `cursor-pointer transition-all whitespace-nowrap ${
                        isFocused ? 'excel-cell-active outline-none' : ''
                      }`,
                    };
                  };

                  return (
                    <tr key={r.id || idx} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors bg-white dark:bg-slate-900">
                      {multiSelectActive && (
                        <td style={{ left: '0px' }} className={`sticky-frozen-left ${cellPadY} px-2 text-center whitespace-nowrap w-[36px] min-w-[36px] max-w-[36px]`}>
                          <button onClick={() => handleToggleSelect(r.id)} className="text-slate-400 hover:text-blue-500 cursor-pointer">
                            {selectedIds.includes(r.id) ? (
                              <CheckSquare size={14} className="text-blue-500" />
                            ) : (
                              <Square size={14} />
                            )}
                          </button>
                        </td>
                      )}
                      <td style={{ left: `${checkboxOffsetPx}px` }} className={`sticky-frozen-left ${cellPadY} px-2 text-center text-[10px] text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap w-[42px] min-w-[42px] max-w-[42px]`}>{(currentPage - 1) * PAGE_SIZE + idx + 1}</td>

                      {/* Columnas clave fijadas horizontalmente: N°, Fecha y Paciente */}
                      <td {...getCellProps(0)} style={{ left: `${checkboxOffsetPx + 42}px` }} className={`sticky-frozen-left ${cellPadY} px-2.5 text-slate-800 dark:text-white font-mono font-bold text-[11px] whitespace-nowrap w-[56px] min-w-[56px] max-w-[56px] ${getCellProps(0).className}`}>
                        {r.numero}
                      </td>
                      <td
                        {...getCellProps(1)}
                        style={{ left: `${checkboxOffsetPx + 98}px` }}
                        onDoubleClick={(e) => handleCellDoubleClick(e, r, 'fecha')}
                        className={`sticky-frozen-left ${cellPadY} px-2.5 font-mono text-slate-900 dark:text-white font-bold text-[11px] whitespace-nowrap w-[96px] min-w-[96px] max-w-[96px] hover:text-blue-600 dark:hover:text-blue-400 ${getCellProps(1).className}`}
                        title="Doble clic para ver / seleccionar fecha en Date Picker"
                      >
                        {r.fecha}
                      </td>
                      <td
                        {...getCellProps(2)}
                        style={{ left: `${checkboxOffsetPx + 194}px` }}
                        data-full-text={r.nombre_paciente || ''}
                        title={r.nombre_paciente || ''}
                        className={`sticky-frozen-left sticky-frozen-divider ${cellPadY} px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap truncate w-[200px] min-w-[200px] max-w-[200px] ${getCellProps(2).className}`}
                      >
                        {r.nombre_paciente}
                      </td>
                      <td {...getCellProps(3)} className={`hidden ${cellPadY} px-2.5 text-slate-600 dark:text-slate-200 font-mono text-[10px] whitespace-nowrap ${getCellProps(3).className}`}>
                        {r.cm}
                      </td>
                      <td {...getCellProps(4)} data-full-text={r.medico || ''} title={r.medico || ''} className={`${cellPadY} px-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap truncate max-w-[190px] ${getCellProps(4).className}`}>
                        {r.medico}
                      </td>
                      <td {...getCellProps(5)} className={`${cellPadY} px-2.5 text-[10px] text-slate-600 dark:text-slate-200 whitespace-nowrap ${getCellProps(5).className}`}>
                        {r.prof}
                      </td>
                      <td {...getCellProps(6)} className={`${cellPadY} px-2 text-center text-cyan-600 dark:text-cyan-300 font-bold font-mono text-[10px] whitespace-nowrap ${getCellProps(6).className}`}>
                        {r.se}
                      </td>
                      <td {...getCellProps(7)} className={`${cellPadY} px-2.5 font-mono text-blue-600 dark:text-sky-300 font-semibold whitespace-nowrap ${getCellProps(7).className}`}>
                        {r.exp}
                      </td>
                      <td {...getCellProps(8)} className={`py-1.5 px-3 font-mono text-emerald-600 dark:text-emerald-300 font-bold text-[11px] whitespace-nowrap ${getCellProps(8).className}`}>
                        {r.identidad}
                      </td>
                      <td {...getCellProps(9)} className={`py-1.5 px-2.5 text-[10px] text-slate-600 dark:text-slate-200 font-mono whitespace-nowrap ${getCellProps(9).className}`}>
                        {r.telefono}
                      </td>

                      {/* Fecha Nacimiento: Doble click para Date Picker */}
                      <td
                        {...getCellProps(10)}
                        onDoubleClick={(e) => handleCellDoubleClick(e, r, 'fecha_nacimiento')}
                        className={`py-1.5 px-2.5 text-[10px] text-slate-700 dark:text-slate-200 font-mono hover:text-blue-600 dark:hover:text-blue-400 whitespace-nowrap ${getCellProps(10).className}`}
                        title="Doble clic para ver / seleccionar fecha en Date Picker"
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

                      {/* Dx 1 (Azul) */}
                      <td {...getCellProps(17)} className={`py-1.5 px-2.5 font-mono font-bold text-blue-700 dark:text-sky-300 bg-blue-50/70 dark:bg-sky-950/40 whitespace-nowrap ${getCellProps(17).className}`}>
                        {r.cod_1}
                      </td>
                      <td {...getCellProps(18)} data-full-text={r.diagnostico_1 || ''} className={`py-1.5 px-3 text-slate-900 dark:text-slate-100 truncate max-w-[220px] bg-blue-50/70 dark:bg-sky-950/40 whitespace-nowrap ${getCellProps(18).className}`} title={r.diagnostico_1}>
                        {r.diagnostico_1}
                      </td>
                      <td {...getCellProps(19)} className={`py-1.5 px-2 text-center font-bold text-amber-600 dark:text-amber-400 bg-blue-50/70 dark:bg-sky-950/40 whitespace-nowrap ${getCellProps(19).className}`}>
                        {r.cond_1}
                      </td>

                      {/* Dx 2 (Indigo) */}
                      <td {...getCellProps(20)} className={`py-1.5 px-2.5 font-mono font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/40 whitespace-nowrap ${getCellProps(20).className}`}>
                        {r.cod_2 || '-'}
                      </td>
                      <td {...getCellProps(21)} data-full-text={r.diagnostico_2 || ''} className={`py-1.5 px-3 text-slate-900 dark:text-slate-100 truncate max-w-[220px] bg-indigo-50/70 dark:bg-indigo-950/40 whitespace-nowrap ${getCellProps(21).className}`} title={r.diagnostico_2}>
                        {r.diagnostico_2 || '-'}
                      </td>
                      <td {...getCellProps(22)} className={`py-1.5 px-2 text-center font-bold text-amber-600 dark:text-amber-400 bg-indigo-50/70 dark:bg-indigo-950/40 whitespace-nowrap ${getCellProps(22).className}`}>
                        {r.cond_2 || '-'}
                      </td>

                      {/* Dx 3 (Púrpura) */}
                      <td {...getCellProps(23)} className={`py-1.5 px-2.5 font-mono font-bold text-purple-700 dark:text-purple-300 bg-purple-50/70 dark:bg-purple-950/40 whitespace-nowrap ${getCellProps(23).className}`}>
                        {r.cod_3 || '-'}
                      </td>
                      <td {...getCellProps(24)} data-full-text={r.diagnostico_3 || ''} className={`py-1.5 px-3 text-slate-900 dark:text-slate-100 truncate max-w-[220px] bg-purple-50/70 dark:bg-purple-950/40 whitespace-nowrap ${getCellProps(24).className}`} title={r.diagnostico_3}>
                        {r.diagnostico_3 || '-'}
                      </td>
                      <td {...getCellProps(25)} className={`py-1.5 px-2 text-center font-bold text-amber-600 dark:text-amber-400 bg-purple-50/70 dark:bg-purple-950/40 whitespace-nowrap ${getCellProps(25).className}`}>
                        {r.cond_3 || '-'}
                      </td>

                      {/* Dx 4 (Ámbar) */}
                      <td {...getCellProps(26)} className={`py-1.5 px-2.5 font-mono font-bold text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/40 whitespace-nowrap ${getCellProps(26).className}`}>
                        {r.cod_4 || '-'}
                      </td>
                      <td {...getCellProps(27)} data-full-text={r.diagnostico_4 || ''} className={`py-1.5 px-3 text-slate-900 dark:text-slate-100 truncate max-w-[220px] bg-amber-50/70 dark:bg-amber-950/40 whitespace-nowrap ${getCellProps(27).className}`} title={r.diagnostico_4}>
                        {r.diagnostico_4 || '-'}
                      </td>
                      <td {...getCellProps(28)} className={`py-1.5 px-2 text-center font-bold text-amber-600 dark:text-amber-400 bg-amber-50/70 dark:bg-amber-950/40 whitespace-nowrap ${getCellProps(28).className}`}>
                        {r.cond_4 || '-'}
                      </td>

                      {/* Dx 5 (Esmeralda) */}
                      <td {...getCellProps(29)} className={`py-1.5 px-2.5 font-mono font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40 whitespace-nowrap ${getCellProps(29).className}`}>
                        {r.cod_5 || '-'}
                      </td>
                      <td {...getCellProps(30)} data-full-text={r.diagnostico_5 || ''} className={`py-1.5 px-3 text-slate-900 dark:text-slate-100 truncate max-w-[220px] bg-emerald-50/70 dark:bg-emerald-950/40 whitespace-nowrap ${getCellProps(30).className}`} title={r.diagnostico_5}>
                        {r.diagnostico_5 || '-'}
                      </td>
                      <td {...getCellProps(31)} className={`py-1.5 px-2 text-center font-bold text-amber-600 dark:text-amber-400 bg-emerald-50/70 dark:bg-emerald-950/40 whitespace-nowrap ${getCellProps(31).className}`}>
                        {r.cond_5 || '-'}
                      </td>

                      {/* Dx 6 (Cian) */}
                      <td {...getCellProps(32)} className={`py-1.5 px-2.5 font-mono font-bold text-cyan-700 dark:text-cyan-300 bg-cyan-50/70 dark:bg-cyan-950/40 whitespace-nowrap ${getCellProps(32).className}`}>
                        {r.cod_6 || '-'}
                      </td>
                      <td {...getCellProps(33)} data-full-text={r.diagnostico_6 || ''} className={`py-1.5 px-3 text-slate-900 dark:text-slate-100 truncate max-w-[220px] bg-cyan-50/70 dark:bg-cyan-950/40 whitespace-nowrap ${getCellProps(33).className}`} title={r.diagnostico_6}>
                        {r.diagnostico_6 || '-'}
                      </td>
                      <td {...getCellProps(34)} className={`py-1.5 px-2 text-center font-bold text-amber-600 dark:text-amber-400 bg-cyan-50/70 dark:bg-cyan-950/40 whitespace-nowrap ${getCellProps(34).className}`}>
                        {r.cond_6 || '-'}
                      </td>

                      {/* Dx 7 (Rosa) */}
                      <td {...getCellProps(35)} className={`py-1.5 px-2.5 font-mono font-bold text-rose-700 dark:text-rose-300 bg-rose-50/70 dark:bg-rose-950/40 whitespace-nowrap ${getCellProps(35).className}`}>
                        {r.cod_7 || '-'}
                      </td>
                      <td {...getCellProps(36)} data-full-text={r.diagnostico_7 || ''} className={`py-1.5 px-3 text-slate-900 dark:text-slate-100 truncate max-w-[220px] bg-rose-50/70 dark:bg-rose-950/40 whitespace-nowrap ${getCellProps(36).className}`} title={r.diagnostico_7}>
                        {r.diagnostico_7 || '-'}
                      </td>
                      <td {...getCellProps(37)} className={`py-1.5 px-2 text-center font-bold text-amber-600 dark:text-amber-400 bg-rose-50/70 dark:bg-rose-950/40 whitespace-nowrap ${getCellProps(37).className}`}>
                        {r.cond_7 || '-'}
                      </td>

                      <td {...getCellProps(38)} className={`py-1.5 px-2 text-center text-[10px] text-slate-600 dark:text-slate-200 whitespace-nowrap ${getCellProps(38).className}`}>
                        {r.sg}
                      </td>
                      <td {...getCellProps(39)} className={`py-1.5 px-2.5 text-[10px] text-slate-700 dark:text-slate-100 whitespace-nowrap ${getCellProps(39).className}`}>
                        {r.referido_a}
                      </td>
                      <td {...getCellProps(40)} className={`py-1.5 px-2.5 text-[10px] text-slate-700 dark:text-slate-100 whitespace-nowrap ${getCellProps(40).className}`}>
                        {r.referido_de}
                      </td>
                      <td {...getCellProps(41)} className={`py-1.5 px-2 text-center text-[10px] text-slate-600 dark:text-slate-200 whitespace-nowrap ${getCellProps(41).className}`}>
                        {r.pg_emb}
                      </td>
                      <td {...getCellProps(42)} className={`py-1.5 px-2.5 text-[10px] text-amber-600 dark:text-amber-400 font-semibold whitespace-nowrap ${getCellProps(42).className}`}>
                        {r.jornada}
                      </td>
                      <td {...getCellProps(43)} className={`py-1.5 px-2 text-center text-[10px] text-slate-600 dark:text-slate-200 whitespace-nowrap ${getCellProps(43).className}`}>
                        {r.ano}
                      </td>
                      <td {...getCellProps(44)} className={`py-1.5 px-2 text-center text-[10px] text-slate-600 dark:text-slate-200 whitespace-nowrap ${getCellProps(44).className}`}>
                        {r.mes}
                      </td>

                      {/* Sticky Actions Ultra Compact Opaque */}
                      <td className="sticky-col-actions px-1.5 text-center whitespace-nowrap sticky right-0 z-10 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <div className="flex items-center justify-center gap-1 leading-none">
                          <button
                            onClick={() => { setEditRecord({ ...r }); setIsEditModalOpen(true); }}
                            className="btn-crud-edit p-1 rounded inline-flex items-center justify-center transition-colors cursor-pointer leading-none shadow-xs"
                            title="Editar Registro Completo (CRUD)"
                          >
                            <Pencil size={11} />
                          </button>
                          <button
                            onClick={async () => {
                              if ((await showConfirm(`¿Eliminar registro #${r.id}?`))) {
                                try {
                                  await fetch(`/api/registrosat1?id=${r.id}`, { method: 'DELETE' });
                                  setRegistros((prev) => prev.filter((item) => item.id !== r.id));
                                  invalidateClientCache();
                                  showToast('Registro eliminado correctamente', 'success');
                                } catch (err) {
                                  console.error('Error al eliminar:', err);
                                  showToast('Error al eliminar el registro', 'error');
                                }
                              }
                            }}
                            className="btn-crud-delete p-1 rounded inline-flex items-center justify-center transition-colors cursor-pointer leading-none shadow-xs"
                            title="Eliminar"
                          >
                            <Trash2 size={11} />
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

        {/* Footer con conteo y paginación clara con salto directo de página */}
        <div className="px-4 py-2 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400 flex-shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span>
              Mostrando{' '}
              <strong className="text-slate-900 dark:text-white font-bold tabular-nums">
                {filteredRegistros.length.toLocaleString()}
              </strong>{' '}
              de{' '}
              <strong className="text-slate-900 dark:text-white font-bold tabular-nums">
                {totalCount.toLocaleString()}
              </strong>{' '}
              registros
            </span>
            {selectedIds.length > 0 && (
              <span className="text-blue-600 dark:text-blue-400 font-semibold">• {selectedIds.length} seleccionados</span>
            )}
            <span className="hidden lg:inline-flex px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold border border-slate-300/70 dark:border-slate-700">
              {periodSummaryLabel}:{' '}
              <strong className="ml-1 text-slate-900 dark:text-white font-bold tabular-nums">
                {effectivePeriodTotal.toLocaleString()}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {loadingMore && (
              <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold mr-1">
                <Loader2 size={12} className="animate-spin" /> Cargando...
              </span>
            )}
            <button
              type="button"
              onClick={() => handleGoToPage(1)}
              disabled={loading || currentPage <= 1}
              aria-label="Primera página"
              title="Primera página"
              className="h-7 w-7 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center disabled:opacity-40 cursor-pointer"
            >
              <ChevronsLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => handleGoToPage(currentPage - 1)}
              disabled={loading || currentPage <= 1}
              aria-label="Página anterior"
              title="Página anterior"
              className="h-7 px-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 font-semibold disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={13} />
              <span className="hidden sm:inline">Anterior</span>
            </button>

            <span className="px-2 font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
              Pág. <strong className="text-slate-900 dark:text-white">{currentPage}</strong> de{' '}
              <strong className="text-slate-900 dark:text-white">{totalPages}</strong>
            </span>

            <button
              type="button"
              onClick={() => handleGoToPage(currentPage + 1)}
              disabled={loading || currentPage >= totalPages}
              aria-label="Página siguiente"
              title="Página siguiente"
              className="h-7 px-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 font-semibold disabled:opacity-40 cursor-pointer"
            >
              <span className="hidden sm:inline">Siguiente</span>
              <ChevronRight size={13} />
            </button>
            <button
              type="button"
              onClick={() => handleGoToPage(totalPages)}
              disabled={loading || currentPage >= totalPages}
              aria-label="Última página"
              title="Última página"
              className="h-7 w-7 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center disabled:opacity-40 cursor-pointer"
            >
              <ChevronsRight size={13} />
            </button>

            {/* Salto directo de página */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = parseInt(pageJumpInput, 10);
                if (!Number.isNaN(parsed)) handleGoToPage(parsed);
              }}
              className="flex items-center gap-1 ml-1 pl-2 border-l border-slate-300 dark:border-slate-700"
            >
              <label htmlFor="tables-page-jump" className="text-[11px] font-medium hidden sm:inline">
                Ir a:
              </label>
              <input
                id="tables-page-jump"
                type="number"
                min={1}
                max={totalPages}
                value={pageJumpInput}
                onChange={(e) => setPageJumpInput(e.target.value)}
                className="w-14 h-7 px-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-center font-mono text-[11px] focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="h-7 px-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-50"
              >
                Ir
              </button>
            </form>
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

      {/* Modal CRUD Editar Registro Completo */}
      <EditRegistroModal
        isOpen={isEditModalOpen}
        record={editRecord}
        onClose={() => setIsEditModalOpen(false)}
        onSaveSuccess={() => {
          invalidateClientCache();
          showToast('Registro actualizado correctamente', 'success');
          fetchRegistros(currentPage, false);
        }}
      />

      {/* Panel Lateral Derecho de Filtros Múltiples */}
      <RightFilterSidebar
        isOpen={isRightFilterOpen}
        onClose={() => setIsRightFilterOpen(false)}
        title="Filtros Laterales — Registros AT1"
        subtitle="Selecciona múltiples opciones por variable (toda la BD) y presiona Consultar"
        fields={REGISTROS_SIDEBAR_FILTER_FIELDS}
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
