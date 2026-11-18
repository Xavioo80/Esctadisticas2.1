'use client';

import React, { useState, useEffect, useRef } from 'react';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Printer,
  FileSpreadsheet,
  Layers,
  ShieldPlus
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface DiaMes {
  dia: number;
  letra: string;
  fechaStr: string;
  semana: number;
  esFinDeSemana: boolean;
}

interface FilaImplante {
  medico: string;
  prof: string;
  dias: Record<number, { total: number; jadelle: number; nxt: number }>;
  totalJadelle: number;
  totalNxt: number;
  totalMes: number;
}

export default function ImplantesPage() {
  const [loading, setLoading] = useState(true);
  const [ano, setAno] = useState('');
  const [mes, setMes] = useState('');
  const [jornada, setJornada] = useState('TODAS');
  const [search, setSearch] = useState('TODOS');
  const [selectedTipos, setSelectedTipos] = useState<('insercion' | 'revision' | 'retiro')[]>([]);
  const [resumenTipos, setResumenTipos] = useState<{ insercion: number; revision: number; retiro: number }>({
    insercion: 0,
    revision: 0,
    retiro: 0,
  });

  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [diasMes, setDiasMes] = useState<DiaMes[]>([]);
  const [semanas, setSemanas] = useState<number[]>([]);
  const [semanasMap, setSemanasMap] = useState<Record<number, number[]>>({});
  const [filas, setFilas] = useState<FilaImplante[]>([]);
  const [totalesDia, setTotalesDia] = useState<Record<number, number>>({});
  const [granTotal, setGranTotal] = useState<number>(0);
  const [granTotalJadelle, setGranTotalJadelle] = useState<number>(0);
  const [granTotalNxt, setGranTotalNxt] = useState<number>(0);

  const [dropdowns, setDropdowns] = useState<{
    anos: number[];
    meses: string[];
    jornadas: string[];
    medicos: string[];
  }>({
    anos: [2027, 2026, 2025, 2024],
    meses: [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
    ],
    jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'NOCTURNA', 'JORNADA EXTENDIDA'],
    medicos: [],
  });

  const [filtersReady, setFiltersReady] = useState(false);

  // Cargar periodos dinámicos globales al montar
  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{ ano?: string; mes?: string; jornada?: string; search?: string; selectedTipos?: ('insercion' | 'revision' | 'retiro')[] }>('cis_filters_implantes');
    if (saved?.jornada) setJornada(saved.jornada);
    if (saved?.search) setSearch(saved.search);
    if (Array.isArray(saved?.selectedTipos)) setSelectedTipos(saved.selectedTipos);
    if (saved?.ano) setAno(saved.ano);
    if (saved?.mes) setMes(saved.mes);

    async function initPeriodos() {
      try {
        const res = await fetch('/api/periodos');
        const data = await res.json();
        if (isMounted && data.success) {
          if (data.availableYears && data.availableYears.length > 0) {
            setDropdowns(prev => ({ ...prev, anos: data.availableYears.map(Number) }));
          }
          if (!saved?.ano && data.latestYear) setAno(data.latestYear);
          if (!saved?.mes && data.latestMonth) setMes(data.latestMonth);
        }
      } catch (err) {
        console.error('Error fetching periodos in Implantes:', err);
        if (isMounted) {
          if (!saved?.ano) setAno('2027');
          if (!saved?.mes) setMes('ENERO');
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
    saveFilters('cis_filters_implantes', { ano, mes, jornada, search, selectedTipos });
  }, [filtersReady, ano, mes, jornada, search, selectedTipos]);

  const fetchData = async () => {
    if (!ano || !mes) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        ano,
        mes,
        jornada,
        search,
      });
      selectedTipos.forEach((t) => params.append('tipos', t));

      const res = await fetch(`/api/informes/implantes?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setDiasMes(data.diasMes || []);
          setSemanas(data.semanas || []);
          setSemanasMap(data.semanasMap || {});
          setFilas(data.filas || []);
          setTotalesDia(data.totalesDia || {});
          setGranTotal(data.granTotal || 0);
          setGranTotalJadelle(data.granTotalJadelle || 0);
          setGranTotalNxt(data.granTotalNxt || 0);
          if (data.resumenTipos) {
            setResumenTipos(data.resumenTipos);
          }
          if (data.dropdowns) {
            setDropdowns(prev => ({
              ...prev,
              ...data.dropdowns,
              anos: data.dropdowns.anos?.length ? data.dropdowns.anos : prev.anos,
            }));
          }
        }
      }
    } catch (err) {
      console.error('Error fetching Implantes report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ano && mes) {
      fetchData();
    }
  }, [ano, mes, jornada, search, selectedTipos]);

  const toggleTipo = (tipo: 'insercion' | 'revision' | 'retiro') => {
    setSelectedTipos((prev) =>
      prev.includes(tipo) ? prev.filter((t) => t !== tipo) : [...prev, tipo]
    );
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const handleExportExcel = () => {
    if (filas.length === 0) return;

    const headers1 = ['MÉDICO / PROFESIONAL', 'PROFESIÓN'];
    const headers2 = ['', ''];

    semanas.forEach((se) => {
      const days = semanasMap[se] || [];
      days.forEach((d) => {
        headers1.push(`SEM ${se}`);
        const diaObj = diasMes.find((dm) => dm.dia === d);
        headers2.push(`${d} (${diaObj?.letra || ''})`);
      });
    });

    headers1.push('JADELLE (5A)', 'NXT (3A)', 'TOTAL MES');
    headers2.push('TOTAL', 'TOTAL', 'TOTAL');

    const excelRows: any[][] = [headers1, headers2];

    filas.forEach((f) => {
      const rowArr: any[] = [f.medico, f.prof];
      semanas.forEach((se) => {
        const days = semanasMap[se] || [];
        days.forEach((d) => {
          rowArr.push(f.dias[d]?.total || 0);
        });
      });
      rowArr.push(f.totalJadelle, f.totalNxt, f.totalMes);
      excelRows.push(rowArr);
    });

    const footerRow: any[] = ['TOTAL GENERAL', ''];
    semanas.forEach((se) => {
      const days = semanasMap[se] || [];
      days.forEach((d) => {
        footerRow.push(totalesDia[d] || 0);
      });
    });
    footerRow.push(granTotalJadelle, granTotalNxt, granTotal);
    excelRows.push(footerRow);

    const ws = XLSX.utils.aoa_to_sheet(excelRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Implantes_${mes}_${ano}`);
    XLSX.writeFile(wb, `Reporte_Implantes_${mes}_${ano}.xlsx`);
  };

  return (
    <div
      ref={containerRef}
      className="h-full min-h-0 flex flex-col bg-[var(--bg-primary)] overflow-hidden font-sans text-xs"
    >
      {/* HEADER & FILTROS */}
      <div className="bg-[var(--bg-surface)] border-b border-[var(--border-color)] px-4 py-2 shrink-0 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-[3px] bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 flex items-center justify-center font-bold shadow-xs">
            <ShieldPlus size={16} />
          </div>
          <div>
            <h1 className="text-sm font-bold text-[var(--text-primary)] leading-none mb-0.5">
              Informe de Implantes Subdérmicos
            </h1>
            <p className="text-[10.5px] font-semibold text-[var(--text-muted)] uppercase tracking-wider leading-none">
              Planificación Familiar • Jadelle (5A) y NXT (3A) • {mes} {ano}
            </p>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="w-20">
            <select
              value={ano}
              onChange={(e) => setAno(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
            >
              {dropdowns.anos.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="w-28">
            <select
              value={mes}
              onChange={(e) => setMes(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
            >
              {dropdowns.meses.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="w-44">
            <select
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500 truncate"
            >
              <option value="TODOS">TODOS LOS PROFESIONALES</option>
              {dropdowns.medicos.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="w-28">
            <select
              value={jornada}
              onChange={(e) => setJornada(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {dropdowns.jornadas.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>

          {/* Toggle Buttons: Inserción / Revisión / Retiro */}
          <div
            className="inline-flex items-center h-7 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] p-0.5 gap-0.5"
            role="group"
            aria-label="Filtrar por tipo de procedimiento"
          >
            <button
              type="button"
              onClick={() => setSelectedTipos([])}
              className={`h-full px-2 rounded-[2px] text-[10.5px] font-bold transition-all cursor-pointer ${
                selectedTipos.length === 0
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
              title="Mostrar todos los procedimientos"
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => toggleTipo('insercion')}
              aria-pressed={selectedTipos.includes('insercion')}
              className={`h-full px-2 rounded-[2px] text-[10.5px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                selectedTipos.includes('insercion')
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
              title="Filtrar Inserción de implantes"
            >
              <span>Inserción</span>
              <span className="opacity-80 font-mono text-[9.5px]">({resumenTipos.insercion})</span>
            </button>
            <button
              type="button"
              onClick={() => toggleTipo('revision')}
              aria-pressed={selectedTipos.includes('revision')}
              className={`h-full px-2 rounded-[2px] text-[10.5px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                selectedTipos.includes('revision')
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
              title="Filtrar Revisión de implantes"
            >
              <span>Revisión</span>
              <span className="opacity-80 font-mono text-[9.5px]">({resumenTipos.revision})</span>
            </button>
            <button
              type="button"
              onClick={() => toggleTipo('retiro')}
              aria-pressed={selectedTipos.includes('retiro')}
              className={`h-full px-2 rounded-[2px] text-[10.5px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                selectedTipos.includes('retiro')
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
              title="Filtrar Retiro de implantes"
            >
              <span>Retiro</span>
              <span className="opacity-80 font-mono text-[9.5px]">({resumenTipos.retiro})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={fetchData}
            className="h-7 px-2.5 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer flex items-center gap-1"
            title="Actualizar datos"
          >
            <RotateCcw size={12} />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="h-7 px-2.5 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer flex items-center gap-1"
            title="Pantalla Completa"
          >
            {isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="h-7 px-2.5 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer flex items-center gap-1"
            title="Imprimir Reporte"
          >
            <Printer size={12} />
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="h-7 px-3 rounded-[3px] bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-[11px] flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            title="Exportar a Microsoft Excel"
          >
            <FileSpreadsheet size={13} />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* TABLA IMPLANTES */}
      <div className="flex-1 min-h-0 overflow-auto custom-scrollbar relative border-b border-[var(--border-color)] bg-[var(--bg-primary)] table-responsive-container">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full space-y-2 text-[var(--text-muted)]">
            <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs">Cargando reporte de implantes...</p>
          </div>
        ) : filas.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full space-y-3 text-[var(--text-muted)]">
            <Layers size={36} className="opacity-40" />
            <p className="text-sm font-medium">No se encontraron inserciones de implantes registradas para este periodo.</p>
          </div>
        ) : (
          <table className="w-max min-w-full border-collapse text-[11px] select-text table-crosshair table-custom-font">
            <thead className="sticky top-0 z-30 bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]">
              <tr className="border-b-2 border-[var(--border-color)]">
                <th className="sticky left-0 z-40 bg-[var(--bg-surface-elevated)] w-56 min-w-56 px-3 py-2 border-r-2 border-[var(--border-color)] text-left font-bold text-[11px] tracking-wide uppercase shadow-xs">
                  Médico / Profesional
                </th>

                {semanas.map((se) => {
                  const daysInSe = semanasMap[se] || [];
                  return daysInSe.map((d) => {
                    const dObj = diasMes.find((dm) => dm.dia === d);
                    return (
                      <th
                        key={d}
                        className={`w-9 min-w-9 px-1 py-1 text-center border-r border-[var(--border-subtle)] ${
                          dObj?.esFinDeSemana
                            ? 'bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-[var(--bg-surface)]'
                        }`}
                      >
                        <span className="block text-[11px] font-extrabold leading-none">{d}</span>
                        <span className="block text-[8.5px] opacity-80 leading-tight mt-0.5">{dObj?.letra}</span>
                      </th>
                    );
                  });
                })}

                <th className="sticky right-36 z-40 bg-rose-100 dark:bg-[#311320] w-20 min-w-20 px-2 py-2 border-l-2 border-[var(--border-color)] text-center font-bold text-[10.5px] uppercase text-rose-700 dark:text-rose-300 shadow-xs">
                  Jadelle (5A)
                </th>
                <th className="sticky right-16 z-40 bg-indigo-100 dark:bg-[#1e2952] w-20 min-w-20 px-2 py-2 border-l border-[var(--border-subtle)] text-center font-bold text-[10.5px] uppercase text-indigo-700 dark:text-indigo-300 shadow-xs">
                  NXT (3A)
                </th>
                <th className="sticky right-0 z-40 bg-emerald-100 dark:bg-[#0d332a] w-16 min-w-16 px-2 py-2 border-l-2 border-[var(--border-color)] text-center font-bold text-[11px] uppercase text-emerald-800 dark:text-emerald-200 shadow-xs">
                  Total
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {filas.map((f) => (
                <tr
                  key={f.medico}
                  className="group hover:bg-blue-50/70 dark:hover:bg-[#162241] transition-colors"
                >
                  <td className="sticky left-0 z-20 bg-white dark:bg-[#0f172a] group-hover:bg-[#eef4ff] dark:group-hover:bg-[#172554] px-3 py-1.5 border-r-2 border-[var(--border-color)] font-semibold text-[11.5px] text-[var(--text-primary)] shadow-[4px_0_8px_-2px_rgba(0,0,0,0.18)]">
                    <div className="truncate" title={f.medico}>{f.medico}</div>
                    <div className="text-[9.5px] text-[var(--text-muted)] font-normal uppercase">{f.prof}</div>
                  </td>

                  {semanas.map((se) => {
                    const daysInSe = semanasMap[se] || [];
                    return daysInSe.map((d) => {
                      const val = f.dias[d]?.total;
                      const dObj = diasMes.find((dm) => dm.dia === d);
                      return (
                        <td
                          key={d}
                          className={`px-1 py-1 text-center font-mono text-[11px] border-r border-[var(--border-subtle)] ${
                            dObj?.esFinDeSemana ? 'bg-amber-50/60 dark:bg-[#1d170b]' : ''
                          } ${val ? 'font-bold text-[var(--text-primary)]' : 'text-[var(--text-muted)] opacity-30'}`}
                        >
                          {val || '-'}
                        </td>
                      );
                    });
                  })}

                  <td className="sticky right-36 z-20 bg-rose-50 dark:bg-[#241019] group-hover:bg-rose-100 dark:group-hover:bg-[#341624] px-2 py-1 text-center font-mono font-bold text-[11px] text-rose-700 dark:text-rose-300 border-l-2 border-[var(--border-color)] shadow-xs">
                    {f.totalJadelle || '-'}
                  </td>
                  <td className="sticky right-16 z-20 bg-indigo-50 dark:bg-[#182140] group-hover:bg-indigo-100 dark:group-hover:bg-[#212c56] px-2 py-1 text-center font-mono font-bold text-[11px] text-indigo-700 dark:text-indigo-300 border-l border-[var(--border-subtle)] shadow-xs">
                    {f.totalNxt || '-'}
                  </td>
                  <td className="sticky right-0 z-20 bg-emerald-50 dark:bg-[#0b2922] group-hover:bg-emerald-100 dark:group-hover:bg-[#113c32] px-2 py-1 text-center font-mono font-black text-xs text-emerald-700 dark:text-emerald-300 border-l-2 border-[var(--border-color)] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.18)]">
                    {f.totalMes}
                  </td>
                </tr>
              ))}
            </tbody>

            <tfoot className="sticky bottom-0 z-30 bg-slate-100 dark:bg-[#0f172a] border-t-2 border-[var(--border-color)] text-[var(--text-primary)] font-bold text-[11px] shadow-sm">
              <tr>
                <td className="sticky left-0 z-40 bg-slate-100 dark:bg-[#0f172a] px-3 py-2 border-r-2 border-[var(--border-color)] uppercase tracking-wider text-xs">
                  TOTAL GENERAL
                </td>

                {semanas.map((se) => {
                  const daysInSe = semanasMap[se] || [];
                  return daysInSe.map((d) => (
                    <td
                      key={d}
                      className="px-1 py-1 text-center font-mono font-extrabold border-r border-[var(--border-subtle)] text-rose-700 dark:text-rose-300"
                    >
                      {totalesDia[d] || '-'}
                    </td>
                  ));
                })}

                <td className="sticky right-36 z-40 bg-rose-100 dark:bg-[#311320] px-2 py-2 text-center font-mono font-black text-xs text-rose-700 dark:text-rose-300 border-l-2 border-[var(--border-color)]">
                  {granTotalJadelle}
                </td>
                <td className="sticky right-16 z-40 bg-indigo-100 dark:bg-[#1e2952] px-2 py-2 text-center font-mono font-black text-xs text-indigo-700 dark:text-indigo-300 border-l border-[var(--border-subtle)]">
                  {granTotalNxt}
                </td>
                <td className="sticky right-0 z-40 bg-emerald-100 dark:bg-[#0d332a] px-2 py-2 text-center font-mono font-black text-sm text-emerald-700 dark:text-emerald-300 border-l-2 border-[var(--border-color)] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.2)]">
                  {granTotal}
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  );
}
