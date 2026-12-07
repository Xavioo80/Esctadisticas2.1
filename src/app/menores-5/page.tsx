'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Pencil, Trash2, ClipboardList, X, Save, Download, RefreshCw, UserSearch, Calendar,
} from 'lucide-react';
import { showAlert, showConfirm } from '@/lib/swal';
import { formatDateMaskLive, finalizeDateMask } from '@/app/ingresos/create/utils';

const MESES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

function fmtDate(val: any): string {
  if (!val) return '';
  const s = String(val).slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }
  return String(val);
}

const emptyPatient = {
  numero_expediente: '',
  identidad: '',
  nombre_completo: '',
  fecha_nacimiento: '',
  sexo: 'M',
  edad: '',
  tipo_edad: 'A',
  nombre_madre_tutor: '',
  telefono: '',
  colonia: '',
  cod_cie: '',
  patologia: '',
  diagnostico: '',
  fecha_registro: '',
  observaciones: '',
};

const emptySeg = {
  fecha_consulta: '',
  edad_consulta: '',
  peso: '',
  talla: '',
  cod_cie: '',
  patologia: '',
  diagnostico: '',
  tratamiento: '',
  medico: '',
  observaciones: '',
};

export default function Menores5Page() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [availableYears, setAvailableYears] = useState<string[]>([String(new Date().getFullYear())]);
  const [patologias, setPatologias] = useState<string[]>([]);

  const [ano, setAno] = useState('Todos');
  const [mes, setMes] = useState('Todos');
  const [patologiaFilter, setPatologiaFilter] = useState('Todas');
  const [search, setSearch] = useState('');

  // Modal Paciente (Crear / Editar)
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Record<string, any>>(emptyPatient);
  const [saving, setSaving] = useState(false);
  const [searchingDni, setSearchingDni] = useState(false);

  // Modal Seguimientos
  const [segPatient, setSegPatient] = useState<any | null>(null);
  const [seguimientos, setSeguimientos] = useState<any[]>([]);
  const [loadingSeg, setLoadingSeg] = useState(false);
  const [segForm, setSegForm] = useState<Record<string, any>>(emptySeg);
  const [savingSeg, setSavingSeg] = useState(false);

  const fetchRows = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (ano !== 'Todos') p.set('ano', ano);
      if (mes !== 'Todos') p.set('mes', mes);
      if (patologiaFilter !== 'Todas') p.set('patologia', patologiaFilter);
      if (search.trim()) p.set('search', search.trim());

      const res = await fetch(`/api/bases/menores-5?${p.toString()}`);
      const json = await res.json();
      if (json.success) {
        setRows(json.rows || []);
        if (json.availableYears?.length) setAvailableYears(json.availableYears);
        if (Array.isArray(json.patologias)) setPatologias(json.patologias);
      }
    } catch (err) {
      console.error('Error cargando menores de 5 años:', err);
    } finally {
      setLoading(false);
    }
  }, [ano, mes, patologiaFilter, search]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  const openCreate = () => {
    setIsEditing(false);
    const today = new Date();
    const todayStr = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
    setFormData({ ...emptyPatient, fecha_registro: todayStr });
    setModalOpen(true);
  };

  const openEdit = (row: any) => {
    setIsEditing(true);
    setFormData({
      numero_expediente: row.numero_expediente || '',
      identidad: row.identidad || '',
      nombre_completo: row.nombre_completo || '',
      fecha_nacimiento: fmtDate(row.fecha_nacimiento),
      sexo: row.sexo || 'M',
      edad: row.edad ?? '',
      tipo_edad: row.tipo_edad || 'A',
      nombre_madre_tutor: row.nombre_madre_tutor || '',
      telefono: row.telefono || '',
      colonia: row.colonia || '',
      cod_cie: row.cod_cie || '',
      patologia: row.patologia || '',
      diagnostico: row.diagnostico || '',
      fecha_registro: fmtDate(row.fecha_registro),
      observaciones: row.observaciones || '',
    });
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
          numero_expediente: prev.numero_expediente || p.exp || '',
          nombre_completo: p.nombre_paciente || prev.nombre_completo || '',
          fecha_nacimiento: p.fecha_nacimiento || prev.fecha_nacimiento || '',
          edad: p.edad || prev.edad || '',
          tipo_edad: p.tipo || prev.tipo_edad || 'A',
          sexo: p.sexo || prev.sexo || 'M',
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

  const handleSavePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!String(formData.numero_expediente || '').trim() || !String(formData.nombre_completo || '').trim()) {
      showAlert('El número de expediente y nombre completo son obligatorios.');
      return;
    }
    const payload = {
      ...formData,
      fecha_nacimiento: formData.fecha_nacimiento
        ? finalizeDateMask(String(formData.fecha_nacimiento), { isBirthDate: true })
        : '',
      fecha_registro: formData.fecha_registro
        ? finalizeDateMask(String(formData.fecha_registro), { isBirthDate: false })
        : '',
    };
    setSaving(true);
    try {
      const res = await fetch('/api/bases/menores-5', {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setModalOpen(false);
        fetchRows();
      } else {
        showAlert(json.message || 'No se pudo guardar el paciente.');
      }
    } catch (err: any) {
      showAlert('Error de conexión: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePatient = async (row: any) => {
    const ok = await showConfirm(
      `¿Eliminar al paciente Exp. ${row.numero_expediente} (${row.nombre_completo}) y todos sus seguimientos?`
    );
    if (!ok) return;
    try {
      const res = await fetch(`/api/bases/menores-5?expediente=${encodeURIComponent(row.numero_expediente)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (json.success) fetchRows();
      else showAlert(json.message || 'Error al eliminar');
    } catch {
      showAlert('Error de conexión al eliminar');
    }
  };

  const loadSeguimientos = async (exp: string) => {
    setLoadingSeg(true);
    try {
      const res = await fetch(`/api/bases/menores-5?action=seguimientos&expediente=${encodeURIComponent(exp)}`);
      const json = await res.json();
      if (json.success) setSeguimientos(json.seguimientos || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSeg(false);
    }
  };

  const openSeguimientos = (row: any) => {
    setSegPatient(row);
    const today = new Date();
    const todayStr = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
    setSegForm({ ...emptySeg, fecha_consulta: todayStr });
    loadSeguimientos(row.numero_expediente);
  };

  const handleAddSeguimiento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!segPatient || !String(segForm.patologia || '').trim()) {
      showAlert('Debes ingresar la patología / motivo del seguimiento.');
      return;
    }
    setSavingSeg(true);
    try {
      const res = await fetch('/api/bases/menores-5', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add-seguimiento',
          numero_expediente: segPatient.numero_expediente,
          ...segForm,
          fecha_consulta: finalizeDateMask(String(segForm.fecha_consulta || ''), { isBirthDate: false }),
        }),
      });
      const json = await res.json();
      if (json.success) {
        const today = new Date();
        const todayStr = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
        setSegForm({ ...emptySeg, fecha_consulta: todayStr });
        loadSeguimientos(segPatient.numero_expediente);
        fetchRows();
      } else {
        showAlert(json.message || 'Error guardando seguimiento');
      }
    } catch (err: any) {
      showAlert('Error de conexión: ' + err.message);
    } finally {
      setSavingSeg(false);
    }
  };

  const handleDeleteSeguimiento = async (segId: number) => {
    const ok = await showConfirm('¿Eliminar este registro de seguimiento?');
    if (!ok || !segPatient) return;
    try {
      const res = await fetch(`/api/bases/menores-5?segId=${segId}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        loadSeguimientos(segPatient.numero_expediente);
        fetchRows();
      }
    } catch {}
  };

  const handleExportCsv = () => {
    if (rows.length === 0) return;
    const header = 'Expediente,Identidad,Nombre,F.Nacimiento,Sexo,Edad,Tipo,Madre/Tutor,Telefono,Colonia,Patologia Inicial,Seguimientos,Patologias Seguimiento';
    const lines = rows.map((r) =>
      [
        r.numero_expediente,
        r.identidad || '',
        r.nombre_completo || '',
        fmtDate(r.fecha_nacimiento),
        r.sexo || '',
        r.edad ?? '',
        r.tipo_edad || '',
        r.nombre_madre_tutor || '',
        r.telefono || '',
        r.colonia || '',
        r.patologia || '',
        r.total_seguimientos || 0,
        r.patologias_seguimiento || '',
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `menores_5_anios_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex-1 min-h-0 flex flex-col p-3 space-y-3 text-[var(--text-primary)]">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 shrink-0">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Base de Datos de Menores de 5 Años</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Registro nominal por número de expediente con seguimiento longitudinal de consultas y patologías
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold border border-emerald-500/20">
            {rows.length} pacientes
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-8 px-3 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} /> Exportar CSV
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="h-8 px-3.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus size={14} /> Nuevo Paciente &lt;5 Años
          </button>
        </div>
      </div>

      {/* Filtros por Año, Mes y Patología */}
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

        <div className="flex flex-col gap-1">
          <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Patología</label>
          <select
            value={patologiaFilter}
            onChange={(e) => setPatologiaFilter(e.target.value)}
            className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] max-w-[220px]"
          >
            <option value="Todas">Todas las patologías</option>
            {patologias.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
          <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Buscar por Expediente / Nombre / DNI / Colonia</label>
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

      {/* Tabla Index Principal */}
      <div className="flex-1 min-h-0 overflow-auto bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-lg custom-scrollbar">
        <table className="w-full border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-[var(--bg-surface-elevated)] border-b border-[var(--border-color)] text-[10.5px] uppercase text-[var(--text-secondary)]">
            <tr>
              <th className="py-2 px-2.5 text-left">N° Expediente (ID)</th>
              <th className="py-2 px-2.5 text-left">Nombre Completo</th>
              <th className="py-2 px-2.5 text-center">Edad</th>
              <th className="py-2 px-2.5 text-center">Sexo</th>
              <th className="py-2 px-2.5 text-left">Madre / Tutor</th>
              <th className="py-2 px-2.5 text-left">Colonia</th>
              <th className="py-2 px-2.5 text-left">Patología Inicial</th>
              <th className="py-2 px-2.5 text-center">Seguimientos</th>
              <th className="py-2 px-2.5 text-center w-36">Acciones (CRUD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {loading ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-[var(--text-muted)]">Cargando pacientes...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-[var(--text-muted)]">No hay pacientes registrados con estos filtros.</td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.numero_expediente} className="hover:bg-[var(--bg-surface-hover)] transition-colors">
                  <td className="py-1.5 px-2.5 font-mono font-bold text-blue-600 dark:text-blue-400">
                    {row.numero_expediente}
                  </td>
                  <td className="py-1.5 px-2.5 font-semibold uppercase">{row.nombre_completo}</td>
                  <td className="py-1.5 px-2.5 text-center font-mono">
                    {row.edad ?? '-'} {row.tipo_edad || ''}
                  </td>
                  <td className="py-1.5 px-2.5 text-center font-bold">{row.sexo || '-'}</td>
                  <td className="py-1.5 px-2.5 uppercase truncate max-w-[160px]">{row.nombre_madre_tutor || '-'}</td>
                  <td className="py-1.5 px-2.5 uppercase truncate max-w-[140px]">{row.colonia || '-'}</td>
                  <td className="py-1.5 px-2.5 uppercase truncate max-w-[180px]" title={row.patologias_seguimiento || row.patologia || ''}>
                    {row.patologia || '-'}
                  </td>
                  <td className="py-1.5 px-2.5 text-center">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-bold text-[11px]">
                      {row.total_seguimientos || 0} visitas
                    </span>
                  </td>
                  <td className="py-1.5 px-2.5 text-center">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openSeguimientos(row)}
                        title="Seguimiento / Historial de visitas"
                        className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <ClipboardList size={12} /> Seg.
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        title="Editar paciente"
                        className="p-1.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 cursor-pointer"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePatient(row)}
                        title="Eliminar paciente"
                        className="p-1.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Crear / Editar Paciente */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between">
              <h2 className="text-sm font-bold">
                {isEditing ? `Editar Paciente — Exp. ${formData.numero_expediente}` : 'Nuevo Paciente Menor de 5 Años'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded hover:bg-[var(--bg-surface-hover)] cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSavePatient} className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">
                  N° Expediente (ID Principal) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  disabled={isEditing}
                  value={formData.numero_expediente}
                  onChange={(e) => setFormData((p) => ({ ...p, numero_expediente: e.target.value }))}
                  placeholder="Ej. EXP-2026-001"
                  className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] font-mono disabled:opacity-60"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Identidad</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={formData.identidad}
                    onChange={(e) => setFormData((p) => ({ ...p, identidad: e.target.value }))}
                    placeholder="0801-2023-00000"
                    className="flex-1 h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
                  />
                  <button
                    type="button"
                    onClick={handleBuscarIdentidad}
                    disabled={searchingDni}
                    className="h-8 px-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <UserSearch size={13} /> {searchingDni ? '...' : 'SNVS'}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1 sm:col-span-2">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">
                  Nombre Completo <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.nombre_completo}
                  onChange={(e) => setFormData((p) => ({ ...p, nombre_completo: e.target.value }))}
                  className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] uppercase"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Fecha Nacimiento</label>
                <input
                  type="text"
                  value={formData.fecha_nacimiento}
                  onChange={(e) => setFormData((p) => ({ ...p, fecha_nacimiento: formatDateMaskLive(e.target.value, p.fecha_nacimiento) }))}
                  onBlur={() => setFormData((p) => ({ ...p, fecha_nacimiento: finalizeDateMask(p.fecha_nacimiento, { isBirthDate: true }) }))}
                  placeholder="dd/mm/aaaa (ej. 5-3-24)"
                  className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] font-mono"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Edad</label>
                  <input
                    type="number"
                    value={formData.edad}
                    onChange={(e) => setFormData((p) => ({ ...p, edad: e.target.value }))}
                    className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Tipo</label>
                  <select
                    value={formData.tipo_edad}
                    onChange={(e) => setFormData((p) => ({ ...p, tipo_edad: e.target.value }))}
                    className="h-8 px-1.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
                  >
                    <option value="A">Años</option>
                    <option value="M">Meses</option>
                    <option value="D">Días</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Sexo</label>
                  <select
                    value={formData.sexo}
                    onChange={(e) => setFormData((p) => ({ ...p, sexo: e.target.value }))}
                    className="h-8 px-1.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
                  >
                    <option value="M">M</option>
                    <option value="H">H</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Nombre Madre / Tutor</label>
                <input
                  type="text"
                  value={formData.nombre_madre_tutor}
                  onChange={(e) => setFormData((p) => ({ ...p, nombre_madre_tutor: e.target.value }))}
                  className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] uppercase"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Teléfono</label>
                <input
                  type="text"
                  value={formData.telefono}
                  onChange={(e) => setFormData((p) => ({ ...p, telefono: e.target.value }))}
                  className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Colonia</label>
                <input
                  type="text"
                  value={formData.colonia}
                  onChange={(e) => setFormData((p) => ({ ...p, colonia: e.target.value }))}
                  className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] uppercase"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Fecha Registro</label>
                <input
                  type="text"
                  value={formData.fecha_registro}
                  onChange={(e) => setFormData((p) => ({ ...p, fecha_registro: formatDateMaskLive(e.target.value, p.fecha_registro) }))}
                  onBlur={() => setFormData((p) => ({ ...p, fecha_registro: finalizeDateMask(p.fecha_registro, { isBirthDate: false }) }))}
                  placeholder="dd/mm/aaaa"
                  className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] font-mono"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Código CIE-10</label>
                <input
                  type="text"
                  value={formData.cod_cie}
                  onChange={(e) => setFormData((p) => ({ ...p, cod_cie: e.target.value.toUpperCase() }))}
                  className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] font-mono uppercase"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Patología Principal</label>
                <input
                  type="text"
                  value={formData.patologia}
                  onChange={(e) => setFormData((p) => ({ ...p, patologia: e.target.value }))}
                  placeholder="Ej. IRA, EDA, DESNUTRICIÓN, NEUMONÍA..."
                  className="h-8 px-2.5 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)] uppercase"
                />
              </div>

              <div className="flex flex-col gap-1 sm:col-span-2">
                <label className="text-[10.5px] font-semibold uppercase text-[var(--text-secondary)]">Diagnóstico / Observaciones</label>
                <textarea
                  rows={2}
                  value={formData.diagnostico}
                  onChange={(e) => setFormData((p) => ({ ...p, diagnostico: e.target.value }))}
                  className="p-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--input-text)]"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
                <button type="button" onClick={() => setModalOpen(false)} className="h-8 px-3.5 rounded border border-[var(--border-color)] cursor-pointer">
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 px-4 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Save size={13} /> {saving ? 'Guardando...' : 'Guardar Paciente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Seguimientos del Paciente */}
      {segPatient && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between bg-emerald-500/10">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <ClipboardList size={16} className="text-emerald-600" />
                  Seguimiento — Exp. {segPatient.numero_expediente}: {segPatient.nombre_completo}
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Registra múltiples visitas en el año y diferentes patologías para este expediente
                </p>
              </div>
              <button type="button" onClick={() => setSegPatient(null)} className="p-1 rounded hover:bg-[var(--bg-surface-hover)] cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              {/* Formulario Nuevo Seguimiento */}
              <form onSubmit={handleAddSeguimiento} className="p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface-elevated)] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-3 text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                  + Agregar Nueva Visita / Seguimiento
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Fecha Consulta *</label>
                  <input
                    type="text"
                    required
                    value={segForm.fecha_consulta}
                    onChange={(e) => setSegForm((p) => ({ ...p, fecha_consulta: formatDateMaskLive(e.target.value, p.fecha_consulta) }))}
                    onBlur={() => setSegForm((p) => ({ ...p, fecha_consulta: finalizeDateMask(p.fecha_consulta, { isBirthDate: false }) }))}
                    placeholder="dd/mm/aaaa"
                    className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] font-mono"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Patología *</label>
                  <input
                    type="text"
                    required
                    value={segForm.patologia}
                    onChange={(e) => setSegForm((p) => ({ ...p, patologia: e.target.value }))}
                    placeholder="Ej. NEUMONÍA, DIARREA, CONTROL NIÑO SANO"
                    className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] uppercase"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">CIE-10</label>
                  <input
                    type="text"
                    value={segForm.cod_cie}
                    onChange={(e) => setSegForm((p) => ({ ...p, cod_cie: e.target.value.toUpperCase() }))}
                    className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)] font-mono uppercase"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Edad en Consulta</label>
                  <input
                    type="text"
                    value={segForm.edad_consulta}
                    onChange={(e) => setSegForm((p) => ({ ...p, edad_consulta: e.target.value }))}
                    placeholder="Ej. 2A 4M"
                    className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)]"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Peso / Talla</label>
                  <div className="grid grid-cols-2 gap-1">
                    <input
                      type="text"
                      value={segForm.peso}
                      onChange={(e) => setSegForm((p) => ({ ...p, peso: e.target.value }))}
                      placeholder="Peso (kg)"
                      className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)]"
                    />
                    <input
                      type="text"
                      value={segForm.talla}
                      onChange={(e) => setSegForm((p) => ({ ...p, talla: e.target.value }))}
                      placeholder="Talla (cm)"
                      className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Médico</label>
                  <input
                    type="text"
                    value={segForm.medico}
                    onChange={(e) => setSegForm((p) => ({ ...p, medico: e.target.value }))}
                    className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)]"
                  />
                </div>

                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Diagnóstico / Tratamiento</label>
                  <input
                    type="text"
                    value={segForm.diagnostico}
                    onChange={(e) => setSegForm((p) => ({ ...p, diagnostico: e.target.value }))}
                    placeholder="Detalle clínico y manejo..."
                    className="h-8 px-2 rounded border border-[var(--input-border)] bg-[var(--input-bg)]"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={savingSeg}
                    className="w-full h-8 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Save size={13} /> {savingSeg ? 'Guardando...' : 'Registrar Visita'}
                  </button>
                </div>
              </form>

              {/* Historial de Seguimientos */}
              <div>
                <h3 className="text-xs font-bold uppercase text-[var(--text-secondary)] mb-2 flex items-center gap-1.5">
                  <Calendar size={13} /> Historial de Visitas ({seguimientos.length})
                </h3>
                {loadingSeg ? (
                  <p className="text-center py-6 text-[var(--text-muted)]">Cargando historial...</p>
                ) : seguimientos.length === 0 ? (
                  <p className="text-center py-6 text-[var(--text-muted)] border border-dashed border-[var(--border-color)] rounded-lg">
                    Aún no hay seguimientos registrados para este expediente.
                  </p>
                ) : (
                  <div className="border border-[var(--border-color)] rounded-lg overflow-hidden">
                    <table className="w-full border-collapse text-xs">
                      <thead className="bg-[var(--bg-surface-elevated)] border-b border-[var(--border-color)] text-[10px] uppercase">
                        <tr>
                          <th className="py-1.5 px-2 text-left">Fecha</th>
                          <th className="py-1.5 px-2 text-left">Patología</th>
                          <th className="py-1.5 px-2 text-center">CIE-10</th>
                          <th className="py-1.5 px-2 text-center">Edad / Peso / Talla</th>
                          <th className="py-1.5 px-2 text-left">Diagnóstico / Manejo</th>
                          <th className="py-1.5 px-2 text-left">Médico</th>
                          <th className="py-1.5 px-2 text-center w-12">Elim.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {seguimientos.map((s) => (
                          <tr key={s.id}>
                            <td className="py-1.5 px-2 font-mono">{fmtDate(s.fecha_consulta)}</td>
                            <td className="py-1.5 px-2 font-bold uppercase text-blue-600 dark:text-blue-400">{s.patologia}</td>
                            <td className="py-1.5 px-2 text-center font-mono">{s.cod_cie || '-'}</td>
                            <td className="py-1.5 px-2 text-center">{[s.edad_consulta, s.peso, s.talla].filter(Boolean).join(' / ') || '-'}</td>
                            <td className="py-1.5 px-2">{s.diagnostico || s.tratamiento || '-'}</td>
                            <td className="py-1.5 px-2">{s.medico || '-'}</td>
                            <td className="py-1.5 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteSeguimiento(s.id)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
