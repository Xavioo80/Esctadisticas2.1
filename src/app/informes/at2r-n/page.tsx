'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Printer,
  Search,
  FileSpreadsheet,
  FileText,
  AlertTriangle,
  X,
  Stethoscope,
  Calendar,
  CheckCircle,
  ExternalLink,
  Layers,
  ChevronDown,
  Users,
  Clock,
  Database,
  BarChart2,
  Filter,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import ModalComparacionCruzada from '@/components/ModalComparacionCruzada';

interface ColData {
  1: number;
  2: number;
  3: number;
  4: number;
}

interface MorbGroup {
  rowspan?: number;
  title?: string;
  nuevas?: number;
  subs?: number;
  total?: number;
  is_menores5?: boolean;
  is_total?: boolean;
  skip?: boolean;
  tooltip?: string;
}

interface ReportRow {
  idx: number;
  label: string;
  cols: ColData;
  total: number;
  color?: string;
  hidden?: boolean;
  header?: boolean;
  is_manual?: boolean;
  manual_key?: string | null;
  morbilidad_val?: number | null;
  morbilidad_key?: string | null;
  morb_group?: MorbGroup | null;
}

interface CellDetailDoctor {
  medico: string;
  profesion: string;
  count: number;
  fechas: { fecha: string; count: number }[];
}

interface CellDetailResponse {
  concepto: string;
  columna_nombre: string;
  total_registros: number;
  medicos: CellDetailDoctor[];
}

interface DiscrepancyItem {
  id: number;
  fecha: string;
  fechaOriginal: string;
  prof: string;
  medico: string;
  edad: number;
  tipo: string;
  sexo: string;
  cond: string;
  diag: string;
  razon: string;
}

export default function At2rNPage() {
  const [loading, setLoading] = useState<boolean>(true);
  const [anos, setAnos] = useState<string[]>([]);
  const [meses, setMeses] = useState<string[]>([]);
  const [jornadas, setJornadas] = useState<string[]>([]);
  const [profesiones, setProfesiones] = useState<string[]>([]);
  const [medicos, setMedicos] = useState<string[]>([]);

  // Selected filters
  const [selectedAno, setSelectedAno] = useState<string>('');
  const [selectedMes, setSelectedMes] = useState<string>('');
  const [selectedRango, setSelectedRango] = useState<string>('');
  const [selectedFechaInicio, setSelectedFechaInicio] = useState<string>('');
  const [selectedFechaFin, setSelectedFechaFin] = useState<string>('');
  const [tempFechaInicio, setTempFechaInicio] = useState<string>('');
  const [tempFechaFin, setTempFechaFin] = useState<string>('');
  const [showDatePopover, setShowDatePopover] = useState<boolean>(false);
  const [selectedJornada, setSelectedJornada] = useState<string>('TODAS');
  const [selectedProf, setSelectedProf] = useState<string>('TODAS');
  const [selectedMedico, setSelectedMedico] = useState<string>('TODOS');
  const [selectedSexo, setSelectedSexo] = useState<string>('AMBOS');
  const [filtersReady, setFiltersReady] = useState<boolean>(false);

  useEffect(() => {
    const saved = readSavedFilters<{
      selectedAno?: string;
      selectedMes?: string;
      selectedRango?: string;
      selectedFechaInicio?: string;
      selectedFechaFin?: string;
      selectedJornada?: string;
      selectedProf?: string;
      selectedMedico?: string;
      selectedSexo?: string;
    }>('cis_filters_at2rn');

    if (saved) {
      if (saved.selectedAno) setSelectedAno(saved.selectedAno);
      if (saved.selectedMes !== undefined) setSelectedMes(saved.selectedMes);
      if (saved.selectedRango !== undefined) setSelectedRango(saved.selectedRango);
      if (saved.selectedFechaInicio !== undefined) setSelectedFechaInicio(saved.selectedFechaInicio);
      if (saved.selectedFechaFin !== undefined) setSelectedFechaFin(saved.selectedFechaFin);
      if (saved.selectedJornada) setSelectedJornada(saved.selectedJornada);
      if (saved.selectedProf) setSelectedProf(saved.selectedProf);
      if (saved.selectedMedico) setSelectedMedico(saved.selectedMedico);
      if (saved.selectedSexo) setSelectedSexo(saved.selectedSexo);
    }
    setFiltersReady(true);
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_at2rn', {
      selectedAno,
      selectedMes,
      selectedRango,
      selectedFechaInicio,
      selectedFechaFin,
      selectedJornada,
      selectedProf,
      selectedMedico,
      selectedSexo,
    });
  }, [
    filtersReady,
    selectedAno,
    selectedMes,
    selectedRango,
    selectedFechaInicio,
    selectedFechaFin,
    selectedJornada,
    selectedProf,
    selectedMedico,
    selectedSexo,
  ]);

  // Cross-comparison Modal
  const [showComparacionModal, setShowComparacionModal] = useState<boolean>(false);

  // Morbilidad Audit Modal
  const [showMorbAuditModal, setShowMorbAuditModal] = useState<boolean>(false);
  const [loadingMorbAudit, setLoadingMorbAudit] = useState<boolean>(false);
  const [morbAuditData, setMorbAuditData] = useState<any>(null);
  const [morbAuditConceptTitle, setMorbAuditConceptTitle] = useState<string>('');
  const [auditActiveTab, setAuditActiveTab] = useState<'desglose' | 'discrepancias' | 'pacientes'>('desglose');
  const [pacienteAuditSearch, setPacienteAuditSearch] = useState<string>('');

  // Rows data
  const [rows, setRows] = useState<ReportRow[]>([]);

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const reportWrapperRef = useRef<HTMLDivElement>(null);

  // Crosshair hover state
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);

  // Cell Detail Modal
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [cellDetailData, setCellDetailData] = useState<CellDetailResponse | null>(null);
  const [doctorSearch, setDoctorSearch] = useState<string>('');

  // Audit Modal
  const [auditModalOpen, setAuditModalOpen] = useState<boolean>(false);
  const [auditLoading, setAuditLoading] = useState<boolean>(false);
  const [discrepancies, setDiscrepancies] = useState<DiscrepancyItem[]>([]);

  // Manual inputs temporary state
  const [manualVals, setManualVals] = useState<Record<string, ColData>>({});

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedAno) params.set('ano', selectedAno);
      if (selectedMes) params.set('mes', selectedMes);
      if (selectedRango) params.set('rango', selectedRango);
      if (selectedFechaInicio) params.set('fecha_inicio', selectedFechaInicio);
      if (selectedFechaFin) params.set('fecha_fin', selectedFechaFin);
      if (selectedJornada !== 'TODAS') params.set('jornada', selectedJornada);
      if (selectedProf !== 'TODAS') params.set('prof', selectedProf);
      if (selectedMedico !== 'TODOS') params.set('medico', selectedMedico);
      if (selectedSexo !== 'AMBOS') params.set('sexo', selectedSexo);

      const res = await fetch(`/api/informes/at2r-n?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setAnos(data.anos || []);
        setMeses(data.meses || []);
        setJornadas(data.jornadas || []);
        setProfesiones(data.profesiones || []);
        setMedicos(data.medicos || []);

        if (!selectedAno && data.selectedAno) setSelectedAno(data.selectedAno);
        if (!selectedMes && data.selectedMes && !selectedRango && !selectedFechaInicio) {
          setSelectedMes(data.selectedMes);
        }

        setRows(data.finalData || []);

        // Initialize manual values
        const manuals: Record<string, ColData> = {};
        (data.finalData || []).forEach((r: ReportRow) => {
          if (r.is_manual) {
            manuals[r.manual_key || 'rehidratados'] = { ...r.cols };
          }
        });
        setManualVals(manuals);
      }
    } catch (err) {
      console.error('Error fetching AT2-r N data:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [
    selectedAno,
    selectedMes,
    selectedRango,
    selectedFechaInicio,
    selectedFechaFin,
    selectedJornada,
    selectedProf,
    selectedMedico,
    selectedSexo,
  ]);

  useEffect(() => {
    if (!filtersReady) return;
    fetchData();
  }, [filtersReady, fetchData]);

  // Fullscreen listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && reportWrapperRef.current) {
      reportWrapperRef.current.requestFullscreen().catch(console.error);
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(console.error);
    }
  };

  // Cell click handler
  const handleCellClick = async (rowIdx: number, colIdx: number, label: string) => {
    setCellDetailData(null);
    setDoctorSearch('');
    setDetailModalOpen(true);
    setDetailLoading(true);

    try {
      const params = new URLSearchParams();
      if (selectedAno) params.set('ano', selectedAno);
      if (selectedMes) params.set('mes', selectedMes);
      if (selectedRango) params.set('rango', selectedRango);
      if (selectedFechaInicio) params.set('fecha_inicio', selectedFechaInicio);
      if (selectedFechaFin) params.set('fecha_fin', selectedFechaFin);
      if (selectedJornada !== 'TODAS') params.set('jornada', selectedJornada);
      if (selectedProf !== 'TODAS') params.set('prof', selectedProf);
      if (selectedMedico !== 'TODOS') params.set('medico', selectedMedico);
      if (selectedSexo !== 'AMBOS') params.set('sexo', selectedSexo);
      params.set('row_idx', String(rowIdx));
      params.set('col_idx', String(colIdx));

      const res = await fetch(`/api/informes/at2r-n/cell-details?${params.toString()}`);
      const data = await res.json();
      setCellDetailData(data);
    } catch (e) {
      console.error('Error fetching cell details:', e);
    } finally {
      setDetailLoading(false);
    }
  };

  // Open Morbilidad Audit Modal
  const handleOpenMorbAudit = async (conceptKey: string, conceptLabel: string) => {
    if (!conceptKey) return;
    setMorbAuditConceptTitle(conceptLabel);
    setShowMorbAuditModal(true);
    setLoadingMorbAudit(true);
    setMorbAuditData(null);
    setAuditActiveTab('desglose');
    setPacienteAuditSearch('');

    try {
      const params = new URLSearchParams();
      params.set('concept_key', conceptKey);
      if (selectedAno) params.set('ano', selectedAno);
      if (selectedMes) params.set('mes', selectedMes);
      if (selectedRango) params.set('rango', selectedRango);
      if (selectedFechaInicio) params.set('fecha_inicio', selectedFechaInicio);
      if (selectedFechaFin) params.set('fecha_fin', selectedFechaFin);
      if (selectedJornada !== 'TODAS') params.set('jornada', selectedJornada);
      if (selectedProf !== 'TODAS') params.set('prof', selectedProf);
      if (selectedMedico !== 'TODOS') params.set('medico', selectedMedico);
      if (selectedSexo !== 'AMBOS') params.set('sexo', selectedSexo);

      const res = await fetch(`/api/informes/at2r-n/morbilidad-audit?${params.toString()}`);
      const data = await res.json();
      setMorbAuditData(data);
    } catch (e) {
      console.error('Error al auditar Morbilidad:', e);
    } finally {
      setLoadingMorbAudit(false);
    }
  };

  // Open Audit Discrepancies
  const handleOpenAudit = async () => {
    setAuditModalOpen(true);
    setAuditLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedAno) params.set('ano', selectedAno);
      if (selectedMes) params.set('mes', selectedMes);
      if (selectedRango) params.set('rango', selectedRango);
      if (selectedFechaInicio) params.set('fecha_inicio', selectedFechaInicio);
      if (selectedFechaFin) params.set('fecha_fin', selectedFechaFin);
      if (selectedJornada !== 'TODAS') params.set('jornada', selectedJornada);
      if (selectedProf !== 'TODAS') params.set('prof', selectedProf);
      if (selectedMedico !== 'TODOS') params.set('medico', selectedMedico);
      if (selectedSexo !== 'AMBOS') params.set('sexo', selectedSexo);

      const res = await fetch(`/api/informes/at2r-n/audit?${params.toString()}`);
      const data = await res.json();
      setDiscrepancies(data.discrepancias || []);
    } catch (e) {
      console.error('Error fetching audit:', e);
    } finally {
      setAuditLoading(false);
    }
  };

  // Handle Manual Input change & save
  const handleManualChange = async (manualKey: string, col: 1 | 2 | 3 | 4, valStr: string) => {
    const val = parseInt(valStr, 10) || 0;
    const current = manualVals[manualKey] || { 1: 0, 2: 0, 3: 0, 4: 0 };
    const updated = { ...current, [col]: val };
    setManualVals(prev => ({ ...prev, [manualKey]: updated }));

    setRows(prevRows =>
      prevRows.map(r => {
        if (r.manual_key === manualKey) {
          const total = (updated[1] || 0) + (updated[2] || 0) + (updated[3] || 0) + (updated[4] || 0);
          return { ...r, cols: updated, total };
        }
        return r;
      })
    );

    try {
      await fetch('/api/informes/at2r-n', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ano: selectedAno,
          mes: selectedMes,
          jornada: selectedJornada,
          prof: selectedProf,
          medico: selectedMedico,
          sexo: selectedSexo,
          manual_key: manualKey,
          col1: updated[1],
          col2: updated[2],
          col3: updated[3],
          col4: updated[4],
        }),
      });
      fetchData(true);
    } catch (e) {
      console.error('Error saving manual data:', e);
    }
  };

  // Quick Date Helpers
  const handleQuickDate = (type: 'hoy' | 'ayer' | 'mes') => {
    const today = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const toYmd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (type === 'hoy') {
      const f = toYmd(today);
      setTempFechaInicio(f);
      setTempFechaFin(f);
    } else if (type === 'ayer') {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      const f = toYmd(yesterday);
      setTempFechaInicio(f);
      setTempFechaFin(f);
    } else if (type === 'mes') {
      const first = new Date(today.getFullYear(), today.getMonth(), 1);
      const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      setTempFechaInicio(toYmd(first));
      setTempFechaFin(toYmd(last));
    }
  };

  const applyDates = () => {
    setSelectedFechaInicio(tempFechaInicio);
    setSelectedFechaFin(tempFechaFin);
    if (tempFechaInicio || tempFechaFin) {
      setSelectedMes('');
      setSelectedRango('');
    }
    setShowDatePopover(false);
  };

  const clearDates = () => {
    setTempFechaInicio('');
    setTempFechaFin('');
    setSelectedFechaInicio('');
    setSelectedFechaFin('');
    setShowDatePopover(false);
  };

  // Export to Excel
  const handleExportExcel = () => {
    const dataForSheet: any[] = [];
    dataForSheet.push([
      'INFORME MENSUAL AT2-r N',
      `AÑO: ${selectedAno}`,
      `MES: ${selectedMes || selectedRango || (selectedFechaInicio ? `${selectedFechaInicio} - ${selectedFechaFin}` : 'TODOS')}`,
      `JORNADA: ${selectedJornada}`,
      `PROFESIÓN: ${selectedProf}`,
    ]);
    dataForSheet.push([]);
    dataForSheet.push([
      'N°',
      'CONCEPTO',
      'ENFERMERA AUXILIAR',
      'PROF. / NUTRI. / PSICO.',
      'MÉDICO GENERAL',
      'MÉDICO ESPECIALISTA',
      'TOTAL',
      'MORBILIDAD',
    ]);

    rows.forEach((r, idx) => {
      if (r.hidden) return;
      if (r.header) {
        dataForSheet.push(['', `--- ${r.label} ---`, '', '', '', '', '', '']);
      } else {
        dataForSheet.push([
          idx + 1,
          r.label,
          r.cols[1] || 0,
          r.cols[2] || 0,
          r.cols[3] || 0,
          r.cols[4] || 0,
          r.total || 0,
          r.morbilidad_val ?? '',
        ]);
      }
    });

    const ws = XLSX.utils.aoa_to_sheet(dataForSheet);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'AT2-r N');
    XLSX.writeFile(wb, `Informe_AT2r_N_${selectedAno}_${selectedMes || 'Periodo'}.xlsx`);
  };

  // Filtered doctors inside detail modal
  const filteredDoctors = (cellDetailData?.medicos || []).filter(
    m =>
      m.medico.toLowerCase().includes(doctorSearch.toLowerCase()) ||
      m.profesion.toLowerCase().includes(doctorSearch.toLowerCase())
  );

  // Filtered patients in morbilidad audit modal
  const filteredAuditPatients = (morbAuditData?.pacientes || []).filter((p: any) => {
    if (!pacienteAuditSearch.trim()) return true;
    const q = pacienteAuditSearch.toLowerCase();
    return (
      (p.nombre_paciente || '').toLowerCase().includes(q) ||
      (p.no_documento || '').toLowerCase().includes(q) ||
      (p.expediente || '').toLowerCase().includes(q) ||
      (p.medico || '').toLowerCase().includes(q) ||
      (p.diagnostico || '').toLowerCase().includes(q) ||
      (p.rango_edad || '').toLowerCase().includes(q)
    );
  });

  return (
    <div
      ref={reportWrapperRef}
      style={{ maxWidth: 'var(--table-container-max-w, 100%)' }}
      className={`w-full mx-auto transition-[max-width] duration-200 flex flex-col h-full flex-1 min-h-0 overflow-hidden bg-[var(--bg-surface)] rounded-xl font-sans text-slate-800 dark:text-slate-200 border border-[var(--border-color)] shadow-lg ${
        isFullscreen ? 'p-2 bg-slate-100 dark:bg-slate-900' : ''
      }`}
    >
      {/* ── Top Header / Toolbar ──────────────────────────────────── */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-8 h-8 rounded-[4px] bg-blue-600 text-white shadow-xs">
            <Stethoscope className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-black text-slate-900 dark:text-slate-100 leading-none">
              Informe AT2-r N
            </h1>
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-[3px] bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold uppercase tracking-wider border border-blue-200 dark:border-blue-800">
              Normativo
            </span>
          </div>
        </div>

        {/* ── Filters Bar ─────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Año */}
          <select
            value={selectedAno}
            onChange={e => setSelectedAno(e.target.value)}
            className="h-7 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-blue-500"
          >
            {anos.map(a => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          {/* Rango / Período */}
          <select
            value={selectedRango}
            onChange={e => {
              setSelectedRango(e.target.value);
              if (e.target.value) {
                setSelectedMes('');
                setSelectedFechaInicio('');
                setSelectedFechaFin('');
              }
            }}
            className="h-7 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-blue-500"
          >
            <option value="">RANGO / PERÍODO</option>
            <option value="ANUAL">🌟 TODO EL AÑO</option>
            <option value="S1">⚡ I SEMESTRE</option>
            <option value="S2">⚡ II SEMESTRE</option>
            <option value="T1">🔹 I TRIMESTRE</option>
            <option value="T2">🔹 II TRIMESTRE</option>
            <option value="T3">🔹 III TRIMESTRE</option>
            <option value="T4">🔹 IV TRIMESTRE</option>
          </select>

          {/* Mes */}
          <select
            value={selectedMes}
            onChange={e => {
              setSelectedMes(e.target.value);
              if (e.target.value) {
                setSelectedRango('');
                setSelectedFechaInicio('');
                setSelectedFechaFin('');
              }
            }}
            className="h-7 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-blue-500"
          >
            <option value="">MES</option>
            {meses.map(m => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          {/* Botón Fechas Dropdown Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setTempFechaInicio(selectedFechaInicio);
                setTempFechaFin(selectedFechaFin);
                setShowDatePopover(!showDatePopover);
              }}
              className={`h-7 px-2 flex items-center gap-1.5 text-xs font-semibold rounded-[3px] border transition shadow-xs ${
                selectedFechaInicio || selectedFechaFin
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-sky-400" />
              <span>
                {selectedFechaInicio && selectedFechaFin
                  ? `${selectedFechaInicio} / ${selectedFechaFin}`
                  : selectedFechaInicio
                  ? `≥ ${selectedFechaInicio}`
                  : selectedFechaFin
                  ? `≤ ${selectedFechaFin}`
                  : 'FECHAS'}
              </span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {/* Date Popover */}
            {showDatePopover && (
              <div className="absolute right-0 top-full mt-1 z-50 w-72 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-[4px] shadow-2xl p-3 animate-dropdown">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-slate-800 text-xs font-bold">
                  <span className="flex items-center gap-1 text-slate-800 dark:text-slate-200">
                    <Calendar className="w-3.5 h-3.5 text-blue-500" /> Selección por Fechas
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowDatePopover(false)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                      Fecha Inicial:
                    </label>
                    <input
                      type="date"
                      value={tempFechaInicio}
                      onChange={e => setTempFechaInicio(e.target.value)}
                      className="w-full h-7 px-2 text-xs rounded-[3px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                      Fecha Final:
                    </label>
                    <input
                      type="date"
                      value={tempFechaFin}
                      onChange={e => setTempFechaFin(e.target.value)}
                      className="w-full h-7 px-2 text-xs rounded-[3px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div className="flex items-center gap-1 pt-1">
                    <button
                      type="button"
                      onClick={() => handleQuickDate('hoy')}
                      className="flex-1 py-1 text-[10px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[3px]"
                    >
                      Hoy
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDate('ayer')}
                      className="flex-1 py-1 text-[10px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[3px]"
                    >
                      Ayer
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDate('mes')}
                      className="flex-1 py-1 text-[10px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[3px]"
                    >
                      Mes Actual
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={clearDates}
                    className="px-2 py-1 text-xs font-semibold text-slate-500 hover:text-rose-600"
                  >
                    Limpiar
                  </button>
                  <button
                    type="button"
                    onClick={applyDates}
                    className="px-3 py-1 text-xs font-bold rounded-[3px] bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Aplicar
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-700 mx-0.5" />

          {/* Profesión */}
          <select
            value={selectedProf}
            onChange={e => setSelectedProf(e.target.value)}
            className="h-7 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-blue-500 max-w-[155px]"
          >
            <option value="TODAS">PROFESIÓN</option>
            <option value="SOLO_AT2RN">🩺 CLÍNICOS AT2-R (GEN, LIC, AUX, ESP)</option>
            {profesiones.map(p => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {/* Jornada */}
          <select
            value={selectedJornada}
            onChange={e => setSelectedJornada(e.target.value)}
            className="h-7 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-blue-500"
          >
            <option value="TODAS">JORNADA</option>
            {jornadas.map(j => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>

          {/* Botón Comparar Cruzado */}
          <button
            type="button"
            onClick={() => setShowComparacionModal(true)}
            className="h-7 px-2.5 flex items-center gap-1.5 rounded-[3px] bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-bold transition shadow-xs"
            title="Auditoría y Comparación Cruzada (AT2-R, Morbilidad, TRANS-2 y AT1)"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Comparar</span>
          </button>

          {/* Actualizar */}
          <button
            type="button"
            onClick={() => fetchData()}
            disabled={loading}
            className="h-7 w-7 rounded-[3px] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center transition shadow-xs"
            title="Actualizar datos"
          >
            <RotateCcw className={`w-3.5 h-3.5 text-blue-500 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* Pantalla completa */}
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            className="h-7 w-7 rounded-[3px] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center transition shadow-xs"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Imprimir */}
          <button
            type="button"
            onClick={() => window.print()}
            title="Imprimir Informe"
            className="h-7 w-7 rounded-[3px] bg-slate-800 text-white hover:bg-black flex items-center justify-center transition shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          {/* PDF (Tabla sin formato hasta Total) */}
          <button
            type="button"
            onClick={() => window.print()}
            title="Descargar PDF (Tabla sin formato hasta Total)"
            className="h-7 px-2 rounded-[3px] bg-rose-600 text-white hover:bg-rose-700 flex items-center justify-center gap-1 transition shadow-xs text-[10.5px] font-bold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>

          {/* Discrepancias / Auditoría general */}
          <button
            type="button"
            onClick={handleOpenAudit}
            title="Auditar Discrepancias (Registros no clasificados)"
            className="h-7 w-7 rounded-[3px] bg-amber-500 text-white hover:bg-amber-600 flex items-center justify-center transition shadow-xs"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
          </button>

          {/* Excel */}
          <button
            type="button"
            onClick={handleExportExcel}
            title="Exportar a Excel"
            className="h-7 w-7 rounded-[3px] bg-emerald-600 text-white hover:bg-emerald-700 flex items-center justify-center transition shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {loading && (
        <div className="fixed inset-0 z-[95] bg-slate-950/40 backdrop-blur-xs flex items-center justify-center pointer-events-none">
          <div className="flex items-center gap-3 px-5 py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-[4px] shadow-2xl text-slate-800 dark:text-slate-100 text-xs font-bold">
            <RotateCcw className="w-4 h-4 text-blue-500 animate-spin" />
            Calculando matriz normativa y cotejo de Morbilidad...
          </div>
        </div>
      )}

      {/* ── Table Container (Pantalla) ─────────────────────────────── */}
      <div className="no-print print:hidden flex-1 overflow-auto bg-white dark:bg-slate-900 relative isolate z-10 table-responsive-container">

        <table className="w-full border-collapse select-none table-crosshair table-custom-font">
          {/* Header */}
          <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700 shadow-xs">
            <tr>
              <th
                rowSpan={2}
                className="sticky left-0 z-25 bg-slate-100 dark:bg-slate-800 border-r border-slate-300 dark:border-slate-700 px-2 py-1.5 text-center font-bold text-[10px] w-9"
              >
                N°
              </th>
              <th
                rowSpan={2}
                className="sticky left-9 z-25 bg-slate-100 dark:bg-slate-800 border-r border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-left font-bold text-[11px] uppercase tracking-wider w-[230px] max-w-[250px]"
              >
                CONCEPTO
              </th>
              <th
                colSpan={2}
                className="border-r border-slate-300 dark:border-slate-700 py-1 px-2 text-center font-bold text-[10px] uppercase text-blue-600 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/40"
              >
                ENFERMERA
              </th>
              <th
                colSpan={2}
                className="border-r border-slate-300 dark:border-slate-700 py-1 px-2 text-center font-bold text-[10px] uppercase text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-950/40"
              >
                MÉDICO
              </th>
              <th
                rowSpan={2}
                className="py-1 px-1.5 text-center font-bold text-[10px] uppercase text-slate-900 dark:text-slate-100 bg-slate-200/80 dark:bg-slate-700/80 w-[68px]"
              >
                TOTAL
              </th>
              <th
                rowSpan={2}
                className="py-1 px-1.5 text-center font-extrabold text-[10px] uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/40 border-l-2 border-slate-300 dark:border-slate-700 w-[115px] min-w-[105px]"
                title="Resumen por Rangos de Edad / Auditoría Morbilidad"
              >
                MORBILIDAD / RANGO
              </th>
            </tr>
            <tr className="border-t border-slate-300 dark:border-slate-700 text-[9px] uppercase font-semibold">
              <th className="border-r border-slate-300 dark:border-slate-700 py-1 px-1 text-center w-[82px]">
                AUXILIARES
              </th>
              <th
                className="border-r border-slate-300 dark:border-slate-700 py-1 px-1 text-center w-[95px]"
                title="PROFESIONAL / NUTRICIÓN / PSICOLOGÍA"
              >
                NUTRI. / PSICO.
              </th>
              <th className="border-r border-slate-300 dark:border-slate-700 py-1 px-1 text-center w-[82px]">
                GENERAL
              </th>
              <th className="border-r border-slate-300 dark:border-slate-700 py-1 px-1 text-center w-[85px]">
                ESPECIALISTA
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map((row, rIdx) => {
              if (row.hidden) return null;

              if (row.header) {
                return (
                  <tr key={rIdx} className="bg-slate-900 text-white font-black">
                    <td
                      colSpan={8}
                      className="py-1.5 px-3 text-center tracking-widest text-[11px] uppercase bg-slate-900 text-slate-100"
                    >
                      {row.label}
                    </td>
                  </tr>
                );
              }

              const labelLower = (row.label || '').toLowerCase().trim();
              const isTotal = labelLower.startsWith('total');
              const isMenores5 = labelLower.includes('menores de 5') || labelLower.includes('menores 5');
              const isEmbarazo = labelLower.includes('embaraz') || labelLower.includes('prenatal');
              const isPuerperio = labelLower.includes('puerperio') || labelLower.includes('puérpera') || labelLower.includes('puerpera');
              const isNino = labelLower.includes('niño') || labelLower.includes('niña') || labelLower.includes('nino') || labelLower.includes('nina');

              let rowClass = '';
              if (isTotal) rowClass = 'row-total-highlight';
              else if (isMenores5) rowClass = 'row-menores5';
              else if (isEmbarazo) rowClass = 'row-embarazo';
              else if (isPuerperio) rowClass = 'row-puerperio';
              else if (isNino) rowClass = 'row-nino';

              const morbVal = row.morbilidad_val;
              const morbGroup = row.morb_group;

              return (
                <tr key={rIdx} className={`${rowClass} transition-colors group`}>
                  {/* N° Column */}
                  <td className="sticky left-0 z-20 sticky-col-num bg-white dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 py-1 px-1.5 text-center font-bold text-[10px] text-slate-400 group-hover:bg-blue-50 dark:group-hover:bg-[#172554]">
                    {rIdx + 1}
                  </td>

                  {/* Concepto Column (Sticky left, wraps long text into 2+ lines) */}
                  <td
                    className="sticky left-9 z-20 sticky-col-first cell-wrap bg-white dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 px-2.5 py-1 text-left font-medium text-slate-800 dark:text-slate-100 text-[11px] w-[230px] max-w-[250px] leading-tight group-hover:bg-blue-50 dark:group-hover:bg-[#172554]"
                    title={row.label}
                  >
                    {row.label}
                  </td>

                  {/* Columns 1..4 */}
                  {([1, 2, 3, 4] as const).map(colNum => {
                    if (row.is_manual) {
                      const mKey = row.manual_key || 'rehidratados';
                      const currentVal = manualVals[mKey]?.[colNum] ?? row.cols[colNum] ?? 0;
                      return (
                        <td
                          key={colNum}
                          className="border-r border-slate-200 dark:border-slate-800 p-0.5 text-center"
                        >
                          <input
                            type="number"
                            min="0"
                            value={currentVal || ''}
                            placeholder="0"
                            onChange={e => handleManualChange(mKey, colNum, e.target.value)}
                            className="w-14 h-6 text-center rounded-[3px] border border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/30 text-[11px] font-bold focus:outline-none focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                      );
                    }

                    return (
                      <td
                        key={colNum}
                        onClick={() => handleCellClick(row.idx, colNum, row.label)}
                        className={`border-r border-slate-200 dark:border-slate-800 px-1.5 py-1 text-center cursor-pointer transition-colors ${
                          isTotal ? 'font-bold' : ''
                        }`}
                        title="Haz clic para ver desglose por médico y fecha"
                      >
                        {row.cols[colNum] || 0}
                      </td>
                    );
                  })}

                  {/* Total Column */}
                  <td className="px-2 py-1 text-center font-extrabold text-slate-900 dark:text-slate-100 col-total">
                    {row.total || 0}
                  </td>

                  {/* Column 8: Morbilidad / Rango */}
                  {morbGroup ? (
                    !morbGroup.skip ? (
                      morbGroup.is_menores5 ? (
                        <td
                          rowSpan={morbGroup.rowspan}
                          className="border-l-2 border-slate-300 dark:border-slate-700 p-1.5 align-middle text-center bg-emerald-50/40 dark:bg-emerald-950/20"
                          title={morbGroup.tooltip || ''}
                        >
                          <div className="morb-summary-box shadow-xs">
                            <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                              <Users className="w-3 h-3" />
                              <span>{morbGroup.title}</span>
                            </div>
                            <div className="flex justify-between items-center text-[10px] px-1 text-slate-500 dark:text-slate-400">
                              <span>Nuevas:</span>
                              <strong className="text-emerald-600 dark:text-emerald-400">
                                {morbGroup.nuevas ?? 0}
                              </strong>
                            </div>
                            <div className="flex justify-between items-center text-[10px] px-1 text-slate-500 dark:text-slate-400">
                              <span>Subsig:</span>
                              <strong className="text-sky-500">{morbGroup.subs ?? 0}</strong>
                            </div>
                            <div className="flex justify-between items-center pt-1 mt-1 border-t border-emerald-300/40 px-1 text-xs font-black">
                              <span className="text-slate-700 dark:text-slate-200">TOTAL:</span>
                              <span className="text-emerald-600 dark:text-emerald-400 text-sm">
                                {morbGroup.total ?? 0}
                              </span>
                            </div>
                          </div>
                        </td>
                      ) : morbGroup.is_total ? (
                        <td
                          rowSpan={morbGroup.rowspan}
                          className="border-l-2 border-slate-300 dark:border-slate-700 p-1 align-middle text-center bg-emerald-50/60 dark:bg-emerald-950/30"
                        >
                          <div className="morb-summary-box-compact border-emerald-400/40">
                            <div className="flex justify-between items-center px-1 text-xs font-black text-emerald-600 dark:text-emerald-400">
                              <span>TOTAL:</span>
                              <span className="text-sm">{morbGroup.total ?? 0}</span>
                            </div>
                            <div className="flex justify-between items-center px-1 text-[10px] text-slate-400 mt-0.5">
                              <span>
                                N: <strong className="text-emerald-500">{morbGroup.nuevas ?? 0}</strong>
                              </span>
                              <span>
                                S: <strong className="text-sky-500">{morbGroup.subs ?? 0}</strong>
                              </span>
                            </div>
                          </div>
                        </td>
                      ) : (
                        <td
                          rowSpan={morbGroup.rowspan}
                          className="border-l-2 border-slate-300 dark:border-slate-700 p-1 align-middle text-center"
                          title={morbGroup.tooltip || ''}
                        >
                          <div className="morb-summary-box-compact">
                            <div className="flex justify-between items-center px-1 text-[10px] font-bold">
                              <span className="text-slate-500 dark:text-slate-400">{morbGroup.title}</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-xs">
                                {morbGroup.total ?? 0}
                              </span>
                            </div>
                            <div className="flex justify-between items-center px-1 text-[9px] text-slate-400 mt-0.5">
                              <span>
                                N: <strong className="text-emerald-500">{morbGroup.nuevas ?? 0}</strong>
                              </span>
                              <span>
                                S: <strong className="text-sky-500">{morbGroup.subs ?? 0}</strong>
                              </span>
                            </div>
                          </div>
                        </td>
                      )
                    ) : null
                  ) : morbVal !== null && morbVal !== undefined ? (
                    <td className="border-l-2 border-slate-300 dark:border-slate-700 p-1 text-center align-middle">
                      {(() => {
                        const isMatch = morbVal === row.total;
                        return (
                          <button
                            type="button"
                            onClick={() => handleOpenMorbAudit(row.morbilidad_key || '', row.label)}
                            className={`morbilidad-badge ${
                              isMatch ? 'morbilidad-match' : 'morbilidad-mismatch'
                            } morbilidad-clickable cursor-pointer shadow-2xs`}
                            title="Click para ver auditoría detallada vs Morbilidad"
                          >
                            <span>{morbVal}</span>
                            {isMatch ? (
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                            )}
                          </button>
                        );
                      })()}
                    </td>
                  ) : (
                    <td className="border-l-2 border-slate-300 dark:border-slate-700"></td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Tabla PDF / Impresión (Sin formato, solo hasta TOTAL) ──── */}
      <div className="hidden print:block bg-white text-black p-1">
        <div className="mb-2 border-b border-black pb-1">
          <h2 className="text-[12px] font-bold uppercase text-black">
            INFORME AT2R-N • {selectedMes || selectedRango || 'PERIODO'} {selectedAno}
          </h2>
          <p className="text-[9px] text-black">
            Jornada: {selectedJornada} • Profesión: {selectedProf} • Médico: {selectedMedico} • Sexo: {selectedSexo}
          </p>
        </div>

        <table className="w-full border-collapse text-[9.5px] text-black bg-white">
          <thead>
            <tr>
              <th rowSpan={2} className="border border-black px-1 py-1 text-center font-bold w-8">N°</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1 text-left font-bold uppercase">CONCEPTO</th>
              <th colSpan={2} className="border border-black px-1 py-0.5 text-center font-bold uppercase">ENFERMERA</th>
              <th colSpan={2} className="border border-black px-1 py-0.5 text-center font-bold uppercase">MÉDICO</th>
              <th rowSpan={2} className="border border-black px-1.5 py-1 text-center font-bold uppercase w-14">TOTAL</th>
            </tr>
            <tr>
              <th className="border border-black px-1 py-0.5 text-center font-semibold uppercase w-16">AUXILIARES</th>
              <th className="border border-black px-1 py-0.5 text-center font-semibold uppercase w-20">NUTRI. / PSICO.</th>
              <th className="border border-black px-1 py-0.5 text-center font-semibold uppercase w-16">GENERAL</th>
              <th className="border border-black px-1 py-0.5 text-center font-semibold uppercase w-20">ESPECIALISTA</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => {
              if (row.hidden) return null;

              if (row.header) {
                return (
                  <tr key={`print-${rIdx}`}>
                    <td colSpan={7} className="border border-black px-2 py-1 text-center font-bold uppercase">
                      {row.label}
                    </td>
                  </tr>
                );
              }

              const isTotal = (row.label || '').toLowerCase().trim().startsWith('total');
              const mKey = row.manual_key || 'rehidratados';
              const c1 = row.is_manual ? (manualVals[mKey]?.[1] ?? row.cols[1] ?? 0) : (row.cols[1] || 0);
              const c2 = row.is_manual ? (manualVals[mKey]?.[2] ?? row.cols[2] ?? 0) : (row.cols[2] || 0);
              const c3 = row.is_manual ? (manualVals[mKey]?.[3] ?? row.cols[3] ?? 0) : (row.cols[3] || 0);
              const c4 = row.is_manual ? (manualVals[mKey]?.[4] ?? row.cols[4] ?? 0) : (row.cols[4] || 0);
              const rowTot = row.is_manual ? (Number(c1) + Number(c2) + Number(c3) + Number(c4)) : (row.total || 0);

              return (
                <tr key={`print-${rIdx}`}>
                  <td className="border border-black px-1 py-0.5 text-center">{rIdx + 1}</td>
                  <td className={`border border-black px-1.5 py-0.5 text-left ${isTotal ? 'font-bold' : ''}`}>
                    {row.label}
                  </td>
                  <td className={`border border-black px-1 py-0.5 text-center ${isTotal ? 'font-bold' : ''}`}>{c1}</td>
                  <td className={`border border-black px-1 py-0.5 text-center ${isTotal ? 'font-bold' : ''}`}>{c2}</td>
                  <td className={`border border-black px-1 py-0.5 text-center ${isTotal ? 'font-bold' : ''}`}>{c3}</td>
                  <td className={`border border-black px-1 py-0.5 text-center ${isTotal ? 'font-bold' : ''}`}>{c4}</td>
                  <td className="border border-black px-1.5 py-0.5 text-center font-bold">{rowTot}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Cell Detail Modal (Doctor & Date Breakdown) ───────────── */}
      {detailModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[3px] border border-slate-300 dark:border-slate-700 shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-2.5">
                <Stethoscope className="w-4 h-4 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    {cellDetailData?.concepto || 'Desglose de Casilla'}
                  </h3>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    {cellDetailData?.columna_nombre || 'Cargando columna...'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-[3px] bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 text-xs font-bold">
                  {cellDetailData?.total_registros ?? 0} registros
                </span>
                <button
                  type="button"
                  onClick={() => setDetailModalOpen(false)}
                  className="p-1 rounded-[3px] text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Search Box */}
            <div className="p-3 bg-slate-100 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={doctorSearch}
                  onChange={e => setDoctorSearch(e.target.value)}
                  placeholder="Filtrar por médico o profesión..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-[3px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-auto p-4 space-y-3 bg-slate-50 dark:bg-slate-950">
              {detailLoading ? (
                <div className="py-12 flex flex-col items-center justify-center text-slate-400 text-xs">
                  <RotateCcw className="w-6 h-6 text-blue-500 animate-spin mb-2" />
                  Consultando registros y desglosando por médico y fecha...
                </div>
              ) : filteredDoctors.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  No se encontraron atenciones registradas para esta casilla con los filtros actuales.
                </div>
              ) : (
                filteredDoctors.map((doc, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-[3px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-[3px] bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                            {doc.medico}
                          </h4>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">
                            {doc.profesion}
                          </span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-[3px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold">
                        {doc.count} {doc.count === 1 ? 'atención' : 'atenciones'}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        Desglose de Fechas ({doc.fechas.length}):
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {doc.fechas.map((f, fIdx) => (
                          <span
                            key={fIdx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800 text-[10px] font-medium"
                          >
                            <Calendar className="w-2.5 h-2.5 text-indigo-500" />
                            {f.fecha}: <strong className="font-bold">{f.count}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setDetailModalOpen(false)}
                className="px-4 py-1.5 rounded-[3px] bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Morbilidad Audit Modal ───────────────────────────────── */}
      {showMorbAuditModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="bg-white dark:bg-slate-900 rounded-[4px] border border-slate-300 dark:border-slate-700 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-modal-enter">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-2.5">
                <BarChart2 className="w-4 h-4 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    Auditoría: {morbAuditConceptTitle || 'AT2-r N vs Morbilidad'}
                  </h3>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    Conciliación cruzada de 4 fuentes: Registros Globales (AT1), AT2-r N, Morbilidad y TRANS-2
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {morbAuditData && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-[3px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold">
                      RG: {morbAuditData.rg_total ?? 0}
                    </span>
                    <span className="px-2 py-0.5 rounded-[3px] bg-blue-500/20 text-blue-300 border border-blue-500/40 text-[11px] font-bold">
                      AT2: {morbAuditData.at2_total ?? 0}
                    </span>
                    <span className="px-2 py-0.5 rounded-[3px] bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[11px] font-bold">
                      Morb: {morbAuditData.morb_total ?? 0}
                    </span>
                    {morbAuditData.has_trans2 ? (
                      <span className="px-2 py-0.5 rounded-[3px] bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[11px] font-bold">
                        TRANS-2: {morbAuditData.trans2_total ?? 0}
                      </span>
                    ) : null}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowMorbAuditModal(false)}
                  className="p-1 rounded-[3px] text-slate-400 hover:text-white hover:bg-slate-800 transition ml-2"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Banner Status */}
            {morbAuditData && (
              <div
                className={`px-4 py-2 border-b text-xs flex items-center gap-2 ${
                  morbAuditData.cuadra &&
                  morbAuditData.rg_total === morbAuditData.at2_total &&
                  (!morbAuditData.has_trans2 || morbAuditData.trans2_total === morbAuditData.at2_total)
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                }`}
              >
                {morbAuditData.cuadra && morbAuditData.rg_total === morbAuditData.at2_total ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>
                      <strong>Cuadre Exacto (100%):</strong> Los informes (Registros Globales:{' '}
                      {morbAuditData.rg_total}, AT2-r N: {morbAuditData.at2_total}, Morbilidad:{' '}
                      {morbAuditData.morb_total}) coinciden exactamente.
                    </span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>
                      <strong>Discrepancia detectada:</strong> AT2-r N tiene{' '}
                      <strong>{morbAuditData.at2_total}</strong> pacientes, Morbilidad tiene{' '}
                      <strong>{morbAuditData.morb_total}</strong> diagnósticos y Registros Globales tiene{' '}
                      <strong>{morbAuditData.rg_total}</strong>. Diferencia neta:{' '}
                      <strong>{Math.abs(morbAuditData.diferencia ?? 0)}</strong>.
                    </span>
                  </>
                )}
              </div>
            )}

            {/* Tabs */}
            <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs font-bold">
              <button
                type="button"
                onClick={() => setAuditActiveTab('desglose')}
                className={`px-3 py-1.5 rounded-[3px] transition ${
                  auditActiveTab === 'desglose'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Desglose por Edad
              </button>
              <button
                type="button"
                onClick={() => setAuditActiveTab('discrepancias')}
                className={`px-3 py-1.5 rounded-[3px] transition ${
                  auditActiveTab === 'discrepancias'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Discrepancias &amp; Hallazgos (
                {(morbAuditData?.faltantes_morb?.length || 0) +
                  (morbAuditData?.duplicados?.length || 0) +
                  (morbAuditData?.huerfanos?.length || 0)}
                )
              </button>
              <button
                type="button"
                onClick={() => setAuditActiveTab('pacientes')}
                className={`px-3 py-1.5 rounded-[3px] transition ${
                  auditActiveTab === 'pacientes'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Pacientes Detallados ({morbAuditData?.pacientes?.length || 0})
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-auto p-4 bg-slate-50 dark:bg-slate-950 text-xs">
              {loadingMorbAudit ? (
                <div className="py-16 flex flex-col items-center justify-center text-slate-400">
                  <RotateCcw className="w-7 h-7 text-emerald-500 animate-spin mb-3" />
                  <p className="font-semibold">
                    Comparando registros de AT2-r N con Registros Globales y Morbilidad...
                  </p>
                </div>
              ) : !morbAuditData ? (
                <div className="py-12 text-center text-slate-400">No se encontraron datos de auditoría.</div>
              ) : (
                <>
                  {/* TAB 1: DESGLOSE POR EDAD */}
                  {auditActiveTab === 'desglose' && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[3px] overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300">
                          <tr>
                            <th className="px-3 py-2">Rango de Edad</th>
                            <th className="px-3 py-2 text-center text-emerald-600">Reg. Globales</th>
                            <th className="px-3 py-2 text-center text-blue-600">AT2-r N</th>
                            <th className="px-3 py-2 text-center text-purple-600">Morbilidad</th>
                            <th className="px-3 py-2 text-center text-amber-600">TRANS-2 (N)</th>
                            <th className="px-3 py-2 text-center">Diferencia</th>
                            <th className="px-3 py-2">Estado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {(morbAuditData.desglose_edad || []).map((row: any, idx: number) => (
                            <tr
                              key={idx}
                              className={
                                row.cuadra
                                  ? 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                                  : 'bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-100/40'
                              }
                            >
                              <td className="px-3 py-1.5 font-bold text-slate-800 dark:text-slate-200">
                                {row.rango}
                              </td>
                              <td className="px-3 py-1.5 text-center font-bold text-emerald-600">
                                {row.rg_total}
                              </td>
                              <td className="px-3 py-1.5 text-center font-bold text-blue-600">
                                {row.at2_total}
                              </td>
                              <td className="px-3 py-1.5 text-center font-bold text-purple-600">
                                {row.morb_total}
                              </td>
                              <td className="px-3 py-1.5 text-center font-bold text-amber-600">
                                {row.trans2_total ?? 'N/A'}
                              </td>
                              <td className="px-3 py-1.5 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-[3px] font-bold text-[10px] ${
                                    row.cuadra
                                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700'
                                      : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700'
                                  }`}
                                >
                                  {row.diferencia > 0 ? `+${row.diferencia}` : row.diferencia}
                                </span>
                              </td>
                              <td className="px-3 py-1.5 text-[11px]">
                                {row.cuadra ? (
                                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                                    <CheckCircle className="w-3.5 h-3.5" /> Coincide
                                  </span>
                                ) : (
                                  <span className="text-amber-600 font-bold flex items-center gap-1">
                                    <AlertTriangle className="w-3.5 h-3.5" /> {row.motivo_rango}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* TAB 2: DISCREPANCIAS */}
                  {auditActiveTab === 'discrepancias' && (
                    <div className="space-y-4">
                      {/* Duplicados */}
                      {morbAuditData.duplicados && morbAuditData.duplicados.length > 0 && (
                        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[3px]">
                          <h4 className="font-bold text-amber-600 mb-2 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4" /> Pacientes con múltiples líneas de diagnóstico
                            ({morbAuditData.duplicados.length})
                          </h4>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase font-bold text-slate-600">
                                <tr>
                                  <th className="px-2 py-1">Fecha</th>
                                  <th className="px-2 py-1">Paciente / Exp</th>
                                  <th className="px-2 py-1">Médico</th>
                                  <th className="px-2 py-1">Diagnósticos asociados</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {morbAuditData.duplicados.map((dup: any, dIdx: number) => (
                                  <tr key={dIdx}>
                                    <td className="px-2 py-1">{dup.fecha}</td>
                                    <td className="px-2 py-1 font-bold">
                                      {dup.nombre_paciente} ({dup.expediente})
                                    </td>
                                    <td className="px-2 py-1">{dup.medico}</td>
                                    <td className="px-2 py-1 text-slate-500">{dup.diagnosticos}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Faltantes en Morbilidad */}
                      {morbAuditData.faltantes_morb && morbAuditData.faltantes_morb.length > 0 && (
                        <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[3px]">
                          <h4 className="font-bold text-rose-600 mb-2 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4" /> Registros presentes en AT2 pero ausentes en
                            Morbilidad ({morbAuditData.faltantes_morb.length})
                          </h4>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase font-bold text-slate-600">
                                <tr>
                                  <th className="px-2 py-1">Fecha</th>
                                  <th className="px-2 py-1">Paciente</th>
                                  <th className="px-2 py-1">Médico</th>
                                  <th className="px-2 py-1">Diagnóstico</th>
                                  <th className="px-2 py-1 text-rose-600">Razón</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {morbAuditData.faltantes_morb.map((falt: any, fIdx: number) => (
                                  <tr key={fIdx}>
                                    <td className="px-2 py-1">{falt.fecha}</td>
                                    <td className="px-2 py-1 font-bold">{falt.nombre_paciente}</td>
                                    <td className="px-2 py-1">{falt.medico}</td>
                                    <td className="px-2 py-1 italic">{falt.diagnostico}</td>
                                    <td className="px-2 py-1 text-rose-600 font-semibold">{falt.razon}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {!morbAuditData.duplicados?.length && !morbAuditData.faltantes_morb?.length && (
                        <div className="py-12 text-center text-slate-400">
                          <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                          <p className="font-bold text-slate-700 dark:text-slate-200">
                            No se detectaron discrepancias diagnósticas
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: PACIENTES DETALLADOS */}
                  {auditActiveTab === 'pacientes' && (
                    <div className="space-y-3">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                        <input
                          type="text"
                          value={pacienteAuditSearch}
                          onChange={e => setPacienteAuditSearch(e.target.value)}
                          placeholder="Buscar por paciente, DNI, médico, rango de edad..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-[3px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100"
                        />
                      </div>
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[3px] overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase font-bold text-slate-600">
                            <tr>
                              <th className="px-2 py-1.5">Fecha</th>
                              <th className="px-2 py-1.5">Exp / DNI</th>
                              <th className="px-2 py-1.5">Paciente</th>
                              <th className="px-2 py-1.5">Edad</th>
                              <th className="px-2 py-1.5">Rango</th>
                              <th className="px-2 py-1.5">Médico / Prof</th>
                              <th className="px-2 py-1.5">Diagnóstico</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredAuditPatients.map((p: any, pIdx: number) => (
                              <tr key={pIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                <td className="px-2 py-1 whitespace-nowrap">{p.fecha}</td>
                                <td className="px-2 py-1 text-slate-500">{p.no_documento || p.expediente}</td>
                                <td className="px-2 py-1 font-bold">{p.nombre_paciente}</td>
                                <td className="px-2 py-1">{p.edad}</td>
                                <td className="px-2 py-1 font-semibold text-blue-600">{p.rango_edad}</td>
                                <td className="px-2 py-1">
                                  <div>{p.medico}</div>
                                  <div className="text-[10px] text-slate-400 uppercase">{p.prof}</div>
                                </td>
                                <td className="px-2 py-1 italic text-slate-600 dark:text-slate-300">
                                  {p.diagnostico}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <span className="text-[10px] text-slate-400">
                Auditoría en tiempo real para conciliación epidemiológica del centro de salud.
              </span>
              <button
                type="button"
                onClick={() => setShowMorbAuditModal(false)}
                className="px-4 py-1.5 rounded-[3px] bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Comparación Cruzada (Multi-informes) ────────────── */}
      <ModalComparacionCruzada
        isOpen={showComparacionModal}
        onClose={() => setShowComparacionModal(false)}
        ano={selectedAno}
        mes={selectedMes}
        jornada={selectedJornada}
      />

      {/* ── Audit Discrepancies Modal ────────────────────────────── */}
      {auditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[3px] border border-slate-300 dark:border-slate-700 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Audit Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    Auditoría de Discrepancias - AT2r-N
                  </h3>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    {selectedMes || selectedRango || 'Período'} {selectedAno} | Registros que no clasifican en el informe principal
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-[3px] bg-rose-500/20 text-rose-200 border border-rose-400/30 text-xs font-bold">
                  {discrepancies.length} discrepancias
                </span>
                <button
                  type="button"
                  onClick={() => setAuditModalOpen(false)}
                  className="p-1 rounded-[3px] text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Audit Body */}
            <div className="flex-1 overflow-auto p-4 bg-slate-50 dark:bg-slate-950">
              {auditLoading ? (
                <div className="py-16 flex flex-col items-center justify-center text-slate-400 text-xs">
                  <RotateCcw className="w-6 h-6 text-blue-500 animate-spin mb-2" />
                  Auditando clasificación de pacientes...
                </div>
              ) : discrepancies.length === 0 ? (
                <div className="py-16 flex flex-col items-center justify-center text-center">
                  <CheckCircle className="w-10 h-10 text-emerald-500 mb-2" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    No se encontraron discrepancias
                  </p>
                  <p className="text-xs text-slate-400 max-w-sm mt-1">
                    Todos los registros de este período cumplen con los criterios normativos del AT2r-N.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-[3px] bg-white dark:bg-slate-900">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[10px] uppercase font-bold tracking-wider">
                      <tr>
                        <th className="px-3 py-2">Fecha</th>
                        <th className="px-3 py-2">Médico / Profesión</th>
                        <th className="px-3 py-2">Edad / Tipo</th>
                        <th className="px-3 py-2">Diagnóstico</th>
                        <th className="px-3 py-2 text-rose-600">Razón de Exclusión</th>
                        <th className="px-3 py-2 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {discrepancies.map(d => (
                        <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-300 whitespace-nowrap font-medium">
                            {d.fecha}
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-bold text-slate-800 dark:text-slate-100 leading-tight">
                              {d.medico}
                            </div>
                            <div className="text-[10px] text-slate-400 uppercase">{d.prof}</div>
                          </td>
                          <td className="px-3 py-2">
                            <span className="px-2 py-0.5 rounded-[3px] bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200 text-[10px]">
                              {d.edad} {d.tipo === 'A' ? 'Años' : d.tipo === 'M' ? 'Meses' : 'Días'}
                            </span>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              Sexo: {d.sexo} | Cond: {d.cond}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-300 italic">
                            {d.diag || 'Sin diagnóstico'}
                          </td>
                          <td className="px-3 py-2 font-semibold text-rose-600 dark:text-rose-400">
                            {d.razon}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Link
                              href={`/ingresos/detalles-medico/${d.fechaOriginal}/${encodeURIComponent(d.medico)}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-[3px] text-[10px] font-bold uppercase hover:bg-blue-100 transition"
                            >
                              Corregir
                              <ExternalLink className="w-2.5 h-2.5" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Audit Footer */}
            <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <span className="text-[10px] text-slate-400">
                El informe AT2r-N clasifica estrictamente por rangos de edad oficiales y profesiones autorizadas.
              </span>
              <button
                type="button"
                onClick={() => setAuditModalOpen(false)}
                className="px-4 py-1.5 rounded-[3px] bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
