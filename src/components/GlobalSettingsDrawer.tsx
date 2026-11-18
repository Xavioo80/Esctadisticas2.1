'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  useGlobalConfig,
  SIDEBAR_LIGHT_PRESETS,
  SIDEBAR_DARK_PRESETS,
} from '@/context/GlobalConfigContext';
import {
  X,
  RotateCcw,
  Palette,
  Type,
  Layout,
  Sparkles,
  ExternalLink,
  Sun,
  Moon,
} from 'lucide-react';

export default function GlobalSettingsDrawer() {
  const pathname = usePathname();
  const { config, updateConfig, resetUiConfig, isSettingsOpen, setIsSettingsOpen } = useGlobalConfig();
  const [userRole, setUserRole] = useState<string>('');

  useEffect(() => {
    if (pathname === '/login') {
      setUserRole('');
      return;
    }
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        setUserRole(String(data?.user?.role || '').toLowerCase());
      })
      .catch(() => {
        if (active) setUserRole('');
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  if (pathname === '/login' || userRole !== 'administrador' || !isSettingsOpen) return null;

  const FONTS = [
    { label: 'Outfit Premium', val: 'Outfit' },
    { label: 'Arial Clásica', val: 'Arial' },
    { label: 'Arial Nova', val: 'Arial Nova' },
    { label: 'Calibri Office', val: 'Calibri' },
    { label: 'Tahoma Compacta', val: 'Tahoma' },
    { label: 'Times New Roman', val: 'Times New Roman' },
    { label: 'Segoe UI Windows', val: 'Segoe UI' },
    { label: 'Verdana Nítida', val: 'Verdana' },
    { label: 'Inter Modern', val: 'Inter' },
    { label: 'Plus Jakarta Sans', val: 'Plus Jakarta Sans' },
    { label: 'Manrope Data', val: 'Manrope' },
    { label: 'DM Sans Clean', val: 'DM Sans' },
    { label: 'Space Grotesk', val: 'Space Grotesk' },
    { label: 'Roboto Clean', val: 'Roboto' },
    { label: 'Open Sans', val: 'Open Sans' },
    { label: 'Montserrat', val: 'Montserrat' },
    { label: 'Nunito Soft', val: 'Nunito' },
    { label: 'Poppins Geométrico', val: 'Poppins' },
    { label: 'IBM Plex Sans', val: 'IBM Plex Sans' },
    { label: 'Lexend Lectura', val: 'Lexend' },
    { label: 'Atkinson Accesible', val: 'Atkinson Hyperlegible' },
    { label: 'JetBrains Mono', val: 'JetBrains Mono' },
    { label: 'Fira Code', val: 'Fira Code' },
  ];

  const HEADER_PRESETS = [
    { label: 'Por Defecto', bg: '' },
    { label: 'Blanco Nieve', bg: '#ffffff' },
    { label: 'Pizarra Claro', bg: '#f8fafc' },
    { label: 'Azul Tenue', bg: '#eff6ff' },
    { label: 'Gris Oscuro UI', bg: '#111c34' },
    { label: 'Profundo Midnight', bg: '#0b1120' },
  ];

  const FOOTER_PRESETS = [
    { label: 'Por Defecto', bg: '' },
    { label: 'Superficie Elevada', bg: '#ffffff' },
    { label: 'Contraste Tenue', bg: '#f1f5f9' },
    { label: 'Oscuro Integrado', bg: '#0f172a' },
  ];

  const cleanCurrentFont = config.fontFamily.replace(/['"]/g, '').split(',')[0].trim();

  return (
    <div className="fixed inset-0 z-[90] overflow-hidden flex justify-end pointer-events-none no-print print:hidden">
      {/* Backdrop transparente para ver los cambios en tiempo real */}
      <div
        className="fixed inset-0 bg-transparent pointer-events-auto transition-opacity"
        onClick={() => setIsSettingsOpen(false)}
      />

      <div
        className="relative w-full max-w-md h-full bg-white dark:bg-[#111c34] text-slate-800 dark:text-slate-100 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col z-10 overflow-y-auto pointer-events-auto"
        style={{ animation: 'slideInRight 0.22s cubic-bezier(0.22, 1, 0.36, 1)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#152342] sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Sparkles size={17} />
            </div>
            <div>
              <h3 className="text-sm font-bold leading-tight">Personalización del Sistema</h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                Aplicación instantánea en tiempo real
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsSettingsOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Controls */}
        <div className="p-5 space-y-6 flex-1 text-xs">
          <Link
            href="/customization"
            onClick={() => setIsSettingsOpen(false)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
          >
            <span>Abrir Panel Completo de Personalización</span>
            <ExternalLink size={14} />
          </Link>

          {/* 1. Temas Predeterminados del Sidebar (Modo Claro) */}
          <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/35 border border-slate-200 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-bold flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                <Sun size={14} className="text-amber-500" />
                Tema del Sidebar (Modo Claro)
              </label>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 font-semibold">
                Light
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SIDEBAR_LIGHT_PRESETS.map((preset) => {
                const isSelected =
                  (config.sidebarLightPreset || 'blanco_ejecutivo') === preset.id &&
                  !config.sidebarLightCustomBg &&
                  !config.sidebarCustomBg;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      updateConfig({
                        sidebarLightPreset: preset.id,
                        sidebarLightCustomBg: '',
                        sidebarLightActiveBg: '',
                        sidebarLightActiveText: '',
                        sidebarLightFooterBg: '',
                        sidebarCustomBg: '',
                        footerCustomBg: '',
                      })
                    }
                    className={`p-2 rounded-lg border flex items-center gap-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-900/30 ring-2 ring-blue-500/20 font-bold'
                        : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 bg-white dark:bg-slate-900/60'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-md border shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: preset.bg, borderColor: preset.border }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: preset.activeBar }}
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] truncate text-slate-800 dark:text-slate-200">
                        {preset.name}
                      </div>
                      <div className="text-[9px] text-slate-400 truncate">{preset.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            {/* Color personalizado modo claro */}
            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                  Fondo Libre (Modo Claro):
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={config.sidebarLightCustomBg || '#ffffff'}
                    onChange={(e) => updateConfig({ sidebarLightCustomBg: e.target.value, sidebarCustomBg: '' })}
                    className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-white"
                    title="Elegir color de fondo para Modo Claro"
                  />
                  {config.sidebarLightCustomBg && (
                    <button
                      type="button"
                      onClick={() => updateConfig({ sidebarLightCustomBg: '' })}
                      className="text-[10px] px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 cursor-pointer"
                    >
                      Usar Tema
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                  Footer del Sidebar (Claro):
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={config.sidebarLightFooterBg || '#f8fafc'}
                    onChange={(e) => updateConfig({ sidebarLightFooterBg: e.target.value, footerCustomBg: '' })}
                    className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-white"
                    title="Elegir color del footer del sidebar en Modo Claro"
                  />
                  {config.sidebarLightFooterBg && (
                    <button
                      type="button"
                      onClick={() => updateConfig({ sidebarLightFooterBg: '' })}
                      className="text-[10px] px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 cursor-pointer"
                    >
                      Usar Tema
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Temas Predeterminados del Sidebar (Modo Oscuro) */}
          <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/35 border border-slate-200 dark:border-slate-700/80 space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-bold flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                <Moon size={14} className="text-indigo-500" />
                Tema del Sidebar (Modo Oscuro)
              </label>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold">
                Dark
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SIDEBAR_DARK_PRESETS.map((preset) => {
                const isSelected =
                  (config.sidebarDarkPreset || 'obsidiana_imperial') === preset.id &&
                  !config.sidebarDarkCustomBg &&
                  !config.sidebarCustomBg;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      updateConfig({
                        sidebarDarkPreset: preset.id,
                        sidebarDarkCustomBg: '',
                        sidebarDarkActiveBg: '',
                        sidebarDarkActiveText: '',
                        sidebarDarkFooterBg: '',
                        sidebarCustomBg: '',
                        footerCustomBg: '',
                      })
                    }
                    className={`p-2 rounded-lg border flex items-center gap-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-900/30 ring-2 ring-blue-500/20 font-bold'
                        : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 bg-white dark:bg-slate-900/60'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-md border shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: preset.bg, borderColor: preset.border }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: preset.activeBar }}
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] truncate text-slate-800 dark:text-slate-200">
                        {preset.name}
                      </div>
                      <div className="text-[9px] text-slate-400 truncate">{preset.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>
            {/* Color personalizado modo oscuro */}
            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                  Fondo Libre (Modo Oscuro):
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={config.sidebarDarkCustomBg || '#0f172a'}
                    onChange={(e) => updateConfig({ sidebarDarkCustomBg: e.target.value, sidebarCustomBg: '' })}
                    className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-slate-900"
                    title="Elegir color de fondo para Modo Oscuro"
                  />
                  {config.sidebarDarkCustomBg && (
                    <button
                      type="button"
                      onClick={() => updateConfig({ sidebarDarkCustomBg: '' })}
                      className="text-[10px] px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 cursor-pointer"
                    >
                      Usar Tema
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
                  Footer del Sidebar (Oscuro):
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={config.sidebarDarkFooterBg || '#090d16'}
                    onChange={(e) => updateConfig({ sidebarDarkFooterBg: e.target.value, footerCustomBg: '' })}
                    className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-slate-900"
                    title="Elegir color del footer del sidebar en Modo Oscuro"
                  />
                  {config.sidebarDarkFooterBg && (
                    <button
                      type="button"
                      onClick={() => updateConfig({ sidebarDarkFooterBg: '' })}
                      className="text-[10px] px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 cursor-pointer"
                    >
                      Usar Tema
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Tipografía Global del Proyecto */}
          <div>
            <label className="font-semibold flex items-center gap-2 mb-2 text-slate-800 dark:text-slate-200">
              <Type size={14} className="text-blue-500" />
              Tipografía Global del Proyecto
            </label>
            <div className="grid grid-cols-2 gap-2">
              {FONTS.map((f) => (
                <button
                  key={f.val}
                  onClick={() => updateConfig({ fontFamily: f.val })}
                  className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                    cleanCurrentFont === f.val
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold'
                      : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                  style={{ fontFamily: f.val }}
                >
                  <div className="text-[11px] truncate">{f.label}</div>
                  <div className="text-[9px] text-slate-400 opacity-80">Aa Bb Gg 123</div>
                </button>
              ))}
            </div>
          </div>

          {/* 4. Tamaños de Tipografía */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-4">
            <span className="font-bold text-slate-900 dark:text-white block">
              Escala de Tamaños de Letra
            </span>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Tamaño de Títulos (H1)
                </span>
                <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-xs">
                  {config.fontSizeTitle}px
                </span>
              </div>
              <input
                type="range"
                min="16"
                max="36"
                step="1"
                value={config.fontSizeTitle}
                onChange={(e) => updateConfig({ fontSizeTitle: parseInt(e.target.value, 10) })}
                className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Tamaño de Subtítulos
                </span>
                <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-xs">
                  {config.fontSizeSubtitle}px
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="22"
                step="1"
                value={config.fontSizeSubtitle}
                onChange={(e) => updateConfig({ fontSizeSubtitle: parseInt(e.target.value, 10) })}
                className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Tamaño General de Texto (Body)
                </span>
                <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-xs">
                  {config.fontSizeBase}px
                </span>
              </div>
              <input
                type="range"
                min="12"
                max="20"
                step="1"
                value={config.fontSizeBase}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  updateConfig({
                    fontSizeBase: val,
                    fontSizeScale: `${val}px`,
                    fontSizeTitle: Math.min(36, Math.max(16, Math.round(val * 1.25))),
                    fontSizeSubtitle: Math.min(22, Math.max(10, Math.round(val * 0.85))),
                  });
                }}
                className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* 5. Colores del Header / Navbar */}
          <div>
            <label className="font-semibold flex items-center gap-2 mb-2 text-slate-800 dark:text-slate-200">
              <Palette size={14} className="text-blue-500" />
              Color del Encabezado Superior (Header)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {HEADER_PRESETS.map((hd) => (
                <button
                  key={hd.label}
                  onClick={() => updateConfig({ headerCustomBg: hd.bg })}
                  className={`p-2 rounded-lg border flex items-center gap-2 transition-all cursor-pointer ${
                    config.headerCustomBg === hd.bg
                      ? 'border-blue-600 ring-2 ring-blue-500/30 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full inline-block border border-slate-300 dark:border-slate-600 shrink-0"
                    style={{ backgroundColor: hd.bg || '#ffffff' }}
                  />
                  <span className="text-[10px] truncate">{hd.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 6. Colores del Footer */}
          <div>
            <label className="font-semibold flex items-center gap-2 mb-2 text-slate-800 dark:text-slate-200">
              <Layout size={14} className="text-blue-500" />
              Color del Pie de Página (Footer)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {FOOTER_PRESETS.map((ft) => (
                <button
                  key={ft.label}
                  onClick={() =>
                    updateConfig({
                      footerCustomBg: ft.bg,
                      sidebarLightFooterBg: '',
                      sidebarDarkFooterBg: '',
                    })
                  }
                  className={`p-2 rounded-lg border flex items-center gap-2 transition-all cursor-pointer ${
                    config.footerCustomBg === ft.bg
                      ? 'border-blue-600 ring-2 ring-blue-500/30 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full inline-block border border-slate-300 dark:border-slate-600 shrink-0"
                    style={{ backgroundColor: ft.bg || '#f8fafc' }}
                  />
                  <span className="text-[10px] truncate">{ft.label}</span>
                </button>
              ))}
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Color libre del Footer:
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={config.footerCustomBg || '#0f172a'}
                  onChange={(e) =>
                    updateConfig({
                      footerCustomBg: e.target.value,
                      sidebarLightFooterBg: '',
                      sidebarDarkFooterBg: '',
                    })
                  }
                  className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-white"
                  title="Elegir color libre para Footer"
                />
                {config.footerCustomBg && (
                  <button
                    type="button"
                    onClick={() => updateConfig({ footerCustomBg: '' })}
                    className="text-[10px] px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 cursor-pointer"
                  >
                    Tema
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#152342] flex items-center justify-between sticky bottom-0 z-20">
          <button
            onClick={resetUiConfig}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            Restablecer Valores
          </button>

          <button
            onClick={() => setIsSettingsOpen(false)}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm transition-all cursor-pointer"
          >
            Listo / Guardar
          </button>
        </div>
      </div>
    </div>
  );
}
