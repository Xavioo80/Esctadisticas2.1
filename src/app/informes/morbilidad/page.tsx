'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Printer,
  FileSpreadsheet,
  Activity,
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface MorbilidadRow {
  label: string;
  is_extra?: boolean;
  cols: Record<number, number>;
  total: number;
  color?: string;
}

export default function MorbilidadPage() {
  const [loading, setLoading] = useState<boolean>(true);
  const [anos, setAnos] = useState<string[]>(['2026', '2025', '2024']);
  const [meses, setMeses] = useState<string[]>([]);
  const [jornadas, setJornadas] = useState<string[]>([]);

  const [selectedAno, setSelectedAno] = useState<string>('2026');
  const [selectedMes, setSelectedMes] = useState<string>('DICIEMBRE');
  const [selectedJornada, setSelectedJornada] = useState<string>('TODAS');

  const [rows, setRows] = useState<MorbilidadRow[]>([]);
  const [totalGeneral, setTotalGeneral] = useState<Record<number, number>>({});

  // Page 1 (ANVERSO) vs Page 2 (REVERSO)
  const [currentPage, setCurrentPage] = useState<1 | 2>(1);

  // Fullscreen
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Crosshair
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);

  const fetchData = useCallback(async (silent = false, overrideAno?: string, overrideMes?: string) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      const a = overrideAno || selectedAno;
      const m = overrideMes || selectedMes;
      if (a) params.set('ano', a);
      if (m) params.set('mes', m);
      if (selectedJornada !== 'TODAS') params.set('jornada', selectedJornada);

      const res = await fetch(`/api/informes/morbilidad?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setAnos(data.anos || []);
        setMeses(data.meses || []);
        setJornadas(data.jornadas || []);

        if (data.selectedAno && data.selectedAno !== selectedAno) setSelectedAno(data.selectedAno);
        if (data.selectedMes && data.selectedMes !== selectedMes) setSelectedMes(data.selectedMes);

        setRows(data.finalData || []);
        setTotalGeneral(data.totalGeneral || {});
      }
    } catch (err) {
      console.error('Error fetching Morbilidad data:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [selectedAno, selectedMes, selectedJornada]);

  const isInitialMount = useRef(true);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (selectedAno && selectedMes) {
      fetchData(false, selectedAno, selectedMes);
    }
  }, [selectedAno, selectedMes, selectedJornada]);

  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{ selectedAno?: string; selectedMes?: string; selectedJornada?: string }>('cis_filters_morbilidad');
    if (saved?.selectedJornada) setSelectedJornada(saved.selectedJornada);
    if (saved?.selectedAno) setSelectedAno(saved.selectedAno);
    if (saved?.selectedMes) setSelectedMes(saved.selectedMes);

    async function init() {
      try {
        const pRes = await fetch('/api/periodos');
        const pData = await pRes.json();
        if (isMounted && pData.success) {
          const validYears: string[] = pData.availableYears || [];
          const savedAnoVal = saved?.selectedAno && (validYears.length === 0 || validYears.includes(saved.selectedAno))
            ? saved.selectedAno
            : null;
          const initAno = savedAnoVal || pData.latestYear || validYears[0] || '2026';
          const validMonths: string[] = (pData.monthsByYear?.[initAno] || []).map((m: string) => m.toUpperCase());
          const savedMesNorm = saved?.selectedMes ? saved.selectedMes.toUpperCase() : '';
          const savedMesVal = savedMesNorm && (validMonths.length === 0 || validMonths.includes(savedMesNorm))
            ? savedMesNorm
            : null;
          const initMes = savedMesVal || (pData.latestMonth || 'DICIEMBRE').toUpperCase();
          setSelectedAno(initAno);
          setSelectedMes(initMes);
          if (validYears.length) setAnos(validYears);
          setFiltersReady(true);
          fetchData(false, initAno, initMes);
          return;
        }
      } catch (e) {
        console.error('Error fetching periodos in Morbilidad:', e);
      }
      if (isMounted) setFiltersReady(true);
      fetchData();
    }
    init();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_morbilidad', { selectedAno, selectedMes, selectedJornada });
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

  const handlePageChange = (page: 1 | 2) => {
    setCurrentPage(page);
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTop = 0;
    }
  };

  // Export to Excel
  const handleExportExcel = () => {
    const ageRanges = ['< 1 AÑO', '1 A 4 A.', '5 A 14 A.', '15 A 19', '20 A 49', '50 A 59', '60 AÑOS Y MÁS', 'TOTAL'];

    const dataForSheet: any[] = [];
    dataForSheet.push(['INFORME MENSUAL DE MORBILIDAD', `AÑO: ${selectedAno}`, `MES: ${selectedMes}`, `JORNADA: ${selectedJornada}`]);
    dataForSheet.push([]);

    // Header Tier 1
    const rowT1: any[] = ['DIAGNÓSTICO'];
    ageRanges.forEach(r => {
      rowT1.push(r, '', '', '');
    });
    rowT1.push('SUMA');
    dataForSheet.push(rowT1);

    // Header Tier 2
    const rowT2: any[] = [''];
    ageRanges.forEach(() => {
      rowT2.push('HOMBRES', '', 'MUJERES', '');
    });
    rowT2.push('');
    dataForSheet.push(rowT2);

    // Header Tier 3
    const rowT3: any[] = [''];
    ageRanges.forEach(() => {
      rowT3.push('N', 'S', 'N', 'S');
    });
    rowT3.push('');
    dataForSheet.push(rowT3);

    rows.forEach(r => {
      if (r.is_extra) {
        dataForSheet.push(['--- REVERSO ---', ...Array(33).fill('')]);
      } else {
        const rowVals: any[] = [r.label];
        for (let c = 1; c <= 32; c++) {
          rowVals.push(r.cols[c] || 0);
        }
        rowVals.push(r.total || 0);
        dataForSheet.push(rowVals);
      }
    });

    // Total General Row
    const totalRowVals: any[] = ['TOTAL GENERAL'];
    for (let c = 1; c <= 32; c++) {
      totalRowVals.push(totalGeneral[c] || 0);
    }
    let totalGrand = 0;
    for (let c = 1; c <= 28; c++) totalGrand += totalGeneral[c] || 0;
    totalRowVals.push(totalGrand);
    dataForSheet.push(totalRowVals);

    const ws = XLSX.utils.aoa_to_sheet(dataForSheet);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Morbilidad');
    XLSX.writeFile(wb, `Informe_Morbilidad_${selectedAno}_${selectedMes}.xlsx`);
  };

  const ageRanges = [
    '< 1 AÑO',
    '1 A 4 A.',
    '5 A 14 A.',
    '15 A 19',
    '20 A 49',
    '50 A 59',
    '60 AÑOS Y MÁS',
    'TOTAL',
  ];

  // Divide rows into Page 1 (Anverso) and Page 2 (Reverso)
  const extraIndex = rows.findIndex(r => r.is_extra);
  const rowsPage1 = extraIndex !== -1 ? rows.slice(0, extraIndex) : rows;
  const rowsPage2 = extraIndex !== -1 ? rows.slice(extraIndex + 1) : [];

  const visibleRows = currentPage === 1 ? rowsPage1 : rowsPage2;

  let totalGrandSum = 0;
  for (let c = 1; c <= 28; c++) totalGrandSum += totalGeneral[c] || 0;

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
          <div className="flex items-center justify-center w-10 h-10 rounded-[3px] bg-gradient-to-tr from-rose-600 via-pink-600 to-amber-500 p-0.5 shadow-sm">
            <div className="w-full h-full bg-white dark:bg-slate-900 rounded-[2px] flex items-center justify-center">
              <Activity className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            </div>
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-none">
              Informe Mensual de Morbilidad
            </h1>
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
              Morbilidad y Atenciones por Edad y Sexo (Normativo)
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
            <RotateCcw className={`w-3.5 h-3.5 text-rose-500 ${loading ? 'animate-spin' : ''}`} />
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
            className="h-8 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-rose-500"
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
            className="h-8 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-rose-500"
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
            className="h-8 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-rose-500"
          >
            <option value="TODAS">JORNADA: TODAS</option>
            {jornadas.map(j => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>

          <div className="h-5 w-[1px] bg-slate-300 dark:bg-slate-700 mx-1" />

          {/* Page Switcher: Anverso / Reverso */}
          <div className="flex bg-slate-200 dark:bg-slate-800 p-0.5 rounded-[3px] border border-slate-300 dark:border-slate-700 shadow-inner">
            <button
              type="button"
              onClick={() => handlePageChange(1)}
              className={`px-3 py-1 text-xs font-bold rounded-[2px] transition ${
                currentPage === 1
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              ANVERSO (PARTE 1)
            </button>
            <button
              type="button"
              onClick={() => handlePageChange(2)}
              className={`px-3 py-1 text-xs font-bold rounded-[2px] transition ${
                currentPage === 2
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              REVERSO (PARTE 2)
            </button>
          </div>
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

      {loading && (
        <div className="fixed inset-0 bg-black/40 z-[95] flex items-center justify-center backdrop-blur-xs animate-overlay-fade pointer-events-none">
          <div className="flex items-center gap-2.5 px-5 py-3.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl shadow-2xl text-slate-800 dark:text-slate-100 text-xs font-semibold animate-modal-enter">
            <RotateCcw className="w-5 h-5 text-rose-500 animate-spin" />
            <span>Calculando matriz de morbilidad por edad y sexo...</span>
          </div>
        </div>
      )}

      {/* ── Table Container ────────────────────────────────────────── */}
      <div
        ref={tableContainerRef}
        className="flex-1 overflow-auto bg-white dark:bg-slate-900 relative table-responsive-container"
      >

        <table
          className="w-full min-w-[1380px] table-crosshair table-custom-font border-collapse text-xs select-none"
          style={{ tableLayout: 'fixed' }}
        >
          {/* Triple sticky header */}
          <thead className="sticky top-0 z-30 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-b border-slate-400 dark:border-slate-600 shadow-xs">
            {/* Row 1: Age Ranges */}
            <tr>
              <th
                rowSpan={3}
                className="sticky left-0 z-40 bg-slate-100 dark:bg-slate-800 morb-group-divider px-2.5 py-2 text-left font-bold text-[11px] uppercase tracking-wider w-[220px]"
              >
                DIAGNÓSTICO
              </th>
              {ageRanges.map((range, idx) => (
                <th
                  key={idx}
                  colSpan={4}
                  className="morb-group-divider py-1.5 px-1 text-center font-bold text-[11px] uppercase bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-200"
                >
                  {range}
                </th>
              ))}
              <th
                rowSpan={3}
                className="py-2 px-2 text-center font-bold text-[11px] uppercase bg-slate-900 text-white w-[75px]"
              >
                SUMA
              </th>
            </tr>

            {/* Row 2: Sex (HOM / MUJ) */}
            <tr className="border-t border-slate-300 dark:border-slate-700">
              {ageRanges.map((_, idx) => (
                <React.Fragment key={idx}>
                  <th
                    colSpan={2}
                    className="border-r border-slate-300 dark:border-slate-600 py-1 px-1 text-center font-bold text-[10px] uppercase bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300"
                  >
                    HOM
                  </th>
                  <th
                    colSpan={2}
                    className="morb-group-divider py-1 px-1 text-center font-bold text-[10px] uppercase bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300"
                  >
                    MUJ
                  </th>
                </React.Fragment>
              ))}
            </tr>

            {/* Row 3: Condition (N / S) */}
            <tr className="border-t border-slate-300 dark:border-slate-700 border-b-2 border-slate-400 dark:border-slate-400">
              {ageRanges.map((_, idx) => (
                <React.Fragment key={idx}>
                  <th className="border-r border-slate-200 dark:border-slate-700 py-1 px-1 text-center font-semibold text-[9px] uppercase text-slate-500 dark:text-slate-400 w-[42px]">
                    N
                  </th>
                  <th className="border-r border-slate-300 dark:border-slate-600 py-1 px-1 text-center font-semibold text-[9px] uppercase text-slate-500 dark:text-slate-400 w-[42px]">
                    S
                  </th>
                  <th className="border-r border-slate-200 dark:border-slate-700 py-1 px-1 text-center font-semibold text-[9px] uppercase text-slate-500 dark:text-slate-400 w-[42px]">
                    N
                  </th>
                  <th className="morb-group-divider py-1 px-1 text-center font-semibold text-[9px] uppercase text-slate-500 dark:text-slate-400 w-[42px]">
                    S
                  </th>
                </React.Fragment>
              ))}
            </tr>
          </thead>

          {/* Tbody */}
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {visibleRows.map((row, rIdx) => {
              const isCrossRow = hoveredRow === rIdx;

              return (
                <tr
                  key={rIdx}
                  className={`transition-colors ${
                    isCrossRow ? 'bg-blue-100/70 dark:bg-blue-900/40' : ''
                  }`}
                >
                  {/* Diagnóstico Column (Sticky left) */}
                  <td
                    onMouseEnter={() => {
                      setHoveredRow(rIdx);
                      setHoveredCol(null);
                    }}
                    onMouseLeave={() => setHoveredRow(null)}
                    className={`${(row.label || '').length > 30 ? 'concept-cell-compact' : 'concept-cell-wrap'} sticky left-0 z-20 morb-group-divider px-2.5 py-1.5 text-left font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 w-[220px] min-w-[220px] max-w-[220px] whitespace-normal break-words leading-snug`}
                    title={row.label}
                  >
                    {row.label}
                  </td>

                  {/* Columns 1..32 */}
                  {Array.from({ length: 32 }, (_, i) => i + 1).map(colNum => {
                    const isGroupDivider = colNum % 4 === 0;
                    const isCrossCol = hoveredCol === colNum;
                    const isCellTarget = isCrossRow && isCrossCol;
                    const val = row.cols[colNum] || 0;

                    return (
                      <td
                        key={colNum}
                        onMouseEnter={() => {
                          setHoveredRow(rIdx);
                          setHoveredCol(colNum);
                        }}
                        onMouseLeave={() => {
                          setHoveredRow(null);
                          setHoveredCol(null);
                        }}
                        className={`px-1 py-1.5 text-center font-medium transition-colors ${
                          isGroupDivider
                            ? 'morb-group-divider'
                            : 'border-r border-slate-200 dark:border-slate-700'
                        } ${
                          isCellTarget
                            ? 'bg-blue-600 text-white font-extrabold shadow-inner'
                            : isCrossCol || isCrossRow
                            ? 'bg-blue-50/70 dark:bg-blue-900/30'
                            : ''
                        } ${val > 0 ? 'text-slate-900 dark:text-slate-100 font-bold' : 'text-slate-300 dark:text-slate-600'}`}
                      >
                        {val > 0 ? val : '--'}
                      </td>
                    );
                  })}

                  {/* Suma Column */}
                  <td className="px-2 py-1.5 text-center font-bold bg-slate-800 text-white">
                    {row.total || 0}
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* Sticky Footer Total General */}
          <tfoot className="sticky bottom-0 z-20 bg-slate-900 text-white font-bold border-t-2 border-slate-400 shadow-lg">
            <tr>
              <td className="sticky left-0 z-40 bg-slate-900 border-r-2 border-slate-400 px-3 py-2 text-right uppercase tracking-wider">
                TOTAL GENERAL
              </td>
              {Array.from({ length: 32 }, (_, i) => i + 1).map(colNum => (
                <td
                  key={colNum}
                  className={`px-1 py-2 text-center text-xs ${
                    colNum % 4 === 0
                      ? 'border-r-2 border-slate-400'
                      : 'border-r border-slate-700'
                  }`}
                >
                  {totalGeneral[colNum] || 0}
                </td>
              ))}
              <td className="px-2 py-2 text-center text-xs bg-black text-amber-300 font-extrabold">
                {totalGrandSum}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
