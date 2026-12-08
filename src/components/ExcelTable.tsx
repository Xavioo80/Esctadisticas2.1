'use client';
import { showAlert, showConfirm, showToast } from '@/lib/swal';
import { invalidateClientCache } from '@/lib/client-cache';

import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Search,
  Filter,
  Download,
  Plus,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Edit,
  Trash2,
  CheckSquare,
  Square,
  X,
  Save,
  CheckCircle2,
} from 'lucide-react';

export function ExcelTable() {
  const [registros, setRegistros] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [availableYears, setAvailableYears] = useState<string[]>(['2027', '2026', '2025', '2024']);
  const [selectedYear, setSelectedYear] = useState('2027');
  const [selectedMonth, setSelectedMonth] = useState('Enero');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Selección múltiple para acciones en lote
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Modal de edición
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Cargar periodos dinámicos en primer render
  useEffect(() => {
    fetch('/api/periodos')
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          if (data.availableYears?.length > 0) setAvailableYears(data.availableYears);
          if (data.latestYear) setSelectedYear(data.latestYear);
          if (data.latestMonthTitle) setSelectedMonth(data.latestMonthTitle);
        }
      })
      .catch((e) => console.error('Error fetching periodos in ExcelTable:', e));
  }, []);

  // Carga de datos desde la API
  const fetchRegistros = async () => {
    setLoading(true);
    try {
      const url = `/api/registrosat1?anos=${selectedYear}&meses=${selectedMonth}&search=${encodeURIComponent(searchTerm)}&page=${page}&limit=20`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setRegistros(data.data || []);
        if (data.pagination) {
          setTotalPages(data.pagination.totalPages);
          setTotalCount(data.pagination.total);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistros();
  }, [selectedYear, selectedMonth, page]);

  // Búsqueda con debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchRegistros();
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Selección múltiple
  const handleToggleSelectAll = () => {
    if (selectedIds.length === registros.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(registros.map((r) => r.id));
    }
  };

  const handleToggleSelectItem = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Eliminación de registro individual
  const handleDeleteIndividual = async (id: number) => {
    if (!(await showConfirm(`¿Está seguro de eliminar el registro #${id}?`))) return;
    try {
      const res = await fetch(`/api/registrosat1?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchRegistros();
      } else {
        showAlert(data.message || 'Error al eliminar');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Eliminación masiva
  const handleDeleteMultiple = async () => {
    if (selectedIds.length === 0) return;
    if (!(await showConfirm(`¿Confirma la eliminación permanente de ${selectedIds.length} registros seleccionados?`))) return;
    try {
      const res = await fetch('/api/registrosat1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete-multiple', ids: selectedIds }),
      });
      const data = await res.json();
      if (data.success) {
        setSelectedIds([]);
        fetchRegistros();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Guardar edición modal
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);

    try {
      const res = await fetch('/api/registrosat1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update-full', ...editingItem }),
      });
      const data = await res.json();
      if (data.success) {
        setEditingItem(null);
        invalidateClientCache();
        showToast('Registro actualizado correctamente', 'success');
        fetchRegistros();
      } else {
        showAlert(data.message || 'Error al actualizar');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingEdit(false);
    }
  };

  // Exportar a Excel (.xlsx) real con sheetjs
  const handleExportXLSX = () => {
    const exportData = registros.map((r) => ({
      'ID': r.id,
      'Fecha': r.fecha,
      'Semana Epi': r.se,
      'Expediente': r.exp,
      'Identidad / DNI': r.identidad,
      'Nombre Paciente': r.nombre_paciente,
      'Edad': r.edad,
      'Sexo': r.sexo,
      'Tipo Consulta': r.tipo,
      'Colonia': r.colonia,
      'CIE-10': r.cod_1,
      'Diagnóstico': r.diagnostico_1,
      'Médico': r.medico,
      'Jornada': r.jornada,
      'Referencia': r.referido_a,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Registros_AT1');
    XLSX.writeFile(workbook, `Registros_AT1_${selectedYear}_${selectedMonth}.xlsx`);
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-color)',
      }}
      className="rounded-2xl border shadow-sm flex flex-col overflow-hidden"
    >
      {/* Control Toolbar */}
      <div
        className="p-4 border-b flex flex-wrap items-center justify-between gap-3"
        style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-surface-elevated)' }}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Field */}
          <div className="relative w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por paciente, DNI, CIE..."
              style={{
                backgroundColor: 'var(--input-bg)',
                color: 'var(--input-text)',
                borderColor: 'var(--input-border)',
              }}
              className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          {/* Selector de Año */}
          <select
            value={selectedYear}
            onChange={(e) => { setSelectedYear(e.target.value); setPage(1); }}
            style={{
              backgroundColor: 'var(--input-bg)',
              color: 'var(--input-text)',
              borderColor: 'var(--input-border)',
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg border outline-none cursor-pointer font-medium"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>Año {y}</option>
            ))}
          </select>

          {/* Selector de Mes */}
          <select
            value={selectedMonth}
            onChange={(e) => { setSelectedMonth(e.target.value); setPage(1); }}
            style={{
              backgroundColor: 'var(--input-bg)',
              color: 'var(--input-text)',
              borderColor: 'var(--input-border)',
            }}
            className="text-xs px-2.5 py-1.5 rounded-lg border outline-none cursor-pointer"
          >
            <option value="Todos">Todos los meses</option>
            {['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              onClick={handleDeleteMultiple}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white shadow-sm transition-all"
            >
              <Trash2 size={14} />
              Eliminar ({selectedIds.length})
            </button>
          )}

          <button
            onClick={handleExportXLSX}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all"
          >
            <Download size={14} />
            Exportar XLSX
          </button>

          <button
            onClick={() => { setSearchTerm(''); fetchRegistros(); }}
            className="p-1.5 rounded-lg border text-slate-400 hover:text-white transition-colors"
            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-subtle)' }}
            title="Recargar"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="overflow-x-auto min-h-[350px] table-responsive-container">
        <table className="w-full text-left text-xs border-collapse table-custom-font">
          <thead>
            <tr
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
                borderColor: 'var(--border-color)',
              }}
              className="border-b font-semibold uppercase tracking-wider text-[11px]"
            >
              <th className="py-3 px-3 w-8 text-center">
                <button onClick={handleToggleSelectAll} className="text-slate-400 hover:text-white">
                  {selectedIds.length === registros.length && registros.length > 0 ? (
                    <CheckSquare size={15} className="text-blue-500" />
                  ) : (
                    <Square size={15} />
                  )}
                </button>
              </th>
              <th className="py-3 px-3">#</th>
              <th className="py-3 px-3">Fecha / SE</th>
              <th className="py-3 px-3">Expediente</th>
              <th className="py-3 px-3">Paciente</th>
              <th className="py-3 px-3">Edad/Sexo</th>
              <th className="py-3 px-3">CIE-10</th>
              <th className="py-3 px-3">Diagnóstico</th>
              <th className="py-3 px-3">Médico</th>
              <th className="py-3 px-3">Tipo</th>
              <th className="py-3 px-3">Referencia</th>
              <th className="py-3 px-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {loading ? (
              <tr>
                <td colSpan={12} className="py-16 text-center text-slate-400 text-xs">
                  Consultando registros en base de datos...
                </td>
              </tr>
            ) : registros.length > 0 ? (
              registros.map((reg) => {
                const isSelected = selectedIds.includes(reg.id);
                return (
                  <tr
                    key={reg.id}
                    className={`transition-colors hover:bg-blue-500/5 ${isSelected ? 'bg-blue-500/10' : ''}`}
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <td className="py-2.5 px-3 text-center">
                      <button onClick={() => handleToggleSelectItem(reg.id)} className="text-slate-400">
                        {isSelected ? <CheckSquare size={15} className="text-blue-500" /> : <Square size={15} />}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-400">{reg.id}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-300 font-mono text-[11px]">
                      {reg.fecha} <span className="text-[10px] text-blue-400 font-bold">S{reg.se}</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-blue-400 whitespace-nowrap">
                      {reg.exp || 'S/E'}
                    </td>
                    <td className="py-2.5 px-3 font-semibold whitespace-nowrap">
                      <div>{reg.nombre_paciente}</div>
                      {reg.identidad && <div className="text-[10px] text-slate-400 font-mono">{reg.identidad}</div>}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="font-semibold">{reg.edad}a</span>{' '}
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          reg.sexo === 'F' ? 'bg-pink-500/10 text-pink-400' : 'bg-blue-500/10 text-blue-400'
                        }`}
                      >
                        {reg.sexo}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[11px]">
                        {reg.cod_1}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 truncate max-w-[200px]" title={reg.diagnostico_1}>
                      {reg.diagnostico_1}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-300">
                      {reg.medico}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          reg.tipo === 'Primera Vez'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                        }`}
                      >
                        {reg.tipo}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={`text-[10px] font-medium ${reg.referido_a && reg.referido_a !== 'Ninguna' ? 'text-amber-400 font-bold' : 'text-slate-400'}`}>
                        {reg.referido_a || 'Ninguna'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setEditingItem({ ...reg })}
                          className="p-1 rounded text-blue-400 hover:bg-blue-500/10 transition-colors"
                          title="Editar registro"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteIndividual(reg.id)}
                          className="p-1 rounded text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Eliminar registro"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={12} className="py-12 text-center text-slate-400 text-xs">
                  No se encontraron registros coincidentes con los filtros aplicados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Summary & Server-side Pagination */}
      <div
        className="p-3 border-t flex flex-wrap items-center justify-between gap-3 text-xs"
        style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-subtle)' }}
      >
        <div className="text-slate-400">
          Mostrando página <strong>{page}</strong> de <strong>{totalPages}</strong> (Total: <strong>{totalCount}</strong> registros)
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-1.5 rounded-md border text-slate-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="px-2 font-medium" style={{ color: 'var(--text-primary)' }}>
            Página {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="p-1.5 rounded-md border text-slate-400 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Modal de Edición Integral */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
              <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                Editar Registro AT1 #{editingItem.id}
              </h3>
              <button onClick={() => setEditingItem(null)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Nombre del Paciente
                </label>
                <input
                  type="text"
                  required
                  value={editingItem.nombre_paciente}
                  onChange={(e) => setEditingItem({ ...editingItem, nombre_paciente: e.target.value })}
                  style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                  className="w-full px-3 py-1.5 rounded-lg border outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Edad</label>
                  <input
                    type="number"
                    value={editingItem.edad}
                    onChange={(e) => setEditingItem({ ...editingItem, edad: Number(e.target.value) })}
                    style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Sexo</label>
                  <select
                    value={editingItem.sexo}
                    onChange={(e: any) => setEditingItem({ ...editingItem, sexo: e.target.value })}
                    style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none cursor-pointer"
                  >
                    <option value="F">Femenino</option>
                    <option value="M">Masculino</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Tipo</label>
                  <select
                    value={editingItem.tipo}
                    onChange={(e: any) => setEditingItem({ ...editingItem, tipo: e.target.value })}
                    style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none cursor-pointer"
                  >
                    <option value="Primera Vez">Primera Vez</option>
                    <option value="Subsecuente">Subsecuente</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Expediente</label>
                  <input
                    type="text"
                    value={editingItem.exp || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, exp: e.target.value })}
                    style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Identidad / DNI</label>
                  <input
                    type="text"
                    value={editingItem.identidad || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, identidad: e.target.value })}
                    style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                    className="w-full px-3 py-1.5 rounded-lg border outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>CIE-10 Principal</label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={editingItem.cod_1}
                    onChange={(e) => setEditingItem({ ...editingItem, cod_1: e.target.value.toUpperCase() })}
                    style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                    className="px-3 py-1.5 rounded-lg border outline-none font-mono font-bold text-blue-400"
                  />
                  <input
                    type="text"
                    value={editingItem.diagnostico_1}
                    onChange={(e) => setEditingItem({ ...editingItem, diagnostico_1: e.target.value })}
                    style={{ backgroundColor: 'var(--input-bg)', color: 'var(--input-text)', borderColor: 'var(--input-border)' }}
                    className="col-span-2 px-3 py-1.5 rounded-lg border outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t flex justify-end gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-3 py-1.5 rounded-lg border text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-1.5 rounded-lg font-bold bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5"
                >
                  <Save size={14} />
                  {savingEdit ? 'Guardando...' : 'Actualizar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
