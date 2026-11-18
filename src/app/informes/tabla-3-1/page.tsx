'use client';

import React, { useState, useEffect, useRef } from 'react';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  RotateCcw,
  Maximize2,
  Minimize2,
  Printer,
  FileSpreadsheet,
  FileText,
  Layers,
  Table as TableIcon,
  ClipboardList,
  ShieldCheck,
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface DiaMes {
  dia: number;
  letra: string;
  fechaStr: string;
  semana: number;
  esFinDeSemana: boolean;
}

interface FilaMetodo {
  id: string;
  metodo: string;
  categoria: string;
  dias: Record<number, number>;
  nuevos: number;
  subsiguientes: number;
  totalMes: number;
}

interface DiagDesglose {
  diagnostico: string;
  metodoId: string;
  metodoNombre: string;
  nuevos: number;
  subsiguientes: number;
  total: number;
}

export default function Tabla31Page() {
  const [loading, setLoading] = useState(true);
  const [ano, setAno] = useState('');
  const [mes, setMes] = useState('');
  const [jornada, setJornada] = useState('TODAS');
  const [medico, setMedico] = useState('TODOS');
  const [vista, setVista] = useState<'tabla' | 'informe'>('tabla');

  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const [diasMes, setDiasMes] = useState<DiaMes[]>([]);
  const [semanas, setSemanas] = useState<number[]>([]);
  const [semanasMap, setSemanasMap] = useState<Record<number, number[]>>({});
  const [filas, setFilas] = useState<FilaMetodo[]>([]);
  const [diagDesglose, setDiagDesglose] = useState<DiagDesglose[]>([]);
  const [totalesDia, setTotalesDia] = useState<Record<number, number>>({});
  const [granTotal, setGranTotal] = useState<number>(0);
  const [granTotalNuevos, setGranTotalNuevos] = useState<number>(0);
  const [granTotalSubs, setGranTotalSubs] = useState<number>(0);

  const [dropdowns, setDropdowns] = useState<{
    anos: number[];
    meses: string[];
    jornadas: string[];
    medicos: string[];
  }>({
    anos: [2027, 2026, 2025, 2024],
    meses: [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
    ],
    jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'NOCTURNA', 'JORNADA EXTENDIDA'],
    medicos: [],
  });

  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const saved = readSavedFilters<{
      ano?: string;
      mes?: string;
      jornada?: string;
      medico?: string;
      vista?: 'tabla' | 'informe';
    }>('cis_filters_tabla_3_1');

    if (saved?.jornada) setJornada(saved.jornada);
    if (saved?.medico) setMedico(saved.medico);
    if (saved?.vista === 'tabla' || saved?.vista === 'informe') setVista(saved.vista);
    if (saved?.ano) setAno(saved.ano);
    if (saved?.mes) setMes(saved.mes);

    async function initPeriodos() {
      try {
        const res = await fetch('/api/periodos');
        const data = await res.json();
        if (isMounted && data.success) {
          if (data.availableYears && data.availableYears.length > 0) {
            setDropdowns((prev) => ({ ...prev, anos: data.availableYears.map(Number) }));
          }
          if (!saved?.ano && data.latestYear) setAno(data.latestYear);
          if (!saved?.mes && data.latestMonth) setMes(data.latestMonth);
        }
      } catch (err) {
        console.error('Error fetching periodos in Tabla 3.1:', err);
        if (isMounted) {
          if (!saved?.ano) setAno('2026');
          if (!saved?.mes) setMes('ENERO');
        }
      } finally {
        if (isMounted) setFiltersReady(true);
      }
    }
    initPeriodos();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_tabla_3_1', { ano, mes, jornada, medico, vista });
  }, [filtersReady, ano, mes, jornada, medico, vista]);

  const fetchData = async () => {
    if (!ano || !mes) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        ano,
        mes,
        jornada,
        medico,
      });

      const res = await fetch(`/api/informes/tabla-3-1?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setDiasMes(data.diasMes || []);
          setSemanas(data.semanas || []);
          setSemanasMap(data.semanasMap || {});
          setFilas(data.filas || []);
          setDiagDesglose(data.diagDesglose || []);
          setTotalesDia(data.totalesDia || {});
          setGranTotal(data.granTotal || 0);
          setGranTotalNuevos(data.granTotalNuevos || 0);
          setGranTotalSubs(data.granTotalSubs || 0);
          if (data.dropdowns) {
            setDropdowns((prev) => ({
              ...prev,
              ...data.dropdowns,
              anos: data.dropdowns.anos?.length ? data.dropdowns.anos : prev.anos,
            }));
          }
        }
      }
    } catch (err) {
      console.error('Error fetching Tabla 3.1 report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ano && mes) {
      fetchData();
    }
  }, [ano, mes, jornada, medico]);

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

    if (vista === 'tabla') {
      const headers1 = ['CATEGORÍA', 'MÉTODO ANTICONCEPTIVO / ACTIVIDAD'];
      const headers2 = ['', ''];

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
        const rowArr: any[] = [f.categoria, f.metodo];
        semanas.forEach((se) => {
          const days = semanasMap[se] || [];
          days.forEach((d) => {
            rowArr.push(f.dias[d] || 0);
          });
        });
        rowArr.push(f.totalMes);
        excelRows.push(rowArr);
      });

      const footerRow: any[] = ['TOTAL GENERAL', ''];
      semanas.forEach((se) => {
        const days = semanasMap[se] || [];
        days.forEach((d) => {
          footerRow.push(totalesDia[d] || 0);
        });
      });
      footerRow.push(granTotal);
      excelRows.push(footerRow);

      const ws = XLSX.utils.aoa_to_sheet(excelRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, `Tabla_3_1_${mes}_${ano}`);
      XLSX.writeFile(wb, `Tabla_3_1_${mes}_${ano}.xlsx`);
    } else {
      const excelRows: any[][] = [
        ['CATEGORÍA', 'MÉTODO ANTICONCEPTIVO / ACTIVIDAD', 'NUEVOS (N)', 'SUBSIGUIENTES (S)', 'TOTAL MES', '% PARTICIPACIÓN'],
      ];

      filas.forEach((f) => {
        const pct = granTotal > 0 ? ((f.totalMes / granTotal) * 100).toFixed(1) + '%' : '0.0%';
        excelRows.push([f.categoria, f.metodo, f.nuevos, f.subsiguientes, f.totalMes, pct]);
      });

      excelRows.push(['TOTAL GENERAL', '', granTotalNuevos, granTotalSubs, granTotal, '100.0%']);

      const ws = XLSX.utils.aoa_to_sheet(excelRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, `Informe_3_1_${mes}_${ano}`);
      XLSX.writeFile(wb, `Informe_3_1_${mes}_${ano}.xlsx`);
    }
  };

  // Totales por grupo para KPIs del Informe
  const totalOralesInyectables = filas
    .filter((f) => f.categoria === 'Hormonales Orales' || f.categoria === 'Inyectables')
    .reduce((acc, f) => acc + f.totalMes, 0);
  const totalImplantesDiu = filas
    .filter((f) => f.categoria === 'Implantes Subdérmicos' || f.categoria === 'Dispositivos Intrauterinos')
    .reduce((acc, f) => acc + f.totalMes, 0);
  const totalCondones = filas.find((f) => f.id === 'condones')?.totalMes || 0;

  return (
    <div
      ref={containerRef}
      className="h-full min-h-0 flex flex-col bg-[var(--bg-primary)] overflow-hidden font-sans text-xs print:h-auto print:overflow-visible print:bg-white"
    >
      {/* HEADER SOLO IMPRESIÓN / PDF */}
      <div className="hidden print:block mb-2 pb-1 border-b border-slate-300 text-black">
        <h1 className="text-sm font-bold uppercase">
          Tabla 3.1 - Planificación Familiar y Métodos Anticonceptivos ({vista === 'tabla' ? 'Por Fecha' : 'Informe Resumen'}) • {mes} {ano}
        </h1>
        <p className="text-[10px] text-slate-600">
          Jornada: {jornada} • Profesional: {medico}
        </p>
      </div>

      {/* HEADER & FILTROS */}
      <div className="no-print print:hidden bg-[var(--bg-surface)] border-b border-[var(--border-color)] px-4 py-2 shrink-0 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-[3px] bg-fuchsia-500/10 text-fuchsia-600 dark:bg-fuchsia-500/20 dark:text-fuchsia-400 flex items-center justify-center font-bold shadow-xs">
            <ShieldCheck size={16} />
          </div>
          <div>
            <h1 className="text-sm font-bold text-[var(--text-primary)] leading-none mb-0.5">
              Tabla 3.1 — Métodos de Planificación Familiar
            </h1>
            <p className="text-[10.5px] font-semibold text-[var(--text-muted)] uppercase tracking-wider leading-none">
              ACO • Inyectables • Autoinyectables • Condones • Implantes • DIU • {mes} {ano}
            </p>
          </div>
        </div>

        {/* Filtros + Toggle Tabla / Informe */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Toggle Buttons: Tabla vs Informe */}
          <div
            className="inline-flex items-center h-7 rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] p-0.5 gap-0.5 mr-1"
            role="group"
            aria-label="Cambiar vista Tabla o Informe"
          >
            <button
              type="button"
              onClick={() => setVista('tabla')}
              aria-pressed={vista === 'tabla'}
              className={`h-full px-2.5 rounded-[2px] text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                vista === 'tabla'
                  ? 'bg-fuchsia-600 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
              title="Vista Tabla por Fecha y Método"
            >
              <TableIcon size={12} />
              <span>Tabla</span>
            </button>
            <button
              type="button"
              onClick={() => setVista('informe')}
              aria-pressed={vista === 'informe'}
              className={`h-full px-2.5 rounded-[2px] text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                vista === 'informe'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
              }`}
              title="Vista Informe Resumen 3.1"
            >
              <ClipboardList size={12} />
              <span>Informe</span>
            </button>
          </div>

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

          <div className="w-40">
            <select
              value={medico}
              onChange={(e) => setMedico(e.target.value)}
              className="w-full h-7 px-2 text-[11px] rounded-[3px] border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-blue-500 truncate"
            >
              <option value="TODOS">TODOS LOS MÉDICOS</option>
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
            title="Exportar a PDF"
          >
            <FileText size={13} />
            <span>PDF</span>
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

      {/* CONTENIDO PRINCIPAL */}
      <div className="flex-1 min-h-0 overflow-auto custom-scrollbar relative bg-[var(--bg-primary)] table-responsive-container print:overflow-visible">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full space-y-2 text-[var(--text-muted)]">
            <div className="w-8 h-8 border-2 border-fuchsia-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs">Cargando Tabla 3.1...</p>
          </div>
        ) : filas.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full space-y-3 text-[var(--text-muted)]">
            <Layers size={36} className="opacity-40" />
            <p className="text-sm font-medium">No se encontraron registros de planificación familiar para este periodo.</p>
          </div>
        ) : vista === 'tabla' ? (
          /* ================= VISTA 1: TABLA POR FECHA Y MÉTODO ================= */
          <table className="w-max min-w-full border-collapse text-[11px] select-text table-crosshair table-custom-font">
            <thead className="sticky top-0 z-30 bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]">
              <tr className="border-b-2 border-[var(--border-color)]">
                <th className="sticky left-0 z-40 bg-[var(--bg-surface-elevated)] w-72 min-w-72 px-3 py-2 border-r-2 border-[var(--border-color)] text-left font-bold text-[11px] tracking-wide uppercase shadow-xs">
                  Método / Tipo (Tabla 3.1)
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

                <th className="sticky right-0 z-40 bg-emerald-100 dark:bg-[#0d332a] w-24 min-w-24 px-2 py-2 border-l-2 border-[var(--border-color)] text-center font-bold text-[11px] uppercase text-emerald-800 dark:text-emerald-200 shadow-xs">
                  Total Mes
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {filas.map((f) => (
                <tr
                  key={f.id}
                  className="group hover:bg-fuchsia-50/70 dark:hover:bg-[#231538] transition-colors"
                >
                  <td className="sticky left-0 z-20 bg-white dark:bg-[#0f172a] group-hover:bg-fuchsia-50 dark:group-hover:bg-[#231538] px-3 py-1.5 border-r-2 border-[var(--border-color)] font-semibold text-[11.5px] text-[var(--text-primary)] shadow-[4px_0_8px_-2px_rgba(0,0,0,0.18)]">
                    <div className="truncate" title={f.metodo}>{f.metodo}</div>
                    <div className="text-[9.5px] text-[var(--text-muted)] font-normal uppercase">{f.categoria}</div>
                  </td>

                  {semanas.map((se) => {
                    const daysInSe = semanasMap[se] || [];
                    return daysInSe.map((d) => {
                      const val = f.dias[d];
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
                      className="px-1 py-1 text-center font-mono font-extrabold border-r border-[var(--border-subtle)] text-fuchsia-700 dark:text-fuchsia-300"
                    >
                      {totalesDia[d] || '-'}
                    </td>
                  ));
                })}

                <td className="sticky right-0 z-40 bg-emerald-100 dark:bg-[#0d332a] px-2 py-2 text-center font-mono font-black text-sm text-emerald-700 dark:text-emerald-300 border-l-2 border-[var(--border-color)] shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.2)]">
                  {granTotal}
                </td>
              </tr>
            </tfoot>
          </table>
        ) : (
          /* ================= VISTA 2: INFORME RESUMEN 3.1 ================= */
          <div className="p-4 space-y-4 max-w-6xl mx-auto">
            {/* Tarjetas KPI */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-3 shadow-xs">
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Total Atenciones 3.1</div>
                <div className="text-2xl font-black font-mono text-fuchsia-600 dark:text-fuchsia-400 mt-1">{granTotal}</div>
                <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                  Nuevos: <span className="font-bold">{granTotalNuevos}</span> · Subs: <span className="font-bold">{granTotalSubs}</span>
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-3 shadow-xs">
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">ACO + Inyectables</div>
                <div className="text-2xl font-black font-mono text-sky-600 dark:text-sky-400 mt-1">{totalOralesInyectables}</div>
                <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">Hormonales orales y parenterales</div>
              </div>
              <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-3 shadow-xs">
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Implantes + DIU</div>
                <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">{totalImplantesDiu}</div>
                <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">Inserciones, revisiones y retiros</div>
              </div>
              <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-3 shadow-xs">
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Condones Entregados</div>
                <div className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1">{totalCondones}</div>
                <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">Métodos de barrera</div>
              </div>
            </div>

            {/* Tabla Resumen Informe 3.1 */}
            <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[var(--border-color)] bg-[var(--bg-surface-elevated)]">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Informe 3.1 — Resumen por Tipo de Método Anticonceptivo ({mes} {ano})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border-b border-[var(--border-color)]">
                      <th className="px-4 py-2 text-left font-bold uppercase">Categoría</th>
                      <th className="px-4 py-2 text-left font-bold uppercase">Método / Actividad</th>
                      <th className="px-4 py-2 text-right font-bold uppercase">Nuevos (N)</th>
                      <th className="px-4 py-2 text-right font-bold uppercase">Subsiguientes (S)</th>
                      <th className="px-4 py-2 text-right font-bold uppercase">Total Mes</th>
                      <th className="px-4 py-2 text-right font-bold uppercase w-36">% Participación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {filas.map((f) => {
                      const pct = granTotal > 0 ? (f.totalMes / granTotal) * 100 : 0;
                      return (
                        <tr key={f.id} className="hover:bg-[var(--bg-surface-hover)] transition-colors">
                          <td className="px-4 py-2 text-[var(--text-muted)] font-medium">{f.categoria}</td>
                          <td className="px-4 py-2 font-bold text-[var(--text-primary)]">{f.metodo}</td>
                          <td className="px-4 py-2 text-right font-mono text-sky-600 dark:text-sky-400">{f.nuevos}</td>
                          <td className="px-4 py-2 text-right font-mono text-indigo-600 dark:text-indigo-400">{f.subsiguientes}</td>
                          <td className="px-4 py-2 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">{f.totalMes}</td>
                          <td className="px-4 py-2 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <div className="w-16 h-1.5 rounded-full bg-[var(--border-color)] overflow-hidden">
                                <div
                                  className="h-full bg-fuchsia-500 rounded-full"
                                  style={{ width: `${Math.min(100, pct)}%` }}
                                />
                              </div>
                              <span className="font-mono text-[10.5px] w-10 text-right">{pct.toFixed(1)}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[var(--bg-surface-elevated)] border-t-2 border-[var(--border-color)] font-bold">
                      <td colSpan={2} className="px-4 py-2 uppercase text-[var(--text-primary)]">TOTAL GENERAL</td>
                      <td className="px-4 py-2 text-right font-mono text-sky-600 dark:text-sky-400">{granTotalNuevos}</td>
                      <td className="px-4 py-2 text-right font-mono text-indigo-600 dark:text-indigo-400">{granTotalSubs}</td>
                      <td className="px-4 py-2 text-right font-mono font-black text-emerald-600 dark:text-emerald-400">{granTotal}</td>
                      <td className="px-4 py-2 text-right font-mono">100.0%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Desglose por diagnóstico exacto */}
            {diagDesglose.length > 0 && (
              <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-sm overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[var(--border-color)] bg-[var(--bg-surface-elevated)]">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                    Desglose por Diagnóstico Registrado
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] border-b border-[var(--border-color)]">
                        <th className="px-4 py-2 text-left font-bold uppercase">Diagnóstico Original</th>
                        <th className="px-4 py-2 text-left font-bold uppercase">Grupo 3.1</th>
                        <th className="px-4 py-2 text-right font-bold uppercase">Nuevos (N)</th>
                        <th className="px-4 py-2 text-right font-bold uppercase">Subs. (S)</th>
                        <th className="px-4 py-2 text-right font-bold uppercase">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {diagDesglose.map((d) => (
                        <tr key={d.diagnostico} className="hover:bg-[var(--bg-surface-hover)]">
                          <td className="px-4 py-1.5 font-semibold text-[var(--text-primary)]">{d.diagnostico}</td>
                          <td className="px-4 py-1.5 text-[var(--text-muted)]">{d.metodoNombre}</td>
                          <td className="px-4 py-1.5 text-right font-mono">{d.nuevos}</td>
                          <td className="px-4 py-1.5 text-right font-mono">{d.subsiguientes}</td>
                          <td className="px-4 py-1.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">{d.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

