'use client';
import { showAlert } from '@/lib/swal';

import React, { useState, useEffect, useCallback, useTransition } from 'react';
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
  Heart,
  ChevronDown,
} from 'lucide-react';

interface FechaDetalle {
  formatted: string;
  day: number;
  initial: string;
}

const RANGES_ANVERSA = [
  { id: 1, label: '1. MENOR 1 AÑO', type: 'N' },
  { id: 2, label: '1. MENOR 1 AÑO', type: 'S' },
  { id: 3, label: '2. 1 - 4 AÑOS', type: 'N' },
  { id: 4, label: '2. 1 - 4 AÑOS', type: 'S' },
  { id: 5, label: '3. 5 A 9 AÑOS', type: 'N' },
  { id: 6, label: '3. 5 A 9 AÑOS', type: 'S' },
  { id: 7, label: '4. 10 A 14 AÑOS', type: 'N' },
  { id: 8, label: '4. 10 A 14 AÑOS', type: 'S' },
  { id: 9, label: '5. 15 A 19 AÑOS', type: 'N' },
  { id: 10, label: '5. 15 A 19 AÑOS', type: 'S' },
  { id: 11, label: '6. 20 A 24 AÑOS', type: 'N' },
  { id: 12, label: '6. 20 A 24 AÑOS', type: 'S' },
  { id: 13, label: '7. 25 A 39 AÑOS', type: 'N' },
  { id: 14, label: '7. 25 A 39 AÑOS', type: 'S' },
  { id: 15, label: '8. 40 A 59 AÑOS', type: 'N' },
  { id: 16, label: '8. 40 A 59 AÑOS', type: 'S' },
  { id: 17, label: '9. 60 Y MAS', type: 'N' },
  { id: 18, label: '9. 60 Y MAS', type: 'S' },
];

export default function SM107Page() {
  const [anos, setAnos] = useState<number[]>([2027, 2026, 2025, 2024]);
  const [ano, setAno] = useState<number>(2027);
  const [meses, setMeses] = useState<string[]>([]);
  const [mes, setMes] = useState<string>('ENERO');
  const [jornadas, setJornadas] = useState<string[]>(['TODAS', 'MATUTINA', 'VESPERTINA', 'FIN DE SEMANA']);
  const [jornada, setJornada] = useState<string>('TODAS');
  const [viewType, setViewType] = useState<'anversa' | 'reversa'>('anversa');

  const [fechasDetalle, setFechasDetalle] = useState<FechaDetalle[]>([]);
  const [anversaData, setAnversaData] = useState<Record<number, Record<string, number>>>({});
  const [reversaActivities, setReversaActivities] = useState<Record<number, Record<string, number>>>({});
  const [reversaDiagnoses, setReversaDiagnoses] = useState<Record<string, Record<string, number>>>({});
  const [actDefs, setActDefs] = useState<any[]>([]);
  const [nullDatesCount, setNullDatesCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalRecords, setModalRecords] = useState<any[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalFilter, setModalFilter] = useState('');

  const loadReport = useCallback(
    async (selectedAno?: number, selectedMes?: string, selectedJornada?: string, selectedView?: string) => {
      setLoading(true);
      try {
        const qAno = selectedAno || ano;
        const qMes = selectedMes || mes;
        const qJornada = selectedJornada || jornada;
        const qView = selectedView || viewType;

        const res = await fetch(
          `/api/informes/sm1-07?ano=${qAno}&mes=${encodeURIComponent(qMes)}&jornada=${encodeURIComponent(qJornada)}&view=${qView}`
        );
        if (res.ok) {
          const data = await res.json();
          setAnos(data.anos || []);
          setAno(data.ano);
          setMeses(data.meses || []);
          setMes(data.mes);
          setJornadas(data.jornadas || ['TODAS', 'MATUTINA', 'VESPERTINA', 'FIN DE SEMANA']);
          setJornada(data.jornada);
          setFechasDetalle(data.fechasDetalle || []);
          setAnversaData(data.anversaData || {});
          setReversaActivities(data.reversaActivities || {});
          setReversaDiagnoses(data.reversaDiagnoses || {});
          setActDefs(data.actDefs || []);
          setNullDatesCount(data.nullDatesCount || 0);
        }
      } catch (err) {
        console.error('Error fetching SM1-07:', err);
      } finally {
        setLoading(false);
      }
    },
    [ano, mes, jornada, viewType]
  );

  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{ ano?: number; mes?: string; jornada?: string }>('cis_filters_sm1_07');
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
        console.error('Error fetching periodos in SM1-07:', e);
      }
      if (isMounted) setFiltersReady(true);
      loadReport();
    }
    init();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_sm1_07', { ano, mes, jornada });
  }, [filtersReady, ano, mes, jornada]);

  const openDrilldown = async (title: string, rowId: string | number, fecha: string | null) => {
    setModalTitle(title);
    setModalLoading(true);
    setShowModal(true);
    setModalFilter('');
    try {
      let url = `/api/informes/sm1-07/details?ano=${ano}&mes=${encodeURIComponent(mes)}&jornada=${encodeURIComponent(jornada)}&view=${viewType}&rowId=${rowId}`;
      if (fecha) url += `&fecha=${encodeURIComponent(fecha)}`;

      const res = await fetch(url);
      if (res.ok) {
        const d = await res.json();
        setModalRecords(d.records || []);
      }
    } catch (e) {
      console.error('Error in SM1-07 drilldown:', e);
    } finally {
      setModalLoading(false);
    }
  };

  const copyToClipboard = () => {
    const table = document.getElementById('table-sm107');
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

  const filteredModalRecords = modalRecords.filter(r => {
    if (!modalFilter) return true;
    const q = modalFilter.toLowerCase();
    return (
      (r.exp || '').toLowerCase().includes(q) ||
      (r.medico || '').toLowerCase().includes(q) ||
      (r.prof || '').toLowerCase().includes(q) ||
      (r.diagnosticos || '').toLowerCase().includes(q) ||
      (r.fecha || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#f8fafc] dark:bg-[#0b132b] text-slate-800 dark:text-slate-100 overflow-hidden font-sans">
      {/* Top Header / Bar */}
      <div className="flex-none px-4 py-2.5 bg-white dark:bg-[#111c44] border-b border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[3px] bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <Heart className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Informe SM1-07
              </h1>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[3px] bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 uppercase tracking-wider">
                Salud Mental
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Formulario de Registro Diario de Atenciones en Salud Mental • Hospital Santa Catalina
            </p>
          </div>
        </div>

        {/* Filters and Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* View Toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-900 p-0.5 rounded-[3px] border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => {
                setViewType('anversa');
                loadReport(ano, mes, jornada, 'anversa');
              }}
              className={`px-3 py-1 text-xs font-bold rounded-[3px] transition-all flex items-center gap-1.5 ${
                viewType === 'anversa'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              ANVERSA (ATENCIONES)
            </button>
            <button
              onClick={() => {
                setViewType('reversa');
                loadReport(ano, mes, jornada, 'reversa');
              }}
              className={`px-3 py-1 text-xs font-bold rounded-[3px] transition-all flex items-center gap-1.5 ${
                viewType === 'reversa'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              REVERSA (ACTIVIDADES / DIAGS)
            </button>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded-[3px] border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Año:</span>
            <select
              value={ano}
              onChange={e => {
                const a = parseInt(e.target.value, 10);
                setAno(a);
                loadReport(a, mes, jornada, viewType);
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
                loadReport(ano, m, jornada, viewType);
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
                loadReport(ano, mes, j, viewType);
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

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 p-2 sm:p-3 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 bg-white dark:bg-[#111c44] border border-slate-300 dark:border-slate-800 shadow-sm rounded-[3px] overflow-auto table-responsive-container">
          <div className="bg-slate-800 text-white px-3 py-1.5 flex justify-between items-center sticky left-0 z-30">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {viewType === 'anversa' ? 'VISTA ANVERSA — ATENCIONES POR EDAD Y CONDICIÓN' : 'VISTA REVERSA — ACTIVIDADES Y DIAGNÓSTICOS SM'} • {mes} {ano}
            </span>
            <span className="text-[10px] opacity-80">Jornada: {jornada}</span>
          </div>

          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-8 h-8 text-rose-500 animate-spin" />
              <p className="text-sm font-semibold text-slate-500">Cargando reporte SM1-07...</p>
            </div>
          ) : (
            <table
              id="table-sm107"
              className="w-full table-crosshair table-custom-font table-fixed text-center border-collapse border border-slate-300 dark:border-slate-700"
              style={{ minWidth: `${(viewType === 'anversa' ? 270 : 230) + fechasDetalle.length * 32 + 64}px` }}
            >
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs">
                  <th
                    className="sticky top-0 left-0 z-40 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 morb-group-divider px-2.5 py-2 text-left font-black w-[230px] min-w-[230px] max-w-[230px]"
                  >
                    CONCEPTO / ATENCIONES
                  </th>
                  {viewType === 'anversa' && (
                    <th
                      className="sticky top-0 left-[230px] z-40 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 morb-group-divider px-1 py-2 text-center font-black w-[40px] min-w-[40px]"
                    >
                      CN
                    </th>
                  )}
                  {fechasDetalle.map((f, fIdx) => (
                    <th
                      key={f.formatted}
                      className={`sticky top-0 z-20 bg-slate-50 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 px-1 py-1 text-center w-[36px] min-w-[36px] ${
                        fIdx === fechasDetalle.length - 1 ? 'morb-group-divider' : ''
                      }`}
                    >
                      <div className="flex flex-col items-center">
                        <span className="font-bold text-[12px]">{f.day}</span>
                        <span className="text-[9px] font-semibold text-slate-400">{f.initial}</span>
                      </div>
                    </th>
                  ))}
                  <th
                    className="sticky top-0 z-20 bg-blue-100 dark:bg-blue-950/80 border border-blue-300 dark:border-blue-700 px-2 py-2 text-xs font-black text-blue-900 dark:text-blue-200 w-[64px]"
                  >
                    TOTAL
                  </th>
                </tr>
              </thead>
              <tbody>
                {viewType === 'anversa' ? (
                  // ANVERSA ROWS
                  RANGES_ANVERSA.map(range => {
                    let rowSum = 0;
                    return (
                      <tr
                        key={range.id}
                        className="hover:bg-rose-50/30 dark:hover:bg-rose-950/10 text-xs transition"
                      >
                        <td className="concept-cell-wrap sticky left-0 z-20 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 morb-group-divider px-2.5 py-1.5 text-left font-semibold text-slate-800 dark:text-slate-200 w-[230px] min-w-[230px] max-w-[230px] whitespace-normal break-words leading-snug">
                          {range.label}
                        </td>
                        <td className="sticky left-[230px] z-20 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 morb-group-divider px-1 py-1.5 text-center font-bold text-slate-600 dark:text-slate-400">
                          {range.type}
                        </td>
                        {fechasDetalle.map((f, fIdx) => {
                          const val = anversaData[range.id]?.[f.formatted] || 0;
                          rowSum += val;
                          const hasData = val > 0;
                          return (
                            <td
                              key={f.formatted}
                              onClick={() =>
                                hasData &&
                                openDrilldown(
                                  `${range.label} (${range.type}) - ${f.formatted}`,
                                  range.id,
                                  f.formatted
                                )
                              }
                              className={`border border-slate-300 dark:border-slate-700 px-1 py-1 text-xs transition ${
                                fIdx === fechasDetalle.length - 1 ? 'morb-group-divider' : ''
                              } ${
                                hasData
                                  ? 'font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-900/60'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            >
                              {val || '·'}
                            </td>
                          );
                        })}
                        {/* Row Total */}
                        <td
                          onClick={() =>
                            rowSum > 0 &&
                            openDrilldown(`${range.label} (${range.type}) - TOTAL MES`, range.id, null)
                          }
                          className={`border border-blue-300 dark:border-blue-700 px-1 py-1 text-xs font-black bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300 ${
                            rowSum > 0 ? 'cursor-pointer hover:bg-blue-100' : ''
                          }`}
                        >
                          {rowSum}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  // REVERSA ROWS: Activities + Diagnoses
                  <>
                    <tr>
                      <td
                        colSpan={1 + fechasDetalle.length + 1}
                        className="sticky left-0 z-20 bg-[#facc15] dark:bg-amber-600 text-black dark:text-white text-xs font-black uppercase text-left px-3 py-1.5 shadow-sm"
                      >
                        ACTIVIDADES DE SALUD MENTAL
                      </td>
                    </tr>
                    {actDefs.map(act => {
                      let actSum = 0;
                      return (
                        <tr
                          key={act.session}
                          className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 text-xs transition ${
                            act.isParticipants ? 'bg-slate-50/60 dark:bg-slate-900/40 italic' : ''
                          }`}
                        >
                          <td className={`${((act.label || '').length + (act.code ? act.code.length + 3 : 0)) > 30 ? 'concept-cell-compact' : 'concept-cell-wrap'} sticky left-0 z-20 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 morb-group-divider px-2.5 py-1.5 text-left font-semibold text-slate-800 dark:text-slate-200 w-[230px] min-w-[230px] max-w-[230px] whitespace-normal break-words leading-snug`}>
                            {act.label} {act.code ? `(${act.code})` : ''}
                          </td>
                          {fechasDetalle.map((f, fIdx) => {
                            const val = reversaActivities[act.session]?.[f.formatted] || 0;
                            actSum += val;
                            const hasData = val > 0;
                            return (
                              <td
                                key={f.formatted}
                                onClick={() =>
                                  hasData &&
                                  openDrilldown(`${act.label} - ${f.formatted}`, act.session, f.formatted)
                                }
                                className={`border border-slate-300 dark:border-slate-700 px-1 py-1 text-xs transition ${
                                  fIdx === fechasDetalle.length - 1 ? 'morb-group-divider' : ''
                                } ${
                                  hasData
                                    ? 'font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 cursor-pointer hover:bg-rose-100'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              >
                                {val || '·'}
                              </td>
                            );
                          })}
                          <td
                            onClick={() =>
                              actSum > 0 &&
                              openDrilldown(`${act.label} - TOTAL MES`, act.session, null)
                            }
                            className={`border border-blue-300 dark:border-blue-700 px-1 py-1 text-xs font-black bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300 ${
                              actSum > 0 ? 'cursor-pointer hover:bg-blue-100' : ''
                            }`}
                          >
                            {actSum}
                          </td>
                        </tr>
                      );
                    })}
                  </>
                )}
              </tbody>

              {/* TOTAL GENERAL FOOTER */}
              <tfoot className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-black text-xs sticky bottom-0 z-30 shadow-md">
                <tr>
                  <td className="sticky left-0 z-40 bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 morb-group-divider px-2.5 py-2 text-right">
                    TOTAL GENERAL
                  </td>
                  {viewType === 'anversa' && (
                    <td className="sticky left-[230px] z-40 bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 morb-group-divider"></td>
                  )}
                  {(() => {
                    let grandTotal = 0;
                    return (
                      <>
                        {fechasDetalle.map(f => {
                          let daySum = 0;
                          if (viewType === 'anversa') {
                            RANGES_ANVERSA.forEach(r => {
                              daySum += anversaData[r.id]?.[f.formatted] || 0;
                            });
                          } else {
                            actDefs.forEach(a => {
                              if (!a.isParticipants) {
                                daySum += reversaActivities[a.session]?.[f.formatted] || 0;
                              }
                            });
                          }
                          grandTotal += daySum;
                          return (
                            <td
                              key={f.formatted}
                              className="border border-slate-300 dark:border-slate-700 px-1 py-1.5 text-center text-rose-700 dark:text-rose-400"
                            >
                              {daySum}
                            </td>
                          );
                        })}
                        <td className="border border-blue-400 dark:border-blue-600 px-2 py-1.5 text-center bg-blue-200 dark:bg-blue-900 text-blue-950 dark:text-white font-black text-sm">
                          {grandTotal}
                        </td>
                      </>
                    );
                  })()}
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
                <p className="text-[11px] text-rose-300">
                  Registros Globales • Salud Mental • {mes} {ano}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-7 h-7 rounded-[3px] bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Search Bar */}
            <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar paciente, médico o diagnóstico..."
                  value={modalFilter}
                  onChange={e => setModalFilter(e.target.value)}
                  className="w-full pl-8 pr-3 py-1 text-xs rounded-[3px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-rose-500"
                />
              </div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Total Registros: {filteredModalRecords.length}
              </span>
            </div>

            {/* Modal Table */}
            <div className="flex-1 overflow-auto p-4">
              {modalLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                  <RefreshCw className="w-6 h-6 animate-spin text-rose-500" />
                  <span className="text-xs">Cargando registros de pacientes...</span>
                </div>
              ) : filteredModalRecords.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No se encontraron atenciones registradas para este filtro.
                </div>
              ) : (
                <table className="w-full text-xs text-left border-collapse border border-slate-300 dark:border-slate-700">
                  <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    <tr>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700">Fecha</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700">Expediente</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-center">Sexo</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-center">Edad</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-center">Cond</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700">Profesional</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700">Diagnósticos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredModalRecords.map((item, idx) => (
                      <tr
                        key={idx}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800"
                      >
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                          {item.fecha}
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 font-semibold text-rose-600 dark:text-rose-400">
                          {item.exp}
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-center">
                          {item.sexo}
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-center font-bold">
                          {item.edad}
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-center font-bold">
                          {item.cond}
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          <div>{item.medico}</div>
                          <span className="text-[10px] text-slate-400 uppercase font-mono">{item.prof}</span>
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 font-medium text-[11px] text-slate-700 dark:text-slate-300">
                          {item.diagnosticos}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
