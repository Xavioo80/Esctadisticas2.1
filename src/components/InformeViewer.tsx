'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import {
  FileText,
  ChevronRight,
  Filter,
  Download,
  Printer,
  RotateCcw,
  Search,
  Calendar,
  Layers,
  Activity,
  UserCheck,
} from 'lucide-react';

interface InformeViewerProps {
  codigo: string;
  titulo: string;
  descripcion: string;
  columnas: string[];
  filasEjemplo?: any[];
}

export function InformeViewer({
  codigo,
  titulo,
  descripcion,
  columnas,
  filasEjemplo = [],
}: InformeViewerProps) {
  const [availableYears, setAvailableYears] = useState<string[]>(['2027', '2026', '2025', '2024']);
  const [ano, setAno] = useState('2027');
  const [mes, setMes] = useState('Enero');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/periodos')
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          if (data.availableYears?.length > 0) setAvailableYears(data.availableYears);
          if (data.latestYear) setAno(data.latestYear);
          if (data.latestMonthTitle) setMes(data.latestMonthTitle);
        }
      })
      .catch((e) => console.error('Error fetching periodos in InformeViewer:', e));
  }, []);

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filasEjemplo);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, codigo);
    XLSX.writeFile(wb, `Informe_${codigo}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const filteredFilas = filasEjemplo.filter((row) => {
    if (!search) return true;
    return Object.values(row).some((val) =>
      String(val).toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="h-[calc(100vh-68px)] max-h-[calc(100vh-68px)] overflow-hidden flex flex-col p-2.5 sm:p-3 space-y-2 font-sans select-none text-slate-100">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 flex-shrink-0">
        <div>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-blue-600/20 text-blue-400 flex items-center justify-center font-bold text-xs">
              {codigo.slice(0, 3)}
            </div>
            {titulo}
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-950 text-blue-400 border border-blue-800/60 font-mono">
              {codigo}
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5 truncate max-w-md">{descripcion}</p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => window.print()}
            className="h-8 px-3 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Printer size={13} /> Imprimir / PDF
          </button>
          <button
            onClick={exportExcel}
            className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Download size={13} /> Exportar XLSX
          </button>
        </div>
      </div>

      {/* Horizontal Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 p-2 rounded-xl flex items-center justify-between gap-2 flex-shrink-0 text-xs shadow-sm">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar en informe..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-7 pl-8 pr-2.5 rounded bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={ano}
            onChange={(e) => setAno(e.target.value)}
            className="h-7 px-2.5 rounded bg-slate-950 border border-slate-800 text-xs font-bold text-white focus:outline-none focus:border-blue-500"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>Año {y}</option>
            ))}
          </select>

          <select
            value={mes}
            onChange={(e) => setMes(e.target.value)}
            className="h-7 px-2.5 rounded bg-slate-950 border border-slate-800 text-xs font-bold text-white focus:outline-none focus:border-blue-500"
          >
            {['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <button
            type="button"
            className="h-7 px-3 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1 shadow-sm"
          >
            <Filter size={12} /> Filtrar
          </button>
        </div>

        <div className="text-[11px] text-slate-400 font-medium">
          Registros consolidados: <strong className="text-white">{filteredFilas.length}</strong>
        </div>
      </div>

      {/* Main Table Container (Inmovil) */}
      <div className="flex-1 min-h-0 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl flex flex-col">
        <div className="overflow-x-auto overflow-y-auto flex-1 custom-scrollbar table-responsive-container">
          <table className="w-full text-left text-xs border-collapse table-custom-font">
            <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[9px] tracking-wider sticky top-0 z-20 border-b border-slate-800">
              <tr>
                <th className="py-2 px-2.5 text-center w-10">#</th>
                {columnas.map((col, idx) => (
                  <th key={idx} className="py-2 px-3 whitespace-nowrap">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              {filteredFilas.length === 0 ? (
                <tr>
                  <td colSpan={columnas.length + 1} className="py-12 text-center text-slate-400">
                    <p className="text-xs">No hay datos consolidados para este período.</p>
                  </td>
                </tr>
              ) : (
                filteredFilas.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-1.5 px-2.5 text-center text-slate-500 font-mono text-[10px]">{rIdx + 1}</td>
                    {columnas.map((col, cIdx) => (
                      <td key={cIdx} className="py-1.5 px-3 whitespace-nowrap text-slate-200">
                        {row[col] ?? row[col.toLowerCase().replace(/[^a-z0-9]/g, '_')] ?? '-'}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer inmovil */}
        <div className="px-4 py-2 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400 flex-shrink-0">
          <span>Informe consolidado oficial de salud</span>
          <span className="font-semibold text-slate-400">Desplazamiento horizontal y vertical habilitado</span>
        </div>
      </div>

    </div>
  );
}
