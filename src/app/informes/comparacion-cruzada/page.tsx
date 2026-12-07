'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { GitCompare, RefreshCw, CheckCircle2, AlertTriangle, Printer } from 'lucide-react';

interface ComparacionItem {
  categoria: string;
  label: string;
  codigo: string;
  at2rn: number | null;
  morbilidad: number | null;
  trans2: number | null;
  its: number | null;
  globales: number;
}

const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

export default function ComparacionCruzadaPage() {
  const [ano, setAno] = useState(String(new Date().getFullYear()));
  const [mes, setMes] = useState('DICIEMBRE');
  const [jornada, setJornada] = useState('TODAS');
  const [anos, setAnos] = useState<string[]>(['2026', '2025']);
  const [loading, setLoading] = useState(true);
  const [resumen, setResumen] = useState({ total_pacientes_at1: 0, total_lineas_diagnosticos: 0 });
  const [items, setItems] = useState<ComparacionItem[]>([]);

  useEffect(() => {
    fetch('/api/periodos')
      .then((r) => r.json())
      .then((j) => {
        if (j?.anos?.length) {
          setAnos(j.anos.map(String));
          const latestAno = String(j.anos[0]);
          setAno(latestAno);
          const mList = j.mesesPorAno?.[latestAno];
          if (mList?.length) setMes(mList[mList.length - 1]);
        }
      })
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ ano, mes, jornada });
      const res = await fetch(`/api/informes/comparacion-cruzada?${qs.toString()}`);
      const json = await res.json();
      if (json.success) {
        setResumen(json.resumen || { total_pacientes_at1: 0, total_lineas_diagnosticos: 0 });
        setItems(json.comparaciones || []);
      }
    } finally {
      setLoading(false);
    }
  }, [ano, mes, jornada]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-extrabold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <GitCompare className="text-indigo-500" /> Comparación Cruzada de Informes
          </h1>
          <p className="text-xs text-slate-400">
            Auditoría automática de cuadre entre AT2R-N, Morbilidad, Trans-2, ITS y Registros Globales AT-1
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={ano} onChange={(e) => setAno(e.target.value)} style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="px-2.5 py-1.5 rounded-lg border font-bold">
            {anos.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <select value={mes} onChange={(e) => setMes(e.target.value)} style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="px-2.5 py-1.5 rounded-lg border font-bold">
            {MESES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={jornada} onChange={(e) => setJornada(e.target.value)} style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} className="px-2.5 py-1.5 rounded-lg border font-bold">
            <option value="TODAS">TODAS</option>
            <option value="MATUTINA">MATUTINA</option>
            <option value="VESPERTINA">VESPERTINA</option>
          </select>
          <button onClick={load} className="p-2 rounded-lg border text-slate-300 hover:bg-slate-500/10" style={{ borderColor: 'var(--border-color)' }}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1">
            <Printer size={14} /> Imprimir
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="p-4 rounded-xl border">
          <div className="text-[11px] font-bold uppercase text-slate-400">Total Atenciones AT-1 ({mes} {ano})</div>
          <div className="text-2xl font-black text-blue-400 mt-1">{resumen.total_pacientes_at1}</div>
        </div>
        <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="p-4 rounded-xl border">
          <div className="text-[11px] font-bold uppercase text-slate-400">Total Líneas de Diagnósticos Evaluadas</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{resumen.total_lineas_diagnosticos}</div>
        </div>
      </div>

      <div style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }} className="rounded-xl border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-surface-elevated)', borderColor: 'var(--border-color)' }} className="border-b text-[10.5px] font-bold uppercase text-slate-400">
                <th className="px-3.5 py-2.5">Categoría / Indicador</th>
                <th className="px-3 py-2.5 text-center">CIE-10</th>
                <th className="px-3 py-2.5 text-center">AT2R-N</th>
                <th className="px-3 py-2.5 text-center">Morbilidad</th>
                <th className="px-3 py-2.5 text-center">Trans-2</th>
                <th className="px-3 py-2.5 text-center">ITS</th>
                <th className="px-3 py-2.5 text-center">Globales AT-1</th>
                <th className="px-3 py-2.5 text-center">Cuadre</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400">Calculando auditoría cruzada...</td></tr>
              ) : items.map((item, idx) => {
                const vals = [item.at2rn, item.morbilidad, item.its].filter((v) => v !== null) as number[];
                const cuadra = vals.every((v) => v === item.globales);
                return (
                  <tr key={idx} className="hover:bg-blue-500/5">
                    <td className="px-3.5 py-2.5">
                      <div className="text-[10px] uppercase text-slate-400 font-bold">{item.categoria}</div>
                      <div className="font-bold" style={{ color: 'var(--text-primary)' }}>{item.label}</div>
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono text-slate-400">{item.codigo}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-bold">{item.at2rn === null ? '—' : item.at2rn}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-bold">{item.morbilidad === null ? '—' : item.morbilidad}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-bold">{item.trans2 === null ? '—' : item.trans2}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-bold">{item.its === null ? '—' : item.its}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-black text-blue-400">{item.globales}</td>
                    <td className="px-3 py-2.5 text-center">
                      {cuadra ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400">
                          <CheckCircle2 size={11} /> Cuadra
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400">
                          <AlertTriangle size={11} /> Revisar
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
