'use client';
import { showAlert } from '@/lib/swal';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  Calculator,
  Download,
  Search,
} from 'lucide-react';
import { showSuccess, showError, showWarning } from '@/lib/sweetalert';

interface HSCData {
  dias_contratados: number;
  hsc_comp: number;
  hsc_esfam: number;
  hsc_prom: number;
  hsc_cong: number;
  hsc_campo: number;
  hsc_asam: number;
  hsc_citas: number;
  hsc_ord: number;
  hsc_profil: number;
  hsc_pers: number;
  totalOfic: number;
  totalVac: number;
  totalPers: number;
  observaciones: string;
}

interface DoctorRow {
  id: number;
  medico: string;
  nombreLimpio: string;
  jornada: string;
  especialidad: string;
  nomina: string;
  modalidad: string;
  consultas_por_hora: number;
  observacionesEstatica: string;
  observacionesDinamica: string;
  isONG: boolean;
  isSS: boolean;
  isAcuerdo: boolean;
  isContrato: boolean;
  isGeneral: boolean;
  isEspecialista: boolean;
  horasPorDia: number;
  diasContratados: number;
  diasCumplidos: number;
  horasContratadasMes: number;
  horasCumplidas: number;
  prog: number;
  repr: number;
  atenciones: number;
  rendimiento: number;
  pacientesPorHour: number;
  posicion: number;
  hsc: HSCData;
}

export default function HoraMedicoPage() {
  const [tab, setTab] = useState<'generales' | 'sociales'>('generales');
  const [anos, setAnos] = useState<number[]>([2027, 2026, 2025, 2024]);
  const [ano, setAno] = useState<number>(2026);
  const [meses, setMeses] = useState<string[]>([]);
  const [mes, setMes] = useState<string>('ENERO');
  const [jornada, setJornada] = useState<string>('MATUTINA');

  const [filtersReady, setFiltersReady] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const saved = readSavedFilters<{ tab?: 'generales' | 'sociales'; ano?: number; mes?: string; jornada?: string; searchTerm?: string }>('cis_filters_hora_medico');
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

    if (typeof saved?.searchTerm === 'string') setSearchTerm(saved.searchTerm);
    setFiltersReady(true);
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    saveFilters('cis_filters_hora_medico', { tab, ano, mes, jornada, searchTerm });
  }, [filtersReady, tab, ano, mes, jornada, searchTerm]);

  const [totalDias, setTotalDias] = useState(31);
  const [diasLaborables, setDiasLaborables] = useState(22);
  const [diasFinSemana, setDiasFinSemana] = useState(9);
  const [data, setData] = useState<DoctorRow[]>([]);
  const [dataByJornada, setDataByJornada] = useState<Record<string, DoctorRow[]>>({});
  const [todosLosMedicos, setTodosLosMedicos] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [directorId, setDirectorId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  // HSC Calculator Modal State
  const [showHSCModal, setShowHSCModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorRow | null>(null);
  const [formHSC, setFormHSC] = useState<any>({});
  const [savingHSC, setSavingHSC] = useState(false);

  // Add Medico Modal State
  const [showAddMedicoModal, setShowAddMedicoModal] = useState(false);
  const [selectedNewMedicoId, setSelectedNewMedicoId] = useState('');
  const [filterAddJornada, setFilterAddJornada] = useState('TODAS');
  const [searchAddMedico, setSearchAddMedico] = useState('');
  const [addingMedico, setAddingMedico] = useState(false);

  // Director Mensual Modal State
  const [showDirectorModal, setShowDirectorModal] = useState(false);
  const [selectedDirId, setSelectedDirId] = useState('');
  const [searchDirector, setSearchDirector] = useState('');
  const [savingDirector, setSavingDirector] = useState(false);

  // Export Excel Modal State
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [excelMesInicio, setExcelMesInicio] = useState(mes);
  const [excelAnoInicio, setExcelAnoInicio] = useState(ano);
  const [excelMesFin, setExcelMesFin] = useState(mes);
  const [excelAnoFin, setExcelAnoFin] = useState(ano);
  const [excelJornadas, setExcelJornadas] = useState<string[]>(['MATUTINA', 'VESPERTINA', 'FIN DE SEMANA']);
  const [excelMedicos, setExcelMedicos] = useState<number[]>([]);

  const loadReport = useCallback(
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
          const json = await res.json();
          if (json.success) {
            if (json.anos?.length) setAnos(json.anos);
            if (json.meses?.length) setMeses(json.meses);
            if (json.ano && Number(json.ano) !== curAno) setAno(Number(json.ano));
            if (json.mes && String(json.mes).toUpperCase() !== curMes.toUpperCase()) setMes(String(json.mes).toUpperCase());
            setTotalDias(json.totalDias || 31);
            setDiasLaborables(json.diasLaborables || 22);
            setDiasFinSemana(json.diasFinSemana || 9);
            setDirectorId(json.directorId);
            setSettings(json.settings || {});
            setTodosLosMedicos(json.todosLosMedicos || []);
            setData(json.data || []);
            setDataByJornada(json.dataByJornada || {});
          }
        }
      } catch (err) {
        console.error('Error fetching Hora Médico:', err);
      } finally {
        setLoading(false);
      }
    },
    [ano, mes, jornada, tab]
  );

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleSwitchTab = (newTab: 'generales' | 'sociales') => {
    setTab(newTab);
    if (newTab === 'sociales') {
      setJornada('SERVICIO SOCIAL');
    } else if (jornada === 'SERVICIO SOCIAL') {
      setJornada('MATUTINA');
    }
  };

  const openHSCModal = (doctor: DoctorRow) => {
    setSelectedDoctor(doctor);
    setFormHSC({
      dias_contratados: doctor.hsc.dias_contratados,
      compensatorio: doctor.hsc.hsc_comp,
      esfam: doctor.hsc.hsc_esfam,
      promocion: doctor.hsc.hsc_prom,
      congresos_medicos: doctor.hsc.hsc_cong,
      trabajo_campo: doctor.hsc.hsc_campo,
      convocatoria_general: doctor.hsc.hsc_asam,
      incapacidad: doctor.hsc.hsc_citas,
      cita_ihss: 0,
      vacaciones_ordinarias: doctor.hsc.hsc_ord,
      descanso_profilactico: doctor.hsc.hsc_profil,
      permiso_personal: doctor.hsc.hsc_pers,
      observaciones: doctor.hsc.observaciones || '',
    });
    setShowHSCModal(true);
  };

  const handleSaveHSC = async () => {
    if (!selectedDoctor) return;
    setSavingHSC(true);
    try {
      const res = await fetch('/api/informes/hora-medico', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medico_id: selectedDoctor.id,
          ano,
          mes,
          ...formHSC,
        }),
      });
      if (res.ok) {
        setShowHSCModal(false);
        showSuccess('Guardado', 'Cálculos de HSC actualizados correctamente');
        loadReport();
      } else {
        showError('Error', 'No se pudieron guardar los cálculos de HSC');
      }
    } catch (e: any) {
      showError('Error de Conexión', e.message);
    } finally {
      setSavingHSC(false);
    }
  };

  const handleAddMedico = async () => {
    if (!selectedNewMedicoId) {
      showWarning('Atención', 'Seleccione un médico de la lista');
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
      const dataRes = await res.json();
      if (res.ok && dataRes.success) {
        setShowAddMedicoModal(false);
        setSelectedNewMedicoId('');
        showSuccess('Médico Incluido', dataRes.message || 'Médico incluido con éxito');
        loadReport();
      } else {
        showError('Error', dataRes.error || 'No se pudo incluir al médico');
      }
    } catch (e: any) {
      showError('Error', e.message);
    } finally {
      setAddingMedico(false);
    }
  };

  const handleSaveDirector = async () => {
    if (!selectedDirId) {
      showWarning('Atención', 'Seleccione un médico para Director del Mes');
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
      const dataRes = await res.json();
      if (res.ok && dataRes.success) {
        setShowDirectorModal(false);
        showSuccess('Director Asignado', 'Director del mes configurado exitosamente');
        loadReport();
      } else {
        showError('Error', dataRes.error || 'No se pudo asignar el Director');
      }
    } catch (e: any) {
      showError('Error', e.message);
    } finally {
      setSavingDirector(false);
    }
  };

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

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        showAlert(`Error: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const handlePrint = () => {
    const curJornada = tab === 'sociales' ? 'SERVICIO SOCIAL' : jornada;
    window.open(
      `/informes/hora-medico/imprimir?ano=${ano}&mes=${mes}&jornada=${curJornada}&tab=${tab}`,
      '_blank'
    );
  };

  // Recalculate stats inside modal
  const modalLiveStats = useMemo(() => {
    if (!selectedDoctor) return { diasCump: 0, hrsCump: 0, rend: 0, totOfic: 0, totVac: 0, totPers: 0, totalHsc: 0, hrsCont: 0 };
    const hpd = selectedDoctor.horasPorDia || (selectedDoctor.isSS ? 8 : 6);
    const pxh = selectedDoctor.pacientesPorHour || 6;
    const dcont = parseFloat(formHSC.dias_contratados) || selectedDoctor.diasContratados;
    const hrsCont = hpd * dcont;

    const totOfic =
      (parseFloat(formHSC.compensatorio) || 0) +
      (parseFloat(formHSC.esfam) || 0) +
      (parseFloat(formHSC.promocion) || 0) +
      (parseFloat(formHSC.congresos_medicos) || 0) +
      (parseFloat(formHSC.trabajo_campo) || 0) +
      (parseFloat(formHSC.convocatoria_general) || 0) +
      (parseFloat(formHSC.incapacidad) || 0) +
      (parseFloat(formHSC.cita_ihss) || 0);

    const totVac =
      (parseFloat(formHSC.vacaciones_ordinarias) || 0) +
      (parseFloat(formHSC.descanso_profilactico) || 0);

    const totPers = parseFloat(formHSC.permiso_personal) || 0;
    const totalHsc = totOfic + totVac + totPers;

    const horasDescontadas = totOfic + totVac;
    const hrsCump = hrsCont - horasDescontadas;
    const diasCump = hpd > 0 ? hrsCump / hpd : 0;

    const prog = Math.round(dcont * (hpd * pxh));
    const repr = prog - Math.round(horasDescontadas * pxh);
    let rend = 0;
    if (repr <= 0) {
      rend = (hrsCont > 0 && horasDescontadas >= hrsCont) ? 100 : 0;
    } else {
      rend = (selectedDoctor.atenciones / repr) * 100;
    }

    return {
      diasCump: Math.round(diasCump),
      hrsCump: Math.round(hrsCump),
      hrsCont: Math.round(hrsCont),
      rend: Math.round(rend),
      totOfic: Math.round(totOfic),
      totVac: Math.round(totVac),
      totPers: Math.round(totPers),
      totalHsc: Math.round(totalHsc),
    };
  }, [selectedDoctor, formHSC]);

  // Compute table totals
  const calcRowTotals = (rows: DoctorRow[]) => {
    const t = {
      acuerdo: 0,
      contrato: 0,
      m_general: 0,
      m_especialista: 0,
      hrs_tadas: 0,
      dia_cont: 0,
      dia_cump: 0,
      hr_cont: 0,
      hr_cump: 0,
      prog: 0,
      repr: 0,
      atend: 0,
      hsc_comp: 0,
      hsc_esfam: 0,
      hsc_prom: 0,
      hsc_cong: 0,
      hsc_campo: 0,
      hsc_asam: 0,
      hsc_citas: 0,
      hsc_ord: 0,
      hsc_profil: 0,
      hsc_pers: 0,
    };

    rows.forEach(r => {
      if (r.isAcuerdo) t.acuerdo++;
      if (r.isContrato) t.contrato++;
      if (r.isGeneral) t.m_general++;
      if (r.isEspecialista) t.m_especialista++;

      t.hrs_tadas += r.horasPorDia || 0;
      t.dia_cont += r.diasContratados || 0;
      t.dia_cump += r.diasCumplidos || 0;
      t.hr_cont += r.horasContratadasMes || 0;
      t.hr_cump += r.horasCumplidas || 0;
      t.prog += r.prog || 0;
      t.repr += r.repr || 0;
      t.atend += r.atenciones || 0;

      const h = r.hsc || {};
      t.hsc_comp += Math.round(h.hsc_comp || 0);
      t.hsc_esfam += Math.round(h.hsc_esfam || 0);
      t.hsc_prom += Math.round(h.hsc_prom || 0);
      t.hsc_cong += Math.round(h.hsc_cong || 0);
      t.hsc_campo += Math.round(h.hsc_campo || 0);
      t.hsc_asam += Math.round(h.hsc_asam || 0);
      t.hsc_citas += Math.round(h.hsc_citas || 0);
      t.hsc_ord += Math.round(h.hsc_ord || 0);
      t.hsc_profil += Math.round(h.hsc_profil || 0);
      t.hsc_pers += Math.round(h.hsc_pers || 0);
    });

    return t;
  };

  const isTotalJornadas = jornada === 'TOTAL JORNADAS' || jornada === 'TODAS LAS JORNADAS';

  return (
    <div className="flex flex-col h-full min-h-0 print:h-auto print:max-h-none print:overflow-visible print:bg-white bg-[#f8fafc] dark:bg-[#0b132b] text-slate-800 dark:text-slate-100 overflow-hidden font-sans">
      <style jsx global>{`
        .vertical-text-header {
          writing-mode: vertical-rl;
          transform: rotate(180deg);
          text-align: center;
          vertical-align: middle !important;
          padding: 3px 2px !important;
          font-size: 8px !important;
          line-height: 1.25 !important;
          white-space: nowrap;
        }
      `}</style>

      {/* Top Header Bar */}
      <div className="flex-none px-4 py-2 bg-white dark:bg-[#111c44] border-b border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Informe Hora Médico
              </h1>
              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 uppercase tracking-wider">
                Producción y Rendimiento
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Evaluación Mensual de Rendimiento Médico y Horas Sin Consulta • {settings['nombre_establecimiento'] || 'Hospital Santa Catalina'}
            </p>
          </div>
        </div>

        {/* Action & Filter Toolbar */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Tabs: Generales vs Sociales */}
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
              <UserCheck className="w-3 h-3" />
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
              <GraduationCap className="w-3 h-3" />
              <span>Servicio Social</span>
            </button>
          </div>

          {/* Button Observaciones (FULL VIEW) */}
          <Link
            href={`/informes/hora-medico/observaciones?ano=${ano}&mes=${mes}&jornada=${jornada}&tab=${tab}`}
            className="font-bold flex items-center px-2.5 py-1 text-xs rounded-lg bg-purple-600 hover:bg-purple-700 text-white shadow-xs uppercase shrink-0 gap-1 transition-all"
            title="Ir a Vista Completa de Observaciones"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Observaciones</span>
          </Link>

          {/* Incluir Médico (28x28 icon) */}
          <button
            type="button"
            onClick={() => setShowAddMedicoModal(true)}
            className="w-7 h-7 rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all border-0 flex items-center justify-center shrink-0"
            title="Incluir Médico"
          >
            <UserPlus className="w-3.5 h-3.5" />
          </button>

          {/* Director del Mes (28x28 icon) */}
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

          {/* Exportar Excel (28x28 icon) */}
          <button
            type="button"
            onClick={() => setShowExcelModal(true)}
            className="w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all border-0 flex items-center justify-center shrink-0"
            title="Exportar Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
          </button>

          {/* Actualizar (28x28 icon) */}
          <button
            type="button"
            onClick={() => loadReport()}
            className="w-7 h-7 rounded-lg bg-white hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-700 transition-all shadow-xs flex items-center justify-center shrink-0"
            title="Actualizar"
          >
            <RotateCw className={`w-3.5 h-3.5 text-gray-500 dark:text-gray-400 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* Pantalla Completa & Imprimir (28x28 icons) */}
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

          {/* Selectors on the right */}
          <div className="flex items-center gap-1.5 ml-1">
            {tab !== 'sociales' ? (
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold uppercase text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  JORNADA:
                </span>
                <select
                  value={jornada}
                  onChange={e => {
                    setJornada(e.target.value);
                    loadReport(ano, mes, e.target.value, tab);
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
                  loadReport(ano, e.target.value, jornada, tab);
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
                  loadReport(val, mes, jornada, tab);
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

            <div className="relative ml-1">
              <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar médico..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-7 pr-2 py-0.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none w-32 h-7"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Table Area */}
      <div className="flex-1 p-2 sm:p-3 overflow-auto print:p-0 print:m-0 print:overflow-visible print:h-auto print:max-h-none print:w-full">
        {/* Official Header for Print (Hidden on screen, visible only when printing) */}
        <div className="official-header-print hidden print:block mb-3 text-center text-black">
          <div className="font-extrabold text-sm uppercase tracking-wide">
            {settings['nombre_region'] || 'SECRETARÍA DE SALUD • REGIÓN SANITARIA DEPARTAMENTAL'}
          </div>
          <div className="font-bold text-xs uppercase text-slate-800">
            {settings['nombre_establecimiento'] || 'ESTABLECIMIENTO DE SALUD'}
          </div>
          <div className="font-bold text-xs uppercase mt-0.5 border-b border-black pb-1">
            INFORME DE PRODUCCIÓN HORA MÉDICO — {tab === 'sociales' ? 'SERVICIO SOCIAL' : jornada} — {mes} {ano}
          </div>
          <div className="text-[10px] text-gray-800 flex justify-between px-2 mt-1 font-semibold">
            <span>Días del Mes: {totalDias} (Laborables: {diasLaborables}, Fin de Semana: {diasFinSemana})</span>
            <span>Director: {todosLosMedicos.find(m => m.id === directorId)?.nombre || 'POR DEFINIR'}</span>
          </div>
        </div>

        <div className="table-responsive-container table-container-wrapper rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-x-auto overflow-y-scroll max-h-[calc(100vh-130px)] print:p-0 print:border-none print:shadow-none print:overflow-visible print:max-h-none print:h-auto print:w-full">
          {/* Subheader info bar */}
          <div className="bg-slate-800 text-white px-3 py-1 flex justify-between items-center sticky left-0 z-30 text-[11px] font-bold uppercase no-print">
            <span>
              INFORME HORA MÉDICO — {tab === 'sociales' ? 'SERVICIO SOCIAL' : jornada} • {mes} {ano}
            </span>
            <span className="text-[10px] font-medium opacity-80">
              Días Mes: {totalDias} (Laborables: {diasLaborables}, Fin de Semana: {diasFinSemana})
            </span>
          </div>

          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center gap-3">
              <RotateCw className="w-8 h-8 text-blue-500 animate-spin" />
              <p className="text-sm font-semibold text-slate-500">Cargando reporte Hora Médico...</p>
            </div>
          ) : (
            <table id="mainTable" className="table table-bordered text-center mb-0 w-full border-collapse border border-slate-300 dark:border-slate-700 table-crosshair table-custom-font">
              <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white">
                {/* Row 1: Group Titles */}
                <tr className="border-b border-slate-300 dark:border-slate-700 font-bold uppercase text-[9px]">
                  <th rowSpan={2} className="sticky left-0 z-30 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-1 py-1 w-[30px]">
                    N°
                  </th>
                  <th rowSpan={2} className="sticky left-[30px] z-30 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-2 py-1 text-left w-[200px]">
                    NOMBRE DEL MÉDICO
                  </th>
                  <th colSpan={2} className="border border-slate-300 dark:border-slate-700 py-1">
                    CONTRATACIÓN
                  </th>
                  <th colSpan={2} className="border border-slate-300 dark:border-slate-700 py-1">
                    CATEGORIA
                  </th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1 py-1 w-[45px] leading-tight text-[8px]">
                    HRS CONT.<br /><span className="text-[7px]">X DIA</span>
                  </th>
                  <th colSpan={2} className="border border-slate-300 dark:border-slate-700 py-1">
                    DIA MES
                  </th>
                  <th colSpan={2} className="border border-slate-300 dark:border-slate-700 py-1">
                    HORAS MES
                  </th>
                  <th colSpan={3} className="border border-slate-300 dark:border-slate-700 py-1">
                    CONSULTAS
                  </th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1 py-1 w-[45px]">
                    REND %
                  </th>
                  <th colSpan={7} className="border border-slate-300 dark:border-slate-700 py-1 text-cyan-600 dark:text-cyan-400">
                    TOTAL DE HORAS OFICIALES
                  </th>
                  <th colSpan={2} className="border border-slate-300 dark:border-slate-700 py-1 text-blue-600 dark:text-blue-400">
                    VACACIONES
                  </th>
                  <th rowSpan={2} className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">
                    PERMISOS<br />PERSONALES
                  </th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1 py-1 w-[38px] no-print">
                    ACC
                  </th>
                </tr>
                {/* Row 2: Sub-headers */}
                <tr className="border-b border-slate-300 dark:border-slate-700 font-bold uppercase text-[8px]">
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[28px]">ACUERDO</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[28px]">CONTRATO</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">M. GENERAL</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">M. ESPECIALISTA</th>
                  <th className="border border-slate-300 dark:border-slate-700 py-1 w-[42px]">CONT.</th>
                  <th className="border border-slate-300 dark:border-slate-700 py-1 w-[42px]">CUMP.</th>
                  <th className="border border-slate-300 dark:border-slate-700 py-1 w-[45px]">CONT.</th>
                  <th className="border border-slate-300 dark:border-slate-700 py-1 w-[45px]">CUMP.</th>
                  <th className="border border-slate-300 dark:border-slate-700 py-1 w-[45px]">PROG.</th>
                  <th className="border border-slate-300 dark:border-slate-700 py-1 w-[45px]">REPR.</th>
                  <th className="border border-slate-300 dark:border-slate-700 py-1 w-[48px] text-blue-600 dark:text-blue-400 font-black">ATEND</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">FERIADOS /<br/>COMPENSATORIOS</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[32px]">ESFAM.</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">ACTIVIDADES DE<br/>PROMOCION.</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">CONGRESOS /<br/>TALLERES.</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">INVESTIGACION<br/>DE CAMPO.</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">ASAMBLEAS,<br/>COLEGIO MEDICO.</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">CITAS, INCAPACIDADES<br/>IHSS / PRIVADA.</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">ORDINARIAS.</th>
                  <th className="vertical-text-header border border-slate-300 dark:border-slate-700 w-[36px]">PROFILACTICAS.</th>
                </tr>
              </thead>
              <tbody>
                {isTotalJornadas ? (
                  Object.entries(dataByJornada).map(([jName, docs], jIdx) => {
                    const jTotals = calcRowTotals(docs);
                    const rend = jTotals.repr > 0 ? (jTotals.atend / jTotals.repr) * 100 : 0;

                    return (
                      <tr key={jName} className="font-normal bg-slate-100/70 dark:bg-slate-800/70">
                        <td className="sticky left-0 z-20 bg-slate-200 dark:bg-slate-800 font-normal border border-slate-300 dark:border-slate-700 p-1">
                          {jIdx + 1}
                        </td>
                        <td className="sticky left-[30px] z-20 bg-slate-200 dark:bg-slate-800 text-left pl-2 font-normal uppercase border border-slate-300 dark:border-slate-700 p-1">
                          TOTAL JORNADA {jName}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.acuerdo)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.contrato)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.m_general)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.m_especialista)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.hrs_tadas)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.dia_cont)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.dia_cump)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.hr_cont)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.hr_cump)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.prog)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(jTotals.repr)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal text-blue-600 dark:text-blue-400">{Math.round(jTotals.atend)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{Math.round(rend)}%</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{jTotals.hsc_comp || '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{jTotals.hsc_esfam || '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{jTotals.hsc_prom || '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{jTotals.hsc_cong || '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{jTotals.hsc_campo || '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{jTotals.hsc_asam || '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{jTotals.hsc_citas || '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{jTotals.hsc_ord || '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{jTotals.hsc_profil || '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{jTotals.hsc_pers || '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 no-print"></td>
                      </tr>
                    );
                  })
                ) : (
                  data
                    .filter(d => !searchTerm || d.medico.toLowerCase().includes(searchTerm.toLowerCase()))
                    .map((r, idx) => (
                      <tr
                        key={r.id}
                        className="hover:bg-blue-50/50 dark:hover:bg-slate-800/60 transition-all border-b border-slate-200 dark:border-slate-800"
                      >
                        <td className="sticky left-0 z-10 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-1 font-normal text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="sticky left-[30px] z-10 bg-white dark:bg-slate-900 border-r-2 border-l border-y border-slate-400 dark:border-slate-700 px-2 py-1 text-left font-normal text-slate-900 dark:text-white uppercase">
                          <div>{r.nombreLimpio || r.medico}</div>
                          {r.especialidad && r.especialidad !== 'MEDICO GENERAL' && (
                            <div className="text-slate-400 dark:text-slate-500 font-normal uppercase">{r.especialidad}</div>
                          )}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.isAcuerdo ? 'X' : '-'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.isContrato ? (r.isSS ? 'SS' : 'X') : '-'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.isGeneral ? (r.isSS ? 'SS' : 'X') : '-'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.isEspecialista ? 'X' : '-'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">
                          {r.isONG ? '-' : (r.horasPorDia > 0 ? (r.horasPorDia % 1 === 0 ? r.horasPorDia : r.horasPorDia.toFixed(1)) : '0')}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.isONG ? '-' : Math.round(r.diasContratados)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal text-emerald-600 dark:text-emerald-400">
                          {r.isONG ? '-' : Math.round(r.diasCumplidos)}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.isONG ? '-' : Math.round(r.horasContratadasMes)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal text-emerald-600 dark:text-emerald-400">
                          {r.isONG ? '-' : Math.round(r.horasCumplidas)}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.isONG ? '-' : Math.round(r.prog)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.isONG ? '-' : Math.round(r.repr)}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal text-blue-600 dark:text-blue-400 bg-blue-50/40 dark:bg-blue-950/20">
                          {Math.round(r.atenciones)}
                        </td>
                        <td
                          className={`border border-slate-300 dark:border-slate-700 p-1 font-normal ${
                            r.rendimiento >= 100
                              ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/30 dark:bg-emerald-950/20'
                              : r.rendimiento >= 85
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-rose-600 dark:text-rose-400 bg-rose-50/30 dark:bg-rose-950/20'
                          }`}
                        >
                          {r.isONG ? '-' : `${Math.round(r.rendimiento)}%`}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.hsc?.hsc_comp > 0 ? r.hsc.hsc_comp : '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.hsc?.hsc_esfam > 0 ? r.hsc.hsc_esfam : '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.hsc?.hsc_prom > 0 ? r.hsc.hsc_prom : '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.hsc?.hsc_cong > 0 ? r.hsc.hsc_cong : '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.hsc?.hsc_campo > 0 ? r.hsc.hsc_campo : '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.hsc?.hsc_asam > 0 ? r.hsc.hsc_asam : '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.hsc?.hsc_citas > 0 ? r.hsc.hsc_citas : '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.hsc?.hsc_ord > 0 ? r.hsc.hsc_ord : '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.hsc?.hsc_profil > 0 ? r.hsc.hsc_profil : '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 font-normal">{r.hsc?.hsc_pers > 0 ? r.hsc.hsc_pers : '0'}</td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 no-print">
                          <button
                            onClick={() => openHSCModal(r)}
                            className="w-5 h-5 inline-flex items-center justify-center rounded bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-blue-600 dark:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                            title="Abrir Calculadora HSC"
                          >
                            <Calculator className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
              <tfoot className="font-normal bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white border-t-2 border-slate-400 dark:border-slate-600">
                {(() => {
                  const allRows = isTotalJornadas
                    ? Object.values(dataByJornada).flat()
                    : data;
                  const grand = calcRowTotals(allRows);
                  const grandRend = grand.repr > 0 ? (grand.atend / grand.repr) * 100 : 0;

                  return (
                    <tr>
                      <td colSpan={2} className="sticky left-0 z-20 bg-slate-300 dark:bg-slate-700 text-right pr-3 font-normal border border-slate-400 dark:border-slate-600 p-1.5">
                        {isTotalJornadas ? 'TOTAL REGIONAL (TODAS LAS JORNADAS)' : `TOTAL JORNADA ${jornada}`}
                      </td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{Math.round(grand.acuerdo)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{Math.round(grand.contrato)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{Math.round(grand.m_general)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{Math.round(grand.m_especialista)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{Math.round(grand.hrs_tadas)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{Math.round(grand.dia_cont)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 text-emerald-600 dark:text-emerald-400 font-normal">{Math.round(grand.dia_cump)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{Math.round(grand.hr_cont)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 text-emerald-600 dark:text-emerald-400 font-normal">{Math.round(grand.hr_cump)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{Math.round(grand.prog)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{Math.round(grand.repr)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal text-blue-600 dark:text-blue-400">{Math.round(grand.atend)}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{Math.round(grandRend)}%</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{grand.hsc_comp || '0'}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{grand.hsc_esfam || '0'}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{grand.hsc_prom || '0'}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{grand.hsc_cong || '0'}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{grand.hsc_campo || '0'}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{grand.hsc_asam || '0'}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{grand.hsc_citas || '0'}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{grand.hsc_ord || '0'}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{grand.hsc_profil || '0'}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 font-normal">{grand.hsc_pers || '0'}</td>
                      <td className="border border-slate-400 dark:border-slate-600 p-1 no-print"></td>
                    </tr>
                  );
                })()}
              </tfoot>
            </table>
          )}
        </div>
      </div>

      {/* HSC Calculator Modal - Faithful Replica of hora_medico_modales.blade.php */}
      {showHSCModal && selectedDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#18181b] border border-[#3f3f46] rounded-2xl shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden text-slate-100">
            {/* Header */}
            <div className="modal-header bg-[#27272a] text-white py-3 px-4 border-b border-[#3f3f46] flex items-center justify-between">
              <h6 className="font-bold text-sm text-white flex items-center gap-2 m-0">
                <div className="w-7 h-7 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400">
                  <Calculator className="w-4 h-4" />
                </div>
                <span>CÁLCULO DE HORAS SIN CONSULTA (HSC)</span>
              </h6>
              <button
                type="button"
                onClick={() => setShowHSCModal(false)}
                className="text-gray-400 hover:text-white text-xl leading-none"
              >
                &times;
              </button>
            </div>

            {/* Top Summary Stats Bar */}
            <div className="bg-[#27272a]/70 px-4 py-2 border-b border-[#3f3f46] flex flex-wrap justify-between items-center text-xs gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-gray-400 uppercase text-[10px]">Médico:</span>
                <span className="uppercase font-extrabold text-white text-xs">{selectedDoctor.medico}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[10px]">
                <div className="px-2 border-r border-gray-600 text-center">
                  <span className="text-gray-400 block uppercase font-bold">Atendidos</span>
                  <strong className="text-white text-xs">{selectedDoctor.atenciones}</strong>
                </div>
                <div className="px-2 border-r border-gray-600 text-center">
                  <span className="text-gray-400 block uppercase font-bold">Días Mes</span>
                  <strong className="text-white text-xs">{totalDias}</strong>
                </div>
                <div className="px-2 border-r border-gray-600 text-center">
                  <span className="text-gray-400 block uppercase font-bold">Hrs/Día</span>
                  <strong className="text-white text-xs">{selectedDoctor.horasPorDia}</strong>
                </div>
                <div className="px-2 border-r border-gray-600 text-center flex items-center gap-1">
                  <div>
                    <span className="text-gray-400 block uppercase font-bold">Días Cont</span>
                    <input
                      type="number"
                      step="any"
                      value={formHSC.dias_contratados || ''}
                      onChange={e => setFormHSC({ ...formHSC, dias_contratados: e.target.value })}
                      className="w-12 h-5 text-center font-extrabold px-1 py-0 rounded border border-gray-600 bg-[#09090b] text-white text-[11px]"
                    />
                  </div>
                </div>
                <div className="px-2 border-r border-gray-600 text-center">
                  <span className="text-gray-400 block uppercase font-bold">Hrs Cont</span>
                  <strong className="text-white text-xs">{modalLiveStats.hrsCont}</strong>
                </div>
                <div className="px-2 border-r border-gray-600 text-center">
                  <span className="text-gray-400 block uppercase font-bold">Días Cump</span>
                  <strong className="text-emerald-400 text-xs">{modalLiveStats.diasCump}</strong>
                </div>
                <div className="px-2 border-r border-gray-600 text-center">
                  <span className="text-gray-400 block uppercase font-bold">Horas Cump</span>
                  <strong className="text-emerald-400 text-xs">{modalLiveStats.hrsCump}</strong>
                </div>
                <div className="pl-2 text-center">
                  <span className="text-gray-400 block uppercase font-bold">Rendimiento</span>
                  <strong className="text-cyan-400 text-xs font-black">{modalLiveStats.rend}%</strong>
                </div>
              </div>
            </div>

            {/* Modal Body: HSC Table breakdown */}
            <div className="p-4 overflow-auto flex-1 bg-[#18181b]">
              <div className="table-responsive">
                <table className="w-full text-center border-collapse border border-[#3f3f46] text-xs">
                  <thead>
                    <tr className="bg-[#27272a] text-white">
                      <th colSpan={7} className="border border-[#3f3f46] p-1.5 font-black uppercase text-[10px] text-amber-300">
                        TOTAL DE HORAS OFICIALES
                      </th>
                      <th colSpan={2} className="border border-[#3f3f46] p-1.5 font-black uppercase text-[10px] text-blue-300">
                        VACACIONES
                      </th>
                      <th className="border border-[#3f3f46] p-1.5 font-black uppercase text-[10px] text-purple-300">
                        PERMISOS PERSONALES
                      </th>
                    </tr>
                    <tr className="bg-[#1f2937] text-[8px] font-bold uppercase text-gray-200">
                      <th className="vertical-text-header border border-[#3f3f46] p-1">FERIADOS /<br/>COMPENSATORIOS</th>
                      <th className="vertical-text-header border border-[#3f3f46] p-1">ESFAM.</th>
                      <th className="vertical-text-header border border-[#3f3f46] p-1">ACTIVIDADES DE<br/>PROMOCION.</th>
                      <th className="vertical-text-header border border-[#3f3f46] p-1">CONGRESOS /<br/>TALLERES.</th>
                      <th className="vertical-text-header border border-[#3f3f46] p-1">INVESTIGACION<br/>DE CAMPO.</th>
                      <th className="vertical-text-header border border-[#3f3f46] p-1">ASAMBLEAS,<br/>COLEGIO MEDICO.</th>
                      <th className="vertical-text-header border border-[#3f3f46] p-1">CITAS, INCAPACIDADES<br/>IHSS / PRIVADA.</th>
                      <th className="vertical-text-header border border-[#3f3f46] p-1">ORDINARIAS.</th>
                      <th className="vertical-text-header border border-[#3f3f46] p-1">PROFILACTICAS.</th>
                      <th className="vertical-text-header border border-[#3f3f46] p-1">PERMISOS<br/>PERSONALES</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-[#09090b]">
                      <td className="border border-[#3f3f46] p-1">
                        <input
                          type="number"
                          step="any"
                          value={formHSC.compensatorio || ''}
                          onChange={e => setFormHSC({ ...formHSC, compensatorio: e.target.value })}
                          className="w-full text-center bg-transparent text-white font-bold text-xs focus:outline-none"
                        />
                      </td>
                      <td className="border border-[#3f3f46] p-1">
                        <input
                          type="number"
                          step="any"
                          value={formHSC.esfam || ''}
                          onChange={e => setFormHSC({ ...formHSC, esfam: e.target.value })}
                          className="w-full text-center bg-transparent text-white font-bold text-xs focus:outline-none"
                        />
                      </td>
                      <td className="border border-[#3f3f46] p-1">
                        <input
                          type="number"
                          step="any"
                          value={formHSC.promocion || ''}
                          onChange={e => setFormHSC({ ...formHSC, promocion: e.target.value })}
                          className="w-full text-center bg-transparent text-white font-bold text-xs focus:outline-none"
                        />
                      </td>
                      <td className="border border-[#3f3f46] p-1">
                        <input
                          type="number"
                          step="any"
                          value={formHSC.congresos_medicos || ''}
                          onChange={e => setFormHSC({ ...formHSC, congresos_medicos: e.target.value })}
                          className="w-full text-center bg-transparent text-white font-bold text-xs focus:outline-none"
                        />
                      </td>
                      <td className="border border-[#3f3f46] p-1">
                        <input
                          type="number"
                          step="any"
                          value={formHSC.trabajo_campo || ''}
                          onChange={e => setFormHSC({ ...formHSC, trabajo_campo: e.target.value })}
                          className="w-full text-center bg-transparent text-white font-bold text-xs focus:outline-none"
                        />
                      </td>
                      <td className="border border-[#3f3f46] p-1">
                        <input
                          type="number"
                          step="any"
                          value={formHSC.convocatoria_general || ''}
                          onChange={e => setFormHSC({ ...formHSC, convocatoria_general: e.target.value })}
                          className="w-full text-center bg-transparent text-white font-bold text-xs focus:outline-none"
                        />
                      </td>
                      <td className="border border-[#3f3f46] p-1">
                        <input
                          type="number"
                          step="any"
                          value={formHSC.incapacidad || ''}
                          onChange={e => setFormHSC({ ...formHSC, incapacidad: e.target.value })}
                          className="w-full text-center bg-transparent text-white font-bold text-xs focus:outline-none"
                        />
                      </td>
                      <td className="border border-[#3f3f46] p-1">
                        <input
                          type="number"
                          step="any"
                          value={formHSC.vacaciones_ordinarias || ''}
                          onChange={e => setFormHSC({ ...formHSC, vacaciones_ordinarias: e.target.value })}
                          className="w-full text-center bg-transparent text-white font-bold text-xs focus:outline-none"
                        />
                      </td>
                      <td className="border border-[#3f3f46] p-1">
                        <input
                          type="number"
                          step="any"
                          value={formHSC.descanso_profilactico || ''}
                          onChange={e => setFormHSC({ ...formHSC, descanso_profilactico: e.target.value })}
                          className="w-full text-center bg-transparent text-white font-bold text-xs focus:outline-none"
                        />
                      </td>
                      <td className="border border-[#3f3f46] p-1">
                        <input
                          type="number"
                          step="any"
                          value={formHSC.permiso_personal || ''}
                          onChange={e => setFormHSC({ ...formHSC, permiso_personal: e.target.value })}
                          className="w-full text-center bg-transparent text-white font-bold text-xs focus:outline-none"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Observaciones input */}
              <div className="mt-4 p-3 bg-[#27272a] rounded-xl border border-[#3f3f46] flex items-center gap-3">
                <label className="text-[10px] font-extrabold uppercase text-purple-400 shrink-0 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Observaciones:</span>
                </label>
                <input
                  type="text"
                  value={formHSC.observaciones || ''}
                  onChange={e => setFormHSC({ ...formHSC, observaciones: e.target.value })}
                  placeholder="Ingrese observaciones para este médico en el informe de Observaciones..."
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-[#3f3f46] bg-[#09090b] text-white focus:outline-none focus:ring-1 focus:ring-purple-400"
                />
              </div>
            </div>

            {/* Unified Single-Row Footer (Metrics + Actions) */}
            <div className="px-4 py-3 bg-[#27272a] border-t border-[#3f3f46] flex flex-nowrap items-center justify-between gap-4 overflow-x-auto text-xs text-white">
              {/* Left: Metrics */}
              <div className="flex items-center gap-4 shrink-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400 font-bold uppercase text-[10px]">OFICIALES:</span>
                  <span className="text-amber-400 font-black text-sm">{modalLiveStats.totOfic}</span>
                </div>
                <div className="w-px h-4 bg-gray-600"></div>
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400 font-bold uppercase text-[10px]">VACACIONES:</span>
                  <span className="text-blue-400 font-black text-sm">{modalLiveStats.totVac}</span>
                </div>
                <div className="w-px h-4 bg-gray-600"></div>
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400 font-bold uppercase text-[10px]">PERSONALES:</span>
                  <span className="text-indigo-400 font-black text-sm">{modalLiveStats.totPers}</span>
                </div>
              </div>

              {/* Center: Rendimiento & Total HSC */}
              <div className="flex items-center gap-4 shrink-0">
                <div className="w-px h-4 bg-gray-600"></div>
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400 font-bold uppercase text-[10px]">RENDIMIENTO %:</span>
                  <span className="text-cyan-400 font-black text-base">{modalLiveStats.rend}%</span>
                </div>
                <div className="w-px h-4 bg-gray-600"></div>
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400 font-bold uppercase text-[10px]">TOTAL HSC:</span>
                  <span className="text-emerald-400 font-black text-base">{modalLiveStats.totalHsc}</span>
                </div>
              </div>

              {/* Right: Actions */}
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowHSCModal(false)}
                  className="px-3 py-1.5 text-xs font-bold uppercase rounded-lg border border-gray-600 bg-transparent text-gray-300 hover:bg-gray-700"
                >
                  CANCELAR
                </button>
                <button
                  type="button"
                  onClick={handleSaveHSC}
                  disabled={savingHSC}
                  className="px-4 py-1.5 text-xs font-extrabold uppercase rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingHSC ? 'GUARDANDO...' : 'GUARDAR DATOS'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                    Incluir Médico al Reporte Hora Médico
                  </h5>
                  <p className="text-xs text-slate-500 dark:text-slate-400 m-0">
                    Médicos sin atenciones computadas en este mes ({mes} {ano}) para registro de horas u observaciones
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
                      No se encontraron médicos que coincidan con la búsqueda.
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

      {/* Director Mensual Modal (AMPLIADO Y CON BUSCADOR) */}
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
                    El médico seleccionado encabezará la casilla #1 del cuadro de Hora Médico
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
                <span>Exportar Reporte Hora Médico a Excel</span>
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
