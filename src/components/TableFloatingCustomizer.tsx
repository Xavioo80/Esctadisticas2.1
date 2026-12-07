'use client';
import { showConfirm } from '@/lib/swal';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useGlobalConfig } from '@/context/GlobalConfigContext';
import { useTheme } from '@/context/ThemeContext';
import { 
  Sliders, 
  Maximize2, 
  Minimize2, 
  Type, 
  Bold, 
  Underline, 
  Grid, 
  X, 
  RotateCcw,
  Check,
  Sun,
  Moon,
  Columns,
  Rows,
  Table,
  Heading,
  Copy
} from 'lucide-react';

export default function TableFloatingCustomizer() {
  const { 
    config, 
    updateConfig, 
    resetConfig, 
    applyToAllTables,
    activeTableMeta,
    isTableSettingsOpen, 
    setIsTableSettingsOpen 
  } = useGlobalConfig();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [userRole, setUserRole] = useState<string>('');
  const isAdmin = userRole.toLowerCase() === 'administrador' && pathname !== '/login';
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEdgeHovered, setIsEdgeHovered] = useState(false);
  const [copiedSuccess, setCopiedSuccess] = useState(false);

  useEffect(() => {
    if (pathname === '/login') {
      setUserRole('');
      return;
    }
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setUserRole(String(data?.user?.role || '').toLowerCase());
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => console.error(err));
    } else {
      document.exitFullscreen().catch((err) => console.error(err));
    }
  };

  const PRESET_WIDTHS = [
    { label: 'Fluido 100%', val: 'fluid' },
    { label: '1600px', val: '1600px' },
    { label: '1400px', val: '1400px' },
    { label: '1200px', val: '1200px' },
    { label: '1000px', val: '1000px' },
    { label: '850px', val: '850px' },
  ];

  const PRESET_CROSSHAIR_COLORS = [
    { 
      label: 'Azul Institucional', 
      light: 'rgba(77, 124, 254, 0.12)', 
      dark: 'rgba(77, 124, 254, 0.25)', 
      color: '#3b82f6' 
    },
    { 
      label: 'Esmeralda', 
      light: 'rgba(16, 185, 129, 0.12)', 
      dark: 'rgba(16, 185, 129, 0.25)', 
      color: '#10b981' 
    },
    { 
      label: 'Ámbar Cálido', 
      light: 'rgba(245, 158, 11, 0.12)', 
      dark: 'rgba(245, 158, 11, 0.25)', 
      color: '#f59e0b' 
    },
    { 
      label: 'Púrpura', 
      light: 'rgba(139, 92, 246, 0.12)', 
      dark: 'rgba(139, 92, 246, 0.25)', 
      color: '#8b5cf6' 
    },
    { 
      label: 'Cian Claro', 
      light: 'rgba(6, 182, 212, 0.12)', 
      dark: 'rgba(6, 182, 212, 0.25)', 
      color: '#06b6d4' 
    },
    { 
      label: 'Gris Neutro', 
      light: 'rgba(100, 116, 139, 0.14)', 
      dark: 'rgba(148, 163, 184, 0.24)', 
      color: '#64748b' 
    },
  ];

  const PRESET_HEADER_PALETTES = [
    { label: 'Gris Pizarra', light: '#f1f5f9', dark: '#161f30' },
    { label: 'Azul Institucional', light: '#eff6ff', dark: '#0e1e38' },
    { label: 'Pizarra Clásico', light: '#e2e8f0', dark: '#1e293b' },
    { label: 'Esmeralda Suave', light: '#ecfdf5', dark: '#064e3b' },
    { label: 'Púrpura Imperial', light: '#f5f3ff', dark: '#2e1065' },
    { label: 'Ámbar Cálido', light: '#fffbeb', dark: '#3b2203' },
    { label: 'Cian Nórdico', light: '#ecfeff', dark: '#083344' },
    { label: 'Blanco / Obsidiana', light: '#ffffff', dark: '#0b1120' },
  ];

  useEffect(() => {
    if (!isAdmin) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 't' || e.key === 'T')) {
        e.preventDefault();
        setIsTableSettingsOpen(!isTableSettingsOpen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAdmin, isTableSettingsOpen, setIsTableSettingsOpen]);

  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnterEdge = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setIsEdgeHovered(true);
  };

  const handleMouseLeaveEdge = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => {
      setIsEdgeHovered(false);
    }, 450);
  };

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  const handleApplyToAll = async () => {
    if ((await showConfirm(`¿Desea aplicar el diseño actual (${activeTableMeta.name}) a todas las demás tablas del sistema?`))) {
      applyToAllTables();
      setCopiedSuccess(true);
      setTimeout(() => setCopiedSuccess(false), 2500);
    }
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <div id="table-customizer-root" className="no-print print:hidden">
      {/* Invisible Edge Sensor & Floating Tab (Only active when sidebar is closed) */}
      {!isTableSettingsOpen && (
        <>
          {/* Edge Sensor on the right edge */}
          <div
            className="fixed top-16 bottom-0 right-0 w-3 z-40 cursor-pointer pointer-events-auto"
            onMouseEnter={handleMouseEnterEdge}
            onMouseLeave={handleMouseLeaveEdge}
            title="Pasa el mouse por el borde para ver Ajustes de Tablas"
          />

          {/* Floating Trigger Tab: Hidden by default, slides in when edge is hovered */}
          <div
            className={`fixed top-1/2 -translate-y-1/2 right-0 z-40 flex flex-col items-end select-none transition-all duration-300 ease-out ${
              isEdgeHovered
                ? 'translate-x-0 opacity-100 pointer-events-auto shadow-2xl'
                : 'translate-x-full opacity-0 pointer-events-none'
            }`}
            onMouseEnter={handleMouseEnterEdge}
            onMouseLeave={handleMouseLeaveEdge}
          >
            <button
              onClick={() => {
                if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
                setIsEdgeHovered(false);
                setIsTableSettingsOpen(true);
              }}
              className="flex items-center gap-2 py-3 px-2.5 rounded-l-md bg-gradient-to-l from-blue-700 via-blue-600 to-indigo-600 hover:from-blue-600 hover:to-indigo-500 text-white font-bold text-xs shadow-2xl border-y border-l border-white/30 cursor-pointer transition-all duration-200 hover:pr-4 group"
              title="Diseño y Ajustes de Tablas (Alt + T)"
            >
              <Sliders size={16} className="text-blue-100 group-hover:rotate-90 transition-transform duration-300" />
              <span className="[writing-mode:vertical-rl] rotate-180 text-[10px] tracking-wider uppercase font-extrabold text-blue-50">
                Diseño Tablas
              </span>
            </button>
          </div>
        </>
      )}

      {/* Slide-over Table Customizer Panel: SIN FONDO BLUR (100% visible y nítido para ver cambios en vivo) */}
      {isTableSettingsOpen && (
        <div className="fixed inset-0 z-[90] overflow-hidden flex justify-end pointer-events-none">
          {/* Backdrop Transparente sin blur */}
          <div 
            className="fixed inset-0 bg-transparent pointer-events-auto"
            onClick={() => setIsTableSettingsOpen(false)}
          />

          <div 
            className="relative w-full max-w-sm h-full bg-white dark:bg-[#111c34] text-slate-800 dark:text-slate-100 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col z-10 overflow-y-auto pointer-events-auto"
            style={{ animation: 'slideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            {/* Header con botón para probar Modo Claro / Oscuro en vivo */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#152342] flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                  <Sliders size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-tight">Configuración de Tabla</h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Ajustes individuales por tabla</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Switch rápido de Tema Claro/Oscuro para previsualizar al instante */}
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-200 shadow-xs hover:border-blue-500 transition-colors cursor-pointer"
                  title={
                    theme === 'dark'
                      ? 'Modo Oscuro activo — Clic para cambiar a Modo Claro'
                      : 'Modo Claro activo — Clic para cambiar a Modo Oscuro'
                  }
                >
                  {theme === 'dark' ? <Moon size={12} className="text-indigo-400" /> : <Sun size={12} className="text-amber-500" />}
                  <span>{theme === 'dark' ? 'Modo Oscuro' : 'Modo Claro'}</span>
                </button>

                <button 
                  onClick={() => setIsTableSettingsOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors"
                  title="Cerrar panel"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Banner de Tabla Activa: Informa claramente qué tabla se está configurando individualmente */}
            <div className="mx-5 mt-4 p-3 rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50/60 dark:from-blue-950/40 dark:to-indigo-950/20 border border-blue-200 dark:border-blue-900/60 flex items-start gap-2.5 shadow-xs">
              <div className="w-7 h-7 rounded-md bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                <Table size={15} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-blue-600 text-white tracking-wider">
                    Configuración Individual
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate mt-0.5">
                  {activeTableMeta.name}
                </h4>
                {activeTableMeta.description && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                    {activeTableMeta.description}
                  </p>
                )}
              </div>
            </div>

            {/* Content Controls */}
            <div className="p-5 space-y-6 flex-1 text-xs">

              {/* 1. Fullscreen Toggle */}
              <div className="p-3.5 rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/40 flex items-center justify-between">
                <div>
                  <span className="font-semibold block text-slate-900 dark:text-white">Modo Pantalla Completa</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">Ampliar tabla a toda la pantalla</span>
                </div>
                <button
                  onClick={toggleFullscreen}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-medium text-[11px] shadow-sm transition-all active:scale-95"
                >
                  {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                  {isFullscreen ? 'Salir' : 'Expandir'}
                </button>
              </div>

              {/* 2. Ancho del Contenedor */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-semibold flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <Grid size={14} className="text-blue-500" />
                    Ancho Máximo del Contenedor
                  </label>
                  <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-md">
                    {config.tableContainerWidth === 'fluid' ? '100%' : config.tableContainerWidth}
                  </span>
                </div>
                <input
                  type="range"
                  min="750"
                  max="1920"
                  step="50"
                  value={
                    config.tableContainerWidth === 'fluid'
                      ? 1920
                      : parseInt(config.tableContainerWidth, 10) || 1400
                  }
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    updateConfig({ tableContainerWidth: v >= 1900 ? 'fluid' : `${v}px` });
                  }}
                  className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer mb-2"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {PRESET_WIDTHS.map((pw) => (
                    <button
                      key={pw.val}
                      onClick={() => updateConfig({ tableContainerWidth: pw.val })}
                      className={`px-2 py-1.5 text-[11px] rounded-md font-medium border transition-all ${
                        config.tableContainerWidth === pw.val
                          ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                      }`}
                    >
                      {pw.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Tamaño de Letra de Celdas (Con accesos directos numéricos) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-semibold flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <Type size={14} className="text-blue-500" />
                    Tamaño de Letra de Celdas
                  </label>
                  <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-md">
                    {config.tableFontSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min="8"
                  max="18"
                  step="1"
                  value={config.tableFontSize}
                  onChange={(e) => updateConfig({ tableFontSize: parseInt(e.target.value, 10) })}
                  className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                {/* Accesos rápidos de tamaño de celdas */}
                <div className="flex items-center justify-between gap-1 mt-2">
                  {[9, 10, 11, 12, 13, 14, 16].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateConfig({ tableFontSize: sz })}
                      className={`flex-1 py-1 rounded text-[10px] font-mono font-bold transition-all border ${
                        config.tableFontSize === sz
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
                      }`}
                    >
                      {sz}px
                    </button>
                  ))}
                </div>
              </div>

              {/* 3.1 Tamaño de Letra de Encabezados (Títulos) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-semibold flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <Heading size={14} className="text-blue-500" />
                    Tamaño de Letra de Encabezados
                  </label>
                  <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-md">
                    {config.tableHeaderFontSize ?? 11}px
                  </span>
                </div>
                <input
                  type="range"
                  min="8"
                  max="18"
                  step="1"
                  value={config.tableHeaderFontSize ?? 11}
                  onChange={(e) => updateConfig({ tableHeaderFontSize: parseInt(e.target.value, 10) })}
                  className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <div className="flex items-center justify-between gap-1 mt-2">
                  {[8, 9, 10, 11, 12, 14, 16].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateConfig({ tableHeaderFontSize: sz })}
                      className={`flex-1 py-1 rounded text-[10px] font-mono font-bold transition-all border ${
                        (config.tableHeaderFontSize ?? 11) === sz
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
                      }`}
                    >
                      {sz}px
                    </button>
                  ))}
                </div>
              </div>

              {/* 3.2 Altura de Fila (Padding Vertical de Filas) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-semibold flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <Sliders size={14} className="text-blue-500" />
                    Padding Vertical de Filas (Alto)
                  </label>
                  <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-md">
                    {config.tableCellPaddingY ?? 2}px
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="1"
                  value={config.tableCellPaddingY ?? 2}
                  onChange={(e) => updateConfig({ tableCellPaddingY: parseInt(e.target.value, 10) })}
                  className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <div className="flex items-center justify-between gap-1 mt-2">
                  {[
                    { sz: 0, label: '0px Ultra' },
                    { sz: 1, label: '1px Min' },
                    { sz: 2, label: '2px Norm' },
                    { sz: 4, label: '4px Med' },
                    { sz: 6, label: '6px Alto' },
                  ].map((item) => (
                    <button
                      key={item.sz}
                      type="button"
                      onClick={() => updateConfig({ tableCellPaddingY: item.sz })}
                      className={`flex-1 py-1 rounded text-[9px] font-mono font-bold transition-all border ${
                        (config.tableCellPaddingY ?? 2) === item.sz
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Títulos de Tabla & Encabezados */}
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
                <span className="font-semibold block text-slate-800 dark:text-slate-200">
                  Estilo de Encabezados de Tabla
                </span>
                
                {/* Negrita & Subrayado */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateConfig({ tableHeaderBold: !config.tableHeaderBold })}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md border text-[11px] font-semibold transition-all ${
                      config.tableHeaderBold
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Bold size={13} />
                    Negrita (Bold)
                  </button>

                  <button
                    onClick={() => updateConfig({ tableHeaderUnderline: !config.tableHeaderUnderline })}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md border text-[11px] font-semibold transition-all ${
                      config.tableHeaderUnderline
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Underline size={13} />
                    Subrayado
                  </button>
                </div>

                {/* Color de Fondo de Encabezados Adaptable a Claro y Oscuro */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Color Sólido Adaptable (Claro / Oscuro)
                    </span>
                    <span className="text-[9px] text-slate-400">Opacidad 100%</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {PRESET_HEADER_PALETTES.map((c, i) => {
                      const isSelected = config.tableHeaderBgLight === c.light && config.tableHeaderBgDark === c.dark;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => updateConfig({ tableHeaderBgLight: c.light, tableHeaderBgDark: c.dark })}
                          className={`h-9 rounded-md border relative overflow-hidden transition-all flex flex-col justify-end p-1 text-left ${
                            isSelected ? 'ring-2 ring-blue-500 scale-102 shadow-md' : 'border-slate-200 dark:border-slate-700 hover:scale-102'
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${c.light} 50%, ${c.dark} 50%)`
                          }}
                          title={`${c.label} (Claro: ${c.light} | Oscuro: ${c.dark})`}
                        >
                          {isSelected && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                              <Check size={10} />
                            </span>
                          )}
                          <span className="text-[8px] font-bold px-1 rounded bg-black/60 text-white w-max backdrop-blur-xs">
                            {c.label.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 5. Resaltador de Filas y Columnas (Crosshair) Adaptable */}
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold block text-slate-800 dark:text-slate-200">
                      Resaltador Cruzado (Fila y Columna)
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Cursor dinámico adaptado a Claro y Oscuro
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.tableCrosshairEnabled}
                    onChange={(e) => updateConfig({ tableCrosshairEnabled: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded-sm accent-blue-600 cursor-pointer"
                  />
                </div>

                {config.tableCrosshairEnabled && (
                  <div>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5 block">
                      Tono de Resaltado (Brillo equilibrado en ambos temas)
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {PRESET_CROSSHAIR_COLORS.map((ch, idx) => {
                        const isSelected = 
                          config.tableCrosshairColorLight === ch.light || 
                          config.tableCrosshairColor === ch.light ||
                          config.tableCrosshairColor === ch.dark;

                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              updateConfig({ 
                                tableCrosshairColor: theme === 'dark' ? ch.dark : ch.light,
                                tableCrosshairColorLight: ch.light,
                                tableCrosshairColorDark: ch.dark
                              });
                            }}
                            className={`px-2 py-1.5 text-[10px] rounded-md font-medium border flex items-center justify-center gap-1.5 transition-all ${
                              isSelected
                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold shadow-xs'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                            }`}
                          >
                            <span 
                              className="w-2.5 h-2.5 rounded-full inline-block shadow-xs"
                              style={{ backgroundColor: ch.color }}
                            />
                            <span className="truncate">{ch.label.split(' ')[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 6. Bordes y Cuadrícula de la Tabla (Vertical, Horizontal y Encabezados) */}
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold block text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Grid size={14} className="text-blue-500" />
                      Bordes y Cuadrícula
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Líneas divisorias y persistencia al scroll
                    </span>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {/* Cuadrícula Vertical */}
                  <label className="flex items-center justify-between p-2 rounded-md bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 transition-colors">
                    <div className="flex items-center gap-2">
                      <Columns size={14} className="text-blue-500" />
                      <div>
                        <span className="text-[11px] font-semibold block text-slate-800 dark:text-slate-200">
                          Cuadrícula Vertical
                        </span>
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 block">
                          Bordes divisorios entre columnas
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.tableGridVertical !== false}
                      onChange={(e) => updateConfig({ tableGridVertical: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded-sm accent-blue-600 cursor-pointer"
                    />
                  </label>

                  {/* Cuadrícula Horizontal */}
                  <label className="flex items-center justify-between p-2 rounded-md bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 transition-colors">
                    <div className="flex items-center gap-2">
                      <Rows size={14} className="text-blue-500" />
                      <div>
                        <span className="text-[11px] font-semibold block text-slate-800 dark:text-slate-200">
                          Cuadrícula Horizontal
                        </span>
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 block">
                          Líneas divisorias entre filas
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.tableGridHorizontal !== false}
                      onChange={(e) => updateConfig({ tableGridHorizontal: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded-sm accent-blue-600 cursor-pointer"
                    />
                  </label>

                  {/* Cuadrícula Completa en Encabezados */}
                  <label className="flex items-center justify-between p-2 rounded-md bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 transition-colors">
                    <div className="flex items-center gap-2">
                      <Table size={14} className="text-blue-500" />
                      <div>
                        <span className="text-[11px] font-semibold block text-slate-800 dark:text-slate-200">
                          Cuadrícula en Encabezados
                        </span>
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 block">
                          Bordes fijos que nunca se borran con el scroll
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={config.tableGridHeaders !== false}
                      onChange={(e) => updateConfig({ tableGridHeaders: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded-sm accent-blue-600 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

            </div>

            {/* Footer con opciones de Restaurar individual o Copiar a todas */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#152342] flex flex-col gap-2.5 flex-shrink-0">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={resetConfig}
                  className="flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  title="Restaurar solo la configuración de esta tabla"
                >
                  <RotateCcw size={13} />
                  Restaurar esta tabla
                </button>

                <button
                  type="button"
                  onClick={handleApplyToAll}
                  className="flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                  title="Copiar las dimensiones y diseño de esta tabla a todas las demás"
                >
                  {copiedSuccess ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                  <span>{copiedSuccess ? '¡Copiado a todas!' : 'Copiar a todas'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsTableSettingsOpen(false)}
                className="w-full py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs shadow-sm transition-all active:scale-95 text-center"
              >
                Cerrar y Aplicar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
