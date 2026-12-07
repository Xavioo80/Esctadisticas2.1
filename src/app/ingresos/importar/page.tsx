'use client';
import { showAlert, showConfirm } from '@/lib/swal';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Users,
  FilePenLine,
  CloudUpload,
  Search,
  Filter,
  RotateCcw,
  Clock,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Calendar,
  Check,
  ChevronRight,
  UserCheck,
  Eye,
} from 'lucide-react';

interface Registro {
  id: number;
  fila_excel: number;
  fecha_formato: string;
  fecha_raw: string;
  medico: string;
  prof: string;
  cm?: string;
  identidad: string;
  expediente?: string;
  nombre_paciente: string;
  edad: string;
  sexo: string;
  sexo_edad: string;
  colonia: string;
  colonia_raw: string;
  cod_col: string;
  diagnostico: string;
  dx_codigo: string;
  dx_nombre: string;
  estado: string;
  motivo_estado: string;
  archivo_lote: string;
  cotejo_label: string;
  cotejo_class: string;
}

interface Stats {
  total_registros: number;
  importados: number;
  nuevos: number;
  pendientes: number;
  ya_existentes: number;
  lotes: number;
}

interface TimelineItem {
  fecha: string;
  medico: string;
  colonia: string;
  diagnostico: string;
  fuente: string;
}

export default function RegistrosExcelPage() {
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [stats, setStats] = useState<Stats>({
    total_registros: 0,
    importados: 0,
    nuevos: 0,
    pendientes: 0,
    ya_existentes: 0,
    lotes: 0,
  });
  const [medicos, setMedicos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [estado, setEstado] = useState('');
  const [medico, setMedico] = useState('');
  const [fecha, setFecha] = useState('');

  // Modals state
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [detectedFechas, setDetectedFechas] = useState<{ fecha: string; count: number; selected: boolean }[]>([]);
  const [detectedMedicos, setDetectedMedicos] = useState<{ medico: string; count: number; selected: boolean }[]>([]);
  const [importProgress, setImportProgress] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const [importCompleted, setImportCompleted] = useState(false);

  // Quick edit modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Registro | null>(null);

  // Timeline modal
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelinePaciente, setTimelinePaciente] = useState<any>(null);
  const [timelineList, setTimelineList] = useState<TimelineItem[]>([]);

  // Catalogs
  const [coloniasCatalog, setColoniasCatalog] = useState<{ cod_col: string; colonia: string }[]>([]);
  const [diagnosticosCatalog, setDiagnosticosCatalog] = useState<{ codigo: string; patologia: string }[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (estado) params.append('estado', estado);
      if (medico) params.append('medico', medico);
      if (fecha) params.append('fecha', fecha);

      const res = await fetch(`/api/ingresos/importar?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setRegistros(data.registros || []);
        setStats(data.stats || stats);
        setMedicos(data.medicos || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCatalogs = async () => {
    try {
      const res = await fetch('/api/ingresos/importar/catalogos');
      const data = await res.json();
      if (data.success) {
        setColoniasCatalog(data.colonias || []);
        setDiagnosticosCatalog(data.diagnosticos || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchRecords();
    fetchCatalogs();
  }, []);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRecords();
  };

  const handleResetFilters = () => {
    setSearch('');
    setEstado('');
    setMedico('');
    setFecha('');
    setTimeout(() => {
      fetchRecords();
    }, 50);
  };

  // Open Timeline
  const openTimeline = async (dni: string, exp: string) => {
    setIsTimelineOpen(true);
    setTimelineLoading(true);
    try {
      const res = await fetch(`/api/ingresos/importar/timeline?dni=${encodeURIComponent(dni)}&exp=${encodeURIComponent(exp)}`);
      const data = await res.json();
      if (data.success) {
        setTimelinePaciente(data.paciente);
        setTimelineList(data.atenciones || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setTimelineLoading(false);
    }
  };

  // Open Quick Edit
  const openEdit = (reg: Registro) => {
    setEditRecord({ ...reg });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editRecord) return;
    try {
      const res = await fetch('/api/ingresos/importar', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editRecord),
      });
      const data = await res.json();
      if (data.success) {
        setIsEditModalOpen(false);
        fetchRecords();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete Record
  const handleDeleteRecord = async (id: number) => {
    if (!(await showConfirm('¿Está seguro de eliminar este registro importado?'))) return;
    try {
      const res = await fetch(`/api/ingresos/importar?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        fetchRecords();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Sync to Pacientes BD
  const handleSyncPacientes = async () => {
    try {
      const res = await fetch('/api/ingresos/importar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sincronizar_pacientes' }),
      });
      const data = await res.json();
      showAlert(data.message || 'Pacientes sincronizados');
    } catch (e) {
      console.error(e);
    }
  };

  // Excel Wizard File Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });

        // Normalize rows
        const normalized = data.map((row: any, idx: number) => {
          const rawFecha = row['Fecha'] || row['FECHA'] || row['fecha'] || '';
          let fechaStr = '';
          if (rawFecha instanceof Date) {
            fechaStr = rawFecha.toISOString().split('T')[0];
          } else if (rawFecha) {
            fechaStr = String(rawFecha).trim().slice(0, 10);
          } else {
            fechaStr = new Date().toISOString().split('T')[0];
          }

          const rawMedico = row['Medico'] || row['Médico'] || row['MEDICO'] || row['DOCTOR'] || 'MÉDICO GENERAL';
          const rawDni = String(row['Identidad'] || row['DNI'] || row['IDENTIDAD'] || row['dni'] || '').trim();
          const rawNombre = String(row['Nombre'] || row['Paciente'] || row['NOMBRE'] || row['PACIENTE'] || '').trim();
          const rawEdad = String(row['Edad'] || row['EDAD'] || '').trim();
          const rawSexo = String(row['Sexo'] || row['SEXO'] || 'M').trim().toUpperCase().charAt(0);
          const rawColonia = String(row['Colonia'] || row['COLONIA'] || row['Direccion'] || row['DIRECCION'] || '').trim();
          const rawDx = String(row['Diagnostico'] || row['DIAGNOSTICO'] || row['Patologia'] || row['CIE10'] || '').trim();
          const rawExp = String(row['Expediente'] || row['EXPEDIENTE'] || '').trim();

          // Match diagnosis
          let dxCodigo = '';
          let dxNombre = rawDx;
          const matchDx = diagnosticosCatalog.find(d => 
            d.codigo.toLowerCase() === rawDx.toLowerCase() || rawDx.toLowerCase().includes(d.patologia.toLowerCase())
          );
          if (matchDx) {
            dxCodigo = matchDx.codigo;
            dxNombre = matchDx.patologia;
          }

          // Match colony
          let codCol = '';
          let coloniaNorm = rawColonia;
          const matchCol = coloniasCatalog.find(c => 
            c.colonia.toLowerCase() === rawColonia.toLowerCase() || rawColonia.toLowerCase().includes(c.colonia.toLowerCase())
          );
          if (matchCol) {
            codCol = matchCol.cod_col;
            coloniaNorm = matchCol.colonia;
          }

          return {
            fila: idx + 2,
            fecha: fechaStr,
            medico: String(rawMedico).toUpperCase(),
            cm: row['CM'] || row['cm'] || '',
            prof: row['Profesion'] || row['PROFESION'] || 'MÉDICO GENERAL',
            identidad: rawDni,
            expediente: rawExp,
            nombre: rawNombre,
            edad: rawEdad,
            sexo: rawSexo,
            colonia: coloniaNorm,
            cod_col: codCol,
            dx_codigo: dxCodigo,
            dx_nombre: dxNombre,
            diagnostico: `${dxCodigo ? `[${dxCodigo}] ` : ''}${dxNombre}`,
            estado: !rawDni || !dxCodigo ? 'PENDIENTE_REVISION' : 'NUEVO',
            motivo_estado: !dxCodigo ? 'Requiere asignar CIE-10' : 'Listo para importar',
          };
        });

        setParsedRows(normalized);

        // Group dates
        const dateMap: Record<string, number> = {};
        normalized.forEach(r => {
          if (r.fecha) dateMap[r.fecha] = (dateMap[r.fecha] || 0) + 1;
        });
        const datesArr = Object.entries(dateMap).map(([d, cnt]) => ({ fecha: d, count: cnt, selected: true }));
        setDetectedFechas(datesArr);

        // Group doctors
        const medMap: Record<string, number> = {};
        normalized.forEach(r => {
          if (r.medico) medMap[r.medico] = (medMap[r.medico] || 0) + 1;
        });
        const medArr = Object.entries(medMap).map(([m, cnt]) => ({ medico: m, count: cnt, selected: true }));
        setDetectedMedicos(medArr);

        setWizardStep(2);
      } catch (err) {
        console.error('Error reading excel:', err);
        showAlert('Error al leer el archivo Excel. Asegúrese de que tenga formato tabular válido.');
      }
    };
    reader.readAsBinaryString(file);
  };

  // Execute Final Batch Import
  const handleExecuteImport = async () => {
    setIsImporting(true);
    setImportProgress(20);

    const selectedDates = detectedFechas.filter(f => f.selected).map(f => f.fecha);
    const selectedMeds = detectedMedicos.filter(m => m.selected).map(m => m.medico);

    const filteredToImport = parsedRows.filter(r => 
      selectedDates.includes(r.fecha) && selectedMeds.includes(r.medico)
    );

    setImportProgress(50);

    try {
      const res = await fetch('/api/ingresos/importar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'guardar_lote',
          loteNombre: uploadedFileName,
          registros: filteredToImport,
        }),
      });

      setImportProgress(90);
      const data = await res.json();
      if (data.success) {
        setImportProgress(100);
        setImportCompleted(true);
        setTimeout(() => {
          setIsImporting(false);
          setIsWizardOpen(false);
          setWizardStep(1);
          setImportCompleted(false);
          fetchRecords();
        }, 1200);
      }
    } catch (e) {
      console.error(e);
      setIsImporting(false);
    }
  };

  return (
    <div className="p-3 md:p-6 space-y-4 font-sans text-slate-100 h-full flex-1 min-h-0 overflow-y-auto bg-slate-950 rounded-xl">
      
      {/* ========================================================================= */}
      {/* ENCABEZADO DE PÁGINA (ÍCONO + TÍTULO + BOTONES DE ACCIÓN) */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        
        {/* Título e Ícono Verde Gradiente */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-600/20 shrink-0 border border-emerald-400/30">
            <FileSpreadsheet size={24} className="stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
              Registros de Importación Excel
              <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/30">
                Excel
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Registro universal dinámico con cotejo día-médico, control de duplicidad y carga continua
            </p>
          </div>
        </div>

        {/* Botones de Acción */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleSyncPacientes}
            className="h-9 px-3.5 rounded-lg border border-blue-500/40 text-blue-400 hover:bg-blue-500/10 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
            title="Sincronizar e importar todos los datos a Pacientes BD"
          >
            <Users size={15} /> Sincronizar a Pacientes BD
          </button>

          <Link
            href="/ingresos"
            className="h-9 px-3.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
          >
            <FilePenLine size={15} /> Ir a Ingresos AT-1
          </Link>

          <button
            type="button"
            onClick={() => {
              setWizardStep(1);
              setParsedRows([]);
              setIsWizardOpen(true);
            }}
            className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-600/30 border border-emerald-400/30"
          >
            <CloudUpload size={16} /> Nueva Importación Excel
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TARJETAS DE MÉTRICAS (5 TARJETAS) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        
        {/* TOTAL REGISTROS */}
        <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">TOTAL REGISTROS</span>
            <span className="text-lg font-extrabold text-white">{stats.total_registros.toLocaleString()}</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center">
            <Layers size={18} />
          </div>
        </div>

        {/* IMPORTADOS A BD */}
        <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">IMPORTADOS A BD</span>
            <span className="text-lg font-extrabold text-emerald-400">{stats.importados.toLocaleString()}</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-950/80 border border-emerald-800/60 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 size={18} />
          </div>
        </div>

        {/* NUEVOS EN COLA */}
        <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">NUEVOS EN COLA</span>
            <span className="text-lg font-extrabold text-blue-400">{stats.nuevos.toLocaleString()}</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-950/80 border border-blue-800/60 text-blue-400 flex items-center justify-center">
            <UserCheck size={18} />
          </div>
        </div>

        {/* PENDIENTES REVISIÓN */}
        <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">PENDIENTES REVISIÓN</span>
            <span className="text-lg font-extrabold text-amber-400">{stats.pendientes.toLocaleString()}</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-950/80 border border-amber-800/60 text-amber-400 flex items-center justify-center">
            <AlertTriangle size={18} />
          </div>
        </div>

        {/* YA EXISTENTES */}
        <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl flex items-center justify-between shadow-sm col-span-2 sm:col-span-1">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">YA EXISTENTES</span>
            <span className="text-lg font-extrabold text-purple-400">{stats.ya_existentes.toLocaleString()}</span>
          </div>
          <div className="w-9 h-9 rounded-lg bg-purple-950/80 border border-purple-800/60 text-purple-400 flex items-center justify-center">
            <Clock size={18} />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* FILTROS EN 1 FILA HORIZONTAL */}
      {/* ========================================================================= */}
      <div className="bg-slate-900/90 border border-slate-800 p-2.5 rounded-xl shadow-sm">
        <form onSubmit={handleFilterSubmit} className="flex flex-col md:flex-row items-center gap-2 w-full">
          
          {/* Búsqueda General */}
          <div className="relative flex-1 w-full min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar DNI, Paciente, Colonia..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-8 pl-9 pr-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Filtro Estado */}
          <div className="w-full md:w-44">
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-medium"
            >
              <option value="">-- Todos los Estados --</option>
              <option value="IMPORTADO">🟢 IMPORTADO</option>
              <option value="NUEVO">🔵 NUEVO</option>
              <option value="PENDIENTE_REVISION">🟡 PENDIENTE</option>
              <option value="YA_EXISTE">⚪ YA EXISTE</option>
              <option value="DUPLICADO">🟣 DUPLICADO</option>
            </select>
          </div>

          {/* Filtro Médico */}
          <div className="w-full md:w-52">
            <select
              value={medico}
              onChange={(e) => setMedico(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-medium"
            >
              <option value="">-- Todos los Médicos --</option>
              {medicos.map((m, idx) => (
                <option key={idx} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* Filtro Fecha */}
          <div className="w-full md:w-36">
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-blue-500 font-medium"
            />
          </div>

          {/* Botones Filtrar y Limpiar */}
          <div className="flex items-center gap-1.5 w-full md:w-auto">
            <button
              type="submit"
              className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm flex-1 md:flex-none"
            >
              <Filter size={14} /> Filtrar
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              title="Limpiar Filtros"
              className="h-8 w-8 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 flex items-center justify-center transition-all"
            >
              <RotateCcw size={14} />
            </button>
          </div>

        </form>
      </div>

      {/* ========================================================================= */}
      {/* TABLA PRINCIPAL DE REGISTROS IMPORTADOS */}
      {/* ========================================================================= */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl flex flex-col">
        <div className="overflow-x-auto max-h-[calc(100vh-340px)] custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[10px] tracking-wider sticky top-0 z-10 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3 text-center w-12">#</th>
                <th className="py-2.5 px-3 w-24">Fecha</th>
                <th className="py-2.5 px-3 w-44">Médico</th>
                <th className="py-2.5 px-3 w-36">DNI / Hist. Clínica</th>
                <th className="py-2.5 px-3 w-52">Nombre Paciente</th>
                <th className="py-2.5 px-3 w-44">Colonia Asignada</th>
                <th className="py-2.5 px-3 w-56">Diagnóstico CIE-10</th>
                <th className="py-2.5 px-3 text-center w-28">Estado</th>
                <th className="py-2.5 px-3 text-center w-36">Cotejo Día-Médico</th>
                <th className="py-2.5 px-3 w-36">Lote / Archivo</th>
                <th className="py-2.5 px-3 text-center w-24">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <div className="inline-block animate-spin w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full mb-2"></div>
                    <p className="text-xs">Cargando registros importados...</p>
                  </td>
                </tr>
              ) : registros.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-2 text-slate-500">
                      <FileSpreadsheet size={24} />
                    </div>
                    <p className="font-bold text-white text-sm">No se encontraron registros</p>
                    <p className="text-xs text-slate-500 mb-3">Suba un nuevo archivo Excel o ajuste los filtros de búsqueda.</p>
                    <button
                      onClick={() => {
                        setWizardStep(1);
                        setParsedRows([]);
                        setIsWizardOpen(true);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <CloudUpload size={14} /> Nueva Importación Excel
                    </button>
                  </td>
                </tr>
              ) : (
                registros.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-800/40 transition-colors">
                    {/* # */}
                    <td className="py-2 px-3 text-center font-bold text-slate-500 text-[11px]">
                      {reg.fila_excel || reg.id}
                    </td>

                    {/* Fecha */}
                    <td className="py-2 px-3 font-semibold text-slate-200 whitespace-nowrap">
                      {reg.fecha_formato}
                    </td>

                    {/* Médico */}
                    <td className="py-2 px-3">
                      <span className="font-bold text-slate-100 block truncate max-w-[160px]" title={reg.medico}>
                        {reg.medico}
                      </span>
                      <span className="text-[10px] text-slate-400 block truncate">{reg.prof}</span>
                    </td>

                    {/* DNI */}
                    <td className="py-2 px-3">
                      <button
                        onClick={() => openTimeline(reg.identidad, reg.expediente || '')}
                        className="font-bold text-emerald-400 hover:text-emerald-300 hover:underline block text-[11px]"
                        title="Ver historial clínico por DNI"
                      >
                        {reg.identidad}
                      </button>
                      {reg.expediente && (
                        <span className="text-[10px] text-slate-400 block font-mono">{reg.expediente}</span>
                      )}
                    </td>

                    {/* Nombre Paciente */}
                    <td className="py-2 px-3">
                      <span className="font-semibold text-white block truncate max-w-[190px]" title={reg.nombre_paciente}>
                        {reg.nombre_paciente}
                      </span>
                      <span className="text-[10px] text-slate-400 block">{reg.sexo_edad}</span>
                    </td>

                    {/* Colonia */}
                    <td className="py-2 px-3 text-slate-300 text-[11px] truncate max-w-[160px]" title={reg.colonia}>
                      {reg.colonia}
                    </td>

                    {/* Diagnóstico */}
                    <td className="py-2 px-3 text-slate-200 text-[11px] truncate max-w-[200px]" title={reg.diagnostico}>
                      {reg.diagnostico}
                    </td>

                    {/* Estado */}
                    <td className="py-2 px-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                        reg.estado === 'IMPORTADO'
                          ? 'bg-emerald-950/80 text-emerald-400 border-emerald-500/40'
                          : reg.estado === 'NUEVO'
                          ? 'bg-blue-950/80 text-blue-400 border-blue-500/40'
                          : reg.estado === 'PENDIENTE_REVISION'
                          ? 'bg-amber-950/80 text-amber-400 border-amber-500/40'
                          : 'bg-purple-950/80 text-purple-400 border-purple-500/40'
                      }`}>
                        {reg.estado}
                      </span>
                    </td>

                    {/* Cotejo Día-Médico */}
                    <td className="py-2 px-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        reg.cotejo_class === 'badge-success'
                          ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-700/40'
                          : reg.cotejo_class === 'badge-warning'
                          ? 'bg-amber-900/40 text-amber-300 border border-amber-700/40'
                          : 'bg-blue-900/40 text-blue-300 border border-blue-700/40'
                      }`}>
                        {reg.cotejo_label}
                      </span>
                    </td>

                    {/* Lote */}
                    <td className="py-2 px-3 text-slate-400 text-[10px] truncate max-w-[130px]" title={reg.archivo_lote}>
                      {reg.archivo_lote}
                    </td>

                    {/* Acciones */}
                    <td className="py-2 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => openTimeline(reg.identidad, reg.expediente || '')}
                          title="Ver Historial"
                          className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          onClick={() => openEdit(reg)}
                          title="Editar Registro"
                          className="w-7 h-7 rounded bg-slate-800 hover:bg-amber-600/30 text-amber-400 flex items-center justify-center transition-colors"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => handleDeleteRecord(reg.id)}
                          title="Eliminar"
                          className="w-7 h-7 rounded bg-slate-800 hover:bg-rose-600/30 text-rose-400 flex items-center justify-center transition-colors"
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

        {/* Footer info */}
        <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>Mostrando <strong className="text-white">{registros.length}</strong> de <strong className="text-white">{stats.total_registros}</strong> registros cotejados</span>
          <span className="font-semibold text-slate-400">Desplazamiento horizontal y vertical habilitado</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: WIZARD DE IMPORTACIÓN EXCEL (5 PASOS) */}
      {/* ========================================================================= */}
      {isWizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Header */}
            <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-600 text-white flex items-center justify-between border-b border-emerald-600/40">
              <div className="flex items-center gap-3">
                <FileSpreadsheet size={22} className="text-white" />
                <div>
                  <h3 className="font-extrabold text-sm tracking-tight text-white">IMPORTACIÓN DE EXCEL E HISTÓRICO CLÍNICO</h3>
                  <p className="text-[10px] text-emerald-100">Lectura incremental, normalización de colonias/CIE-10 y deduplicación</p>
                </div>
              </div>

              {/* Steps Indicator */}
              <div className="hidden md:flex items-center gap-1.5 text-[11px] font-bold">
                {[
                  { n: 1, label: '1. Archivo' },
                  { n: 2, label: '2. Fechas' },
                  { n: 3, label: '3. Médicos' },
                  { n: 4, label: '4. Preview' },
                  { n: 5, label: '5. Importar' },
                ].map((s) => (
                  <span
                    key={s.n}
                    className={`px-2.5 py-0.5 rounded-full ${
                      wizardStep === s.n
                        ? 'bg-white text-emerald-800 shadow-sm'
                        : wizardStep > s.n
                        ? 'bg-emerald-800/80 text-emerald-200'
                        : 'bg-emerald-900/40 text-emerald-300/60'
                    }`}
                  >
                    {s.label}
                  </span>
                ))}
              </div>

              <button
                onClick={() => setIsWizardOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-white/20 flex items-center justify-center text-white"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto flex-1">
              
              {/* PASO 1: Subida de Archivo */}
              {wizardStep === 1 && (
                <div className="text-center py-8">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="p-8 border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-2xl bg-slate-950/60 cursor-pointer transition-all hover:bg-slate-950"
                  >
                    <CloudUpload size={48} className="text-emerald-400 mx-auto mb-3" />
                    <h4 className="text-base font-bold text-white mb-1">Arrastra tu archivo Excel aquí o haz clic para seleccionarlo</h4>
                    <p className="text-xs text-slate-400 mb-4">Soporta formatos .xlsx, .xls y .csv con cabeceras de consulta</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2"
                    >
                      <FileSpreadsheet size={15} /> Explorar Archivo
                    </button>
                  </div>
                </div>
              )}

              {/* PASO 2: Selección de Fechas */}
              {wizardStep === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Fechas Detectadas en el Archivo ({detectedFechas.length})</h4>
                    <button
                      onClick={() => setDetectedFechas(detectedFechas.map(f => ({ ...f, selected: true })))}
                      className="text-xs text-emerald-400 hover:underline font-bold"
                    >
                      Seleccionar Todas
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto p-1">
                    {detectedFechas.map((f, i) => (
                      <div
                        key={i}
                        onClick={() => {
                          const updated = [...detectedFechas];
                          updated[i].selected = !updated[i].selected;
                          setDetectedFechas(updated);
                        }}
                        className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between text-xs transition-all ${
                          f.selected
                            ? 'bg-emerald-950/60 border-emerald-500 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400 opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Calendar size={14} className={f.selected ? 'text-emerald-400' : 'text-slate-500'} />
                          <span className="font-semibold">{f.fecha}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-bold">
                          {f.count} filas
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                    <button
                      onClick={() => setWizardStep(1)}
                      className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800"
                    >
                      Atrás
                    </button>
                    <button
                      onClick={() => setWizardStep(3)}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      Siguiente: Médicos <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* PASO 3: Selección de Médicos */}
              {wizardStep === 3 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Médicos Detectados ({detectedMedicos.length})</h4>
                    <button
                      onClick={() => setDetectedMedicos(detectedMedicos.map(m => ({ ...m, selected: true })))}
                      className="text-xs text-emerald-400 hover:underline font-bold"
                    >
                      Seleccionar Todos
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto p-1">
                    {detectedMedicos.map((m, i) => (
                      <div
                        key={i}
                        onClick={() => {
                          const updated = [...detectedMedicos];
                          updated[i].selected = !updated[i].selected;
                          setDetectedMedicos(updated);
                        }}
                        className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between text-xs transition-all ${
                          m.selected
                            ? 'bg-emerald-950/60 border-emerald-500 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400 opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Users size={14} className={m.selected ? 'text-emerald-400' : 'text-slate-500'} />
                          <span className="font-bold truncate max-w-[200px]">{m.medico}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-bold">
                          {m.count} atenciones
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                    <button
                      onClick={() => setWizardStep(2)}
                      className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800"
                    >
                      Atrás
                    </button>
                    <button
                      onClick={() => setWizardStep(4)}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      Siguiente: Previsualización <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* PASO 4: Preview y Verificación */}
              {wizardStep === 4 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-bold">Filas a procesar: <strong className="text-emerald-400">{parsedRows.length}</strong></span>
                    <span className="text-slate-400">Verifique antes de confirmar el guardado en base de datos</span>
                  </div>
                  <div className="border border-slate-800 rounded-xl overflow-hidden max-h-64 overflow-y-auto custom-scrollbar">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[10px] sticky top-0">
                        <tr>
                          <th className="p-2">#</th>
                          <th className="p-2">Fecha</th>
                          <th className="p-2">Médico</th>
                          <th className="p-2">DNI</th>
                          <th className="p-2">Paciente</th>
                          <th className="p-2">Diagnóstico</th>
                          <th className="p-2 text-center">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {parsedRows.slice(0, 50).map((r, idx) => (
                          <tr key={idx} className="hover:bg-slate-800/40">
                            <td className="p-2 text-slate-500 font-mono text-[10px]">{r.fila}</td>
                            <td className="p-2 whitespace-nowrap">{r.fecha}</td>
                            <td className="p-2 truncate max-w-[120px]">{r.medico}</td>
                            <td className="p-2 text-emerald-400 font-mono">{r.identidad || 'SIN DNI'}</td>
                            <td className="p-2 truncate max-w-[140px] font-medium">{r.nombre}</td>
                            <td className="p-2 truncate max-w-[150px]">{r.diagnostico}</td>
                            <td className="p-2 text-center">
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-950 text-blue-400 border border-blue-800">
                                {r.estado}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                    <button
                      onClick={() => setWizardStep(3)}
                      className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800"
                    >
                      Atrás
                    </button>
                    <button
                      onClick={() => {
                        setWizardStep(5);
                        handleExecuteImport();
                      }}
                      className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/30"
                    >
                      Confirmar e Importar a BD <Check size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* PASO 5: Progreso de Importación */}
              {wizardStep === 5 && (
                <div className="text-center py-12 space-y-4">
                  {importCompleted ? (
                    <div className="space-y-2">
                      <div className="w-16 h-16 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-500 flex items-center justify-center mx-auto">
                        <Check size={32} />
                      </div>
                      <h4 className="text-base font-bold text-white">¡Importación Completada con Éxito!</h4>
                      <p className="text-xs text-slate-400">Los registros fueron integrados a la base de datos oficial.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-w-md mx-auto">
                      <div className="inline-block animate-spin w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full mb-2"></div>
                      <h4 className="text-sm font-bold text-white">Procesando y consolidando atenciones...</h4>
                      <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800">
                        <div
                          className="bg-emerald-500 h-full transition-all duration-300"
                          style={{ width: `${importProgress}%` }}
                        ></div>
                      </div>
                      <p className="text-[11px] text-slate-400">{importProgress}% completado</p>
                    </div>
                  )}
                </div>
              )}

            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: SEGUIMIENTO CLÍNICO E HISTORIAL (TIMELINE) */}
      {/* ========================================================================= */}
      {isTimelineOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            
            <div className="px-5 py-3.5 bg-gradient-to-r from-sky-700 to-blue-700 text-white flex items-center justify-between border-b border-sky-600/40">
              <div className="flex items-center gap-2.5">
                <Clock size={20} />
                <div>
                  <h3 className="font-extrabold text-sm text-white">Seguimiento Clínico e Historial del Paciente</h3>
                  <p className="text-[10px] text-sky-100">Línea de tiempo cronológica de atenciones por Identidad</p>
                </div>
              </div>
              <button onClick={() => setIsTimelineOpen(false)} className="w-7 h-7 rounded hover:bg-white/20 flex items-center justify-center text-white">
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {timelineLoading ? (
                <div className="text-center py-8 text-slate-400">
                  <div className="inline-block animate-spin w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full mb-2"></div>
                  <p className="text-xs">Buscando historial clínico en bases de datos...</p>
                </div>
              ) : (
                <>
                  {/* Ficha Paciente */}
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">NOMBRE DEL PACIENTE</span>
                      <h4 className="text-sm font-extrabold text-white">{timelinePaciente?.nombre_completo || 'PACIENTE'}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] font-bold font-mono">
                          DNI: {timelinePaciente?.identidad || 'SIN DNI'}
                        </span>
                        {timelinePaciente?.expediente && (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-bold font-mono">
                            Exp: {timelinePaciente.expediente}
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">PROCEDENCIA</span>
                      <span className="text-xs font-semibold text-slate-200">{timelinePaciente?.colonia || 'No especificada'}</span>
                    </div>
                  </div>

                  {/* Cronología */}
                  <div className="space-y-3 pt-2">
                    <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock size={14} className="text-sky-400" /> Cronología de Atenciones
                    </h5>
                    <div className="space-y-2 border-l-2 border-slate-800 pl-4 ml-2">
                      {timelineList.map((item, idx) => (
                        <div key={idx} className="relative pb-3">
                          <div className="absolute -left-[22px] top-1 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-900"></div>
                          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white">{item.fecha}</span>
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">{item.fuente}</span>
                            </div>
                            <p className="text-slate-300 font-medium">Médico: {item.medico}</p>
                            <p className="text-emerald-400 font-bold">{item.diagnostico}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="p-3 bg-slate-950 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setIsTimelineOpen(false)}
                className="px-4 py-1.5 rounded-lg border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800"
              >
                Cerrar
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: EDICIÓN RÁPIDA DE REGISTRO */}
      {/* ========================================================================= */}
      {isEditModalOpen && editRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col">
            
            <div className="px-5 py-3.5 bg-gradient-to-r from-amber-600 to-amber-700 text-white flex items-center justify-between border-b border-amber-500/40">
              <div className="flex items-center gap-2.5">
                <Pencil size={18} />
                <h3 className="font-extrabold text-sm text-white">Editar / Reasignar Registro</h3>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="w-7 h-7 rounded hover:bg-white/20 flex items-center justify-center text-white">
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-400 block mb-1">Nombre Paciente:</label>
                  <input
                    type="text"
                    value={editRecord.nombre_paciente}
                    onChange={(e) => setEditRecord({ ...editRecord, nombre_paciente: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white font-medium focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-400 block mb-1">DNI / Identidad:</label>
                  <input
                    type="text"
                    value={editRecord.identidad}
                    onChange={(e) => setEditRecord({ ...editRecord, identidad: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white font-medium focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-400 block mb-1">Fecha Atención:</label>
                  <input
                    type="date"
                    value={editRecord.fecha_raw}
                    onChange={(e) => setEditRecord({ ...editRecord, fecha_raw: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white font-medium focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-400 block mb-1">Médico:</label>
                  <input
                    type="text"
                    value={editRecord.medico}
                    onChange={(e) => setEditRecord({ ...editRecord, medico: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white font-medium focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-400 block mb-1">Edad / Sexo:</label>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      placeholder="Edad"
                      value={editRecord.edad}
                      onChange={(e) => setEditRecord({ ...editRecord, edad: e.target.value })}
                      className="w-16 h-8 px-2 rounded-lg bg-slate-950 border border-slate-800 text-white text-center font-medium focus:outline-none"
                    />
                    <select
                      value={editRecord.sexo}
                      onChange={(e) => setEditRecord({ ...editRecord, sexo: e.target.value })}
                      className="flex-1 h-8 px-2 rounded-lg bg-slate-950 border border-slate-800 text-white font-medium focus:outline-none"
                    >
                      <option value="M">M</option>
                      <option value="F">F</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Colonia */}
              <div className="pt-2 border-t border-slate-800">
                <label className="font-bold text-slate-400 block mb-1">Colonia Asignada:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Código"
                    value={editRecord.cod_col}
                    onChange={(e) => setEditRecord({ ...editRecord, cod_col: e.target.value })}
                    className="w-24 h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono text-center"
                  />
                  <select
                    value={editRecord.cod_col}
                    onChange={(e) => {
                      const selected = coloniasCatalog.find(c => c.cod_col === e.target.value);
                      if (selected) {
                        setEditRecord({
                          ...editRecord,
                          cod_col: selected.cod_col,
                          colonia: `[${selected.cod_col}] ${selected.colonia}`,
                          colonia_raw: selected.colonia,
                        });
                      }
                    }}
                    className="flex-1 h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white font-medium focus:outline-none"
                  >
                    <option value="">-- Seleccionar Colonia Oficial --</option>
                    {coloniasCatalog.map((c, i) => (
                      <option key={i} value={c.cod_col}>[{c.cod_col}] {c.colonia}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Diagnóstico */}
              <div className="pt-2 border-t border-slate-800">
                <label className="font-bold text-slate-400 block mb-1">Diagnóstico CIE-10:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Código"
                    value={editRecord.dx_codigo}
                    onChange={(e) => setEditRecord({ ...editRecord, dx_codigo: e.target.value })}
                    className="w-20 h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono text-center font-bold text-emerald-400"
                  />
                  <select
                    value={editRecord.dx_codigo}
                    onChange={(e) => {
                      const selected = diagnosticosCatalog.find(d => d.codigo === e.target.value);
                      if (selected) {
                        setEditRecord({
                          ...editRecord,
                          dx_codigo: selected.codigo,
                          dx_nombre: selected.patologia,
                          diagnostico: `[${selected.codigo}] ${selected.patologia}`,
                        });
                      }
                    }}
                    className="flex-1 h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white font-medium focus:outline-none"
                  >
                    <option value="">-- Seleccionar CIE-10 --</option>
                    {diagnosticosCatalog.map((d, i) => (
                      <option key={i} value={d.codigo}>[{d.codigo}] {d.patologia}</option>
                    ))}
                  </select>
                </div>
              </div>

            </div>

            <div className="p-3 bg-slate-950 border-t border-slate-800 flex justify-between">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-1.5 rounded-lg border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-sm"
              >
                Guardar Cambios
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
