'use client';
import { showConfirm } from '@/lib/swal';

import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Target,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  RefreshCw,
  FileSpreadsheet,
  Users,
  Baby,
  Stethoscope,
  HeartPulse,
  SlidersHorizontal,
  ShieldPlus,
  Building2,
  Biohazard,
  Activity,
  Globe2,
} from 'lucide-react';
import type { MonitoriaCategoria } from '@/lib/monitoriaCatalog';

type ActiveTab = 'metas' | MonitoriaCategoria;

interface MetaItem {
  id: number;
  ano: number;
  categoria: MonitoriaCategoria;
  seccion: string | null;
  concepto: string;
  meta_anual: number;
  auto_key: string | null;
  orden: number;
  meses: Record<number, number>;
  manualMeses: Record<number, boolean>;
}

const CATEGORIAS_ORDEN: Array<{ key: MonitoriaCategoria; label: string; badgeClass: string }> = [
  { key: 'poblacion', label: 'POBLACIÓN', badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300' },
  { key: 'mujer', label: 'SALUD MATERNA (ATENCIÓN A LA MUJER)', badgeClass: 'bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300' },
  { key: 'menor5', label: 'SALUD INFANTIL (MENOR DE 5 AÑOS)', badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' },
  { key: 'its', label: 'ITS-VIH', badgeClass: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300' },
  { key: 'tb', label: 'TB (TUBERCULOSIS)', badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300' },
  { key: 'cronicos', label: 'ENFERMEDADES CRÓNICAS', badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' },
  { key: 'esfam', label: 'ESFAM', badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300' },
  { key: 'dengue', label: 'DENGUE-CHIK-ZIKA', badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300' },
  { key: 'covid', label: 'COVID-19', badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300' },
  { key: 'malaria', label: 'MALARIA / EDST', badgeClass: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300' },
];

const TOGGLE_TABS: Array<{ key: ActiveTab; label: string; icon: React.ReactNode }> = [
  { key: 'metas', label: 'Metas', icon: <SlidersHorizontal size={13} /> },
  { key: 'poblacion', label: 'Población', icon: <Globe2 size={13} /> },
  { key: 'mujer', label: 'Salud Materna', icon: <Users size={13} /> },
  { key: 'menor5', label: 'Salud Infantil', icon: <Baby size={13} /> },
  { key: 'its', label: 'ITS-VIH', icon: <ShieldPlus size={13} /> },
  { key: 'tb', label: 'TB', icon: <Stethoscope size={13} /> },
  { key: 'cronicos', label: 'Enf. Crónicas', icon: <HeartPulse size={13} /> },
  { key: 'esfam', label: 'ESFAM', icon: <Building2 size={13} /> },
  { key: 'dengue', label: 'Dengue-Chik-Zika', icon: <Biohazard size={13} /> },
  { key: 'covid', label: 'COVID-19', icon: <Activity size={13} /> },
  { key: 'malaria', label: 'Malaria / EDST', icon: <Target size={13} /> },
];

const MESES_SHORT = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

function fmtNum(val: number): string {
  if (!Number.isFinite(val)) return '0';
  return Number.isInteger(val)
    ? val.toLocaleString('es-HN')
    : val.toLocaleString('es-HN', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}

function fmtPct(ejecutado: number, programado: number): string {
  if (!programado || programado <= 0) return '—';
  return `${((ejecutado / programado) * 100).toFixed(1)}%`;
}

function getPctBadgeClass(ejecutado: number, programado: number): string {
  if (!programado || programado <= 0) return 'text-slate-400 dark:text-slate-500';
  const pct = (ejecutado / programado) * 100;
  if (pct >= 100) return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold';
  if (pct >= 75) return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold';
  return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold';
}

export default function MonitoriaEvaluacionPage() {
  const [ano, setAno] = useState<number>(2026);
  const [availableYears, setAvailableYears] = useState<number[]>([2026]);
  const [metas, setMetas] = useState<MetaItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('metas');

  // Add Meta state
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newCategoria, setNewCategoria] = useState<MonitoriaCategoria>('poblacion');
  const [newSeccion, setNewSeccion] = useState<string>('');
  const [newConcepto, setNewConcepto] = useState<string>('');
  const [newMetaAnual, setNewMetaAnual] = useState<string>('0');

  // Edit Meta state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editCategoria, setEditCategoria] = useState<MonitoriaCategoria>('poblacion');
  const [editConcepto, setEditConcepto] = useState<string>('');
  const [editMetaAnual, setEditMetaAnual] = useState<string>('0');

  // Inline Month Cell Edit state
  const [editingCell, setEditingCell] = useState<{ metaId: number; mes: number } | null>(null);
  const [editingCellVal, setEditingCellVal] = useState<string>('');

  const loadData = async (targetAno?: number) => {
    setLoading(true);
    try {
      const y = targetAno ?? ano;
      const res = await fetch(`/api/monitoria-evaluacion?ano=${y}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setMetas(data.metas || []);
        setAvailableYears(data.availableYears || [y]);
        if (data.ano && !targetAno) setAno(data.ano);
      }
    } catch (e) {
      console.error('Error cargando Monitoría y Evaluación:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleYearChange = (newYear: number) => {
    setAno(newYear);
    loadData(newYear);
  };

  const handleAddMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConcepto.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/monitoria-evaluacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ano,
          categoria: newCategoria,
          seccion: newSeccion.trim() || undefined,
          concepto: newConcepto.trim(),
          meta_anual: Number(newMetaAnual) || 0,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setNewConcepto('');
        setNewSeccion('');
        setNewMetaAnual('0');
        setShowAddForm(false);
        await loadData(ano);
      }
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (m: MetaItem) => {
    setEditingId(m.id);
    setEditCategoria(m.categoria);
    setEditConcepto(m.concepto);
    setEditMetaAnual(String(m.meta_anual));
  };

  const handleSaveEdit = async (id: number) => {
    if (!editConcepto.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/monitoria-evaluacion', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          categoria: editCategoria,
          concepto: editConcepto.trim(),
          meta_anual: Number(editMetaAnual) || 0,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEditingId(null);
        await loadData(ano);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMeta = async (id: number) => {
    if (!(await showConfirm('¿Eliminar este parámetro de meta?'))) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/monitoria-evaluacion?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        await loadData(ano);
      }
    } finally {
      setSaving(false);
    }
  };

  const saveMonthCell = async (metaId: number, mes: number, clear = false) => {
    setSaving(true);
    try {
      await fetch('/api/monitoria-evaluacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'set_ejecutado',
          meta_id: metaId,
          ano,
          mes_num: mes,
          valor: Number(editingCellVal) || 0,
          clear,
        }),
      });
      setEditingCell(null);
      await loadData(ano);
    } finally {
      setSaving(false);
    }
  };

  const metasByCategory = useMemo(() => {
    const grouped: Record<MonitoriaCategoria, MetaItem[]> = {
      poblacion: [],
      mujer: [],
      menor5: [],
      its: [],
      tb: [],
      cronicos: [],
      esfam: [],
      dengue: [],
      covid: [],
      malaria: [],
    };
    for (const m of metas) {
      if (grouped[m.categoria]) grouped[m.categoria].push(m);
    }
    return grouped;
  }, [metas]);

  const activeComponentRows = useMemo(() => {
    if (activeTab === 'metas') return [];
    return metasByCategory[activeTab] || [];
  }, [activeTab, metasByCategory]);

  // Group component rows by seccion preserving order
  const activeComponentSections = useMemo(() => {
    const sections: Array<{ seccion: string; rows: MetaItem[] }> = [];
    for (const r of activeComponentRows) {
      const secName = r.seccion || 'GENERAL';
      const last = sections[sections.length - 1];
      if (last && last.seccion === secName) {
        last.rows.push(r);
      } else {
        sections.push({ seccion: secName, rows: [r] });
      }
    }
    return sections;
  }, [activeComponentRows]);

  const handleExportExcel = () => {
    if (activeTab === 'metas' || activeTab === 'poblacion') {
      const cats = activeTab === 'poblacion' ? CATEGORIAS_ORDEN.filter((c) => c.key === 'poblacion') : CATEGORIAS_ORDEN;
      const aoa: any[][] = [
        [`${activeTab === 'poblacion' ? 'METAS DE POBLACIÓN' : 'PARÁMETROS DE METAS'} - AÑO ${ano}`],
        ['Categoría', 'Sección', 'Concepto', 'Meta Anual', 'Meta Semestral', 'Meta Trimestral', 'Meta Mensual'],
      ];
      for (const cat of cats) {
        for (const m of metasByCategory[cat.key]) {
          aoa.push([
            cat.label,
            m.seccion || '',
            m.concepto,
            m.meta_anual,
            Number((m.meta_anual / 2).toFixed(2)),
            Number((m.meta_anual / 4).toFixed(2)),
            Number((m.meta_anual / 12).toFixed(2)),
          ]);
        }
      }
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, activeTab === 'poblacion' ? 'Poblacion' : 'Metas');
      XLSX.writeFile(wb, `Monitoria_${activeTab}_${ano}.xlsx`);
      return;
    }

    const tabInfo = TOGGLE_TABS.find((t) => t.key === activeTab);
    const aoa: any[][] = [
      [`MONITORÍA Y EVALUACIÓN - ${tabInfo?.label?.toUpperCase() || ''} (${ano})`],
      [
        'Sección', 'Concepto', 'Meta Anual', 'Prog. Mensual',
        'Ene', 'Feb', 'Mar', 'Total T1', 'Prog. T1', '% T1',
        'Abr', 'May', 'Jun', 'Total T2', 'Prog. T2', '% T2',
        'Total S1', 'Prog. S1', '% S1',
        'Jul', 'Ago', 'Sep', 'Total T3', 'Prog. T3', '% T3',
        'Oct', 'Nov', 'Dic', 'Total T4', 'Prog. T4', '% T4',
        'Total S2', 'Prog. S2', '% S2',
        'Total Anual', 'Meta Anual', '% Anual',
      ],
    ];
    for (const m of activeComponentRows) {
      const progM = m.meta_anual / 12;
      const progT = m.meta_anual / 4;
      const progS = m.meta_anual / 2;
      const t1 = (m.meses[1] || 0) + (m.meses[2] || 0) + (m.meses[3] || 0);
      const t2 = (m.meses[4] || 0) + (m.meses[5] || 0) + (m.meses[6] || 0);
      const s1 = t1 + t2;
      const t3 = (m.meses[7] || 0) + (m.meses[8] || 0) + (m.meses[9] || 0);
      const t4 = (m.meses[10] || 0) + (m.meses[11] || 0) + (m.meses[12] || 0);
      const s2 = t3 + t4;
      const totalAnual = s1 + s2;
      aoa.push([
        m.seccion || '',
        m.concepto,
        m.meta_anual,
        Number(progM.toFixed(2)),
        m.meses[1] || 0, m.meses[2] || 0, m.meses[3] || 0, t1, Number(progT.toFixed(2)), fmtPct(t1, progT),
        m.meses[4] || 0, m.meses[5] || 0, m.meses[6] || 0, t2, Number(progT.toFixed(2)), fmtPct(t2, progT),
        s1, Number(progS.toFixed(2)), fmtPct(s1, progS),
        m.meses[7] || 0, m.meses[8] || 0, m.meses[9] || 0, t3, Number(progT.toFixed(2)), fmtPct(t3, progT),
        m.meses[10] || 0, m.meses[11] || 0, m.meses[12] || 0, t4, Number(progT.toFixed(2)), fmtPct(t4, progT),
        s2, Number(progS.toFixed(2)), fmtPct(s2, progS),
        totalAnual, m.meta_anual, fmtPct(totalAnual, m.meta_anual),
      ]);
    }
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, tabInfo?.label?.slice(0, 31) || 'Evaluacion');
    XLSX.writeFile(wb, `Monitoria_${activeTab}_${ano}.xlsx`);
  };

  const renderMetasTable = (catsToShow: typeof CATEGORIAS_ORDEN) => (
    <table className="w-full min-w-[780px] border-collapse table-crosshair table-custom-font text-xs">
      <thead className="sticky top-0 z-30 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
        <tr>
          <th className="sticky left-0 z-40 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-2 text-left font-black uppercase min-w-[280px]">
            Concepto / Parámetro
          </th>
          <th className="border border-slate-300 dark:border-slate-700 px-3 py-2 text-right font-black uppercase w-32 bg-indigo-50/70 dark:bg-indigo-950/40">
            Meta Anual
          </th>
          <th className="border border-slate-300 dark:border-slate-700 px-3 py-2 text-right font-black uppercase w-32">
            Meta Semestral (÷2)
          </th>
          <th className="border border-slate-300 dark:border-slate-700 px-3 py-2 text-right font-black uppercase w-32">
            Meta Trimestral (÷4)
          </th>
          <th className="border border-slate-300 dark:border-slate-700 px-3 py-2 text-right font-black uppercase w-32">
            Meta Mensual (÷12)
          </th>
          <th className="border border-slate-300 dark:border-slate-700 px-2 py-2 text-center font-black uppercase w-24">
            Acciones
          </th>
        </tr>
      </thead>
      <tbody>
        {catsToShow.map((cat) => {
          const rows = metasByCategory[cat.key] || [];
          return (
            <React.Fragment key={cat.key}>
              <tr>
                <td
                  colSpan={6}
                  className="bg-slate-200/80 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-left font-black text-[11px] uppercase tracking-wider"
                >
                  <span className={`inline-block px-2 py-0.5 rounded ${cat.badgeClass}`}>
                    {cat.label} ({rows.length})
                  </span>
                </td>
              </tr>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="border border-slate-200 dark:border-slate-800 py-3 text-center text-[var(--text-muted)]">
                    Sin conceptos registrados en esta categoría.
                  </td>
                </tr>
              ) : (
                rows.map((m) => {
                  const isEditing = editingId === m.id;
                  const anual = isEditing ? Number(editMetaAnual) || 0 : m.meta_anual;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className={`${m.concepto.length > 42 ? 'concept-cell-compact' : 'concept-cell-wrap'} sticky left-0 z-20 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-left font-semibold`}>
                        {isEditing ? (
                          <div className="flex flex-col gap-1">
                            <select
                              value={editCategoria}
                              onChange={(e) => setEditCategoria(e.target.value as MonitoriaCategoria)}
                              className="h-7 px-2 rounded border border-slate-300 dark:border-slate-700 bg-[var(--bg-primary)] text-[11px]"
                            >
                              {CATEGORIAS_ORDEN.map((c) => (
                                <option key={c.key} value={c.key}>{c.label}</option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={editConcepto}
                              onChange={(e) => setEditConcepto(e.target.value)}
                              className="h-7 px-2 rounded border border-indigo-400 bg-[var(--bg-primary)] text-xs font-semibold"
                            />
                          </div>
                        ) : (
                          <div>
                            {m.seccion && catsToShow.length === 1 ? null : (
                              m.seccion && <span className="block text-[9.5px] font-bold uppercase text-[var(--text-muted)]">{m.seccion}</span>
                            )}
                            <span>{m.concepto}</span>
                          </div>
                        )}
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-right font-bold bg-indigo-50/40 dark:bg-indigo-950/20">
                        {isEditing ? (
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={editMetaAnual}
                            onChange={(e) => setEditMetaAnual(e.target.value)}
                            className="w-24 h-7 px-2 rounded border border-indigo-400 bg-[var(--bg-primary)] text-right font-bold"
                          />
                        ) : (
                          fmtNum(m.meta_anual)
                        )}
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-right font-medium">
                        {fmtNum(anual / 2)}
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-right font-medium">
                        {fmtNum(anual / 4)}
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-right font-medium">
                        {fmtNum(anual / 12)}
                      </td>
                      <td className="border border-slate-300 dark:border-slate-700 px-2 py-1 text-center">
                        {isEditing ? (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(m.id)}
                              disabled={saving}
                              className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                              title="Guardar"
                            >
                              <Check size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1 rounded bg-slate-500 text-white hover:bg-slate-400 cursor-pointer"
                              title="Cancelar"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(m)}
                              className="p-1 rounded bg-sky-600/15 text-sky-600 dark:text-sky-400 hover:bg-sky-600/25 cursor-pointer"
                              title="Editar"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMeta(m.id)}
                              className="p-1 rounded bg-rose-600/15 text-rose-600 dark:text-rose-400 hover:bg-rose-600/25 cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </React.Fragment>
          );
        })}
      </tbody>
    </table>
  );

  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Header Toolbar */}
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-color)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-emerald-600/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Target size={19} />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight leading-tight">
              Monitoría y Evaluación
            </h1>
            <p className="text-[11px] text-[var(--text-muted)]">
              Cuadros de Monitoreo Mensual Consolidado ({ano})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[var(--bg-primary)] px-2.5 py-1 rounded-md border border-[var(--border-color)]">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">Año:</span>
            <select
              value={ano}
              onChange={(e) => handleYearChange(Number(e.target.value))}
              className="bg-transparent text-xs font-bold focus:outline-none cursor-pointer"
            >
              {availableYears.map((y) => (
                <option key={y} value={y} className="bg-white dark:bg-slate-900">
                  {y}
                </option>
              ))}
            </select>
          </div>

          {(activeTab === 'metas' || activeTab === 'poblacion') && (
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'poblacion') setNewCategoria('poblacion');
                setShowAddForm((prev) => !prev);
              }}
              className="h-8 px-3 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <Plus size={14} />
              <span>Agregar Meta</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => loadData(ano)}
            disabled={loading}
            className="h-8 px-2.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-primary)] hover:bg-[var(--bg-surface-elevated)] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Recargar</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="h-8 px-3 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <FileSpreadsheet size={14} />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* Toggle Buttons Bar */}
      <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-color)] px-4 py-2 flex flex-wrap items-center gap-1.5">
        {TOGGLE_TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setEditingCell(null);
              }}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                isActive
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] border-[var(--border-color)] hover:bg-[var(--bg-surface-elevated)]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Add Meta Inline Form */}
      {(activeTab === 'metas' || activeTab === 'poblacion') && showAddForm && (
        <form
          onSubmit={handleAddMeta}
          className="shrink-0 bg-indigo-50/70 dark:bg-indigo-950/30 border-b border-indigo-200 dark:border-indigo-800 px-4 py-2.5 flex flex-wrap items-end gap-3"
        >
          <div>
            <label className="block text-[10px] font-bold uppercase text-[var(--text-muted)] mb-1">
              Componente / Categoría
            </label>
            <select
              value={newCategoria}
              onChange={(e) => setNewCategoria(e.target.value as MonitoriaCategoria)}
              className="h-8 px-2.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs font-semibold"
            >
              {CATEGORIAS_ORDEN.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="w-48">
            <label className="block text-[10px] font-bold uppercase text-[var(--text-muted)] mb-1">
              Sección (Opcional)
            </label>
            <input
              type="text"
              value={newSeccion}
              onChange={(e) => setNewSeccion(e.target.value)}
              placeholder="Ej: Atención prenatal"
              className="w-full h-8 px-2.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs"
            />
          </div>
          <div className="flex-1 min-w-[220px]">
            <label className="block text-[10px] font-bold uppercase text-[var(--text-muted)] mb-1">
              Concepto
            </label>
            <input
              type="text"
              value={newConcepto}
              onChange={(e) => setNewConcepto(e.target.value)}
              placeholder="Ej: Control Prenatal Nuevo"
              required
              className="w-full h-8 px-2.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs"
            />
          </div>
          <div className="w-32">
            <label className="block text-[10px] font-bold uppercase text-[var(--text-muted)] mb-1">
              Meta Anual
            </label>
            <input
              type="number"
              step="any"
              min="0"
              value={newMetaAnual}
              onChange={(e) => setNewMetaAnual(e.target.value)}
              className="w-full h-8 px-2.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs font-bold text-right"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="submit"
              disabled={saving}
              className="h-8 px-3 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Check size={14} /> Guardar
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-8 px-2.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Main Content Table Area */}
      <div className="flex-1 min-h-0 p-2 sm:p-3 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-lg shadow-sm overflow-auto custom-scrollbar table-responsive-container">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-[var(--text-muted)] p-12">
              <RefreshCw size={24} className="animate-spin text-emerald-500" />
              <span className="text-xs font-semibold">Cargando datos de Monitoría y Evaluación...</span>
            </div>
          ) : activeTab === 'metas' ? (
            renderMetasTable(CATEGORIAS_ORDEN)
          ) : activeTab === 'poblacion' ? (
            renderMetasTable(CATEGORIAS_ORDEN.filter((c) => c.key === 'poblacion'))
          ) : (
            /* ===================== TABLAS DE COMPONENTES ===================== */
            <table className="w-full min-w-[1680px] border-collapse table-crosshair table-custom-font text-xs text-center">
              <thead className="sticky top-0 z-30 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100">
                <tr>
                  <th
                    rowSpan={2}
                    className="sticky top-0 left-0 z-40 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 morb-group-divider px-3 py-2 text-left font-black uppercase w-[240px] min-w-[240px] max-w-[240px]"
                  >
                    Intervenciones / Concepto
                  </th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-2 py-2 font-black uppercase bg-indigo-50/70 dark:bg-indigo-950/40">
                    Meta Anual
                  </th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 morb-group-divider px-2 py-2 font-black uppercase">
                    Prog. Mensual
                  </th>
                  <th colSpan={6} className="border border-slate-300 dark:border-slate-700 morb-group-divider py-1 font-black uppercase bg-sky-50/70 dark:bg-sky-950/30">
                    1er Trimestre
                  </th>
                  <th colSpan={6} className="border border-slate-300 dark:border-slate-700 morb-group-divider py-1 font-black uppercase bg-sky-50/70 dark:bg-sky-950/30">
                    2do Trimestre
                  </th>
                  <th colSpan={3} className="border border-slate-300 dark:border-slate-700 morb-group-divider py-1 font-black uppercase bg-emerald-50/80 dark:bg-emerald-950/30">
                    1er Semestre
                  </th>
                  <th colSpan={6} className="border border-slate-300 dark:border-slate-700 morb-group-divider py-1 font-black uppercase bg-amber-50/70 dark:bg-amber-950/30">
                    3er Trimestre
                  </th>
                  <th colSpan={6} className="border border-slate-300 dark:border-slate-700 morb-group-divider py-1 font-black uppercase bg-amber-50/70 dark:bg-amber-950/30">
                    4to Trimestre
                  </th>
                  <th colSpan={3} className="border border-slate-300 dark:border-slate-700 morb-group-divider py-1 font-black uppercase bg-emerald-50/80 dark:bg-emerald-950/30">
                    2do Semestre
                  </th>
                  <th colSpan={3} className="border border-slate-300 dark:border-slate-700 py-1 font-black uppercase bg-indigo-100/80 dark:bg-indigo-950/50">
                    Total Anual
                  </th>
                </tr>
                <tr>
                  {/* T1 */}
                  {MESES_SHORT.slice(0, 3).map((m) => (
                    <th key={m} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">{m}</th>
                  ))}
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-sky-50/70 dark:bg-sky-950/40">Tot T1</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">Prog T1</th>
                  <th className="border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 font-black">% T1</th>
                  {/* T2 */}
                  {MESES_SHORT.slice(3, 6).map((m) => (
                    <th key={m} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">{m}</th>
                  ))}
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-sky-50/70 dark:bg-sky-950/40">Tot T2</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">Prog T2</th>
                  <th className="border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 font-black">% T2</th>
                  {/* S1 */}
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-emerald-50/80 dark:bg-emerald-950/40">Tot S1</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">Prog S1</th>
                  <th className="border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 font-black">% S1</th>
                  {/* T3 */}
                  {MESES_SHORT.slice(6, 9).map((m) => (
                    <th key={m} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">{m}</th>
                  ))}
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-amber-50/70 dark:bg-amber-950/40">Tot T3</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">Prog T3</th>
                  <th className="border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 font-black">% T3</th>
                  {/* T4 */}
                  {MESES_SHORT.slice(9, 12).map((m) => (
                    <th key={m} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">{m}</th>
                  ))}
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-amber-50/70 dark:bg-amber-950/40">Tot T4</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">Prog T4</th>
                  <th className="border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 font-black">% T4</th>
                  {/* S2 */}
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-emerald-50/80 dark:bg-emerald-950/40">Tot S2</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">Prog S2</th>
                  <th className="border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 font-black">% S2</th>
                  {/* Anual */}
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-indigo-100/80 dark:bg-indigo-950/50">Ejec.</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">Meta</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black">% Anual</th>
                </tr>
              </thead>
              <tbody>
                {activeComponentSections.length === 0 ? (
                  <tr>
                    <td colSpan={36} className="py-10 text-center text-[var(--text-muted)]">
                      No hay metas registradas para este componente. Agrégalas en la pestaña <strong>Metas</strong>.
                    </td>
                  </tr>
                ) : (
                  activeComponentSections.map((sec) => (
                    <React.Fragment key={sec.seccion}>
                      <tr>
                        <td
                          colSpan={36}
                          className="sticky left-0 z-20 bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-3 py-1 text-left font-black text-[10.5px] uppercase tracking-wider text-slate-800 dark:text-slate-100"
                        >
                          {sec.seccion}
                        </td>
                      </tr>
                      {sec.rows.map((m) => {
                        const progM = m.meta_anual / 12;
                        const progT = m.meta_anual / 4;
                        const progS = m.meta_anual / 2;

                        const t1 = (m.meses[1] || 0) + (m.meses[2] || 0) + (m.meses[3] || 0);
                        const t2 = (m.meses[4] || 0) + (m.meses[5] || 0) + (m.meses[6] || 0);
                        const s1 = t1 + t2;
                        const t3 = (m.meses[7] || 0) + (m.meses[8] || 0) + (m.meses[9] || 0);
                        const t4 = (m.meses[10] || 0) + (m.meses[11] || 0) + (m.meses[12] || 0);
                        const s2 = t3 + t4;
                        const totalAnual = s1 + s2;

                        const renderMonthCell = (mesNum: number) => {
                          const val = m.meses[mesNum] || 0;
                          const isEditing = editingCell?.metaId === m.id && editingCell?.mes === mesNum;
                          return (
                            <td
                              key={mesNum}
                              onClick={() => {
                                if (!isEditing) {
                                  setEditingCell({ metaId: m.id, mes: mesNum });
                                  setEditingCellVal(String(val));
                                }
                              }}
                              title="Clic para editar ejecutado"
                              className={`border border-slate-300 dark:border-slate-700 px-1.5 py-1 cursor-pointer hover:bg-indigo-50 dark:hover:bg-indigo-950/40 ${
                                val > 0 ? 'font-bold text-slate-900 dark:text-slate-100' : 'text-slate-400 dark:text-slate-600'
                              }`}
                            >
                              {isEditing ? (
                                <input
                                  type="number"
                                  step="any"
                                  autoFocus
                                  value={editingCellVal}
                                  onChange={(e) => setEditingCellVal(e.target.value)}
                                  onBlur={() => saveMonthCell(m.id, mesNum)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveMonthCell(m.id, mesNum);
                                    if (e.key === 'Escape') setEditingCell(null);
                                  }}
                                  className="w-14 h-6 px-1 text-center rounded border border-indigo-500 bg-[var(--bg-primary)] text-xs font-bold"
                                />
                              ) : (
                                fmtNum(val)
                              )}
                            </td>
                          );
                        };

                        return (
                          <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td
                              className={`${m.concepto.length > 34 ? 'concept-cell-compact' : 'concept-cell-wrap'} sticky left-0 z-20 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 morb-group-divider px-2.5 py-1.5 text-left font-bold w-[240px] min-w-[240px] max-w-[240px]`}
                            >
                              {m.concepto}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 px-2 py-1 font-bold bg-indigo-50/30 dark:bg-indigo-950/20">
                              {fmtNum(m.meta_anual)}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 morb-group-divider px-2 py-1">
                              {fmtNum(progM)}
                            </td>

                            {/* T1 */}
                            {[1, 2, 3].map(renderMonthCell)}
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-sky-50/50 dark:bg-sky-950/30">{fmtNum(t1)}</td>
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">{fmtNum(progT)}</td>
                            <td className={`border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 ${getPctBadgeClass(t1, progT)}`}>{fmtPct(t1, progT)}</td>

                            {/* T2 */}
                            {[4, 5, 6].map(renderMonthCell)}
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-sky-50/50 dark:bg-sky-950/30">{fmtNum(t2)}</td>
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">{fmtNum(progT)}</td>
                            <td className={`border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 ${getPctBadgeClass(t2, progT)}`}>{fmtPct(t2, progT)}</td>

                            {/* S1 */}
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-emerald-50/60 dark:bg-emerald-950/30">{fmtNum(s1)}</td>
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">{fmtNum(progS)}</td>
                            <td className={`border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 ${getPctBadgeClass(s1, progS)}`}>{fmtPct(s1, progS)}</td>

                            {/* T3 */}
                            {[7, 8, 9].map(renderMonthCell)}
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-amber-50/50 dark:bg-amber-950/30">{fmtNum(t3)}</td>
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">{fmtNum(progT)}</td>
                            <td className={`border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 ${getPctBadgeClass(t3, progT)}`}>{fmtPct(t3, progT)}</td>

                            {/* T4 */}
                            {[10, 11, 12].map(renderMonthCell)}
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-amber-50/50 dark:bg-amber-950/30">{fmtNum(t4)}</td>
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">{fmtNum(progT)}</td>
                            <td className={`border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 ${getPctBadgeClass(t4, progT)}`}>{fmtPct(t4, progT)}</td>

                            {/* S2 */}
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-emerald-50/60 dark:bg-emerald-950/30">{fmtNum(s2)}</td>
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">{fmtNum(progS)}</td>
                            <td className={`border border-slate-300 dark:border-slate-700 morb-group-divider px-1.5 py-1 ${getPctBadgeClass(s2, progS)}`}>{fmtPct(s2, progS)}</td>

                            {/* Anual */}
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-black bg-indigo-50/60 dark:bg-indigo-950/40">{fmtNum(totalAnual)}</td>
                            <td className="border border-slate-300 dark:border-slate-700 px-1.5 py-1 font-bold">{fmtNum(m.meta_anual)}</td>
                            <td className={`border border-slate-300 dark:border-slate-700 px-1.5 py-1 ${getPctBadgeClass(totalAnual, m.meta_anual)}`}>{fmtPct(totalAnual, m.meta_anual)}</td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
