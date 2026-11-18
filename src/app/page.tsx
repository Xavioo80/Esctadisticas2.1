'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Home,
  ChevronRight,
  Table,
  FileText,
  ShieldAlert,
  CalendarDays,
  CalendarCheck,
  BarChart2,
  Layers,
  UserPlus,
  Users,
  TrendingUp,
  PieChart,
  Clock,
  ArrowUpRight,
  Zap,
} from 'lucide-react';

interface MedicoReciente {
  iniciales: string;
  medico: string;
  usuario: string;
  fecha: string;
  fechaIso?: string;
  se: string;
  dia: number;
  mes: number;
}

export default function DashboardPage() {
  const [periodoActivo, setPeriodoActivo] = useState<'dias' | 'semanas' | 'meses' | 'anios'>('meses');

  // Datos de control y estadísticas dinámicos
  const [kpis, setKpis] = useState({
    se: '1',
    anio: '2026',
    mesTexto: 'ENERO',
    totalAnio: 0,
    totalMes: 0,
    totalSemana: 0,
    nuevos: 0,
    subsec: 0,
    medicosActivos: 0,
    totalLotes: 0,
  });
  const [medicosRecientes, setMedicosRecientes] = useState<MedicoReciente[]>([]);
  const [loadingDashboard, setLoadingDashboard] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data.success && data.kpis) {
          setKpis({
            se: data.kpis.se || '1',
            anio: data.kpis.anio || '2026',
            mesTexto: data.kpis.mesTexto || 'ENERO',
            totalAnio: Number(data.kpis.totalAnio || 0),
            totalMes: Number(data.kpis.totalMes || 0),
            totalSemana: Number(data.kpis.totalSemana || 0),
            nuevos: Number(data.kpis.nuevos || 0),
            subsec: Number(data.kpis.subsec || 0),
            medicosActivos: Number(data.kpis.medicosActivos || 0),
            totalLotes: Number(data.kpis.totalLotes || 0),
          });
        }
        if (Array.isArray(data.medicosRecientes)) {
          setMedicosRecientes(data.medicosRecientes);
        }
      })
      .catch((e) => console.error('Error fetching dashboard data:', e))
      .finally(() => {
        if (active) setLoadingDashboard(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalCondicion = kpis.nuevos + kpis.subsec;
  const donutCircumference = 2 * Math.PI * 38;
  const nuevosArc = totalCondicion > 0 ? (kpis.nuevos / totalCondicion) * donutCircumference : 0;
  const subsecArc = totalCondicion > 0 ? (kpis.subsec / totalCondicion) * donutCircumference : 0;

  return (
    <div className="h-full flex-1 min-h-0 overflow-y-auto lg:overflow-hidden flex flex-col p-2.5 sm:p-3.5 space-y-2.5 font-sans select-none text-slate-800 dark:text-slate-100">
      
      {/* ========================================================================= */}
      {/* ENCABEZADO DE PÁGINA (PANTALLA FIJA / INMÓVIL) */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-2 flex-shrink-0">
        <div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Home size={19} className="text-blue-500" />
            Panel de Control & Estadísticas
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Año: <span className="text-slate-800 dark:text-slate-200 font-semibold">{kpis.anio}</span> • Mes: <span className="text-slate-800 dark:text-slate-200 font-semibold">{kpis.mesTexto}</span>
          </p>
        </div>

        {/* Botones de Acceso Rápido del Encabezado */}
        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <Link
            href="/tables"
            className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-normal flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
          >
            <Table size={14} /> Registros AT1
          </Link>
          <Link
            href="/informesat1"
            className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-normal flex items-center gap-1.5 shadow-sm transition-all"
          >
            <FileText size={14} className="text-blue-500" /> Informes AT1
          </Link>
          <Link
            href="/visits"
            className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-normal flex items-center gap-1.5 shadow-sm transition-all"
          >
            <ShieldAlert size={14} className="text-rose-500" /> Vigilancia Epid.
          </Link>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. FILA DE 6 TARJETAS KPI (DISEÑOS CUADRADOS CON ESQUINAS REDONDAS) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 flex-shrink-0">
        
        {/* KPI 1: Semana Epi (Fondo Azul Gradiente) */}
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl p-3 flex flex-col justify-between shadow-sm relative overflow-hidden border border-blue-400/30">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-normal uppercase tracking-wider text-blue-100">SEMANA EPI</span>
            <CalendarDays size={16} className="text-blue-200 opacity-90" />
          </div>
          <div className="my-1">
            <span className="text-xl font-bold tracking-tight text-white">SE {kpis.se}</span>
          </div>
          <span className="text-xs text-blue-100/90 font-normal">Año {kpis.anio}</span>
        </div>

        {/* KPI 2: Total Año 2026 */}
        <div className="bg-white dark:bg-slate-900 border-t-[3px] border-t-blue-500 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-normal uppercase tracking-wider text-blue-600 dark:text-blue-400">TOTAL AÑO {kpis.anio}</span>
            <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CalendarCheck size={13} />
            </div>
          </div>
          <div className="my-1">
            <span className="text-xl font-bold text-slate-900 dark:text-white">{kpis.totalAnio.toLocaleString()}</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">Registros anuales</span>
        </div>

        {/* KPI 3: Mes (Octubre) */}
        <div className="bg-white dark:bg-slate-900 border-t-[3px] border-t-emerald-500 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-normal uppercase tracking-wider text-emerald-600 dark:text-emerald-400">MES ({kpis.mesTexto})</span>
            <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <BarChart2 size={13} />
            </div>
          </div>
          <div className="my-1">
            <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{kpis.totalMes.toLocaleString()}</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">Registros mes actual</span>
        </div>

        {/* KPI 4: Esta Semana (SE 42) */}
        <div className="bg-white dark:bg-slate-900 border-t-[3px] border-t-cyan-500 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-normal uppercase tracking-wider text-cyan-600 dark:text-cyan-400">ESTA SEMANA (SE {kpis.se})</span>
            <div className="w-6 h-6 rounded-lg bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <Layers size={13} />
            </div>
          </div>
          <div className="my-1">
            <span className="text-xl font-bold text-slate-900 dark:text-white">{kpis.totalSemana.toLocaleString()}</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">Atenciones SE activa</span>
        </div>

        {/* KPI 5: Nuevos (Mes) */}
        <div className="bg-white dark:bg-slate-900 border-t-[3px] border-t-amber-500 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-normal uppercase tracking-wider text-amber-600 dark:text-amber-400">NUEVOS (MES)</span>
            <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <UserPlus size={13} />
            </div>
          </div>
          <div className="my-1">
            <span className="text-xl font-bold text-slate-900 dark:text-white">{kpis.nuevos}</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
            Subsec.: <span className="text-blue-600 dark:text-blue-400 font-semibold">{kpis.subsec}</span>
          </span>
        </div>

        {/* KPI 6: Médicos Activos */}
        <div className="bg-white dark:bg-slate-900 border-t-[3px] border-t-purple-500 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-normal uppercase tracking-wider text-purple-600 dark:text-purple-400">MÉDICOS ACTIVOS</span>
            <div className="w-6 h-6 rounded-lg bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Users size={13} />
            </div>
          </div>
          <div className="my-1">
            <span className="text-xl font-bold text-slate-900 dark:text-white">{kpis.medicosActivos}</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">Profesionales en mes</span>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 2. SECCIÓN PRINCIPAL: 2 GRÁFICOS (IZQ) Y TABLA RECIENTES (DER) */}
      {/* ========================================================================= */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-2.5">
        
        {/* COLUMNA IZQUIERDA: 2 GRÁFICOS (5 / 12) */}
        <div className="col-span-12 lg:col-span-5 flex flex-col gap-2.5 min-h-0 h-full">
          
          {/* Gráfico 1: Evolución Mensual (2026) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col flex-[1.2] min-h-0 shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <TrendingUp size={13} />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Evolución Mensual ({kpis.anio})</h3>
              </div>

              {/* Selector de Períodos: Días, Semanas, Meses, Años */}
              <div className="flex bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 gap-0.5">
                {(['dias', 'semanas', 'meses', 'anios'] as const).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriodoActivo(p)}
                    className={`px-2.5 py-0.5 rounded-md text-xs font-normal transition-all capitalize ${
                      periodoActivo === p
                        ? 'bg-blue-600 text-white font-medium shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    {p === 'dias' ? 'Días' : p === 'semanas' ? 'Semanas' : p === 'meses' ? 'Meses' : 'Años'}
                  </button>
                ))}
              </div>
            </div>

            {/* SVG Spline Curve Chart */}
            <div className="flex-1 min-h-0 w-full pt-1.5 relative flex flex-col justify-end">
              <div className="h-[85%] w-full relative">
                <svg viewBox="0 0 600 220" className="w-full h-full overflow-visible" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="blueSplineGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Grid lines */}
                  <line x1="30" y1="20" x2="590" y2="20" stroke="currentColor" className="text-slate-200 dark:text-slate-800/80" strokeDasharray="3 3" />
                  <line x1="30" y1="65" x2="590" y2="65" stroke="currentColor" className="text-slate-200 dark:text-slate-800/80" strokeDasharray="3 3" />
                  <line x1="30" y1="110" x2="590" y2="110" stroke="currentColor" className="text-slate-200 dark:text-slate-800/80" strokeDasharray="3 3" />
                  <line x1="30" y1="155" x2="590" y2="155" stroke="currentColor" className="text-slate-200 dark:text-slate-800/80" strokeDasharray="3 3" />
                  <line x1="30" y1="200" x2="590" y2="200" stroke="currentColor" className="text-slate-300 dark:text-slate-700/80" />

                  {/* Axis Labels */}
                  <text x="10" y="24" fill="#94a3b8" fontSize="10" fontWeight="normal">8k</text>
                  <text x="10" y="69" fill="#94a3b8" fontSize="10" fontWeight="normal">6k</text>
                  <text x="10" y="114" fill="#94a3b8" fontSize="10" fontWeight="normal">4k</text>
                  <text x="10" y="159" fill="#94a3b8" fontSize="10" fontWeight="normal">2k</text>
                  <text x="15" y="204" fill="#94a3b8" fontSize="10" fontWeight="normal">0</text>

                  {/* Area fill */}
                  <path
                    d="M 45 100 Q 80 40, 100 55 T 150 115 T 200 135 T 250 85 T 300 95 T 350 70 T 400 90 T 435 155 Q 455 200, 480 200 L 580 200 L 45 200 Z"
                    fill="url(#blueSplineGrad)"
                  />

                  {/* Curve Path */}
                  <path
                    d="M 45 100 Q 80 40, 100 55 T 150 115 T 200 135 T 250 85 T 300 95 T 350 70 T 400 90 T 435 155 Q 455 200, 480 200 L 580 200"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {/* Month X Labels */}
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 font-normal px-4 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <span>Ene</span>
                <span>Feb</span>
                <span>Mar</span>
                <span>Abr</span>
                <span>May</span>
                <span>Jun</span>
                <span>Jul</span>
                <span>Ago</span>
                <span>Sep</span>
                <span>Oct</span>
                <span>Nov</span>
                <span>Dic</span>
              </div>
            </div>
          </div>

          {/* Gráfico 2: Condición de Atención */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col flex-[0.8] min-h-0 shadow-sm justify-between">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <PieChart size={13} />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Condición de Atención</h3>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">Mes Actual</span>
            </div>

            {/* Donut Chart Center */}
            <div className="flex-1 flex items-center justify-center relative py-1">
              <div className="relative w-28 h-28 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="38" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="12" fill="none" />
                  {totalCondicion > 0 && (
                    <>
                      <circle
                        cx="50"
                        cy="50"
                        r="38"
                        stroke="#3b82f6"
                        strokeWidth="12"
                        strokeDasharray={`${nuevosArc} ${donutCircumference}`}
                        strokeLinecap="round"
                        fill="none"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="38"
                        stroke="#10b981"
                        strokeWidth="12"
                        strokeDasharray={`${subsecArc} ${donutCircumference}`}
                        strokeDashoffset={-nuevosArc}
                        strokeLinecap="round"
                        fill="none"
                      />
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-normal">Total</span>
                  <span className="text-base font-bold text-slate-900 dark:text-white">{totalCondicion.toLocaleString('es-HN')}</span>
                </div>
              </div>
            </div>

            {/* Bottom 3 counters */}
            <div className="flex justify-around pt-2 border-t border-slate-100 dark:border-slate-800 text-center flex-shrink-0">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-normal">Nuevos</span>
                <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">{kpis.nuevos.toLocaleString('es-HN')}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-normal">Subsecuentes</span>
                <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{kpis.subsec.toLocaleString('es-HN')}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-normal">Total Mes</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-white">{kpis.totalMes.toLocaleString('es-HN')}</span>
              </div>
            </div>

          </div>

        </div>

        {/* COLUMNA DERECHA: TABLA ACTIVIDAD RECIENTE POR MÉDICO (7 / 12) */}
        <div className="col-span-12 lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm flex flex-col min-h-0 h-full">
          
          {/* Header */}
          <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between flex-shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                <Clock size={13} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">Actividad Reciente por Médico</h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">Últimos registros ingresados</span>
              </div>
            </div>

            <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60 text-xs font-normal flex items-center gap-1">
              <Zap size={11} /> {kpis.totalLotes} lotes
            </span>
          </div>

          {/* Table Container with Internal Scroll (Inmovil) */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 font-normal uppercase text-[10px] tracking-wider sticky top-0 z-10 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 px-3 font-normal">MÉDICO / PROFESIONAL</th>
                  <th className="py-2 px-3 text-center font-normal">USUARIO</th>
                  <th className="py-2 px-3 text-center font-normal">FECHA</th>
                  <th className="py-2 px-3 text-center font-normal">SE</th>
                  <th className="py-2 px-3 text-center font-normal">DÍA</th>
                  <th className="py-2 px-3 text-center font-normal">MES</th>
                  <th className="py-2 px-3 text-center font-normal">AT1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-normal text-xs">
                {loadingDashboard ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 dark:text-slate-500">
                      Cargando actividad reciente...
                    </td>
                  </tr>
                ) : medicosRecientes.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 dark:text-slate-500">
                      No hay registros recientes para el período seleccionado.
                    </td>
                  </tr>
                ) : (
                  medicosRecientes.map((reg, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    {/* Médico con avatar cuadrado de esquinas redondas */}
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-slate-800 dark:bg-slate-950 border border-slate-700 text-white font-normal text-xs flex items-center justify-center shrink-0">
                          {reg.iniciales}
                        </div>
                        <span className="font-normal text-slate-800 dark:text-slate-200 text-xs truncate max-w-[210px]" title={reg.medico}>
                          {reg.medico}
                        </span>
                      </div>
                    </td>

                    {/* Usuario */}
                    <td className="py-2 px-3 text-center text-xs text-slate-500 dark:text-slate-400 font-normal">
                      {reg.usuario}
                    </td>

                    {/* Fecha */}
                    <td className="py-2 px-3 text-center text-xs text-slate-600 dark:text-slate-300 font-mono font-normal">
                      {reg.fecha}
                    </td>

                    {/* SE */}
                    <td className="py-2 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-lg text-xs font-normal bg-cyan-50 dark:bg-cyan-950/80 text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800/40 font-mono">
                        {reg.se}
                      </span>
                    </td>

                    {/* Día */}
                    <td className="py-2 px-3 text-center font-semibold text-blue-600 dark:text-blue-400 text-xs">
                      {reg.dia}
                    </td>

                    {/* Mes */}
                    <td className="py-2 px-3 text-center font-semibold text-emerald-600 dark:text-emerald-400 text-xs">
                      {reg.mes}
                    </td>

                    {/* AT1 Link Icon */}
                    <td className="py-2 px-3 text-center">
                      {(() => {
                        const fechaIso =
                          reg.fechaIso ||
                          (/^\d{2}\/\d{2}\/\d{4}$/.test(String(reg.fecha || ''))
                            ? String(reg.fecha).split('/').reverse().join('-')
                            : '');
                        const href = `/ingresos?${
                          fechaIso ? `fecha=${encodeURIComponent(fechaIso)}&` : ''
                        }medico=${encodeURIComponent(reg.medico)}`;
                        return (
                          <Link
                            href={href}
                            className="w-6 h-6 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-500 inline-flex items-center justify-center transition-all shadow-sm"
                            title="Ver atenciones AT1 de esta fecha y médico"
                          >
                            <ArrowUpRight size={13} />
                          </Link>
                        );
                      })()}
                    </td>
                  </tr>
                ))
                )}
              </tbody>
            </table>
          </div>

        </div>

      </div>

    </div>
  );
}
