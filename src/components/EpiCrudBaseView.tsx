'use client';

import React, { useState, useEffect, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { Plus, Search, Pencil, Trash2, X, Save, Download, RefreshCw, UserSearch } from 'lucide-react';
import { showAlert, showConfirm } from '@/lib/swal';
import { formatDateMaskLive, finalizeDateMask } from '@/app/ingresos/create/utils';

export interface EpiFieldDef {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select' | 'textarea';
  options?: string[];
  required?: boolean;
  isBirthDate?: boolean;
  inTable?: boolean;
  colSpan2?: boolean;
  placeholder?: string;
}

interface EpiCrudBaseViewProps {
  modulo: 'puerperas' | 'embarazadas' | 'uta' | 'cronicos';
  title: string;
  subtitle: string;
  accentColor?: string;
  fields: EpiFieldDef[];
  extraParams?: Record<string, string>;
  defaultValues?: Record<string, any>;
  extraFilterLabel?: string;
  extraFilterParam?: string;
  extraFilterOptions?: string[];
  headerSlot?: React.ReactNode;
}

const MESES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

function formatIsoToDisplay(val: any): string {
  if (!val) return '';
  const s = String(val).slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }
  return String(val);
}

export default function EpiCrudBaseView({
  modulo,
  title,
  subtitle,
  fields,
  extraParams,
  defaultValues,
  extraFilterLabel,
  extraFilterParam,
  extraFilterOptions,
  headerSlot,
}: EpiCrudBaseViewProps) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [availableYears, setAvailableYears] = useState<string[]>([String(new Date().getFullYear())]);
  const [dynamicExtraOptions, setDynamicExtraOptions] = useState<string[]>([]);

  const [ano, setAno] = useState<string>('Todos');
  const [mes, setMes] = useState<string>('Todos');
  const [extraFilterVal, setExtraFilterVal] = useState<string>('Todos');
  const [search, setSearch] = useState<string>('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [searchingDni, setSearchingDni] = useState(false);

  const extraParamsKey = JSON.stringify(extraParams || {});

  const fetchRows = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (ano && ano !== 'Todos') p.set('ano', ano);
      if (mes && mes !== 'Todos') p.set('mes', mes);
      if (search.trim()) p.set('search', search.trim());
      if (extraFilterParam && extraFilterVal && extraFilterVal !== 'Todos' && extraFilterVal !== 'Todas') {
        p.set(extraFilterParam, extraFilterVal);
      }
      if (extraParams) {
        Object.entries(extraParams).forEach(([k, v]) => {
          if (v) p.set(k, v);
        });
      }
      const res = await fetch(`/api/bases/${modulo}?${p.toString()}`);
      const data = await res.json();
      if (data.success) {
        setRows(data.rows || []);
        if (data.availableYears?.length) setAvailableYears(data.availableYears);
        if (Array.isArray(data.extraFilterValues)) setDynamicExtraOptions(data.extraFilterValues);
      }
    } catch (err) {
      console.error('Error cargando base:', err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modulo, ano, mes, search, extraFilterParam, extraFilterVal, extraParamsKey]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  const buildInitialForm = () => {
    const base: Record<string, any> = { ...(defaultValues || {}) };
    fields.forEach((f) => {
      if (!(f.key in base)) {
        base[f.key] = f.type === 'select' && f.options?.length ? f.options[0] : '';
      }
    });
    return base;
  };

  const openCreate = () => {
    setEditingId(null);
    setFormData(buildInitialForm());
    setModalOpen(true);
  };

  const openEdit = (row: any) => {
    setEditingId(row.id);
    const data: Record<string, any> = { ...(defaultValues || {}) };
    fields.forEach((f) => {
      const raw = row[f.key];
      data[f.key] = f.type === 'date' ? formatIsoToDisplay(raw) : (raw ?? '');
    });
    setFormData(data);
    setModalOpen(true);
  };

  const handleBuscarIdentidad = async () => {
    const dni = String(formData.identidad || '').trim();
    if (!dni || dni.replace(/\D/g, '').length < 8) {
      showAlert('Ingresa una identidad válida (mínimo 8 dígitos) para consultar.');
      return;
    }
    setSearchingDni(true);
    try {
      const res = await fetch(`/api/ingresos/buscar-identidad?identidad=${encodeURIComponent(dni)}`);
      const json = await res.json();
      if (json.success && json.encontrado && json.data) {
        const p = json.data;
        setFormData((prev) => ({
          ...prev,
          expediente: p.exp || prev.expediente || '',
          nombre_completo: p.nombre_paciente || prev.nombre_completo || '',
          fecha_nacimiento: p.fecha_nacimiento || prev.fecha_nacimiento || '',
          edad: p.edad || prev.edad || '',
          sexo: p.sexo || prev.sexo || '',
          telefono: p.telefono || prev.telefono || '',
          colonia: p.colonia || prev.colonia || '',
        }));
      } else {
        showAlert('No se encontró el paciente en las bases locales ni en SNVS.');
      }
    } catch {
      showAlert('Error al consultar identidad.');
    } finally {
      setSearchingDni(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!String(formData.nombre_completo || '').trim()) {
      showAlert('El nombre completo del paciente es obligatorio.');
      return;
    }

    const payload: Record<string, any> = { ...(defaultValues || {}), ...formData };
    fields.forEach((f) => {
      if (f.type === 'date' && payload[f.key]) {
        payload[f.key] = finalizeDateMask(String(payload[f.key]), { isBirthDate: Boolean(f.isBirthDate) });
      }
    });

    setSaving(true);
    try {
      const res = await fetch(`/api/bases/${modulo}`, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { ...payload, id: editingId } : payload),
      });
      const json = await res.json();
      if (json.success) {
        setModalOpen(false);
        fetchRows();
      } else {
        showAlert(json.message || 'No se pudo guardar el registro.');
      }
    } catch (err: any) {
      showAlert('Error de conexión: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: any) => {
    const ok = await showConfirm(`¿Eliminar el registro de ${row.nombre_completo}?`);
    if (!ok) return;
    try {
      const res = await fetch(`/api/bases/${modulo}?id=${row.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) fetchRows();
      else showAlert(json.message || 'Error al eliminar');
    } catch {
      showAlert('Error de conexión al eliminar');
    }
  };

  const handleExportExcel = () => {
    if (rows.length === 0) return;
    const data = rows.map((r) => {
      const obj: Record<string, any> = {};
      for (const f of fields) {
        const raw = r[f.key];
        obj[f.label] = f.type === 'date' ? (formatIsoToDisplay(raw) || '') : (raw ?? '');
      }
      return obj;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = fields.map((f) => ({ wch: Math.max(14, Math.min(34, f.label.length + 8)) }));
    const wb = XLSX.utils.book_new();
    const sheetName = (modulo || 'Datos').slice(0, 31).toUpperCase();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `${modulo}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const tableFields = fields.filter((f) => f.inTable !== false);
  const mergedExtraOptions = Array.from(
    new Set([...(extraFilterOptions || []), ...dynamicExtraOptions])
  );

  return (
    <div className="h-full flex-1 min-h-0 flex flex-col p-3 space-y-3 text-[var(--text-primary)]">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 shrink-0">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{title}</h1>
          <p className="text-xs text-[var(--text-muted)]">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold border border-blue-500/20">
            {rows.length} registros
          </span>
          <button
            type="button"
            onClick={handleExportExcel}
            className="h-8 px-3 rounded-md border border-emerald-500/40 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Download size={14} /> Exportar Excel
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="h-8 px-3.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus size={14} /> Nuevo Registro
          </button>
        </div>
      </div>

      {headerSlot}

      {/* Filtros */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-lg p-2.5 flex flex-wrap items-end gap-2.5 shrink-0 text-xs">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Año</label>
          <select
            value={ano}
            onChange={(e) => setAno(e.target.value)}
            className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
          >
            <option value="Todos">Todos</option>
            {availableYears.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Mes</label>
          <select
            value={mes}
            onChange={(e) => setMes(e.target.value)}
            className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
          >
            <option value="Todos">Todos</option>
            {MESES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        {extraFilterLabel && extraFilterParam && (
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">{extraFilterLabel}</label>
            <select
              value={extraFilterVal}
              onChange={(e) => setExtraFilterVal(e.target.value)}
              className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] max-w-[200px]"
            >
              <option value="Todos">Todos</option>
              {mergedExtraOptions.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
          <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Buscar paciente / DNI / Exp / Colonia</label>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-2.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Escribe para filtrar..."
              className="w-full h-8 pl-8 pr-3 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={fetchRows}
          className="h-8 px-3 rounded border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw size={13} /> Actualizar
        </button>
      </div>

      {/* Tabla */}
      <div className="flex-1 min-h-0 overflow-auto bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-lg custom-scrollbar">
        <table className="w-full border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-[var(--bg-surface-elevated)] border-b border-[var(--border-color)] text-[10.5px] uppercase text-[var(--text-secondary)]">
            <tr>
              <th className="py-2 px-2.5 text-center w-10">#</th>
              {tableFields.map((f) => (
                <th key={f.key} className="py-2 px-2.5 text-left whitespace-nowrap">
                  {f.label}
                </th>
              ))}
              <th className="py-2 px-2.5 text-center w-24">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {loading ? (
              <tr>
                <td colSpan={tableFields.length + 2} className="py-10 text-center text-[var(--text-muted)]">
                  Cargando registros...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={tableFields.length + 2} className="py-10 text-center text-[var(--text-muted)]">
                  No hay registros para los filtros seleccionados.
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr key={row.id || idx} className="hover:bg-[var(--bg-surface-hover)] transition-colors">
                  <td className="py-1.5 px-2.5 text-center text-[var(--text-muted)] font-mono">{idx + 1}</td>
                  {tableFields.map((f) => (
                    <td key={f.key} className="py-1.5 px-2.5 whitespace-nowrap max-w-[240px] truncate">
                      {f.type === 'date' ? formatIsoToDisplay(row[f.key]) || '-' : (row[f.key] ?? '-')}
                    </td>
                  ))}
                  <td className="py-1.5 px-2.5 text-center">
                    {Number(row.id) < 0 ? (
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                        title="Registro cargado en tiempo real desde registros_globales (AT-1)"
                      >
                        AT-1
                      </span>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          title="Editar"
                          className="p-1.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 cursor-pointer"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          title="Eliminar"
                          className="p-1.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Crear / Editar */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between">
              <h2 className="text-sm font-bold">
                {editingId ? `Editar Registro — ${title}` : `Nuevo Registro — ${title}`}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded hover:bg-[var(--bg-surface-hover)] cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {fields.map((f) => (
                <div key={f.key} className={`flex flex-col gap-1 ${f.colSpan2 ? 'sm:col-span-2' : ''}`}>
                  <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">
                    {f.label} {f.required && <span className="text-rose-500">*</span>}
                  </label>
                  {f.key === 'identidad' ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={formData[f.key] ?? ''}
                        onChange={(e) => setFormData((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        placeholder="0801-1990-00000"
                        className="flex-1 h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
                      />
                      <button
                        type="button"
                        onClick={handleBuscarIdentidad}
                        disabled={searchingDni}
                        title="Consultar en BD / SNVS"
                        className="h-8 px-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <UserSearch size={13} /> {searchingDni ? '...' : 'SNVS'}
                      </button>
                    </div>
                  ) : f.type === 'select' ? (
                    <select
                      value={formData[f.key] ?? ''}
                      onChange={(e) => setFormData((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
                    >
                      {(f.options || []).map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea
                      rows={2}
                      value={formData[f.key] ?? ''}
                      onChange={(e) => setFormData((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      className="p-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
                    />
                  ) : f.type === 'date' ? (
                    <input
                      type="text"
                      value={formData[f.key] ?? ''}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          [f.key]: formatDateMaskLive(e.target.value, String(prev[f.key] || '')),
                        }))
                      }
                      onBlur={() =>
                        setFormData((prev) => ({
                          ...prev,
                          [f.key]: finalizeDateMask(String(prev[f.key] || ''), { isBirthDate: Boolean(f.isBirthDate) }),
                        }))
                      }
                      placeholder="dd/mm/aaaa (ej. 5-3-26)"
                      className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] font-mono"
                    />
                  ) : (
                    <input
                      type={f.type || 'text'}
                      required={f.required}
                      value={formData[f.key] ?? ''}
                      onChange={(e) => setFormData((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
                    />
                  )}
                </div>
              ))}

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-8 px-3.5 rounded border border-[var(--border-color)] text-xs font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 px-4 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Save size={13} /> {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
