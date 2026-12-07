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
  ChevronDown,
} from 'lucide-react';

interface RowDef {
  id: string;
  code: string;
  label: string;
  diag: string | string[];
}

interface SectionDef {
  title: string;
  side: 'obverso' | 'reverso';
  rows: RowDef[];
}

interface DetailItem {
  fecha: string;
  exp: string;
  sexo: string;
  edad: string;
  diagnostico: string;
  medico: string;
}

export default function Trans2Page() {
  const [anos, setAnos] = useState<number[]>([2027, 2026, 2025, 2024]);
  const [ano, setAno] = useState<number>(2027);
  const [meses, setMeses] = useState<string[]>([]);
  const [mes, setMes] = useState<string>('ENERO');
  const [semanasMes, setSemanasMes] = useState<number[]>([]);
  const [sections, setSections] = useState<SectionDef[]>([]);
  const [results, setResults] = useState<Record<string, Record<number, any>>>({});
  const [activeSide, setActiveSide] = useState<'obverso' | 'reverso'>('obverso');
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalSemana, setModalSemana] = useState<number>(0);
  const [modalDetails, setModalDetails] = useState<DetailItem[]>([]);
  const [modalSummaryByDay, setModalSummaryByDay] = useState<Record<string, number>>({});
  const [modalLoading, setModalLoading] = useState(false);
  const [modalFilter, setModalFilter] = useState('');

  const loadReport = useCallback(async (selectedAno?: number, selectedMes?: string) => {
    setLoading(true);
    try {
      const qAno = selectedAno || ano;
      const qMes = selectedMes || mes;
      const res = await fetch(`/api/informes/trans-2?ano=${qAno}&mes=${encodeURIComponent(qMes)}`);
      if (res.ok) {
        const data = await res.json();
        setAnos(data.anos || []);
        setAno(data.anoDefault);
        setMeses(data.meses || []);
        setMes(data.mesDefault);
        setSemanasMes(data.semanasMes || []);
        setSections(data.sections || []);
        setResults(data.results || {});
      }
    } catch (err) {
      console.error('Error fetching TRANS-2:', err);
    } finally {
      setLoading(false);
    }
  }, [ano, mes]);

  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{ ano?: number; mes?: string }>('cis_filters_trans_2');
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
        console.error('Error fetching periodos in TRANS-2:', e);
      }
      if (isMounted) setFiltersReady(true);
      loadReport();
    }
    init();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_trans_2', { ano, mes });
  }, [filtersReady, ano, mes]);

  const handleAnoChange = (newAno: number) => {
    setAno(newAno);
    loadReport(newAno, mes);
  };

  const handleMesChange = (newMes: string) => {
    setMes(newMes);
    loadReport(ano, newMes);
  };

  const openDrilldown = async (rowId: string, range: string, se: number, rowLabel: string) => {
    setModalTitle(rowLabel);
    setModalSemana(se);
    setModalLoading(true);
    setShowModal(true);
    setModalFilter('');
    try {
      const res = await fetch(
        `/api/informes/trans-2/details?ano=${ano}&se=${se}&row_id=${rowId}&range=${range}`
      );
      if (res.ok) {
        const d = await res.json();
        setModalDetails(d.details || []);
        setModalSummaryByDay(d.summaryByDay || {});
      }
    } catch (e) {
      console.error('Error fetching TRANS-2 drilldown:', e);
    } finally {
      setModalLoading(false);
    }
  };

  const copyToClipboard = () => {
    const table = document.getElementById('table-trans2');
    if (!table) return;

    const rows = table.querySelectorAll('tbody tr');
    let text = '';
    rows.forEach(r => {
      const cols = r.querySelectorAll('td');
      if (cols.length <= 1) return; // Skip section header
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

  const filteredModalDetails = modalDetails.filter(d => {
    if (!modalFilter) return true;
    const q = modalFilter.toLowerCase();
    return (
      d.diagnostico.toLowerCase().includes(q) ||
      d.medico.toLowerCase().includes(q) ||
      d.exp.toLowerCase().includes(q) ||
      d.fecha.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#f8fafc] dark:bg-[#0b132b] text-slate-800 dark:text-slate-100 overflow-hidden font-sans">
      {/* Top Header / Bar */}
      <div className="flex-none px-4 py-2.5 bg-white dark:bg-[#111c44] border-b border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[3px] bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Informe TRANS-2
              </h1>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[3px] bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                Vigilancia Epidemiológica
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Formulario de Notificación Semanal de Alerta (Mensual) • Hospital Santa Catalina
            </p>
          </div>
        </div>

        {/* Filters and Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded-[3px] border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Año:</span>
            <select
              value={ano}
              onChange={e => handleAnoChange(parseInt(e.target.value, 10))}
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
              onChange={e => handleMesChange(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              {meses.map(m => (
                <option key={m} value={m} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Toggle Anverso / Reverso */}
          <div className="flex bg-slate-100 dark:bg-slate-900 p-0.5 rounded-[3px] border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveSide('obverso')}
              className={`px-3 py-1 text-xs font-bold rounded-[3px] transition-all flex items-center gap-1.5 ${
                activeSide === 'obverso'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              ANVERSO (PARTE A)
            </button>
            <button
              onClick={() => setActiveSide('reverso')}
              className={`px-3 py-1 text-xs font-bold rounded-[3px] transition-all flex items-center gap-1.5 ${
                activeSide === 'reverso'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              REVERSO (PARTE B)
            </button>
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

      {/* Main Content Area: Table Container */}
      <div className="flex-1 p-3 overflow-auto">
        <div className="bg-white dark:bg-[#111c44] border border-slate-300 dark:border-slate-800 shadow-sm rounded-[3px] overflow-auto max-h-full table-responsive-container">
          <div className="bg-slate-800 text-white px-3 py-1.5 flex justify-between items-center sticky left-0 z-30">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {activeSide === 'obverso' ? 'PARTE A: ANVERSO' : 'PARTE B: REVERSO'} — {mes} {ano}
            </span>
            <span className="text-[10px] opacity-80">
              {activeSide === 'obverso' ? 'Notificación Obligatoria' : 'Zoonosis / Vectoriales / ITS'}
            </span>
          </div>

          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
              <p className="text-sm font-semibold text-slate-500">Cargando reporte TRANS-2...</p>
            </div>
          ) : (
            <table
              id="table-trans2"
              className="table-crosshair table-custom-font w-full text-center border-collapse border border-slate-300 dark:border-slate-700"
              style={{ minWidth: `${300 + semanasMes.length * 200}px` }}
            >
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 text-xs">
                  <th
                    rowSpan={2}
                    className="sticky top-0 left-0 z-40 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2 py-2 text-[10px] font-black w-[70px]"
                  >
                    CÓDIGO
                  </th>
                  <th
                    rowSpan={2}
                    className="sticky top-0 left-[70px] z-40 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-2 text-left text-xs font-black min-w-[240px]"
                  >
                    ENFERMEDADES / EVENTOS
                  </th>
                  {semanasMes.map(se => (
                    <th
                      key={se}
                      colSpan={4}
                      className="sticky top-0 z-20 bg-slate-200 dark:bg-slate-800 border-x-2 border-b border-t border-slate-400 dark:border-slate-600 px-2 py-1.5 text-xs font-black"
                    >
                      SEMANA No. {se}
                    </th>
                  ))}
                  <th
                    rowSpan={2}
                    className="sticky top-0 z-20 bg-slate-300 dark:bg-slate-700 border border-slate-400 dark:border-slate-600 px-2 py-2 text-[11px] font-black w-[70px]"
                  >
                    TOTAL MES
                  </th>
                </tr>
                <tr className="bg-slate-50 dark:bg-slate-900 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                  {semanasMes.map(se => (
                    <React.Fragment key={se}>
                      <th className="sticky top-[31px] z-20 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-1 py-1 w-[45px]">
                        &lt;1
                      </th>
                      <th className="sticky top-[31px] z-20 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-1 py-1 w-[45px]">
                        1-4
                      </th>
                      <th className="sticky top-[31px] z-20 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-1 py-1 w-[45px]">
                        5-14
                      </th>
                      <th className="sticky top-[31px] z-20 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-1 py-1 w-[45px]">
                        15+
                      </th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sections
                  .filter(sec => sec.side === activeSide)
                  .map((section, sIdx) => (
                    <React.Fragment key={sIdx}>
                      {/* Section Header */}
                      <tr>
                        <td
                          colSpan={2 + semanasMes.length * 4 + 1}
                          className="sticky left-0 z-20 bg-[#facc15] dark:bg-amber-600 text-black dark:text-white text-xs font-black uppercase text-left px-3 py-1.5 shadow-sm"
                        >
                          {section.title}
                        </td>
                      </tr>

                      {/* Section Rows */}
                      {section.rows.map(row => {
                        let totalMesFila = 0;
                        return (
                          <tr
                            key={row.id}
                            className="hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 text-xs transition"
                          >
                            <td className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2 py-1 text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                              {row.code}
                            </td>
                            <td className="sticky left-[70px] z-10 bg-white dark:bg-slate-900 border-r-2 border-l border-y border-slate-400 dark:border-slate-700 px-3 py-1 text-left font-semibold text-slate-800 dark:text-slate-200">
                              {row.label}
                            </td>

                            {semanasMes.map(se => {
                              const cellData = results[row.id]?.[se] || {
                                less_1: 0,
                                '1_4': 0,
                                '5_14': 0,
                                '15_plus': 0,
                                total: 0,
                              };
                              totalMesFila += cellData.total || 0;

                              const rangesList: Array<{ key: string; val: number }> = [
                                { key: 'less_1', val: cellData.less_1 || 0 },
                                { key: '1_4', val: cellData['1_4'] || 0 },
                                { key: '5_14', val: cellData['5_14'] || 0 },
                                { key: '15_plus', val: cellData['15_plus'] || 0 },
                              ];

                              return (
                                <React.Fragment key={se}>
                                  {rangesList.map(({ key, val }) => {
                                    const hasData = val > 0;
                                    return (
                                      <td
                                        key={key}
                                        onClick={() => hasData && openDrilldown(row.id, key, se, row.label)}
                                        className={`border border-slate-300 dark:border-slate-700 px-1 py-1 text-xs font-bold transition ${
                                          hasData
                                            ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 cursor-pointer hover:bg-blue-200 dark:hover:bg-blue-800'
                                            : 'text-slate-300 dark:text-slate-600'
                                        }`}
                                      >
                                        {val || 0}
                                      </td>
                                    );
                                  })}
                                </React.Fragment>
                              );
                            })}

                            {/* Total Mes Fila */}
                            <td
                              className={`border border-slate-400 dark:border-slate-600 px-2 py-1 font-black text-xs ${
                                totalMesFila > 0
                                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white'
                                  : 'text-slate-400 dark:text-slate-600'
                              }`}
                            >
                              {totalMesFila}
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Drilldown Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] animate-in fade-in">
          <div className="bg-white dark:bg-[#111c44] border border-slate-300 dark:border-slate-700 rounded-[3px] shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider">{modalTitle}</h3>
                <p className="text-[11px] text-indigo-300">
                  Casos de la Semana Epidemiológica No. {modalSemana} • Mes: {mes} {ano}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-7 h-7 rounded-[3px] bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary By Day Badges */}
            {Object.keys(modalSummaryByDay).length > 0 && (
              <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Casos por Fecha:</span>
                {Object.entries(modalSummaryByDay).map(([day, count]) => (
                  <span
                    key={day}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-[3px] bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                  >
                    {day}: <strong>{count}</strong>
                  </span>
                ))}
              </div>
            )}

            {/* Modal Search Bar */}
            <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filtrar por paciente, médico o diagnóstico..."
                  value={modalFilter}
                  onChange={e => setModalFilter(e.target.value)}
                  className="w-full pl-8 pr-3 py-1 text-xs rounded-[3px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Total Registros: {filteredModalDetails.length}
              </span>
            </div>

            {/* Modal Table */}
            <div className="flex-1 overflow-auto p-4">
              {modalLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                  <RefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
                  <span className="text-xs">Cargando registros del informe...</span>
                </div>
              ) : filteredModalDetails.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No se encontraron casos registrados con los filtros aplicados.
                </div>
              ) : (
                <table className="w-full text-xs text-left border-collapse border border-slate-300 dark:border-slate-700">
                  <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    <tr>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700">Fecha</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700">Expediente</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-center">Sexo</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-center">Edad</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700">Diagnóstico</th>
                      <th className="py-1.5 px-3 border border-slate-300 dark:border-slate-700">Médico</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredModalDetails.map((item, idx) => (
                      <tr
                        key={idx}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800"
                      >
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 font-mono text-[11px]">
                          {item.fecha}
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 font-semibold text-indigo-600 dark:text-indigo-400">
                          {item.exp}
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-center">
                          {item.sexo}
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-center font-bold">
                          {item.edad}
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 font-medium">
                          {item.diagnostico}
                        </td>
                        <td className="py-1.5 px-3 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {item.medico}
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
