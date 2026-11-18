'use client';

import React, { useState, useEffect } from 'react';
import { X, RefreshCw, CheckCircle, AlertTriangle, Layers, BarChart3, Database } from 'lucide-react';

interface ComparacionItem {
  categoria: string;
  label: string;
  codigo: string;
  at2rn: number | null;
  morbilidad: number | null;
  trans2: number | null;
  its: number | null;
  globales: number | null;
}

interface ModalComparacionCruzadaProps {
  isOpen: boolean;
  onClose: () => void;
  ano: string | number;
  mes: string;
  jornada?: string;
}

export default function ModalComparacionCruzada({
  isOpen,
  onClose,
  ano,
  mes,
  jornada = 'TODAS',
}: ModalComparacionCruzadaProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    resumen?: { total_pacientes_at1: number; total_lineas_diagnosticos: number };
    comparaciones?: ComparacionItem[];
  }>({});

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/informes/comparacion-cruzada?ano=${ano}&mes=${mes}&jornada=${jornada}`
      );
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error('Error fetching comparacion cruzada:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, ano, mes, jornada]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[#0c1322] border border-[#1e293b] rounded-lg shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden text-slate-100 animate-modal-enter">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#0c1322] border-b border-[#1e293b] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-blue-950/70 border border-blue-500/50 text-blue-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                  Auditoría de Consistencia Epidemiológica Cruzada
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-950 border border-blue-800 text-blue-300 uppercase">
                  5 Fuentes
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Comparativa en tiempo real entre <strong>AT2-R (N)</strong>, <strong>Morbilidad</strong>, <strong>TRANS-2</strong>, <strong>ITS</strong> y <strong>Registros Globales (AT1)</strong> • {mes} {ano}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded bg-[#1e293b] hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Resumen Superior */}
        <div className="px-5 py-2.5 bg-[#090e1a] border-b border-[#1e293b] flex items-center justify-between flex-wrap gap-3 text-xs">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-sky-400" />
              <span className="text-slate-400">Total Pacientes (AT1):</span>
              <strong className="text-white font-bold">{data.resumen?.total_pacientes_at1?.toLocaleString() ?? 0}</strong>
            </div>
            <span className="text-slate-700">|</span>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-purple-400" />
              <span className="text-slate-400">Total Líneas Diagnósticos:</span>
              <strong className="text-white font-bold">{data.resumen?.total_lineas_diagnosticos?.toLocaleString() ?? 0}</strong>
            </div>
          </div>

          <button
            type="button"
            onClick={loadData}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded bg-[#1e293b] hover:bg-slate-700 text-slate-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
            <span>Actualizar Cotejo</span>
          </button>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-auto p-4 bg-[#090e1a]">
          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
              <p className="text-xs font-bold text-slate-400">Analizando registros y consistencia en 5 fuentes...</p>
            </div>
          ) : (
            <table className="w-full text-xs border-collapse border border-[#1e293b] text-left">
              <thead>
                <tr className="bg-[#0c1322] text-slate-300 text-[10px] uppercase font-bold border-b border-[#1e293b]">
                  <th className="p-2.5 border-r border-[#1e293b]">Categoría / Patología</th>
                  <th className="p-2.5 border-r border-[#1e293b] text-center w-24">CIE-10</th>
                  <th className="p-2.5 border-r border-[#1e293b] text-center w-28 text-sky-400 bg-sky-950/20">AT2-R (N)</th>
                  <th className="p-2.5 border-r border-[#1e293b] text-center w-28 text-purple-400 bg-purple-950/20">Morbilidad</th>
                  <th className="p-2.5 border-r border-[#1e293b] text-center w-28 text-amber-400 bg-amber-950/20">TRANS-2</th>
                  <th className="p-2.5 border-r border-[#1e293b] text-center w-28 text-rose-400 bg-rose-950/20">ITS</th>
                  <th className="p-2.5 border-r border-[#1e293b] text-center w-28 text-emerald-400 bg-emerald-950/20">RG (AT1)</th>
                  <th className="p-2.5 text-center w-32">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b]">
                {(data.comparaciones || []).map((item, idx) => {
                  const values = [item.at2rn, item.morbilidad, item.globales].filter(v => v !== null) as number[];
                  const allMatch = values.every(v => v === values[0]);

                  return (
                    <tr key={idx} className="hover:bg-slate-800/40 transition">
                      <td className="p-2.5 border-r border-[#1e293b]">
                        <div className="font-semibold text-slate-100">{item.label}</div>
                        <div className="text-[10px] text-slate-400">{item.categoria}</div>
                      </td>
                      <td className="p-2.5 border-r border-[#1e293b] text-center font-mono font-bold text-slate-300">
                        {item.codigo}
                      </td>
                      <td className="p-2.5 border-r border-[#1e293b] text-center font-bold text-sky-400">
                        {item.at2rn !== null ? item.at2rn : '-'}
                      </td>
                      <td className="p-2.5 border-r border-[#1e293b] text-center font-bold text-purple-400">
                        {item.morbilidad !== null ? item.morbilidad : '-'}
                      </td>
                      <td className="p-2.5 border-r border-[#1e293b] text-center font-bold text-amber-400">
                        {item.trans2 !== null ? item.trans2 : '-'}
                      </td>
                      <td className="p-2.5 border-r border-[#1e293b] text-center font-bold text-rose-400">
                        {item.its !== null ? item.its : '-'}
                      </td>
                      <td className="p-2.5 border-r border-[#1e293b] text-center font-bold text-emerald-400">
                        {item.globales !== null ? item.globales : '-'}
                      </td>
                      <td className="p-2.5 text-center">
                        {allMatch ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-800">
                            <CheckCircle className="w-3 h-3 text-emerald-400" /> Coincide
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950/60 text-amber-300 border border-amber-800">
                            <AlertTriangle className="w-3 h-3 text-amber-400" /> Discrepancia
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#0c1322] border-t border-[#1e293b] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-bold rounded bg-[#1e293b] text-slate-300 hover:bg-slate-700 transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
