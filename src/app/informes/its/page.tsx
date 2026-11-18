'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Printer,
  FileSpreadsheet,
  ShieldAlert,
  X,
  Stethoscope,
  Calendar,
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface ItsRow {
  category: string;
  label: string;
  cols: number[];
  total: number;
}

interface ItsRecord {
  id: number;
  fecha: string;
  medico: string;
  prof: string;
  edad: string;
  sexo: string;
  cond: string;
  diagnostico: string;
  cod: string;
}

export default function ITSPage() {
  const [loading, setLoading] = useState<boolean>(true);
  const [anos, setAnos] = useState<string[]>(['2027', '2026', '2025', '2024']);
  const [meses, setMeses] = useState<string[]>([]);
  const [jornadas, setJornadas] = useState<string[]>([]);

  const [selectedAno, setSelectedAno] = useState<string>('2027');
  const [selectedMes, setSelectedMes] = useState<string>('ENERO');
  const [selectedJornada, setSelectedJornada] = useState<string>('TODAS');

  const [rows, setRows] = useState<ItsRow[]>([]);
  const [totalGeneral, setTotalGeneral] = useState<number[]>(Array(36).fill(0));

  // Fullscreen
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Crosshair
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);

  // Detail Modal
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalLoading, setModalLoading] = useState<boolean>(false);
  const [modalTitle, setModalTitle] = useState<string>('');
  const [modalSubtitle, setModalSubtitle] = useState<string>('');
  const [modalTotal, setModalTotal] = useState<number>(0);
  const [modalRecords, setModalRecords] = useState<ItsRecord[]>([]);

  const fetchData = useCallback(async (silent = false, overrideAno?: string, overrideMes?: string) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      const a = overrideAno || selectedAno;
      const m = overrideMes || selectedMes;
      if (a) params.set('ano', a);
      if (m) params.set('mes', m);
      if (selectedJornada !== 'TODAS') params.set('jornada', selectedJornada);

      const res = await fetch(`/api/informes/its?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setAnos(data.anos || []);
        setMeses(data.meses || []);
        setJornadas(data.jornadas || []);

        if (data.selectedAno) setSelectedAno(data.selectedAno);
        if (data.selectedMes) setSelectedMes(data.selectedMes);

        setRows(data.finalData || []);
        setTotalGeneral(data.totalGeneral || Array(36).fill(0));
      }
    } catch (err) {
      console.error('Error fetching ITS data:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [selectedAno, selectedMes, selectedJornada]);

  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{ selectedAno?: string; selectedMes?: string; selectedJornada?: string }>('cis_filters_its');
    if (saved?.selectedJornada) setSelectedJornada(saved.selectedJornada);
    if (saved?.selectedAno) setSelectedAno(saved.selectedAno);
    if (saved?.selectedMes) setSelectedMes(saved.selectedMes);

    async function init() {
      try {
        const pRes = await fetch('/api/periodos');
        const pData = await pRes.json();
        if (isMounted && pData.success) {
          const initAno = saved?.selectedAno || pData.latestYear || '2027';
          const initMes = saved?.selectedMes || pData.latestMonth || 'ENERO';
          setSelectedAno(initAno);
          setSelectedMes(initMes);
          if (pData.availableYears?.length) setAnos(pData.availableYears);
          setFiltersReady(true);
          fetchData(false, initAno, initMes);
          return;
        }
      } catch (e) {
        console.error('Error fetching periodos in ITS:', e);
      }
      if (isMounted) setFiltersReady(true);
      fetchData();
    }
    init();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_its', { selectedAno, selectedMes, selectedJornada });
  }, [filtersReady, selectedAno, selectedMes, selectedJornada]);

  // Fullscreen listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && wrapperRef.current) {
      wrapperRef.current.requestFullscreen().catch(console.error);
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(console.error);
    }
  };

  const handleCellClick = async (label: string, colIdx: number, val: number) => {
    if (val <= 0) return;

    setModalOpen(true);
    setModalLoading(true);
    setModalTitle(label);
    setModalRecords([]);

    try {
      const params = new URLSearchParams({
        ano: selectedAno,
        mes: selectedMes,
        jornada: selectedJornada,
        label,
        col: String(colIdx),
      });

      const res = await fetch(`/api/informes/its/details?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setModalSubtitle(data.columna);
        setModalTotal(data.total);
        setModalRecords(data.records || []);
      }
    } catch (e) {
      console.error('Error loading ITS details:', e);
    } finally {
      setModalLoading(false);
    }
  };

  // Export to Excel
  const handleExportExcel = () => {
    const ageRanges = ['< 1 AÑO', '1-4', '5-9', '10-14', '15-19', '20-24', '25-29', '30-49', '50+'];
    const popGroups = ['PG HOM', 'PG MUJ', 'PG EMB', 'TS HOM', 'TS MUJ', 'TS EMB', 'CONTAC'];

    const dataForSheet: any[] = [];
    dataForSheet.push(['INFORME DE INFECCIONES DE TRANSMISIÓN SEXUAL (ITS)', `AÑO: ${selectedAno}`, `MES: ${selectedMes}`, `JORNADA: ${selectedJornada}`]);
    dataForSheet.push([]);

    // Header Tier 1
    const rowT1 = ['CATEGORÍA', 'PATOLOGÍA', 'DIAGNÓSTICO', '', 'SEXO', '', ...Array(18).fill('GRUPOS DE EDAD'), ...Array(14).fill('GRUPOS DE POBLACIÓN')];
    dataForSheet.push(rowT1);

    // Header Tier 2
    const rowT2 = ['CATEGORÍA', 'PATOLOGÍA', 'N', 'S', 'H', 'M'];
    ageRanges.forEach(ar => {
      rowT2.push(ar, '');
    });
    popGroups.forEach(pg => {
      rowT2.push(pg, '');
    });
    dataForSheet.push(rowT2);

    // Header Tier 3
    const rowT3 = ['', '', '', '', '', ''];
    for (let i = 0; i < 9; i++) {
      rowT3.push('H', 'M');
    }
    for (let i = 0; i < 6; i++) {
      rowT3.push('N', 'S');
    }
    rowT3.push('H', 'M');
    dataForSheet.push(rowT3);

    rows.forEach(r => {
      const rowVals = [r.category, r.label, ...r.cols];
      dataForSheet.push(rowVals);
    });

    const totalRowVals = ['TOTAL', 'TOTAL GENERAL', ...totalGeneral];
    dataForSheet.push(totalRowVals);

    const ws = XLSX.utils.aoa_to_sheet(dataForSheet);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ITS');
    XLSX.writeFile(wb, `Informe_ITS_${selectedAno}_${selectedMes}.xlsx`);
  };

  const ageRanges = ['< 1 AÑO', '1-4', '5-9', '10-14', '15-19', '20-24', '25-29', '30-49', '50+'];
  const popGroups = ['PG HOM', 'PG MUJ', 'PG EMB', 'TS HOM', 'TS MUJ', 'TS EMB'];

  return (
    <div
      ref={wrapperRef}
      className={`flex flex-col h-full min-h-0 overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-200 ${
        isFullscreen ? 'p-3 bg-slate-100 dark:bg-slate-900' : ''
      }`}
    >
      {/* ── Top Header ────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-[3px] bg-gradient-to-tr from-sky-600 via-cyan-600 to-teal-500 p-0.5 shadow-sm">
            <div className="w-full h-full bg-white dark:bg-slate-900 rounded-[2px] flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            </div>
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-none">
              Informe de ITS
            </h1>
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
              Infecciones de Transmisión Sexual (Vigilancia Epidemiológica)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchData()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition shadow-sm"
          >
            <RotateCcw className={`w-3.5 h-3.5 text-sky-500 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </header>

      {/* ── Filter & Navigation Bar ───────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* Año */}
          <select
            value={selectedAno}
            onChange={e => setSelectedAno(e.target.value)}
            className="h-8 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-sky-500"
          >
            {anos.map(a => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          {/* Mes */}
          <select
            value={selectedMes}
            onChange={e => setSelectedMes(e.target.value)}
            className="h-8 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-sky-500"
          >
            {meses.map(m => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          {/* Jornada */}
          <select
            value={selectedJornada}
            onChange={e => setSelectedJornada(e.target.value)}
            className="h-8 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-sky-500"
          >
            <option value="TODAS">JORNADA: TODAS</option>
            {jornadas.map(j => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1.5 ml-auto">
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            className="h-8 w-8 rounded-[3px] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center transition shadow-sm"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            title="Imprimir Informe"
            className="h-8 w-8 rounded-[3px] bg-slate-800 text-white hover:bg-black flex items-center justify-center transition shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            title="Exportar a Excel"
            className="h-8 w-8 rounded-[3px] bg-emerald-600 text-white hover:bg-emerald-700 flex items-center justify-center transition shadow-sm"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ── Table Container ────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto bg-white dark:bg-slate-900 relative table-responsive-container">
        {loading && (
          <div className="absolute inset-0 bg-white/70 dark:bg-slate-950/70 z-30 flex items-center justify-center backdrop-blur-xs">
            <div className="flex items-center gap-2.5 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-[3px] shadow-lg text-slate-800 dark:text-slate-100 text-xs font-semibold">
              <RotateCcw className="w-4 h-4 text-sky-500 animate-spin" />
              Calculando matriz epidemiológica de ITS...
            </div>
          </div>
        )}

        <table
          className="w-full min-w-[1080px] mx-auto table-crosshair table-custom-font border-collapse text-xs select-none"
        >
          {/* Triple sticky header */}
          <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-b border-slate-400 dark:border-slate-600 shadow-xs">
            {/* Row 1: Section Headings */}
            <tr>
              <th
                rowSpan={3}
                className="sticky left-0 z-40 bg-slate-100 dark:bg-slate-800 morb-group-divider px-2.5 py-2 text-left font-bold text-[11px] uppercase tracking-wider w-[200px] min-w-[200px] max-w-[200px]"
              >
                PATOLOGÍA
              </th>
              <th
                colSpan={2}
                className="morb-group-divider py-1.5 px-1 text-center font-bold text-[10px] uppercase bg-sky-50/80 dark:bg-sky-950/50 text-sky-950 dark:text-sky-200"
              >
                DIAGNÓSTICO
              </th>
              <th
                colSpan={2}
                className="morb-group-divider py-1.5 px-1 text-center font-bold text-[10px] uppercase bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200"
              >
                SEXO
              </th>
              <th
                colSpan={18}
                className="morb-group-divider py-1.5 px-1 text-center font-bold text-[10px] uppercase bg-amber-50/80 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200"
              >
                GRUPOS DE EDAD
              </th>
              <th
                colSpan={14}
                className="py-1.5 px-1 text-center font-bold text-[10px] uppercase bg-purple-50/80 dark:bg-purple-950/50 text-purple-950 dark:text-purple-200"
              >
                DISTRIBUCIÓN POR GRUPOS DE POBLACIÓN
              </th>
            </tr>

            {/* Row 2: Sub-Groups */}
            <tr className="border-t border-slate-300 dark:border-slate-700">
              <th
                rowSpan={2}
                className="border-r border-slate-300 dark:border-slate-700 py-1 px-1 text-center font-bold text-[10px] uppercase min-w-[26px]"
              >
                N
              </th>
              <th
                rowSpan={2}
                className="morb-group-divider py-1 px-1 text-center font-bold text-[10px] uppercase min-w-[26px]"
              >
                S
              </th>
              <th
                rowSpan={2}
                className="border-r border-slate-300 dark:border-slate-700 py-1 px-1 text-center font-bold text-[10px] uppercase min-w-[26px]"
              >
                H
              </th>
              <th
                rowSpan={2}
                className="morb-group-divider py-1 px-1 text-center font-bold text-[10px] uppercase min-w-[26px]"
              >
                M
              </th>
              {ageRanges.map((ar, idx) => (
                <th
                  key={idx}
                  colSpan={2}
                  className={`${
                    idx === ageRanges.length - 1
                      ? 'morb-group-divider'
                      : 'border-r border-slate-300 dark:border-slate-700'
                  } py-1 px-1 text-center font-semibold text-[9px] uppercase`}
                >
                  {ar}
                </th>
              ))}
              {popGroups.map((pg, idx) => (
                <th
                  key={idx}
                  colSpan={2}
                  className="border-r border-slate-300 dark:border-slate-700 py-1 px-1 text-center font-semibold text-[9px] uppercase"
                >
                  {pg}
                </th>
              ))}
              <th
                colSpan={2}
                className="py-1 px-1 text-center font-semibold text-[9px] uppercase bg-slate-200 dark:bg-slate-700"
              >
                CONTAC
              </th>
            </tr>

            {/* Row 3: Final Indicators */}
            <tr className="border-t border-slate-300 dark:border-slate-700 border-b-2 border-slate-400 dark:border-slate-600">
              {Array.from({ length: 9 }).map((_, idx) => (
                <React.Fragment key={idx}>
                  <th className="border-r border-slate-200 dark:border-slate-700 py-1 text-center text-[9px] text-slate-500 dark:text-slate-400 min-w-[24px]">
                    H
                  </th>
                  <th
                    className={`${
                      idx === 8
                        ? 'morb-group-divider'
                        : 'border-r border-slate-300 dark:border-slate-700'
                    } py-1 text-center text-[9px] text-slate-500 dark:text-slate-400 min-w-[24px]`}
                  >
                    M
                  </th>
                </React.Fragment>
              ))}
              {Array.from({ length: 6 }).map((_, idx) => (
                <React.Fragment key={idx}>
                  <th className="border-r border-slate-200 dark:border-slate-700 py-1 text-center text-[9px] text-slate-500 dark:text-slate-400 min-w-[24px]">
                    N
                  </th>
                  <th className="border-r border-slate-300 dark:border-slate-700 py-1 text-center text-[9px] text-slate-500 dark:text-slate-400 min-w-[24px]">
                    S
                  </th>
                </React.Fragment>
              ))}
              <th className="border-r border-slate-200 dark:border-slate-700 py-1 text-center text-[9px] text-slate-500 dark:text-slate-400 min-w-[24px]">
                H
              </th>
              <th className="py-1 text-center text-[9px] text-slate-500 dark:text-slate-400 min-w-[24px]">
                M
              </th>
            </tr>
          </thead>

          {/* Tbody */}
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map((row, rIdx) => {
              const isCrossRow = hoveredRow === rIdx;

              return (
                <tr
                  key={rIdx}
                  className={`transition-colors ${
                    isCrossRow ? 'bg-blue-100/70 dark:bg-blue-900/40' : ''
                  }`}
                >
                  {/* Patología Column (Sticky left) */}
                  <td
                    onMouseEnter={() => {
                      setHoveredRow(rIdx);
                      setHoveredCol(null);
                    }}
                    onMouseLeave={() => setHoveredRow(null)}
                    className={`${(row.label || '').length > 26 ? 'concept-cell-compact' : 'concept-cell-wrap'} sticky left-0 z-20 morb-group-divider px-2.5 py-1.5 text-left font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 w-[200px] min-w-[200px] max-w-[200px] whitespace-normal break-words leading-snug`}
                    title={row.label}
                  >
                    <span>{row.label}</span>
                  </td>

                  {/* Columns 0..35 */}
                  {Array.from({ length: 36 }).map((_, cIdx) => {
                    const isCrossCol = hoveredCol === cIdx;
                    const isCellTarget = isCrossRow && isCrossCol;
                    const val = row.cols[cIdx] || 0;
                    const isGroupBoundary = [1, 3, 21].includes(cIdx);

                    return (
                      <td
                        key={cIdx}
                        onMouseEnter={() => {
                          setHoveredRow(rIdx);
                          setHoveredCol(cIdx);
                        }}
                        onMouseLeave={() => {
                          setHoveredRow(null);
                          setHoveredCol(null);
                        }}
                        onClick={() => handleCellClick(row.label, cIdx, val)}
                        className={`px-1 py-1.5 text-center transition-colors ${
                          isGroupBoundary
                            ? 'morb-group-divider'
                            : 'border-r border-slate-200 dark:border-slate-800'
                        } ${
                          isCellTarget
                            ? 'bg-sky-600 text-white font-extrabold shadow-inner'
                            : isCrossCol || isCrossRow
                            ? 'bg-sky-50/70 dark:bg-sky-900/30'
                            : ''
                        } ${
                          val > 0
                            ? 'cursor-pointer font-bold text-slate-900 dark:text-slate-100 hover:bg-sky-200 dark:hover:bg-sky-800'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                        title={val > 0 ? `Ver ${val} atenciones de ${row.label}` : ''}
                      >
                        {val > 0 ? val : '-'}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>

          {/* Sticky Footer Total General */}
          <tfoot className="sticky bottom-0 z-20 bg-slate-900 text-white font-bold border-t-2 border-slate-400 shadow-lg">
            <tr>
              <td className="sticky left-0 z-40 bg-slate-900 morb-group-divider px-3 py-2 text-right uppercase tracking-wider text-[11px]">
                TOTAL GENERAL
              </td>
              {Array.from({ length: 36 }).map((_, cIdx) => {
                const isGroupBoundary = [1, 3, 21].includes(cIdx);
                return (
                  <td
                    key={cIdx}
                    className={`px-1 py-2 text-center text-xs ${
                      isGroupBoundary
                        ? 'morb-group-divider'
                        : 'border-r border-slate-700'
                    }`}
                  >
                    {totalGeneral[cIdx] || 0}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>

      {/* ── Modal for ITS Cell Details ────────────────────────────── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[3px] border border-slate-300 dark:border-slate-700 shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-2.5">
                <Stethoscope className="w-4 h-4 text-sky-400" />
                <div>
                  <h3 className="text-sm font-bold leading-tight">{modalTitle}</h3>
                  <p className="text-[10px] text-sky-300 mt-0.5">{modalSubtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-[3px] bg-sky-500/20 text-sky-200 border border-sky-400/30 text-xs font-bold">
                  {modalTotal} atenciones
                </span>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1 rounded-[3px] text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-auto p-4 bg-slate-50 dark:bg-slate-950">
              {modalLoading ? (
                <div className="py-12 flex flex-col items-center justify-center text-slate-400 text-xs">
                  <RotateCcw className="w-6 h-6 text-sky-500 animate-spin mb-2" />
                  Cargando atenciones detalladas...
                </div>
              ) : modalRecords.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  No se encontraron atenciones detalladas para esta casilla.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-[3px] bg-white dark:bg-slate-900">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[10px] uppercase font-bold tracking-wider">
                      <tr>
                        <th className="px-3 py-2 w-10 text-center">#</th>
                        <th className="px-3 py-2">Médico / Profesión</th>
                        <th className="px-3 py-2 text-center">Fecha</th>
                        <th className="px-3 py-2 text-center">Edad / Sexo</th>
                        <th className="px-3 py-2 text-center">Condición</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {modalRecords.map((r, idx) => (
                        <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                          <td className="px-3 py-2 text-center font-bold text-slate-400 text-[10px]">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-bold text-slate-900 dark:text-slate-100 leading-tight">
                              {r.medico}
                            </div>
                            <div className="text-[10px] text-sky-600 dark:text-sky-400 uppercase font-semibold">
                              {r.prof}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-center whitespace-nowrap font-bold text-slate-700 dark:text-slate-300">
                            <div className="inline-flex items-center gap-1">
                              <Calendar className="w-2.5 h-2.5 text-slate-400" />
                              {r.fecha}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-center text-[10px] font-medium text-slate-600 dark:text-slate-400">
                            {r.edad} | {r.sexo}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-[3px] text-[10px] font-bold ${
                                r.cond.includes('Nueva')
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                              }`}
                            >
                              {r.cond}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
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
