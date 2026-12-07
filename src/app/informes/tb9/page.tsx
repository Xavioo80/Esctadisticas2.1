'use client';

import React, { useState, useEffect, useRef } from 'react';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  FileText,
  RotateCcw,
  Maximize2,
  Minimize2,
  Printer,
  FileSpreadsheet,
  Layers,
  Activity,
  Filter,
  Check,
  ChevronDown,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface DiaMes {
  dia: number;
  letra: string;
  fechaStr: string;
  semana: number;
  esFinDeSemana: boolean;
}

interface FilaTB9 {
  rango: string;
  dias: Record<number, number>;
  total: number;
}

interface IndicadorTB {
  id: string;
  label: string;
  dias: Record<number, number>;
  total: number;
  nuevos?: number;
  subsiguientes?: number;
}

interface ComparativaAt2rnRow {
  rango: string;
  tb9: number;
  at2rn: number;
  at2rnNuevos: number;
  at2rnSubs: number;
  diferencia: number;
  cuadra: boolean;
}

interface ComparativaTotales {
  tb9: number;
  at2rn: number;
  at2rnNuevos: number;
  at2rnSubs: number;
  diferencia: number;
  cuadra: boolean;
}

export default function TB9Page() {
  const [loading, setLoading] = useState(true);
  const [ano, setAno] = useState('');
  const [mes, setMes] = useState('');
  const [jornada, setJornada] = useState('TODAS');
  const [selectedProfs, setSelectedProfs] = useState<string[]>([]);
  const [selectedRangos, setSelectedRangos] = useState<string[]>([]);
  const [isRangoDropdownOpen, setIsRangoDropdownOpen] = useState(false);
  const rangoDropdownRef = useRef<HTMLDivElement>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [diasMes, setDiasMes] = useState<DiaMes[]>([]);
  const [semanas, setSemanas] = useState<number[]>([]);
  const [semanasMap, setSemanasMap] = useState<Record<number, number[]>>({});
  const [filas, setFilas] = useState<FilaTB9[]>([]);
  const [totalesDia, setTotalesDia] = useState<Record<number, number>>({});
  const [granTotal, setGranTotal] = useState<number>(0);
  const [indicadoresTB, setIndicadoresTB] = useState<IndicadorTB[]>([]);
  const [comparativaAt2rn, setComparativaAt2rn] = useState<ComparativaAt2rnRow[]>([]);
  const [comparativaTotales, setComparativaTotales] = useState<ComparativaTotales | null>(null);

  const [dropdowns, setDropdowns] = useState<{
    anos: number[];
    meses: string[];
    jornadas: string[];
    profesiones: string[];
    rangos: string[];
  }>({
    anos: [2027, 2026, 2025, 2024],
    meses: [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
    ],
    jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'NOCTURNA', 'JORNADA EXTENDIDA'],
    profesiones: [],
    rangos: ['MENORES DE 5 AÑOS', 'DE 5 A 14 AÑOS', 'MAYORES DE 15 AÑOS', 'SIN RANGO'],
  });

  const [filtersReady, setFiltersReady] = useState(false);

  // Cargar periodos dinámicos globales al montar
  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{ ano?: string; mes?: string; jornada?: string; selectedProfs?: string[]; selectedRangos?: string[] }>('cis_filters_tb9');
    if (saved?.jornada) setJornada(saved.jornada);
    if (Array.isArray(saved?.selectedProfs)) setSelectedProfs(saved.selectedProfs);
    if (Array.isArray(saved?.selectedRangos)) setSelectedRangos(saved.selectedRangos);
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
        console.error('Error fetching periodos in TB9:', err);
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
    saveFilters('cis_filters_tb9', { ano, mes, jornada, selectedProfs, selectedRangos });
  }, [filtersReady, ano, mes, jornada, selectedProfs, selectedRangos]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (isRangoDropdownOpen && rangoDropdownRef.current && !rangoDropdownRef.current.contains(e.target as Node)) {
        setIsRangoDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isRangoDropdownOpen]);

  const fetchData = async () => {
    if (!ano || !mes) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        ano,
        mes,
        jornada,
      });
      selectedProfs.forEach(p => params.append('profesiones', p));
      selectedRangos.forEach(r => params.append('rangos', r));

      const res = await fetch(`/api/informes/tb9?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setDiasMes(data.diasMes || []);
          setSemanas(data.semanas || []);
          setSemanasMap(data.semanasMap || {});
          setFilas(data.filas || []);
          setTotalesDia(data.totalesDia || {});
          setGranTotal(data.granTotal || 0);
          setIndicadoresTB(data.indicadoresTB || []);
          setComparativaAt2rn(data.comparativaAt2rn || []);
          setComparativaTotales(data.comparativaTotales || null);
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
      console.error('Error fetching TB9 report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ano && mes) {
      fetchData();
    }
  }, [ano, mes, jornada, selectedProfs, selectedRangos]);

  const toggleRango = (rangoName: string) => {
    setSelectedRangos((prev) =>
      prev.includes(rangoName) ? prev.filter((r) => r !== rangoName) : [...prev, rangoName]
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

    const headers1 = ['RANGO DE EDAD (TB9)'];
    const headers2 = [''];

    semanas.forEach((se) => {
      const days = semanasMap[se] || [];
      days.forEach((d) => {
        headers1.push(`SEM ${se}`);
        const diaObj = diasMes.find((dm) => dm.dia === d);
        headers2.push(`${d} (${diaObj?.letra || ''})`);
      });
    });

    headers1.push('TOTAL MES');
    headers2.push('TOTAL');

    const excelRows: any[][] = [headers1, headers2];

    filas.forEach((f) => {
      const rowArr: any[] = [f.rango];
      semanas.forEach((se) => {
        const days = semanasMap[se] || [];
        days.forEach((d) => {
          rowArr.push(f.dias[d] || 0);
        });
      });
      rowArr.push(f.total);
      excelRows.push(rowArr);
    });

    const footerRow: any[] = ['TOTAL GENERAL'];
    semanas.forEach((se) => {
      const days = semanasMap[se] || [];
      days.forEach((d) => {
        footerRow.push(totalesDia[d] || 0);
      });
    });
    footerRow.push(granTotal);
    excelRows.push(footerRow);

    indicadoresTB.forEach((ind) => {
      const indRow: any[] = [ind.label];
      semanas.forEach((se) => {
        const days = semanasMap[se] || [];
        days.forEach((d) => {
          indRow.push(ind.dias[d] || 0);
        });
      });
      indRow.push(ind.total);
      excelRows.push(indRow);
    });

    const ws = XLSX.utils.aoa_to_sheet(excelRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `TB9_${mes}_${ano}`);
    XLSX.writeFile(wb, `Reporte_TB9_${mes}_${ano}.xlsx`);
  };

  return (
    <div
      ref={containerRef}
      className="h-full flex-1 min-h-0 overflow-y-auto flex flex-col bg-[var(--bg-primary)] font-sans text-xs print:min-h-0 print:h-auto print:overflow-visible print:bg-white"
    >
      {/* HEADER SOLO IMPRESIÓN / PDF */}
      <div className="hidden print:block mb-2 pb-1 border-b border-slate-300 text-black">
        <h1 className="text-sm font-bold uppercase">
          TB9 - Tuberculosis y Sintomáticos • {mes} {ano}
        </h1>
        <p className="text-[10px] text-slate-600">
          Rangos Etarios • Jornada: {jornada}
          {selectedRangos.length > 0 ? ` • Rangos: ${selectedRangos.join(', ')}` : ''}
        </p>
      </div>

      {/* HEADER & FILTROS */}
      <div className="no-print print:hidden bg-[var(--bg-surface)] border-b border-[var(--border-color)] px-4 py-2 shrink-0 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-[3px] bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400 flex items-center justify-center font-bold shadow-xs">
            <Activity size={16} />
          </div>
          <div>
            <h1 className="text-sm font-bold text-[var(--text-primary)] leading-none mb-0.5">
              TB9 - Tuberculosis y Sintomáticos
            </h1>
            <p className="text-[10.5px] font-semibold text-[var(--text-muted)] uppercase tracking-wider leading-none">
              Etarios • {mes} {ano}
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

          {/* Filtro Múltiple de Rango */}
          <div className="relative" ref={rangoDropdownRef}>
            <button
              type="button"
              onClick={() => setIsRangoDropdownOpen((prev) => !prev)}
              className={`h-7 px-2.5 rounded-[3px] border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${selectedRangos.length > 0
                  ? 'bg-sky-600 border-sky-500 text-white'
                  : 'border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)]'
                }`}
              title="Filtrar múltiples rangos etarios"
            >
              <Filter size={11} />
              <span>
                {selectedRangos.length === 0
                  ? 'Todos los Rangos'
                  : `Rangos (${selectedRangos.length})`}
              </span>
              <ChevronDown size={11} />
            </button>

            {isRangoDropdownOpen && (
              <div className="absolute right-0 mt-1 w-64 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-2xl z-50 p-2 text-xs">
                <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-[var(--border-color)]">
                  <span className="font-bold text-[11px] text-[var(--text-primary)]">
                    Seleccionar Rangos TB9
                  </span>
                  {selectedRangos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedRangos([])}
                      className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                    >
                      Limpiar
                    </button>
                  )}
                </div>
                <div className="space-y-1 max-h-56 overflow-y-auto">
                  {dropdowns.rangos.map((r) => {
                    const checked = selectedRangos.includes(r);
                    return (
                      <label
                        key={r}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${checked
                            ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold'
                            : 'hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)]'
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRango(r)}
                          className="sr-only"
                        />
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${checked
                              ? 'bg-sky-600 border-sky-600 text-white'
                              : 'border-slate-400 dark:border-slate-600'
                            }`}
                        >
                          {checked && <Check size={11} strokeWidth={3} />}
                        </span>
                        <span className="truncate">{r}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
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
            onClick={() => window.print()}
            className="h-7 px-3 rounded-[3px] bg-rose-600 hover:bg-rose-500 text-white font-medium text-[11px] flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            title="Exportar a PDF (Solo tabla TB9)"
          >
            <FileText size={13} />
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="h-7 px-3 rounded-[3px] bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-[11px] flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            title="Exportar a Microsoft Excel (Solo tabla TB9)"
          >
            <FileSpreadsheet size={13} />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* TABLA TB9 */}
      <div className="overflow-x-auto custom-scrollbar relative border-b border-[var(--border-color)] bg-[var(--bg-primary)] table-responsive-container print:overflow-visible print:border-b-0">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-2 text-[var(--text-muted)]">
            <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs">Cargando reporte TB9...</p>
          </div>
        ) : filas.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3 text-[var(--text-muted)]">
            <Layers size={36} className="opacity-40" />
            <p className="text-sm font-medium">No se encontraron atenciones registradas para este periodo.</p>
          </div>
        ) : (
          <table className="w-max min-w-full border-collapse text-[11px] select-text table-crosshair table-custom-font">
            <thead className="sticky top-0 z-30 bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]">
              <tr className="border-b-2 border-[var(--border-color)]">
                <th className="sticky left-0 z-40 bg-slate-100 dark:bg-[#0f172a] w-56 min-w-56 px-3 py-2 border-r-2 border-[var(--border-color)] text-left font-bold text-[11px] tracking-wide uppercase shadow-[4px_0_8px_-2px_rgba(0,0,0,0.18)]">
                  Rango de Edad (TB9)
                </th>

                {semanas.map((se) => {
                  const daysInSe = semanasMap[se] || [];
                  return daysInSe.map((d) => {
                    const dObj = diasMes.find((dm) => dm.dia === d);
                    return (
                      <th
                        key={d}
                        className={`w-9 min-w-9 px-1 py-1 text-center border-r border-b border-[var(--border-color)] ${dObj?.esFinDeSemana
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

                <th className="sticky right-0 z-40 bg-emerald-100 dark:bg-[#0d332a] w-24 min-w-24 px-2 py-2 border-l-2 border-[var(--border-color)] text-center font-bold text-[11px] uppercase text-emerald-800 dark:text-emerald-200 shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.18)]">
                  Total Mes
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {filas.map((f) => (
                <tr
                  key={f.rango}
                  className="group hover:bg-blue-500/5 dark:hover:bg-blue-500/10 transition-colors"
                >
                  <td className="sticky left-0 z-20 bg-white dark:bg-[#0f172a] group-hover:bg-[#eef4ff] dark:group-hover:bg-[#172554] px-3 py-2 border-b border-r-2 border-[var(--border-color)] font-bold text-[11.5px] text-[var(--text-primary)] shadow-[4px_0_8px_-2px_rgba(0,0,0,0.18)]">
                    {f.rango}
                  </td>

                  {semanas.map((se) => {
                    const daysInSe = semanasMap[se] || [];
                    return daysInSe.map((d) => {
                      const val = f.dias[d];
                      const dObj = diasMes.find((dm) => dm.dia === d);
                      return (
                        <td
                          key={d}
                          className={`px-1 py-1 text-center font-mono text-[11px] border-b border-r border-[var(--border-color)] ${dObj?.esFinDeSemana ? 'bg-amber-500/5' : ''
                            } ${val ? 'font-bold text-[var(--text-primary)]' : 'text-[var(--text-muted)] opacity-30'}`}
                        >
                          {val || '-'}
                        </td>
                      );
                    });
                  })}

                  <td className="sticky right-0 z-20 bg-emerald-50 dark:bg-[#0b2922] group-hover:bg-emerald-100 dark:group-hover:bg-[#113c32] px-2 py-1 text-center font-mono font-black text-xs text-emerald-700 dark:text-emerald-300 border-b border-l-2 border-[var(--border-color)] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.18)]">
                    {f.total}
                  </td>
                </tr>
              ))}
            </tbody>

            <tfoot className="bg-[var(--bg-surface-elevated)] border-t-2 border-[var(--border-color)] text-[var(--text-primary)] font-bold text-[11px] shadow-sm">
              <tr>
                <td className="sticky left-0 z-30 bg-slate-100 dark:bg-[#0f172a] px-3 py-2 border-b border-r-2 border-[var(--border-color)] uppercase tracking-wider text-xs shadow-[4px_0_8px_-2px_rgba(0,0,0,0.2)]">
                  TOTAL GENERAL
                </td>

                {semanas.map((se) => {
                  const daysInSe = semanasMap[se] || [];
                  return daysInSe.map((d) => (
                    <td
                      key={d}
                      className="px-1 py-1 text-center font-mono font-extrabold border-b border-r border-[var(--border-color)] text-sky-700 dark:text-sky-300"
                    >
                      {totalesDia[d] || '-'}
                    </td>
                  ));
                })}

                <td className="sticky right-0 z-30 bg-emerald-100 dark:bg-[#0d332a] px-2 py-2 text-center font-mono font-black text-sm text-emerald-700 dark:text-emerald-300 border-b border-l-2 border-[var(--border-color)] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.2)]">
                  {granTotal}
                </td>
              </tr>

              {indicadoresTB.map((ind) => (
                <tr
                  key={ind.id}
                  className="border-t border-[var(--border-color)] bg-amber-500/5 dark:bg-amber-500/10 hover:bg-amber-500/10 transition-colors"
                >
                  <td className="sticky left-0 z-30 bg-amber-50 dark:bg-[#241b0c] px-3 py-2 border-b border-r-2 border-[var(--border-color)] text-[10.5px] font-bold text-amber-800 dark:text-amber-300 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.2)]">
                    <div>{ind.label}</div>
                    {ind.id === 'tuberculosis' && (ind.nuevos !== undefined || ind.subsiguientes !== undefined) && (
                      <div className="text-[9.5px] font-medium text-[var(--text-muted)]">
                        Nuevos (N): {ind.nuevos || 0} · Subsiguientes (S): {ind.subsiguientes || 0}
                      </div>
                    )}
                  </td>

                  {semanas.map((se) => {
                    const daysInSe = semanasMap[se] || [];
                    return daysInSe.map((d) => {
                      const val = ind.dias[d] || 0;
                      const dObj = diasMes.find((dm) => dm.dia === d);
                      return (
                        <td
                          key={d}
                          className={`px-1 py-1 text-center font-mono text-[11px] border-b border-r border-[var(--border-color)] ${dObj?.esFinDeSemana ? 'bg-amber-500/10' : ''
                            } ${val ? 'font-extrabold text-amber-700 dark:text-amber-300' : 'text-[var(--text-muted)] opacity-30'}`}
                        >
                          {val || '-'}
                        </td>
                      );
                    });
                  })}

                  <td className="sticky right-0 z-30 bg-amber-100 dark:bg-[#33240d] px-2 py-1.5 text-center font-mono font-black text-xs text-amber-700 dark:text-amber-300 border-b border-l-2 border-[var(--border-color)] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.2)]">
                    {ind.total}
                  </td>
                </tr>
              ))}
            </tfoot>
          </table>
        )}
      </div>

      {/* COMPARATIVA TB9 VS AT2R-N */}
      {!loading && comparativaAt2rn.length > 0 && (
        <div className="no-print print:hidden p-4 bg-[var(--bg-primary)]">
          <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[var(--border-color)] bg-[var(--bg-surface-elevated)] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Comparativa de Rangos Etarios: TB9 vs AT2R-N
                </h2>
                <p className="text-[10.5px] text-[var(--text-muted)]">
                  Verificación de cuadre entre los totales por rango de TB9 (rango_5) y los pacientes atendidos en AT2R-N ({mes} {ano})
                </p>
              </div>
              {comparativaTotales && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${comparativaTotales.cuadra
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                    }`}
                >
                  {comparativaTotales.cuadra ? (
                    <>
                      <CheckCircle2 size={13} />
                      <span>Total General Cuadra</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={13} />
                      <span>
                        Diferencia Total: {comparativaTotales.diferencia > 0 ? `+${comparativaTotales.diferencia}` : comparativaTotales.diferencia}
                      </span>
                    </>
                  )}
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr className="bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border-b border-[var(--border-color)]">
                    <th className="px-4 py-2 text-left font-bold uppercase">Rango Etario</th>
                    <th className="px-4 py-2 text-right font-bold uppercase">TB9 (Total)</th>
                    <th className="px-4 py-2 text-right font-bold uppercase">AT2R-N (Total)</th>
                    <th className="px-4 py-2 text-right font-bold uppercase">AT2R-N (1ra Vez N)</th>
                    <th className="px-4 py-2 text-right font-bold uppercase">AT2R-N (Subs. S)</th>
                    <th className="px-4 py-2 text-right font-bold uppercase">Diferencia</th>
                    <th className="px-4 py-2 text-center font-bold uppercase">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {comparativaAt2rn.map((row) => (
                    <tr key={row.rango} className="hover:bg-[var(--bg-surface-hover)] transition-colors">
                      <td className="px-4 py-2 font-bold text-[var(--text-primary)]">{row.rango}</td>
                      <td className="px-4 py-2 text-right font-mono font-bold text-sky-600 dark:text-sky-400">{row.tb9}</td>
                      <td className="px-4 py-2 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">{row.at2rn}</td>
                      <td className="px-4 py-2 text-right font-mono text-[var(--text-secondary)]">{row.at2rnNuevos}</td>
                      <td className="px-4 py-2 text-right font-mono text-[var(--text-secondary)]">{row.at2rnSubs}</td>
                      <td
                        className={`px-4 py-2 text-right font-mono font-bold ${row.cuadra
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                          }`}
                      >
                        {row.diferencia > 0 ? `+${row.diferencia}` : row.diferencia}
                      </td>
                      <td className="px-4 py-2 text-center">
                        {row.cuadra ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold text-[10.5px]">
                            <CheckCircle2 size={11} />
                            Cuadra
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 font-semibold text-[10.5px]">
                            <AlertTriangle size={11} />
                            No cuadra
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {comparativaTotales && (
                  <tfoot>
                    <tr className="bg-[var(--bg-surface-elevated)] border-t-2 border-[var(--border-color)] font-bold">
                      <td className="px-4 py-2 uppercase text-[var(--text-primary)]">TOTAL GENERAL</td>
                      <td className="px-4 py-2 text-right font-mono text-sky-600 dark:text-sky-400">{comparativaTotales.tb9}</td>
                      <td className="px-4 py-2 text-right font-mono text-indigo-600 dark:text-indigo-400">{comparativaTotales.at2rn}</td>
                      <td className="px-4 py-2 text-right font-mono text-[var(--text-secondary)]">{comparativaTotales.at2rnNuevos}</td>
                      <td className="px-4 py-2 text-right font-mono text-[var(--text-secondary)]">{comparativaTotales.at2rnSubs}</td>
                      <td
                        className={`px-4 py-2 text-right font-mono ${comparativaTotales.cuadra
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                          }`}
                      >
                        {comparativaTotales.diferencia > 0 ? `+${comparativaTotales.diferencia}` : comparativaTotales.diferencia}
                      </td>
                      <td className="px-4 py-2 text-center">
                        {comparativaTotales.cuadra ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold text-[10.5px]">
                            <CheckCircle2 size={11} />
                            Cuadra
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 font-semibold text-[10.5px]">
                            <AlertTriangle size={11} />
                            No cuadra
                          </span>
                        )}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
