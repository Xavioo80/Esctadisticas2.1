'use client';
import { showAlert } from '@/lib/swal';

import React, { useState, useEffect, useCallback } from 'react';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  FileSpreadsheet,
  Printer,
  RefreshCw,
  Search,
  X,
  FileText,
  Activity,
  Layers,
  HeartPulse,
  User,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';

interface RowData {
  id: string;
  code: string;
  label: string;
  cols: number[];
  seccion: string;
}

const AGE_GROUPS = [
  '< 1 AÑO',
  '1 - 4 AÑOS',
  '5 - 9 AÑOS',
  '10 - 14 AÑOS',
  '15 - 19 AÑOS',
  '20 - 24 AÑOS',
  '25 - 39 AÑOS',
  '40 - 59 AÑOS',
  '60 Y MÁS',
  'TOTAL GENERAL',
];

export default function SM307Page() {
  const [anos, setAnos] = useState<number[]>([2027, 2026, 2025, 2024]);
  const [ano, setAno] = useState<number>(2027);
  const [meses, setMeses] = useState<string[]>([]);
  const [mes, setMes] = useState<string>('ENERO');
  const [jornadas, setJornadas] = useState<string[]>(['TODAS', 'MATUTINA', 'VESPERTINA', 'FIN DE SEMANA']);
  const [jornada, setJornada] = useState<string>('TODAS');
  const [lado, setLado] = useState<'obverso' | 'reverso'>('obverso');

  const [finalData, setFinalData] = useState<RowData[]>([]);
  const [totalGeneral, setTotalGeneral] = useState<number[]>(new Array(41).fill(0));
  const [loading, setLoading] = useState(true);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalColName, setModalColName] = useState('');
  const [modalTotal, setModalTotal] = useState(0);
  const [modalMedicos, setModalMedicos] = useState<any[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalFilter, setModalFilter] = useState('');
  const [expandedMedicos, setExpandedMedicos] = useState<Record<string, boolean>>({});

  const loadReport = useCallback(
    async (selectedAno?: number, selectedMes?: string, selectedJornada?: string, selectedLado?: string) => {
      setLoading(true);
      try {
        const qAno = selectedAno || ano;
        const qMes = selectedMes || mes;
        const qJornada = selectedJornada || jornada;
        const qLado = selectedLado || lado;

        const res = await fetch(
          `/api/informes/sm3-07?ano=${qAno}&mes=${encodeURIComponent(qMes)}&jornada=${encodeURIComponent(qJornada)}&lado=${qLado}`
        );
        if (res.ok) {
          const data = await res.json();
          setAnos(data.anos || []);
          setAno(data.ano);
          setMeses(data.meses || []);
          setMes(data.mes);
          setJornadas(data.jornadas || ['TODAS', 'MATUTINA', 'VESPERTINA', 'FIN DE SEMANA']);
          setJornada(data.jornada);
          setLado(data.lado);
          setFinalData(data.finalData || []);
          setTotalGeneral(data.totalGeneral || new Array(41).fill(0));
        }
      } catch (err) {
        console.error('Error fetching SM3-07:', err);
      } finally {
        setLoading(false);
      }
    },
    [ano, mes, jornada, lado]
  );

  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{ ano?: number; mes?: string; jornada?: string }>('cis_filters_sm3_07');
    if (saved?.jornada) setJornada(saved.jornada);
    if (saved?.ano) setAno(saved.ano);
    if (saved?.mes) setMes(saved.mes);

    async function init() {
      try {
        const pRes = await fetch('/api/periodos');
        const pData = await pRes.json();
        if (isMounted && pData.success) {
          const initAno = saved?.ano || Number(pData.latestYear) || 2027;
          const initMes = saved?.mes || pData.latestMonth || 'ENERO';
          setAno(initAno);
          setMes(initMes);
          if (pData.availableYears?.length) setAnos(pData.availableYears.map(Number));
          setFiltersReady(true);
          loadReport(initAno, initMes);
          return;
        }
      } catch (e) {
        console.error('Error fetching periodos in SM3-07:', e);
      }
      if (isMounted) setFiltersReady(true);
      loadReport();
    }
    init();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_sm3_07', { ano, mes, jornada });
  }, [filtersReady, ano, mes, jornada]);

  const openDrilldown = async (diagId: string, col: number) => {
    setModalLoading(true);
    setShowModal(true);
    setModalFilter('');
    setExpandedMedicos({});
    try {
      const res = await fetch(
        `/api/informes/sm3-07/details?ano=${ano}&mes=${encodeURIComponent(mes)}&jornada=${encodeURIComponent(jornada)}&lado=${lado}&diag_id=${diagId}&col=${col}`
      );
      if (res.ok) {
        const d = await res.json();
        setModalTitle(d.concepto || '');
        setModalColName(d.columna_nombre || '');
        setModalTotal(d.total_registros || 0);
        setModalMedicos(d.medicos || []);
        // Auto expand if only 1-2 doctors
        if (d.medicos && d.medicos.length <= 2) {
          const exp: Record<string, boolean> = {};
          d.medicos.forEach((m: any) => { exp[m.medico] = true; });
          setExpandedMedicos(exp);
        }
      }
    } catch (e) {
      console.error('Error in SM3-07 drilldown:', e);
    } finally {
      setModalLoading(false);
    }
  };

  const copyToClipboard = () => {
    const table = document.getElementById('table-sm307');
    if (!table) return;

    const rows = table.querySelectorAll('tr');
    let text = '';
    rows.forEach(r => {
      const cols = r.querySelectorAll('th, td');
      const rowArr: string[] = [];
      cols.forEach(c => {
        rowArr.push((c as HTMLElement).innerText.trim().replace(/\s+/g, ' '));
      });
      text += rowArr.join('\t') + '\n';
    });

    navigator.clipboard.writeText(text).then(() => {
      showAlert('¡Datos copiados al portapapeles para Excel!');
    });
  };

  let lastSeccion = '';

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#f8fafc] dark:bg-[#0b132b] text-slate-800 dark:text-slate-100 overflow-hidden font-sans">
      {/* Top Header / Bar */}
      <div className="flex-none px-4 py-2.5 bg-white dark:bg-[#111c44] border-b border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[3px] bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 flex items-center justify-center text-purple-600 dark:text-purple-400">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Informe SM3-07
              </h1>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[3px] bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 uppercase tracking-wider">
                Vigilancia Epidemiológica de Salud Mental
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Consolidado Mensual de Diagnósticos y Atenciones de Salud Mental • Hospital Santa Catalina
            </p>
          </div>
        </div>

        {/* Filters and Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Lado Toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-900 p-0.5 rounded-[3px] border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => {
                setLado('obverso');
                loadReport(ano, mes, jornada, 'obverso');
              }}
              className={`px-3 py-1 text-xs font-bold rounded-[3px] transition-all flex items-center gap-1.5 ${
                lado === 'obverso'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              ANVERSO (PARTE A)
            </button>
            <button
              onClick={() => {
                setLado('reverso');
                loadReport(ano, mes, jornada, 'reverso');
              }}
              className={`px-3 py-1 text-xs font-bold rounded-[3px] transition-all flex items-center gap-1.5 ${
                lado === 'reverso'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              REVERSO (PARTE B)
            </button>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded-[3px] border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Año:</span>
            <select
              value={ano}
              onChange={e => {
                const a = parseInt(e.target.value, 10);
                setAno(a);
                loadReport(a, mes, jornada, lado);
              }}
              className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              {anos.map(a => (
                <option key={a} value={a} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded-[3px] border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Mes:</span>
            <select
              value={mes}
              onChange={e => {
                const m = e.target.value;
                setMes(m);
                loadReport(ano, m, jornada, lado);
              }}
              className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              {meses.map(m => (
                <option key={m} value={m} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded-[3px] border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Jornada:</span>
            <select
              value={jornada}
              onChange={e => {
                const j = e.target.value;
                setJornada(j);
                loadReport(ano, mes, j, lado);
              }}
              className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              {jornadas.map(j => (
                <option key={j} value={j} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {j}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => loadReport()}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-[3px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 transition"
            title="Recargar datos"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Recargar
          </button>

          <button
            onClick={copyToClipboard}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-[3px] bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Copiar Datos
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-[3px] bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>
        </div>
      </div>

      {/* Main Content Area: Matrix Table */}
      <div className="flex-1 min-h-0 p-2 sm:p-3 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 bg-white dark:bg-[#111c44] border border-slate-300 dark:border-slate-800 shadow-sm rounded-[3px] overflow-auto table-responsive-container">
          <div className="bg-slate-800 text-white px-3 py-1.5 flex justify-between items-center sticky left-0 z-30">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {lado === 'obverso' ? 'PARTE A: ANVERSO — TRASTORNOS MENTALES' : 'PARTE B: REVERSO — CAUSAS EXTERNAS / VIOLENCIA / MALTRATO'} • {mes} {ano}
            </span>
            <span className="text-[10px] opacity-80">Jornada: {jornada}</span>
          </div>

          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-8 h-8 text-purple-500 animate-spin" />
              <p className="text-sm font-semibold text-slate-500">Cargando reporte SM3-07...</p>
            </div>
          ) : (
            <table
              id="table-sm307"
              className="w-full table-crosshair table-custom-font table-fixed text-center border-collapse border border-slate-300 dark:border-slate-700"
              style={{ minWidth: `${280 + 40 * 28}px` }}
            >
              <thead>
                {/* Header Row 1: Age Groups */}
                <tr className="bg-slate-800 text-white text-[11px] font-black">
                  <th
                    rowSpan={3}
                    className="sticky top-0 left-0 z-40 bg-slate-800 border border-slate-600 px-2 py-2 text-center w-[60px] min-w-[60px]"
                  >
                    CÓDIGO
                  </th>
                  <th
                    rowSpan={3}
                    className="sticky top-0 left-[60px] z-40 bg-slate-800 border border-slate-600 morb-group-divider px-2.5 py-2 text-left w-[220px] min-w-[220px] max-w-[220px]"
                  >
                    DIAGNÓSTICO
                  </th>
                  {AGE_GROUPS.map((grp, idx) => (
                    <th
                      key={grp}
                      colSpan={4}
                      className={`sticky top-0 z-20 border border-slate-600 morb-group-divider px-2 py-1.5 uppercase ${
                        idx === 9 ? 'bg-slate-900 text-amber-300' : 'bg-slate-800'
                      }`}
                    >
                      {grp}
                    </th>
                  ))}
                </tr>

                {/* Header Row 2: Condición (1RA VEZ vs SUBSIGUIENTE) */}
                <tr className="bg-slate-700 text-white text-[9px] font-bold">
                  {AGE_GROUPS.map((grp, idx) => (
                    <React.Fragment key={grp}>
                      <th
                        colSpan={2}
                        className={`sticky top-[26px] z-20 border border-slate-600 px-1 py-1 ${
                          idx === 9 ? 'bg-slate-850 text-amber-300' : 'bg-slate-700'
                        }`}
                      >
                        1RA VEZ
                      </th>
                      <th
                        colSpan={2}
                        className={`sticky top-[26px] z-20 border border-slate-600 morb-group-divider px-1 py-1 ${
                          idx === 9 ? 'bg-slate-850 text-amber-300' : 'bg-slate-700'
                        }`}
                      >
                        SUBS.
                      </th>
                    </React.Fragment>
                  ))}
                </tr>

                {/* Header Row 3: Gender H / M */}
                <tr className="bg-slate-600 text-white text-[8px] font-bold">
                  {new Array(10).fill(0).map((_, gIdx) => (
                    <React.Fragment key={gIdx}>
                      <th className="sticky top-[46px] z-20 bg-slate-600 border border-slate-500 px-1 py-0.5 w-[28px]">
                        H
                      </th>
                      <th className="sticky top-[46px] z-20 bg-slate-600 border border-slate-500 px-1 py-0.5 w-[28px]">
                        M
                      </th>
                      <th className="sticky top-[46px] z-20 bg-slate-600 border border-slate-500 px-1 py-0.5 w-[28px]">
                        H
                      </th>
                      <th className="sticky top-[46px] z-20 bg-slate-600 border border-slate-500 morb-group-divider px-1 py-0.5 w-[28px]">
                        M
                      </th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {finalData.map((row, rIdx) => {
                  let sectionHeader = null;
                  if (lado === 'reverso' && row.seccion && row.seccion !== lastSeccion) {
                    lastSeccion = row.seccion;
                    sectionHeader = (
                      <tr key={`sec-${row.seccion}`}>
                        <td
                          colSpan={2 + 40}
                          className="sticky left-0 z-20 bg-[#facc15] dark:bg-amber-600 text-black dark:text-white text-xs font-black uppercase text-left px-3 py-1.5 shadow-sm"
                        >
                          {row.seccion}
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <React.Fragment key={row.id}>
                      {sectionHeader}
                      <tr className="hover:bg-purple-50/30 dark:hover:bg-purple-950/10 text-xs transition">
                        <td className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2 py-1 text-center font-mono text-[10px] text-slate-500 dark:text-slate-400 w-[60px]">
                          {row.code || row.id}
                        </td>
                        <td className={`${(row.label || '').length > 30 ? 'concept-cell-compact' : 'concept-cell-wrap'} sticky left-[60px] z-20 bg-white dark:bg-slate-900 border-l border-y border-slate-400 dark:border-slate-700 morb-group-divider px-2.5 py-1 text-left font-semibold text-slate-800 dark:text-slate-200 w-[220px] min-w-[220px] max-w-[220px] whitespace-normal break-words leading-snug`}>
                          {row.label}
                        </td>

                        {new Array(40).fill(0).map((_, cIdx) => {
                          const colNum = cIdx + 1;
                          const val = row.cols[colNum] || 0;
                          const hasData = val > 0;
                          const isTotalCol = colNum >= 37;
                          const isGroupDivider = colNum % 4 === 0;

                          return (
                            <td
                              key={colNum}
                              onClick={() => hasData && openDrilldown(row.id, colNum)}
                              className={`border border-slate-300 dark:border-slate-700 px-1 py-1 text-[11px] transition ${
                                isGroupDivider ? 'morb-group-divider' : ''
                              } ${
                                isTotalCol
                                  ? 'bg-blue-50/60 dark:bg-blue-950/30 font-black text-blue-900 dark:text-blue-300'
                                  : ''
                              } ${
                                hasData
                                  ? 'font-bold text-purple-700 dark:text-purple-300 bg-purple-50/70 dark:bg-purple-950/40 cursor-pointer hover:bg-purple-100'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            >
                              {val || '·'}
                            </td>
                          );
                        })}
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>

              {/* TOTAL GENERAL FOOTER */}
              <tfoot className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-black text-xs sticky bottom-0 z-30 shadow-md">
                <tr>
                  <td
                    colSpan={2}
                    className="sticky left-0 z-40 bg-slate-200 dark:bg-slate-800 border border-slate-400 dark:border-slate-700 morb-group-divider px-3 py-2 text-right uppercase tracking-wider"
                  >
                    TOTAL GENERAL
                  </td>
                  {new Array(40).fill(0).map((_, cIdx) => {
                    const colNum = cIdx + 1;
                    const val = totalGeneral[colNum] || 0;
                    const isTotalCol = colNum >= 37;
                    const isGroupDivider = colNum % 4 === 0;

                    return (
                      <td
                        key={colNum}
                        onClick={() => val > 0 && openDrilldown('TOTAL_ROW', colNum)}
                        className={`border border-slate-400 dark:border-slate-700 px-1 py-1.5 text-center text-[11px] ${
                          isGroupDivider ? 'morb-group-divider' : ''
                        } ${
                          isTotalCol
                            ? 'bg-blue-200 dark:bg-blue-900 text-blue-950 dark:text-white font-black'
                            : 'text-purple-700 dark:text-purple-400'
                        } ${val > 0 ? 'cursor-pointer hover:bg-purple-100' : ''}`}
                      >
                        {val || 0}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>

      {/* Drilldown Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] animate-in fade-in">
          <div className="bg-white dark:bg-[#111c44] border border-slate-300 dark:border-slate-700 rounded-[3px] shadow-2xl w-full max-w-5xl max-h-[85vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider">{modalTitle}</h3>
                <p className="text-[11px] text-purple-300">
                  {modalColName} • Total Atenciones: <strong>{modalTotal}</strong> • {mes} {ano}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-7 h-7 rounded-[3px] bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Doctors breakdown and case list */}
            <div className="flex-1 overflow-auto p-4 space-y-3">
              {modalLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                  <RefreshCw className="w-6 h-6 animate-spin text-purple-500" />
                  <span className="text-xs">Cargando desglose por médico...</span>
                </div>
              ) : modalMedicos.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No se encontraron atenciones registradas en esta casilla.
                </div>
              ) : (
                modalMedicos.map((med, mIdx) => {
                  const isExpanded = !!expandedMedicos[med.medico];
                  return (
                    <div
                      key={mIdx}
                      className="border border-slate-200 dark:border-slate-700 rounded-[3px] overflow-hidden"
                    >
                      <button
                        onClick={() =>
                          setExpandedMedicos(prev => ({
                            ...prev,
                            [med.medico]: !prev[med.medico],
                          }))
                        }
                        className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between transition text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-purple-600" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          )}
                          <div>
                            <span className="text-xs font-bold text-slate-900 dark:text-white uppercase">
                              {med.medico}
                            </span>
                            <span className="ml-2 text-[10px] text-slate-500 uppercase font-mono">
                              ({med.profesion})
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-black px-2 py-0.5 rounded-[3px] bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                          {med.total} atenciones
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 overflow-auto">
                          <table className="w-full text-xs text-left border-collapse border border-slate-200 dark:border-slate-700">
                            <thead className="bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                              <tr>
                                <th className="py-1 px-2 border border-slate-200 dark:border-slate-700">Fecha</th>
                                <th className="py-1 px-2 border border-slate-200 dark:border-slate-700">Expediente</th>
                                <th className="py-1 px-2 border border-slate-200 dark:border-slate-700 text-center">Sexo</th>
                                <th className="py-1 px-2 border border-slate-200 dark:border-slate-700 text-center">Edad</th>
                                <th className="py-1 px-2 border border-slate-200 dark:border-slate-700 text-center">Condición</th>
                                <th className="py-1 px-2 border border-slate-200 dark:border-slate-700">Diagnóstico</th>
                              </tr>
                            </thead>
                            <tbody>
                              {med.atenciones.map((at: any, aIdx: number) => (
                                <tr
                                  key={aIdx}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800"
                                >
                                  <td className="py-1 px-2 border border-slate-200 dark:border-slate-700 font-mono text-[11px]">
                                    {at.fecha}
                                  </td>
                                  <td className="py-1 px-2 border border-slate-200 dark:border-slate-700 font-semibold text-purple-600 dark:text-purple-400">
                                    {at.expediente}
                                  </td>
                                  <td className="py-1 px-2 border border-slate-200 dark:border-slate-700 text-center">
                                    {at.sexo}
                                  </td>
                                  <td className="py-1 px-2 border border-slate-200 dark:border-slate-700 text-center font-bold">
                                    {at.edad}
                                  </td>
                                  <td className="py-1 px-2 border border-slate-200 dark:border-slate-700 text-center text-[10px]">
                                    {at.condicion}
                                  </td>
                                  <td className="py-1 px-2 border border-slate-200 dark:border-slate-700 font-medium text-[11px]">
                                    {at.diagnostico}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-1.5 text-xs font-bold rounded-[3px] bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 transition"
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
