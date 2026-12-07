'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Printer,
  Copy,
  FileSpreadsheet,
  AlertTriangle,
  X,
  Stethoscope,
  Calendar,
  Check,
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface AlertaRow {
  label: string;
  less_1: number;
  '1_4': number;
  '5_14': number;
  '15_plus': number;
  total: number;
  is_cold_chain?: boolean;
}

interface CaseDetail {
  fecha: string;
  exp: string;
  sexo: string;
  edad: string;
  diagnostico: string;
  medico: string;
}

export default function AlertaSemanalPage() {
  const [loading, setLoading] = useState<boolean>(true);
  const [anos, setAnos] = useState<string[]>(['2027', '2026', '2025', '2024']);
  const [meses, setMeses] = useState<string[]>([]);
  const [semanas, setSemanas] = useState<number[]>([]);

  const [selectedAno, setSelectedAno] = useState<string>('2027');
  const [selectedMes, setSelectedMes] = useState<string>('ENERO');
  const [selectedSe, setSelectedSe] = useState<number>(1);

  const [rows, setRows] = useState<AlertaRow[]>([]);
  const [coldChainStatus, setColdChainStatus] = useState<string>('NORMAL');
  const [fechaInfo, setFechaInfo] = useState<{ start: string; end: string }>({ start: '', end: '' });

  // Fullscreen
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Copy feedback
  const [copied, setCopied] = useState<boolean>(false);
  const [fechaEntrega, setFechaEntrega] = useState<string>('');

  useEffect(() => {
    setFechaEntrega(new Date().toLocaleDateString('es-HN'));
  }, []);

  // Detail Modal
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalLoading, setModalLoading] = useState<boolean>(false);
  const [modalTitle, setModalTitle] = useState<string>('');
  const [modalRangeLabel, setModalRangeLabel] = useState<string>('');
  const [modalCount, setModalCount] = useState<number>(0);
  const [modalDetails, setModalDetails] = useState<CaseDetail[]>([]);
  const [modalSummaryByDay, setModalSummaryByDay] = useState<Record<string, number>>({});

  const fetchData = useCallback(async (silent = false, overrideAno?: string, overrideMes?: string, overrideSe?: number) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      const a = overrideAno || selectedAno;
      const m = overrideMes || selectedMes;
      const s = overrideSe !== undefined ? overrideSe : selectedSe;
      if (a) params.set('ano', a);
      if (m) params.set('mes', m);
      if (s) params.set('se', String(s));

      const res = await fetch(`/api/informes/alerta-semanal?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setAnos(data.anos || []);
        setMeses(data.meses || []);
        setSemanas(data.semanas || []);

        if (data.selectedAno && data.selectedAno !== selectedAno) setSelectedAno(data.selectedAno);
        if (data.selectedMes && data.selectedMes !== selectedMes) setSelectedMes(data.selectedMes);
        if (data.selectedSe && Number(data.selectedSe) !== Number(selectedSe)) setSelectedSe(Number(data.selectedSe));

        setRows(data.results || []);
        setColdChainStatus(data.coldChainStatus || 'NORMAL');
        setFechaInfo(data.fechaInfo || { start: '', end: '' });
      }
    } catch (err) {
      console.error('Error fetching Alerta Semanal data:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [selectedAno, selectedMes, selectedSe]);

  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{ selectedAno?: string; selectedMes?: string; selectedSe?: number }>('cis_filters_alerta_semanal');
    if (saved?.selectedSe) setSelectedSe(saved.selectedSe);
    if (saved?.selectedAno) setSelectedAno(saved.selectedAno);
    if (saved?.selectedMes) setSelectedMes(saved.selectedMes);

    async function init() {
      try {
        const pRes = await fetch('/api/periodos');
        const pData = await pRes.json();
        if (isMounted && pData.success) {
          const validAnos: string[] = Array.isArray(pData.availableYears) ? pData.availableYears.map(String) : [];
          const initAno = (saved?.selectedAno && validAnos.includes(String(saved.selectedAno)))
            ? String(saved.selectedAno)
            : (pData.latestYear || validAnos[0] || String(new Date().getFullYear()));
          const initMes = saved?.selectedMes || pData.latestMonth || 'ENERO';
          setSelectedAno(initAno);
          setSelectedMes(initMes);
          if (validAnos.length) setAnos(validAnos);
          setFiltersReady(true);
          return;
        }
      } catch (e) {
        console.error('Error fetching periodos in Alerta Semanal:', e);
      }
      if (isMounted) setFiltersReady(true);
    }
    init();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_alerta_semanal', { selectedAno, selectedMes, selectedSe });
    fetchData(false, selectedAno, selectedMes, selectedSe);
  }, [filtersReady, selectedAno, selectedMes, selectedSe, fetchData]);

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

  const handleCellClick = async (idx: number, range: string, count: number) => {
    if (count <= 0) return;

    setModalOpen(true);
    setModalLoading(true);
    setModalDetails([]);
    setModalSummaryByDay({});

    try {
      const params = new URLSearchParams({
        ano: selectedAno,
        se: String(selectedSe),
        idx: String(idx),
        range,
      });

      const res = await fetch(`/api/informes/alerta-semanal/details?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setModalTitle(data.label);
        setModalRangeLabel(data.range_label);
        setModalCount(data.count);
        setModalDetails(data.details || []);
        setModalSummaryByDay(data.summaryByDay || {});
      }
    } catch (e) {
      console.error('Error fetching alerta details:', e);
    } finally {
      setModalLoading(false);
    }
  };

  const toggleColdChain = async () => {
    const newStatus = coldChainStatus === 'NORMAL' ? 'INTERRUMPIDA' : 'NORMAL';
    setColdChainStatus(newStatus);

    try {
      await fetch('/api/informes/alerta-semanal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ano: selectedAno,
          se: selectedSe,
          status: newStatus,
        }),
      });
    } catch (e) {
      console.error('Error saving cold chain status:', e);
    }
  };

  const copyToClipboard = () => {
    let text = `TELEGRAMA EPIDEMIOLÓGICO SEMANAL\nAÑO: ${selectedAno} | SEMANA: ${selectedSe} (${fechaInfo.start} al ${fechaInfo.end})\n\n`;
    text += `ENFERMEDADES / EVENTOS\t< 1 AÑO\t1 - 4 AÑOS\t5 - 14 AÑOS\t15 Y + AÑOS\tTOTAL\n`;

    rows.forEach(r => {
      if (r.is_cold_chain) {
        text += `${r.label}\t${coldChainStatus}\t${coldChainStatus}\t${coldChainStatus}\t${coldChainStatus}\t-\n`;
      } else {
        text += `${r.label}\t${r.less_1}\t${r['1_4']}\t${r['5_14']}\t${r['15_plus']}\t${r.total}\n`;
      }
    });

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportExcel = () => {
    const dataForSheet: any[] = [];
    dataForSheet.push(['INFORME DE ALERTA EPIDEMIOLÓGICA SEMANAL', `AÑO: ${selectedAno}`, `SE: ${selectedSe}`, `RANGO: ${fechaInfo.start} al ${fechaInfo.end}`]);
    dataForSheet.push([]);
    dataForSheet.push(['ENFERMEDADES/EVENTOS', '< 1 AÑO', '1 - 4 AÑOS', '5 - 14 AÑOS', '15 Y + AÑOS', 'TOTAL']);

    rows.forEach(r => {
      if (r.is_cold_chain) {
        dataForSheet.push([r.label, coldChainStatus, '', '', '', '-']);
      } else {
        dataForSheet.push([r.label, r.less_1, r['1_4'], r['5_14'], r['15_plus'], r.total]);
      }
    });

    const ws = XLSX.utils.aoa_to_sheet(dataForSheet);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `SE_${selectedSe}`);
    XLSX.writeFile(wb, `Alerta_Semanal_${selectedAno}_SE${selectedSe}.xlsx`);
  };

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
          <div className="flex items-center justify-center w-10 h-10 rounded-[3px] bg-gradient-to-tr from-amber-500 via-orange-500 to-red-500 p-0.5 shadow-sm">
            <div className="w-full h-full bg-white dark:bg-slate-900 rounded-[2px] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            </div>
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-none">
              Informe de Alerta Semanal
            </h1>
            <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
              Telegrama Epidemiológico Semanal (Eventos Bajo Vigilancia)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyToClipboard}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[3px] bg-indigo-600 text-white hover:bg-indigo-700 transition shadow-sm"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? '¡Copiado!' : 'Copiar Datos'}
          </button>
          <button
            type="button"
            onClick={() => fetchData()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition shadow-sm"
          >
            <RotateCcw className={`w-3.5 h-3.5 text-amber-500 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </header>

      {/* ── Filters Bar ───────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          {/* Año */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase">AÑO:</span>
            <select
              value={selectedAno}
              onChange={e => setSelectedAno(e.target.value)}
              className="h-8 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-amber-500"
            >
              {anos.map(a => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Mes */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase">MES:</span>
            <select
              value={selectedMes}
              onChange={e => setSelectedMes(e.target.value)}
              className="h-8 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-amber-500"
            >
              {meses.map(m => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Semana Epidemiológica */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase">SE:</span>
            <select
              value={selectedSe}
              onChange={e => setSelectedSe(parseInt(e.target.value, 10))}
              className="h-8 px-2 text-xs font-semibold rounded-[3px] bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 outline-none focus:border-amber-500 min-w-[120px]"
            >
              {semanas.map(s => (
                <option key={s} value={s}>
                  Semana {s}
                </option>
              ))}
            </select>
          </div>

          {fechaInfo.start && (
            <div className="ml-2 px-3 py-1 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-[3px] text-xs">
              <span className="font-semibold text-amber-900 dark:text-amber-200">
                Rango: {fechaInfo.start} al {fechaInfo.end}
              </span>
            </div>
          )}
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
      <div className="flex-1 overflow-auto bg-white dark:bg-slate-900 relative p-4">
        {loading && (
          <div className="absolute inset-0 bg-white/70 dark:bg-slate-950/70 z-30 flex items-center justify-center backdrop-blur-xs">
            <div className="flex items-center gap-2.5 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-[3px] shadow-lg text-slate-800 dark:text-slate-100 text-xs font-semibold">
              <RotateCcw className="w-4 h-4 text-amber-500 animate-spin" />
              Calculando casos de alerta epidemiológica...
            </div>
          </div>
        )}

        <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-[3px] shadow-sm overflow-x-auto table-responsive-container">
          <table className="w-full border-collapse text-xs select-none table-crosshair table-custom-font">
            {/* Table Header */}
            <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 sticky top-0 z-20 shadow-xs">
              <tr>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 text-left font-bold text-xs uppercase tracking-wider w-[46%]"
                >
                  ENFERMEDADES / EVENTOS
                </th>
                <th
                  colSpan={4}
                  className="px-2 py-1.5 text-center font-bold text-xs uppercase border-l border-slate-300 dark:border-slate-700 bg-amber-50/70 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200"
                >
                  NÚMERO DE CASOS POR GRUPO DE EDAD
                </th>
                <th
                  rowSpan={2}
                  className="px-3 py-2.5 text-center font-bold text-xs uppercase border-l border-slate-300 dark:border-slate-700 w-[12%] bg-slate-200 dark:bg-slate-700"
                >
                  TOTAL
                </th>
              </tr>
              <tr className="border-t border-slate-300 dark:border-slate-700">
                <th className="py-1 px-2 text-center font-semibold text-[11px] border-l border-slate-300 dark:border-slate-700 w-[11%]">
                  &lt; 1 AÑO
                </th>
                <th className="py-1 px-2 text-center font-semibold text-[11px] border-l border-slate-300 dark:border-slate-700 w-[11%]">
                  1 - 4 AÑOS
                </th>
                <th className="py-1 px-2 text-center font-semibold text-[11px] border-l border-slate-300 dark:border-slate-700 w-[11%]">
                  5 - 14 AÑOS
                </th>
                <th className="py-1 px-2 text-center font-semibold text-[11px] border-l border-slate-300 dark:border-slate-700 w-[11%]">
                  15 Y + AÑOS
                </th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((row, idx) => {
                if (row.is_cold_chain) {
                  return (
                    <tr key={idx} className="bg-slate-50 dark:bg-slate-800/40">
                      <td className="px-4 py-2 text-left font-bold text-slate-800 dark:text-slate-100">
                        {row.label}
                      </td>
                      <td colSpan={4} className="p-1 text-center border-l border-slate-200 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={toggleColdChain}
                          className={`w-full py-1.5 px-3 rounded-[3px] text-xs font-bold transition shadow-xs ${
                            coldChainStatus === 'NORMAL'
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-rose-600 text-white hover:bg-rose-700'
                          }`}
                        >
                          {coldChainStatus} (Clic para cambiar)
                        </button>
                      </td>
                      <td className="px-3 py-2 text-center text-slate-400 border-l border-slate-200 dark:border-slate-800">
                        -
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={idx} className="hover:bg-amber-50/40 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-2 text-left font-medium text-slate-800 dark:text-slate-100">
                      {row.label}
                    </td>

                    <td
                      onClick={() => handleCellClick(idx, 'less_1', row.less_1)}
                      className={`px-2 py-2 text-center border-l border-slate-200 dark:border-slate-800 transition ${
                        row.less_1 > 0
                          ? 'font-bold text-amber-600 dark:text-amber-400 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/40'
                          : 'text-slate-400'
                      }`}
                    >
                      {row.less_1}
                    </td>

                    <td
                      onClick={() => handleCellClick(idx, '1_4', row['1_4'])}
                      className={`px-2 py-2 text-center border-l border-slate-200 dark:border-slate-800 transition ${
                        row['1_4'] > 0
                          ? 'font-bold text-amber-600 dark:text-amber-400 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/40'
                          : 'text-slate-400'
                      }`}
                    >
                      {row['1_4']}
                    </td>

                    <td
                      onClick={() => handleCellClick(idx, '5_14', row['5_14'])}
                      className={`px-2 py-2 text-center border-l border-slate-200 dark:border-slate-800 transition ${
                        row['5_14'] > 0
                          ? 'font-bold text-amber-600 dark:text-amber-400 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/40'
                          : 'text-slate-400'
                      }`}
                    >
                      {row['5_14']}
                    </td>

                    <td
                      onClick={() => handleCellClick(idx, '15_plus', row['15_plus'])}
                      className={`px-2 py-2 text-center border-l border-slate-200 dark:border-slate-800 transition ${
                        row['15_plus'] > 0
                          ? 'font-bold text-amber-600 dark:text-amber-400 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/40'
                          : 'text-slate-400'
                      }`}
                    >
                      {row['15_plus']}
                    </td>

                    <td
                      onClick={() => handleCellClick(idx, 'total', row.total)}
                      className={`px-3 py-2 text-center border-l border-slate-200 dark:border-slate-800 transition ${
                        row.total > 0
                          ? 'font-black text-slate-900 dark:text-slate-100 bg-amber-50 dark:bg-amber-950/30 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/50'
                          : 'text-slate-400'
                      }`}
                    >
                      {row.total}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Signatures Footer */}
          <div className="grid grid-cols-2 gap-8 p-6 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 text-center">
            <div className="pt-6 border-t border-slate-400 dark:border-slate-600">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                Firma y Sello Responsable
              </p>
            </div>
            <div className="pt-6 border-t border-slate-400 dark:border-slate-600">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                Fecha de Entrega: {fechaEntrega}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Case Detail Modal ────────────────────────────────────── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[3px] border border-slate-300 dark:border-slate-700 shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-2.5">
                <Stethoscope className="w-4 h-4 text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold leading-tight">{modalTitle}</h3>
                  <p className="text-[10px] text-amber-300 mt-0.5">Grupo: {modalRangeLabel}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-[3px] bg-amber-500/20 text-amber-200 border border-amber-400/30 text-xs font-bold">
                  {modalCount} casos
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
            <div className="flex-1 overflow-auto p-4 bg-slate-50 dark:bg-slate-950 space-y-3">
              {/* Day badges */}
              {Object.keys(modalSummaryByDay).length > 0 && (
                <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[3px]">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                    Casos por Día:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(modalSummaryByDay).map(([fecha, count]) => (
                      <span
                        key={fecha}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 text-xs font-medium"
                      >
                        <Calendar className="w-3 h-3 text-amber-500" />
                        {fecha}: <strong>{count}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {modalLoading ? (
                <div className="py-12 flex flex-col items-center justify-center text-slate-400 text-xs">
                  <RotateCcw className="w-6 h-6 text-amber-500 animate-spin mb-2" />
                  Cargando casos detallados...
                </div>
              ) : modalDetails.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  No se encontraron casos registrados para este rango.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-[3px] bg-white dark:bg-slate-900">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[10px] uppercase font-bold tracking-wider">
                      <tr>
                        <th className="px-3 py-2 w-10 text-center">#</th>
                        <th className="px-3 py-2">Fecha</th>
                        <th className="px-3 py-2">Expediente</th>
                        <th className="px-3 py-2">Edad / Sexo</th>
                        <th className="px-3 py-2">Médico</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {modalDetails.map((c, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                          <td className="px-3 py-2 text-center font-bold text-slate-400 text-[10px]">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-2 font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                            {c.fecha}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-400">
                            {c.exp}
                          </td>
                          <td className="px-3 py-2">
                            {c.edad} | {c.sexo}
                          </td>
                          <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                            {c.medico}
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
