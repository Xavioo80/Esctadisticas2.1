'use client';
import { showAlert } from '@/lib/swal';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { readSavedFilters, saveFilters } from '@/hooks/usePersistedFilters';
import {
  Clock,
  UserCheck,
  UserPlus,
  Award,
  FileSpreadsheet,
  RotateCw,
  Maximize2,
  Printer,
  FileText,
  X,
  Save,
  GraduationCap,
  AlertCircle,
  Download,
  Search,
} from 'lucide-react';
import { showSuccess, showError, showWarning } from '@/lib/sweetalert';

interface DoctorObsRow {
  id: number;
  medico: string;
  nombreLimpio: string;
  especialidad: string;
  jornada: string;
  posicion: number;
  observacionesEstatica: string;
  observacionesDinamica: string;
  hsc?: any;
}

export default function ObservacionesHoraMedicoPage() {
  const [tab, setTab] = useState<'generales' | 'sociales'>('generales');
  const [anos, setAnos] = useState<number[]>([2027, 2026, 2025, 2024]);
  const [ano, setAno] = useState<number>(2026);
  const [meses, setMeses] = useState<string[]>([]);
  const [mes, setMes] = useState<string>('ENERO');
  const [jornada, setJornada] = useState<string>('MATUTINA');

  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    const saved = readSavedFilters<{ tab?: 'generales' | 'sociales'; ano?: number; mes?: string; jornada?: string }>('cis_filters_hora_medico_obs');
    const p = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const urlTab = p?.get('tab');
    const urlAno = p?.get('ano');
    const urlMes = p?.get('mes');
    const urlJornada = p?.get('jornada');

    if (urlTab === 'sociales' || urlJornada === 'SERVICIO SOCIAL') {
      setTab('sociales');
      setJornada('SERVICIO SOCIAL');
    } else if (urlJornada) {
      setJornada(urlJornada.toUpperCase());
    } else {
      if (saved?.tab) setTab(saved.tab);
      if (saved?.jornada) setJornada(saved.jornada);
    }

    if (urlAno) setAno(parseInt(urlAno, 10));
    else if (saved?.ano) setAno(saved.ano);

    if (urlMes) setMes(urlMes.toUpperCase());
    else if (saved?.mes) setMes(saved.mes);

    setFiltersReady(true);
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_hora_medico_obs', { tab, ano, mes, jornada });
  }, [filtersReady, tab, ano, mes, jornada]);

  const [doctors, setDoctors] = useState<DoctorObsRow[]>([]);
  const [todosLosMedicos, setTodosLosMedicos] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [directorId, setDirectorId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  // Input states for observations
  const [obsValues, setObsValues] = useState<Record<number, string>>({});
  const [savingMap, setSavingMap] = useState<Record<number, boolean>>({});

  // Modals state
  const [showAddMedicoModal, setShowAddMedicoModal] = useState(false);
  const [selectedNewMedicoId, setSelectedNewMedicoId] = useState('');
  const [filterAddJornada, setFilterAddJornada] = useState('TODAS');
  const [searchAddMedico, setSearchAddMedico] = useState('');
  const [addingMedico, setAddingMedico] = useState(false);

  const [showDirectorModal, setShowDirectorModal] = useState(false);
  const [selectedDirId, setSelectedDirId] = useState('');
  const [searchDirector, setSearchDirector] = useState('');
  const [savingDirector, setSavingDirector] = useState(false);

  const [showExcelModal, setShowExcelModal] = useState(false);
  const [excelMesInicio, setExcelMesInicio] = useState(mes);
  const [excelAnoInicio, setExcelAnoInicio] = useState(ano);
  const [excelMesFin, setExcelMesFin] = useState(mes);
  const [excelAnoFin, setExcelAnoFin] = useState(ano);
  const [excelJornadas, setExcelJornadas] = useState<string[]>(['MATUTINA', 'VESPERTINA', 'FIN DE SEMANA']);
  const [excelMedicos, setExcelMedicos] = useState<number[]>([]);

  const loadData = useCallback(
    async (
      selectedAno?: number,
      selectedMes?: string,
      selectedJornada?: string,
      selectedTab?: 'generales' | 'sociales'
    ) => {
      setLoading(true);
      try {
        const curAno = selectedAno ?? ano;
        const curMes = selectedMes ?? mes;
        const curTab = selectedTab ?? tab;
        const curJornada = curTab === 'sociales' ? 'SERVICIO SOCIAL' : (selectedJornada ?? jornada);

        const params = new URLSearchParams({
          ano: String(curAno),
          mes: curMes,
          jornada: curJornada,
          tab: curTab,
        });

        const res = await fetch(`/api/informes/hora-medico?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            if (data.anos?.length) setAnos(data.anos);
            if (data.meses?.length) setMeses(data.meses);
            setDirectorId(data.directorId);
            setSettings(data.settings || {});
            setTodosLosMedicos(data.todosLosMedicos || []);

            const docList: DoctorObsRow[] = data.data || [];
            setDoctors(docList);

            // Populate observation inputs
            const initialValues: Record<number, string> = {};
            docList.forEach(d => {
              const est = (d.observacionesEstatica || '').trim();
              const din = (d.observacionesDinamica || '').trim();
              if (est && din) {
                initialValues[d.id] = `${est} | ${din}`;
              } else if (est) {
                initialValues[d.id] = est;
              } else {
                initialValues[d.id] = din;
              }
            });
            setObsValues(initialValues);
          }
        }
      } catch (err) {
        console.error('Error loading observaciones:', err);
      } finally {
        setLoading(false);
      }
    },
    [ano, mes, jornada, tab]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auto-save observation
  const handleSaveObservation = async (medicoId: number, fullText: string, staticPrefix: string) => {
    let dinamica = fullText.trim();
    if (staticPrefix && dinamica.startsWith(staticPrefix)) {
      dinamica = dinamica.slice(staticPrefix.length).replace(/^[\s|]+/, '').trim();
    }

    setSavingMap(prev => ({ ...prev, [medicoId]: true }));
    try {
      const res = await fetch('/api/informes/hora-medico/observaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medico_id: medicoId,
          ano,
          mes,
          observaciones: dinamica,
        }),
      });

      if (!res.ok) {
        console.error('Failed to save observation');
      }
    } catch (err) {
      console.error('Error saving observation:', err);
    } finally {
      setSavingMap(prev => ({ ...prev, [medicoId]: false }));
    }
  };

  // Switch Tab
  const handleSwitchTab = (newTab: 'generales' | 'sociales') => {
    setTab(newTab);
    if (newTab === 'sociales') {
      setJornada('SERVICIO SOCIAL');
    } else if (jornada === 'SERVICIO SOCIAL') {
      setJornada('MATUTINA');
    }
  };

  // Fullscreen toggle
  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        showAlert(`Error activando pantalla completa: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  // Add Medico
  const handleAddMedico = async () => {
    if (!selectedNewMedicoId) {
      showWarning('Atención', 'Seleccione un médico');
      return;
    }
    setAddingMedico(true);
    try {
      const res = await fetch('/api/informes/hora-medico/add-medico', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medico_id: selectedNewMedicoId,
          ano,
          mes,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setShowAddMedicoModal(false);
        setSelectedNewMedicoId('');
        showSuccess('Médico Incluido', data.message || 'Médico incluido con éxito');
        loadData();
      } else {
        showError('Error', data.error || 'No se pudo incluir el médico');
      }
    } catch (e: any) {
      showError('Error', e.message);
    } finally {
      setAddingMedico(false);
    }
  };

  // Save Director
  const handleSaveDirector = async () => {
    if (!selectedDirId) {
      showWarning('Atención', 'Seleccione un médico director');
      return;
    }
    setSavingDirector(true);
    try {
      const res = await fetch('/api/informes/hora-medico/director-mensual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ano,
          mes,
          medico_id: selectedDirId,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setShowDirectorModal(false);
        showSuccess('Director Guardado', 'El Director del Mes ha sido actualizado y fijado en la casilla #1');
        loadData();
      } else {
        showError('Error', data.error || 'No se pudo guardar el director');
      }
    } catch (e: any) {
      showError('Error', e.message);
    } finally {
      setSavingDirector(false);
    }
  };

  // Export Excel
  const handleGenerateExcel = () => {
    const params = new URLSearchParams();
    params.set('ano_inicio', String(excelAnoInicio));
    params.set('mes_inicio', excelMesInicio);
    params.set('ano_fin', String(excelAnoFin));
    params.set('mes_fin', excelMesFin);
    excelJornadas.forEach(j => params.append('jornadas', j));
    excelMedicos.forEach(m => params.append('medicos', String(m)));

    window.open(`/api/informes/hora-medico/export-excel?${params.toString()}`, '_blank');
    setShowExcelModal(false);
  };

  // Print view
  const handlePrint = () => {
    const curJornada = tab === 'sociales' ? 'SERVICIO SOCIAL' : jornada;
    window.open(
      `/informes/hora-medico/observaciones/imprimir?ano=${ano}&mes=${mes}&jornada=${curJornada}`,
      '_blank'
    );
  };

  const minRows = Math.max(25, doctors.length);
  const emptyRowsCount = minRows - doctors.length;

  return (
    <div className="flex flex-col h-full flex-1 min-h-0 overflow-y-auto print:min-h-0 print:h-auto print:max-h-none print:overflow-visible print:bg-white bg-[#f8fafc] dark:bg-[#0b132b] text-slate-800 dark:text-slate-100 font-sans">
      {/* Top Header */}
      <div className="flex items-center justify-between py-2 px-3 sm:px-4 bg-white dark:bg-[#111c44] border-b border-gray-200 dark:border-gray-800 shadow-sm no-print">
        <div>
          <h2 className="font-bold text-base text-slate-900 dark:text-white leading-tight">
            Informe de Observaciones y Rendimiento Médico
          </h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
            FORMATO OFICIAL DE OBSERVACIONES DE RENDIMIENTO MÉDICO
          </p>
        </div>
        <div>
          <span className="inline-flex items-center gap-1.5 py-1 px-3 text-xs font-bold rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>{doctors.length} Médicos en Orden Histórico</span>
          </span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="p-3 no-print">
        <div className="flex items-center justify-between gap-2 p-1.5 rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 shadow-sm overflow-x-auto no-scrollbar">
          {/* Left Buttons */}
          <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
            {/* Tabs */}
            <div className="flex items-center bg-gray-200/70 dark:bg-gray-800/90 p-0.5 rounded-lg border border-gray-300/80 dark:border-gray-700/80 shrink-0">
              <button
                type="button"
                onClick={() => handleSwitchTab('generales')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all flex items-center gap-1 border ${
                  tab === 'generales'
                    ? 'bg-blue-600 text-white shadow-xs border-transparent'
                    : 'bg-slate-600/90 dark:bg-slate-700/90 text-white border-slate-500/50 hover:bg-slate-700'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Generales y Especialistas</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab('sociales')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all flex items-center gap-1 border ${
                  tab === 'sociales'
                    ? 'bg-blue-600 text-white shadow-xs border-transparent'
                    : 'bg-slate-600/90 dark:bg-slate-700/90 text-white border-slate-500/50 hover:bg-slate-700'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Servicio Social</span>
              </button>
            </div>

            {/* Back to Hora Médico button */}
            <Link
              href={`/informes/hora-medico?ano=${ano}&mes=${mes}&jornada=${jornada}`}
              className="font-bold flex items-center px-2.5 py-1 text-xs rounded-lg bg-purple-600 hover:bg-purple-700 text-white shadow-xs uppercase shrink-0 gap-1 transition-all"
              title="Regresar a Hora Médico"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Hora Medico</span>
            </Link>

            {/* Incluir Médico (28x28 icon button) */}
            <button
              type="button"
              onClick={() => setShowAddMedicoModal(true)}
              className="w-7 h-7 rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all border-0 flex items-center justify-center shrink-0"
              title="Incluir Médico"
            >
              <UserPlus className="w-3.5 h-3.5" />
            </button>

            {/* Director del Mes (28x28 icon button) */}
            <button
              type="button"
              onClick={() => {
                if (directorId) setSelectedDirId(String(directorId));
                setShowDirectorModal(true);
              }}
              className="w-7 h-7 rounded-lg bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition-all border-0 flex items-center justify-center shrink-0"
              title={`Asignar Director del Mes (${mes} ${ano})`}
            >
              <Award className="w-3.5 h-3.5" />
            </button>

            {/* Exportar Excel (28x28 icon button) */}
            <button
              type="button"
              onClick={() => setShowExcelModal(true)}
              className="w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all border-0 flex items-center justify-center shrink-0"
              title="Exportar Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
            </button>

            {/* Actualizar (28x28 icon button) */}
            <button
              type="button"
              onClick={() => loadData()}
              className="w-7 h-7 rounded-lg bg-white hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-700 transition-all shadow-xs flex items-center justify-center shrink-0"
              title="Actualizar"
            >
              <RotateCw className={`w-3.5 h-3.5 text-gray-500 dark:text-gray-400 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {/* Pantalla Completa & Imprimir */}
            <button
              type="button"
              onClick={toggleFullScreen}
              className="w-7 h-7 rounded-lg bg-white hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-700 transition-all shadow-xs flex items-center justify-center shrink-0"
              title="Pantalla Completa"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="w-7 h-7 rounded-lg bg-white hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-700 transition-all shadow-xs flex items-center justify-center shrink-0"
              title="Imprimir Reporte"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Right Selectors */}
          <div className="flex items-center gap-2 flex-nowrap shrink-0 ml-auto">
            {tab !== 'sociales' ? (
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  JORNADA:
                </span>
                <select
                  value={jornada}
                  onChange={e => {
                    setJornada(e.target.value);
                    loadData(ano, mes, e.target.value, tab);
                  }}
                  className="h-7 text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white px-2 font-semibold"
                >
                  <option value="MATUTINA">MATUTINA</option>
                  <option value="VESPERTINA">VESPERTINA</option>
                  <option value="FIN DE SEMANA">FIN DE SEMANA</option>
                  <option value="TOTAL JORNADAS">TODAS LAS JORNADAS</option>
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  JORNADA:
                </span>
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase">
                  SERVICIO SOCIAL
                </span>
              </div>
            )}

            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400 whitespace-nowrap">
                MES:
              </span>
              <select
                value={mes}
                onChange={e => {
                  setMes(e.target.value);
                  loadData(ano, e.target.value, jornada, tab);
                }}
                className="h-7 text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white px-2 font-semibold"
              >
                {meses.map(m => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400 whitespace-nowrap">
                AÑO:
              </span>
              <select
                value={ano}
                onChange={e => {
                  const val = parseInt(e.target.value, 10);
                  setAno(val);
                  loadData(val, mes, jornada, tab);
                }}
                className="h-7 text-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white px-2 font-semibold"
              >
                {anos.map(a => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="flex-1 px-3 pb-4 overflow-auto print:p-0 print:m-0 print:overflow-visible print:h-auto print:max-h-none print:w-full">
        <div className="table-responsive-container table-container-wrapper rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm p-4 overflow-x-auto print:p-0 print:border-none print:shadow-none print:overflow-visible print:max-h-none print:h-auto print:w-full">
          {/* Header Preview for Official Report */}
          <div className="report-header mb-4 text-center">
            <h4 className="font-extrabold text-sm md:text-base tracking-wide text-slate-900 dark:text-white uppercase m-0">
              SECRETARIA DE SALUD
            </h4>
            <h5 className="font-bold text-xs md:text-sm tracking-wide text-slate-800 dark:text-slate-200 uppercase m-0">
              REGIÓN SANITARIA METROPOLITANA DEL DISTRITO CENTRAL
            </h5>
            <h6 className="font-semibold text-[11px] md:text-xs tracking-wider text-slate-600 dark:text-slate-400 uppercase m-0">
              UNIDAD DE PLANEAMIENTO / ÁREA DE GESTIÓN DE LA INFORMACIÓN
            </h6>
            <div className="inline-block border-b-2 border-slate-900 dark:border-white pb-0.5 px-4 mt-1">
              <h5 className="font-black text-xs md:text-sm tracking-widest text-slate-900 dark:text-white uppercase m-0">
                RENDIMIENTO MEDICO
              </h5>
            </div>

            {/* Meta Row */}
            <div className="flex flex-wrap items-center justify-between text-xs font-bold uppercase text-slate-800 dark:text-slate-200 border-b border-gray-300 dark:border-gray-700 pb-2 mt-3 gap-2">
              <div>
                <span>ESTABLECIMIENTO DE SALUD: </span>
                <span className="border-b border-black dark:border-white px-2 font-extrabold text-blue-700 dark:text-blue-400">
                  {settings['nombre_establecimiento'] || 'CENTRO INTEGRAL DE SALUD SAN MIGUEL'}
                </span>
              </div>
              <div>
                <span>JORNADA: </span>
                <span className="border-b border-black dark:border-white px-2 font-extrabold text-blue-700 dark:text-blue-400">
                  {tab === 'sociales' ? 'SERVICIO SOCIAL' : jornada}
                </span>
              </div>
              <div>
                <span>MES: </span>
                <span className="border-b border-black dark:border-white px-2 font-extrabold text-blue-700 dark:text-blue-400">
                  {mes}
                </span>
              </div>
              <div>
                <span>AÑO: </span>
                <span className="border-b border-black dark:border-white px-2 font-extrabold text-blue-700 dark:text-blue-400">
                  {ano}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-gray-500 uppercase">FIRMA Y SELLO _______________________</span>
              </div>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center gap-3">
              <RotateCw className="w-8 h-8 text-blue-500 animate-spin" />
              <p className="text-sm font-semibold text-slate-500">Cargando reporte de observaciones...</p>
            </div>
          ) : (
            <div className="table-responsive w-full">
              <table id="mainTable" className="table table-bordered text-left mb-0 w-full border-collapse border border-slate-300 dark:border-slate-700 table-crosshair table-custom-font">
                <thead>
                  <tr className="bg-slate-800 text-white font-bold uppercase text-center">
                    <th className="border border-slate-700 p-2 text-center" style={{ width: '45px' }}>
                      N°
                    </th>
                    <th className="border border-slate-700 p-2 text-left" style={{ width: '340px' }}>
                      NOMBRE COMPLETO DEL MEDICO
                    </th>
                    <th className="border border-slate-700 p-2 text-left">
                      OBSERVACIONES
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((row, idx) => {
                    const val = obsValues[row.id] ?? '';
                    const isSaving = savingMap[row.id] || false;

                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-blue-50/50 dark:hover:bg-slate-800/60 transition-all border-b border-slate-200 dark:border-slate-800"
                      >
                        <td className="border border-slate-300 dark:border-slate-700 p-2 text-center font-normal text-slate-700 dark:text-slate-300">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-2 text-left font-normal uppercase text-slate-900 dark:text-white">
                          <div>{row.medico}</div>
                          {row.especialidad && row.especialidad !== 'MEDICO GENERAL' && (
                            <div className="font-normal text-slate-400 dark:text-slate-500 uppercase">{row.especialidad}</div>
                          )}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1.5 text-left relative">
                          <input
                            type="text"
                            value={val}
                            placeholder="Escriba observaciones para este médico..."
                            onChange={e => {
                              const newText = e.target.value;
                              setObsValues(prev => ({ ...prev, [row.id]: newText }));
                            }}
                            onBlur={e => {
                              handleSaveObservation(row.id, e.target.value, row.observacionesEstatica);
                            }}
                            className="w-full bg-transparent border-0 focus:ring-1 focus:ring-blue-400 font-normal text-slate-900 dark:text-slate-100 placeholder-slate-400 px-1 py-1 rounded"
                          />
                          {isSaving && (
                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-blue-500 font-bold">
                              Guardando...
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Empty rows up to 25 */}
                  {Array.from({ length: Math.max(0, emptyRowsCount) }).map((_, i) => {
                    const rowNumber = doctors.length + i + 1;
                    return (
                      <tr key={`empty-${i}`} className="border-b border-slate-200 dark:border-slate-800">
                        <td className="border border-slate-300 dark:border-slate-700 p-2 text-center font-bold text-slate-400 dark:text-slate-600">
                          {rowNumber}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-2 text-left">&nbsp;</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-2 text-left">&nbsp;</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footnotes */}
          <div className="mt-4 pt-2 text-[10px] leading-relaxed font-bold text-slate-800 dark:text-slate-300 border-t border-slate-300 dark:border-slate-700 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
            <div>*** ESTE INFORME DEBE COINCIDIR CON EL TOTAL DE ATENCIONES DEL AT2R.</div>
            <div>*** COLOCAR EL PERSONAL QUE ESTE DE VACACIONES O INCAPACITADO (DE LO CONTRARIO SE REPORTARA COMO FALTANTE).</div>
            <div>*** EL ORDEN DE LOS MEDICOS DEBE SER IGUAL AL DE LOS MESES ANTERIORES.</div>
            <div>*** COLOCAR FECHA DE INICIO Y DE FINAL DE CADA MEDICO EN SERVICIO SOCIAL.</div>
            <div>*** EN LA PRIMERA CASILLA COLOCAR SIEMPRE EL NOMBRE COMPLETO DEL DIRECTOR DEL ESTABLECIMIENTO DE SALUD.</div>
            <div>*** LLENAR UNA HOJA POR JORNADA (MATUTINA, VESPERTINA, FIN DE SEMANA Y SERVICIO SOCIAL).</div>
          </div>
        </div>
      </div>

      {/* Add Medico Modal (AMPLIADO Y CON BUSCADOR EN TIEMPO REAL) */}
      {showAddMedicoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#111c34] border border-slate-300 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl xl:max-w-6xl max-h-[92vh] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-[#152342] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="font-extrabold text-slate-900 dark:text-white text-base m-0 leading-tight">
                    Incluir Médico al Cuadro de Observaciones
                  </h5>
                  <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                    Incluir médico sin atenciones en este mes ({mes} {ano}) para asentar observaciones
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddMedicoModal(false);
                  setSearchAddMedico('');
                }}
                className="w-8 h-8 rounded-lg bg-slate-200/60 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center text-xl leading-none transition-colors"
              >
                &times;
              </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="p-4 bg-slate-50/50 dark:bg-[#0c1427] border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {/* Search input */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchAddMedico}
                    onChange={e => setSearchAddMedico(e.target.value)}
                    placeholder="Buscar médico por nombre, especialidad o código..."
                    className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111c34] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 uppercase"
                  />
                  {searchAddMedico && (
                    <button
                      onClick={() => setSearchAddMedico('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Counter Pill */}
                <div className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60 text-xs font-bold whitespace-nowrap self-center">
                  {todosLosMedicos.filter(m => {
                    const matchJ = filterAddJornada === 'TODAS' || (m.jornada || '').toUpperCase() === filterAddJornada;
                    const q = searchAddMedico.trim().toLowerCase();
                    const matchQ = !q || (m.nombre || '').toLowerCase().includes(q) || (m.especialidad || '').toLowerCase().includes(q) || String(m.id || '').includes(q);
                    return matchJ && matchQ;
                  }).length} médicos disponibles
                </div>
              </div>

              {/* Jornada Filter Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mr-1">
                  Jornada:
                </span>
                {['TODAS', 'MATUTINA', 'VESPERTINA', 'FIN DE SEMANA', 'SERVICIO SOCIAL'].map(jor => (
                  <button
                    key={jor}
                    type="button"
                    onClick={() => setFilterAddJornada(jor)}
                    className={`px-3 py-1 text-xs rounded-lg font-bold transition-all border ${
                      filterAddJornada === jor
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white dark:bg-[#152342] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {jor === 'TODAS' ? 'TODAS LAS JORNADAS' : jor}
                  </button>
                ))}
              </div>
            </div>

            {/* Doctors Table / List (Spacious & Scrollable) */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              {(() => {
                const filtered = todosLosMedicos.filter(m => {
                  const matchJ = filterAddJornada === 'TODAS' || (m.jornada || '').toUpperCase() === filterAddJornada;
                  const q = searchAddMedico.trim().toLowerCase();
                  const matchQ = !q || (m.nombre || '').toLowerCase().includes(q) || (m.especialidad || '').toLowerCase().includes(q) || String(m.id || '').includes(q);
                  return matchJ && matchQ;
                });

                if (filtered.length === 0) {
                  return (
                    <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
                      No se encontraron médicos coincidentes.
                    </div>
                  );
                }

                return (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-100 dark:bg-[#152342] border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold uppercase text-slate-700 dark:text-slate-300 sticky top-0 z-10">
                        <tr>
                          <th className="py-2.5 px-3 w-16 text-center">N°</th>
                          <th className="py-2.5 px-3">Médico</th>
                          <th className="py-2.5 px-3">Especialidad</th>
                          <th className="py-2.5 px-3">Jornada</th>
                          <th className="py-2.5 px-3">Modalidad / Nómina</th>
                          <th className="py-2.5 px-3 text-center w-28">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {filtered.map(m => {
                          const isSelected = String(selectedNewMedicoId) === String(m.id);
                          return (
                            <tr
                              key={m.id}
                              onClick={() => setSelectedNewMedicoId(String(m.id))}
                              className={`cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-blue-500/20 dark:bg-blue-900/30 font-semibold'
                                  : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                              }`}
                            >
                              <td className="py-2.5 px-3 text-center text-slate-500 font-mono text-[11px]">
                                {m.id}
                              </td>
                              <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white uppercase">
                                <div className="flex items-center gap-2">
                                  {isSelected && (
                                    <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0 animate-pulse" />
                                  )}
                                  <span>{m.nombre}</span>
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 uppercase">
                                {m.especialidad || 'MÉDICO GENERAL'}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                                  {m.jornada || 'MATUTINA'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 text-[11px] uppercase">
                                {m.modalidad || m.nomina || '—'}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <button
                                  type="button"
                                  onClick={e => {
                                    e.stopPropagation();
                                    setSelectedNewMedicoId(String(m.id));
                                  }}
                                  className={`px-3 py-1 rounded-lg text-xs font-bold uppercase transition-all ${
                                    isSelected
                                      ? 'bg-blue-600 text-white shadow-xs'
                                      : 'bg-slate-200 hover:bg-blue-600 dark:bg-slate-800 dark:hover:bg-blue-600 text-slate-800 hover:text-white dark:text-slate-200'
                                  }`}
                                >
                                  {isSelected ? 'Seleccionado' : 'Elegir'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-[#152342] border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="text-xs">
                {selectedNewMedicoId ? (
                  <span className="text-blue-700 dark:text-blue-300 font-bold">
                    ✓ Médico seleccionado: Dr(a).{' '}
                    {todosLosMedicos.find(m => String(m.id) === String(selectedNewMedicoId))?.nombre}
                  </span>
                ) : (
                  <span className="text-slate-500 italic">
                    Haga clic en una fila para seleccionar al médico
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddMedicoModal(false);
                    setSearchAddMedico('');
                  }}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111c34] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 uppercase transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAddMedico}
                  disabled={addingMedico || !selectedNewMedicoId}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white uppercase flex items-center gap-2 shadow-sm transition-all"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{addingMedico ? 'Agregando...' : 'Agregar al Cuadro'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Director Modal (AMPLIADO Y CON BUSCADOR) */}
      {showDirectorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#111c34] border border-slate-300 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-[#152342] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="font-extrabold text-slate-900 dark:text-white text-base m-0 leading-tight">
                    Director del Mes ({mes} {ano})
                  </h5>
                  <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                    El médico seleccionado encabezará la casilla #1 del cuadro de Observaciones
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowDirectorModal(false);
                  setSearchDirector('');
                }}
                className="w-8 h-8 rounded-lg bg-slate-200/60 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center text-xl leading-none transition-colors"
              >
                &times;
              </button>
            </div>

            {/* Search Input Bar */}
            <div className="p-4 bg-slate-50/50 dark:bg-[#0c1427] border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchDirector}
                  onChange={e => setSearchDirector(e.target.value)}
                  placeholder="Buscar médico por nombre o especialidad..."
                  className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111c34] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40 uppercase"
                />
                {searchDirector && (
                  <button
                    onClick={() => setSearchDirector('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Doctors List */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              {(() => {
                const q = searchDirector.trim().toLowerCase();
                const filtered = todosLosMedicos.filter(
                  m => !q || (m.nombre || '').toLowerCase().includes(q) || (m.especialidad || '').toLowerCase().includes(q)
                );

                if (filtered.length === 0) {
                  return (
                    <div className="p-12 text-center text-sm text-slate-500">
                      No se encontraron médicos coincidentes.
                    </div>
                  );
                }

                return (
                  <div className="space-y-1.5">
                    {filtered.map(m => {
                      const isSelected = String(selectedDirId) === String(m.id);
                      return (
                        <div
                          key={m.id}
                          onClick={() => setSelectedDirId(String(m.id))}
                          className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                            isSelected
                              ? 'bg-amber-500/15 border-amber-500 shadow-sm'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                              isSelected
                                ? 'bg-amber-500 text-white'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                            }`}>
                              <Award className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold text-xs uppercase text-slate-900 dark:text-white">
                                {m.nombre}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {m.especialidad || 'MÉDICO GENERAL'} • {m.jornada || 'MATUTINA'}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setSelectedDirId(String(m.id));
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-bold uppercase transition-all ${
                              isSelected
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'bg-slate-200 hover:bg-amber-600 dark:bg-slate-800 dark:hover:bg-amber-600 text-slate-800 hover:text-white dark:text-slate-200'
                            }`}
                          >
                            {isSelected ? 'Director Seleccionado' : 'Asignar'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-[#152342] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="text-xs">
                {selectedDirId ? (
                  <span className="text-amber-700 dark:text-amber-300 font-bold">
                    ✓ Director elegido: Dr(a).{' '}
                    {todosLosMedicos.find(m => String(m.id) === String(selectedDirId))?.nombre}
                  </span>
                ) : (
                  <span className="text-slate-500 italic">Seleccione el médico que ejercerá como director</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDirectorModal(false);
                    setSearchDirector('');
                  }}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111c34] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 uppercase transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveDirector}
                  disabled={savingDirector || !selectedDirId}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white uppercase flex items-center gap-2 shadow-sm transition-all"
                >
                  <Award className="w-4 h-4" />
                  <span>{savingDirector ? 'Guardando...' : 'Confirmar Director'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Excel Modal (AMPLIADO Y MÁS ESPACIOSO) */}
      {showExcelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#111c34] border border-slate-300 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden text-slate-800 dark:text-slate-100">
            <div className="px-6 py-4 bg-slate-50 dark:bg-[#152342] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h5 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2.5 m-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <span>Exportar Observaciones a Excel</span>
              </h5>
              <button
                type="button"
                onClick={() => setShowExcelModal(false)}
                className="w-8 h-8 rounded-lg bg-slate-200/60 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center text-xl leading-none transition-colors"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-5 bg-white dark:bg-[#111c34]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1.5 uppercase text-[11px] tracking-wider">
                    Desde:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={excelMesInicio}
                      onChange={e => setExcelMesInicio(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0c1427] text-slate-900 dark:text-white text-xs font-semibold"
                    >
                      {meses.map(m => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <select
                      value={excelAnoInicio}
                      onChange={e => setExcelAnoInicio(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0c1427] text-slate-900 dark:text-white text-xs font-semibold"
                    >
                      {anos.map(a => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1.5 uppercase text-[11px] tracking-wider">
                    Hasta:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={excelMesFin}
                      onChange={e => setExcelMesFin(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0c1427] text-slate-900 dark:text-white text-xs font-semibold"
                    >
                      {meses.map(m => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <select
                      value={excelAnoFin}
                      onChange={e => setExcelAnoFin(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0c1427] text-slate-900 dark:text-white text-xs font-semibold"
                    >
                      {anos.map(a => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-2 uppercase text-[11px] tracking-wider">
                  Jornadas a Incluir:
                </label>
                <div className="flex gap-4 flex-wrap">
                  {['MATUTINA', 'VESPERTINA', 'FIN DE SEMANA'].map(j => (
                    <label key={j} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={excelJornadas.includes(j)}
                        onChange={e => {
                          if (e.target.checked) {
                            setExcelJornadas(prev => [...prev, j]);
                          } else {
                            setExcelJornadas(prev => prev.filter(item => item !== j));
                          }
                        }}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                      />
                      <span>{j}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 dark:bg-[#152342] border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExcelModal(false)}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111c34] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 uppercase transition-all"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleGenerateExcel}
                className="px-5 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white uppercase flex items-center gap-2 shadow-sm transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Generar Archivo Excel</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
