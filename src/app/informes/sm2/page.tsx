'use client';
import { showAlert } from '@/lib/swal';

import React, { useState, useEffect, useCallback } from 'react';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  FileSpreadsheet,
  Printer,
  RefreshCw,
  Activity,
  Layers,
  HeartHandshake,
} from 'lucide-react';

interface RowData {
  n: number;
  label: string;
  values: Record<string, { n: number; s: number }>;
  row_total: { n: number; s: number };
}

const PROF_HEADERS = [
  { key: 'psicologo', label: 'PSICÓLOGO' },
  { key: 'medico_general', label: 'MÉDICO GENERAL' },
  { key: 'psiquiatra', label: 'PSIQUIATRA' },
  { key: 'trabajador_social', label: 'TRABAJADOR SOCIAL' },
  { key: 'abogado', label: 'ABOGADO' },
  { key: 'auxiliar_enfermeria', label: 'AUXILIAR ENFERMERÍA' },
  { key: 'licenciada_enfermeria', label: 'LIC. ENFERMERÍA' },
  { key: 'otros', label: 'OTROS' },
];

export default function SM2Page() {
  const [anos, setAnos] = useState<number[]>([2027, 2026, 2025, 2024]);
  const [ano, setAno] = useState<number>(2027);
  const [meses, setMeses] = useState<string[]>([]);
  const [mes, setMes] = useState<string>('ENERO');
  const [jornadas, setJornadas] = useState<string[]>(['TODAS', 'MATUTINA', 'VESPERTINA', 'FIN DE SEMANA']);
  const [jornada, setJornada] = useState<string>('TODAS');

  const [reportData, setReportData] = useState<RowData[]>([]);
  const [totals, setTotals] = useState<Record<string, { n: number; s: number }>>({});
  const [totalGeneral, setTotalGeneral] = useState<{ n: number; s: number }>({ n: 0, s: 0 });
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(
    async (selectedAno?: number, selectedMes?: string, selectedJornada?: string) => {
      setLoading(true);
      try {
        const qAno = selectedAno || ano;
        const qMes = selectedMes || mes;
        const qJornada = selectedJornada || jornada;

        const res = await fetch(
          `/api/informes/sm2?ano=${qAno}&mes=${encodeURIComponent(qMes)}&jornada=${encodeURIComponent(qJornada)}`
        );
        if (res.ok) {
          const data = await res.json();
          setAnos(data.anos || []);
          setAno(data.ano);
          setMeses(data.meses || []);
          setMes(data.mes);
          setJornadas(data.jornadas || ['TODAS', 'MATUTINA', 'VESPERTINA', 'FIN DE SEMANA']);
          setJornada(data.jornada);
          setReportData(data.reportData || []);
          setTotals(data.totals || {});
          setTotalGeneral(data.totalGeneral || { n: 0, s: 0 });
        }
      } catch (err) {
        console.error('Error fetching SM2:', err);
      } finally {
        setLoading(false);
      }
    },
    [ano, mes, jornada]
  );

  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{ ano?: number; mes?: string; jornada?: string }>('cis_filters_sm2');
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
        console.error('Error fetching periodos in SM2:', e);
      }
      if (isMounted) setFiltersReady(true);
      loadReport();
    }
    init();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_sm2', { ano, mes, jornada });
  }, [filtersReady, ano, mes, jornada]);

  const copyToClipboard = () => {
    const table = document.getElementById('table-sm2');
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
      showAlert('¡Datos del informe SM2 copiados al portapapeles!');
    });
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#f8fafc] dark:bg-[#0b132b] text-slate-800 dark:text-slate-100 overflow-hidden font-sans">
      {/* Top Header / Bar */}
      <div className="flex-none px-4 py-2.5 bg-white dark:bg-[#111c44] border-b border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[3px] bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-600 dark:text-teal-400">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Informe SM2
              </h1>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-[3px] bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 uppercase tracking-wider">
                Salud Mental • Actividades por Profesional
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Consolidado Mensual de Actividades de Salud Mental según Profesión • Hospital Santa Catalina
            </p>
          </div>
        </div>

        {/* Filters and Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded-[3px] border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Año:</span>
            <select
              value={ano}
              onChange={e => {
                const a = parseInt(e.target.value, 10);
                setAno(a);
                loadReport(a, mes, jornada);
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
                loadReport(ano, m, jornada);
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
                loadReport(ano, mes, j);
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
      <div className="flex-1 p-3 overflow-auto">
        <div className="bg-white dark:bg-[#111c44] border border-slate-300 dark:border-slate-800 shadow-sm rounded-[3px] overflow-auto max-h-full table-responsive-container">
          <div className="bg-slate-800 text-white px-3 py-1.5 flex justify-between items-center sticky left-0 z-30">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              SM2: ACTIVIDADES DE SALUD MENTAL • {mes} {ano}
            </span>
            <span className="text-[10px] opacity-80">Jornada: {jornada}</span>
          </div>

          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-8 h-8 text-teal-500 animate-spin" />
              <p className="text-sm font-semibold text-slate-500">Cargando reporte SM2...</p>
            </div>
          ) : (
            <table
              id="table-sm2"
              className="table-crosshair table-custom-font w-full text-center border-collapse border border-slate-300 dark:border-slate-700"
              style={{ minWidth: '950px' }}
            >
              <thead>
                <tr className="bg-slate-800 text-white text-xs">
                  <th
                    rowSpan={2}
                    className="sticky top-0 left-0 z-40 bg-slate-800 border border-slate-600 px-2 py-2 text-center font-black w-[40px]"
                  >
                    Nº
                  </th>
                  <th
                    rowSpan={2}
                    className="sticky top-0 left-[40px] z-40 bg-slate-800 border border-slate-600 px-3 py-2 text-left font-black w-[280px]"
                  >
                    ACTIVIDADES
                  </th>
                  {PROF_HEADERS.map(ph => (
                    <th
                      key={ph.key}
                      colSpan={2}
                      className="sticky top-0 z-20 bg-slate-800 border border-slate-600 px-2 py-1.5 text-[10px] font-black uppercase"
                    >
                      {ph.label}
                    </th>
                  ))}
                  <th
                    colSpan={2}
                    className="sticky top-0 z-20 bg-slate-900 border border-slate-600 px-2 py-1.5 text-xs font-black uppercase text-amber-300"
                  >
                    TOTAL
                  </th>
                </tr>
                <tr className="bg-slate-700 text-white text-[10px] font-bold">
                  {PROF_HEADERS.map(ph => (
                    <React.Fragment key={ph.key}>
                      <th className="sticky top-[27px] z-20 bg-slate-700 border border-slate-600 px-1 py-1 w-[38px]">
                        N
                      </th>
                      <th className="sticky top-[27px] z-20 bg-slate-700 border border-slate-600 px-1 py-1 w-[38px]">
                        SUBS.
                      </th>
                    </React.Fragment>
                  ))}
                  <th className="sticky top-[27px] z-20 bg-slate-900 border border-slate-600 px-1 py-1 w-[45px] text-amber-300">
                    N
                  </th>
                  <th className="sticky top-[27px] z-20 bg-slate-900 border border-slate-600 px-1 py-1 w-[45px] text-amber-300">
                    SUBS.
                  </th>
                </tr>
              </thead>
              <tbody>
                {reportData.map(row => (
                  <tr
                    key={row.n}
                    className="hover:bg-teal-50/30 dark:hover:bg-teal-950/10 text-xs transition"
                  >
                    <td className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-2 py-1.5 text-center font-bold text-slate-500 dark:text-slate-400">
                      {row.n}
                    </td>
                    <td className="sticky left-[40px] z-10 bg-white dark:bg-slate-900 border-r-2 border-l border-y border-slate-400 dark:border-slate-700 px-3 py-1.5 text-left font-semibold text-slate-800 dark:text-slate-200">
                      {row.label}
                    </td>

                    {PROF_HEADERS.map(ph => {
                      const val = row.values[ph.key] || { n: 0, s: 0 };
                      return (
                        <React.Fragment key={ph.key}>
                          <td
                            className={`border border-slate-300 dark:border-slate-700 px-1 py-1 text-xs ${
                              val.n > 0
                                ? 'font-bold text-teal-700 dark:text-teal-300 bg-teal-50/60 dark:bg-teal-950/30'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          >
                            {val.n || '·'}
                          </td>
                          <td
                            className={`border border-slate-300 dark:border-slate-700 px-1 py-1 text-xs ${
                              val.s > 0
                                ? 'font-bold text-teal-700 dark:text-teal-300 bg-teal-50/60 dark:bg-teal-950/30'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          >
                            {val.s || '·'}
                          </td>
                        </React.Fragment>
                      );
                    })}

                    {/* Row Total */}
                    <td
                      className={`border border-slate-400 dark:border-slate-600 px-1 py-1 text-xs font-black bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300 ${
                        row.row_total.n > 0 ? '' : 'text-slate-400'
                      }`}
                    >
                      {row.row_total.n || '·'}
                    </td>
                    <td
                      className={`border border-slate-400 dark:border-slate-600 px-1 py-1 text-xs font-black bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300 ${
                        row.row_total.s > 0 ? '' : 'text-slate-400'
                      }`}
                    >
                      {row.row_total.s || '·'}
                    </td>
                  </tr>
                ))}
              </tbody>

              {/* TOTALS FOOTER */}
              <tfoot className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-black text-xs sticky bottom-0 z-30 shadow-md">
                <tr>
                  <td
                    colSpan={2}
                    className="sticky left-0 z-20 bg-slate-200 dark:bg-slate-800 border border-slate-400 dark:border-slate-700 px-3 py-2 text-right uppercase tracking-wider"
                  >
                    TOTALES
                  </td>
                  {PROF_HEADERS.map(ph => {
                    const t = totals[ph.key] || { n: 0, s: 0 };
                    return (
                      <React.Fragment key={ph.key}>
                        <td className="border border-slate-300 dark:border-slate-700 px-1 py-1.5 text-center text-teal-700 dark:text-teal-400">
                          {t.n || 0}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 px-1 py-1.5 text-center text-teal-700 dark:text-teal-400">
                          {t.s || 0}
                        </td>
                      </React.Fragment>
                    );
                  })}
                  <td className="border border-blue-400 dark:border-blue-600 px-2 py-1.5 text-center bg-blue-200 dark:bg-blue-900 text-blue-950 dark:text-white font-black text-sm">
                    {totalGeneral.n || 0}
                  </td>
                  <td className="border border-blue-400 dark:border-blue-600 px-2 py-1.5 text-center bg-blue-200 dark:bg-blue-900 text-blue-950 dark:text-white font-black text-sm">
                    {totalGeneral.s || 0}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
