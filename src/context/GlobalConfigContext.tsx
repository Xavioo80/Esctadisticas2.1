'use client';

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { usePathname } from 'next/navigation';

export interface TableConfig {
  tableFontSize: number; // e.g. 13.5 (px)
  tableHeaderFontSize?: number; // e.g. 12 (px)
  tableHeaderBgLight: string;
  tableHeaderBgDark: string;
  tableHeaderTextColor: string;
  tableHeaderBold: boolean;
  tableHeaderUnderline: boolean;
  tableCrosshairEnabled: boolean;
  tableCrosshairColor: string; // rgba or hex
  tableCrosshairColorLight?: string;
  tableCrosshairColorDark?: string;
  tableContainerWidth: string; // 'fluid' | '1800px' | '1600px' | '1400px' | '1200px'
  tableDensity: 'compact' | 'normal' | 'spacious';
  tableCellPaddingY: number; // e.g. 0 to 8 (px)
  tableGridVertical: boolean; // vertical column borders
  tableGridHorizontal: boolean; // horizontal row borders
  tableGridHeaders: boolean; // full grid borders on thead th
}

export interface TableMeta {
  key: string;
  name: string;
  description?: string;
  defaultConfig?: Partial<TableConfig>;
}

export const TABLE_METADATA: Record<string, TableMeta> = {
  '/informes/hora-medico': {
    key: 'hora_medico',
    name: 'Informe Hora Médico',
    description: 'Producción y Rendimiento Médico (26 columnas)',
    defaultConfig: {
      tableFontSize: 12.5,
      tableHeaderFontSize: 11.5,
      tableCellPaddingY: 3,
    },
  },
  '/informes/hora-medico/observaciones': {
    key: 'hora_medico_observaciones',
    name: 'Observaciones de Rendimiento',
    description: 'Observaciones y comentarios individuales por médico',
    defaultConfig: {
      tableFontSize: 13.5,
      tableHeaderFontSize: 12,
      tableCellPaddingY: 4,
    },
  },
  '/ingresos/create': {
    key: 'ingresos_create',
    name: 'Ingresos Diarios / Masivos',
    description: 'Hoja clínica tipo Excel de ingresos diarios',
    defaultConfig: {
      tableFontSize: 13.5,
      tableHeaderFontSize: 12,
      tableCellPaddingY: 3,
    },
  },
  '/tables': {
    key: 'registros_globales',
    name: 'Registros Globales AT1',
    description: 'Tabla principal de expedientes y atenciones',
    defaultConfig: {
      tableFontSize: 13.5,
      tableHeaderFontSize: 12,
      tableCellPaddingY: 3,
    },
  },
  '/informes/atenciones': {
    key: 'informe_atenciones',
    name: 'Informe de Atenciones',
    description: 'Consolidado estadístico de atenciones médicas',
  },
  '/informes/implantes': {
    key: 'informe_implantes',
    name: 'Informe de Implantes',
    description: 'Planificación familiar e implantes subdérmicos',
  },
  '/informes/morbilidad': {
    key: 'informe_morbilidad',
    name: 'Informe de Morbilidad',
    description: 'Morbilidad ambulatoria y causas principales',
  },
  '/informes/alerta-semanal': {
    key: 'alerta_semanal',
    name: 'Alerta Semanal Epidemiológica',
    description: 'Vigilancia epidemiológica de eventos de notificación',
  },
  '/informes/tb9': {
    key: 'informe_tb9',
    name: 'Informe TB-9',
    description: 'Vigilancia y control de tuberculosis',
  },
  '/informes/sm1-07': {
    key: 'informe_sm1_07',
    name: 'Informe SM1-07',
    description: 'Salud Materna e Infantil SM1-07',
  },
  '/informes/sm2': {
    key: 'informe_sm2',
    name: 'Informe SM2',
    description: 'Salud de la Mujer y Citologías SM2',
  },
  '/informes/sm3-07': {
    key: 'informe_sm3_07',
    name: 'Informe SM3-07',
    description: 'Informe mensual de partos, puerperio y cesáreas',
  },
  '/informes/trans-2': {
    key: 'informe_trans_2',
    name: 'Informe TRANS-2',
    description: 'Enfermedades transmisibles y vigilancia',
  },
  '/informes/its': {
    key: 'informe_its',
    name: 'Informe ITS',
    description: 'Infecciones de transmisión sexual',
  },
  '/informes/at2r-n': {
    key: 'informe_at2rn',
    name: 'Informe AT2R-N',
    description: 'Reporte consolidado mensual AT2R-N',
  },
  '/informesat1': {
    key: 'informe_at1',
    name: 'Informe AT1 Resumen',
    description: 'Resumen consolidado AT1',
  },
  '/notificacion-svs': {
    key: 'notificacion_svs',
    name: 'Notificación Semanal SVS',
    description: 'Vigilancia epidemiológica semanal',
  },
  '/calendario-epi': {
    key: 'calendario_epi',
    name: 'Calendario Epidemiológico',
  },
  '/adulto-mayor': {
    key: 'adulto_mayor',
    name: 'Programa Adulto Mayor',
  },
  '/adolescentes': {
    key: 'adolescentes',
    name: 'Programa Adolescentes',
  },
  '/diagnosticos': {
    key: 'diagnosticos_cie10',
    name: 'Catálogo Diagnósticos CIE-10',
  },
  '/diagnosticos/condicionamientos': {
    key: 'diagnosticos_condicionamientos',
    name: 'Condicionamientos de Diagnósticos',
  },
};

export function resolveTableMeta(pathname: string | null): TableMeta {
  if (!pathname) {
    return { key: 'default_table', name: 'Tabla General' };
  }

  // Exact route match
  if (TABLE_METADATA[pathname]) {
    return TABLE_METADATA[pathname];
  }

  // Prefix match for nested or dynamic paths
  for (const route in TABLE_METADATA) {
    if (pathname.startsWith(route) && route !== '/') {
      return TABLE_METADATA[route];
    }
  }

  // Dynamic friendly name fallback
  const clean = pathname.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9]/g, '_') || 'tabla_general';
  const prettyName = clean
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    key: clean,
    name: prettyName || 'Tabla General',
    description: `Configuración para ${pathname}`,
  };
}

export const DEFAULT_TABLE_CONFIG: TableConfig = {
  tableFontSize: 13.5,
  tableHeaderFontSize: 12,
  tableHeaderBgLight: '#f1f5f9',
  tableHeaderBgDark: '#161f30',
  tableHeaderTextColor: '#334155',
  tableHeaderBold: true,
  tableHeaderUnderline: false,
  tableCrosshairEnabled: true,
  tableCrosshairColor: 'rgba(77, 124, 254, 0.12)',
  tableCrosshairColorLight: 'rgba(77, 124, 254, 0.12)',
  tableCrosshairColorDark: 'rgba(77, 124, 254, 0.25)',
  tableContainerWidth: 'fluid',
  tableDensity: 'normal',
  tableCellPaddingY: 4,
  tableGridVertical: true,
  tableGridHorizontal: true,
  tableGridHeaders: true,
};

export interface SidebarThemePreset {
  id: string;
  name: string;
  subtitle: string;
  mode: 'light' | 'dark';
  bg: string;
  border: string;
  text: string;
  mutedText: string;
  hoverBg: string;
  activeBg: string;
  activeText: string;
  activeBar: string;
  footerBg: string;
  isDarkSurface: boolean;
}

export const SIDEBAR_LIGHT_PRESETS: SidebarThemePreset[] = [
  {
    id: 'blanco_ejecutivo',
    name: 'Blanco Ejecutivo',
    subtitle: 'Predeterminado limpio',
    mode: 'light',
    bg: '#ffffff',
    border: '#e2e8f0',
    text: '#334155',
    mutedText: '#64748b',
    hoverBg: '#f1f5f9',
    activeBg: '#eff6ff',
    activeText: '#2563eb',
    activeBar: '#2563eb',
    footerBg: '#f8fafc',
    isDarkSurface: false,
  },
  {
    id: 'pizarra_clinico',
    name: 'Pizarra Clínico',
    subtitle: 'Gris hielo hospitalario',
    mode: 'light',
    bg: '#f8fafc',
    border: '#cbd5e1',
    text: '#1e293b',
    mutedText: '#64748b',
    hoverBg: '#e2e8f0',
    activeBg: '#e0f2fe',
    activeText: '#0284c7',
    activeBar: '#0284c7',
    footerBg: '#f1f5f9',
    isDarkSurface: false,
  },
  {
    id: 'azul_cielo',
    name: 'Azul Institucional',
    subtitle: 'Celeste médico suave',
    mode: 'light',
    bg: '#f0f7ff',
    border: '#bfdbfe',
    text: '#1e3a8a',
    mutedText: '#3b82f6',
    hoverBg: '#e0effe',
    activeBg: '#dbeafe',
    activeText: '#1d4ed8',
    activeBar: '#1d4ed8',
    footerBg: '#e6f1fe',
    isDarkSurface: false,
  },
  {
    id: 'menta_salud',
    name: 'Esmeralda Salud',
    subtitle: 'Verde clínico fresco',
    mode: 'light',
    bg: '#f0fdf4',
    border: '#bbf7d0',
    text: '#14532d',
    mutedText: '#16a34a',
    hoverBg: '#dcfce7',
    activeBg: '#d1fae5',
    activeText: '#047857',
    activeBar: '#059669',
    footerBg: '#e6faed',
    isDarkSurface: false,
  },
  {
    id: 'lavanda_sutil',
    name: 'Lavanda Real',
    subtitle: 'Violeta pastel moderno',
    mode: 'light',
    bg: '#f5f3ff',
    border: '#ddd6fe',
    text: '#3b0764',
    mutedText: '#7c3aed',
    hoverBg: '#ede9fe',
    activeBg: '#ddd6fe',
    activeText: '#6d28d9',
    activeBar: '#7c3aed',
    footerBg: '#ede9fe',
    isDarkSurface: false,
  },
  {
    id: 'marfil_calido',
    name: 'Marfil Cálido',
    subtitle: 'Descanso visual cálido',
    mode: 'light',
    bg: '#fafaf9',
    border: '#e7e5e4',
    text: '#292524',
    mutedText: '#78716c',
    hoverBg: '#f5f5f4',
    activeBg: '#ccfbf1',
    activeText: '#0f766e',
    activeBar: '#0d9488',
    footerBg: '#f5f5f4',
    isDarkSurface: false,
  },
  {
    id: 'contraste_navy',
    name: 'Navy Contraste',
    subtitle: 'Sidebar oscuro en modo claro',
    mode: 'light',
    bg: '#0f172a',
    border: '#1e293b',
    text: '#e2e8f0',
    mutedText: '#94a3b8',
    hoverBg: '#1e293b',
    activeBg: 'rgba(59, 130, 246, 0.3)',
    activeText: '#ffffff',
    activeBar: '#60a5fa',
    footerBg: '#090d16',
    isDarkSurface: true,
  },
  {
    id: 'rosa_clinico',
    name: 'Rosa Materno',
    subtitle: 'Pastel suave materno-infantil',
    mode: 'light',
    bg: '#fff1f2',
    border: '#fecdd3',
    text: '#881337',
    mutedText: '#e11d48',
    hoverBg: '#ffe4e6',
    activeBg: '#fecdd3',
    activeText: '#be123c',
    activeBar: '#e11d48',
    footerBg: '#ffe4e6',
    isDarkSurface: false,
  },
  {
    id: 'turquesa_brisa',
    name: 'Turquesa Brisa',
    subtitle: 'Agua marina fresca',
    mode: 'light',
    bg: '#f0fdfa',
    border: '#99f6e4',
    text: '#134e4a',
    mutedText: '#0d9488',
    hoverBg: '#ccfbf1',
    activeBg: '#99f6e4',
    activeText: '#0f766e',
    activeBar: '#0d9488',
    footerBg: '#ccfbf1',
    isDarkSurface: false,
  },
  {
    id: 'ambar_solar',
    name: 'Ámbar Solar',
    subtitle: 'Crema dorado luminoso',
    mode: 'light',
    bg: '#fffbeb',
    border: '#fde68a',
    text: '#78350f',
    mutedText: '#d97706',
    hoverBg: '#fef3c7',
    activeBg: '#fde68a',
    activeText: '#b45309',
    activeBar: '#d97706',
    footerBg: '#fef3c7',
    isDarkSurface: false,
  },
  {
    id: 'indigo_cristal',
    name: 'Índigo Cristal',
    subtitle: 'Azul perla ejecutivo',
    mode: 'light',
    bg: '#eef2ff',
    border: '#c7d2fe',
    text: '#312e81',
    mutedText: '#4f46e5',
    hoverBg: '#e0e7ff',
    activeBg: '#c7d2fe',
    activeText: '#4338ca',
    activeBar: '#4f46e5',
    footerBg: '#e0e7ff',
    isDarkSurface: false,
  },
  {
    id: 'contraste_esmeralda',
    name: 'Esmeralda Contraste',
    subtitle: 'Sidebar verde oscuro en claro',
    mode: 'light',
    bg: '#062019',
    border: '#0d352a',
    text: '#d1fae5',
    mutedText: '#6ee7b7',
    hoverBg: '#0d352a',
    activeBg: 'rgba(16, 185, 129, 0.32)',
    activeText: '#ffffff',
    activeBar: '#10b981',
    footerBg: '#041611',
    isDarkSurface: true,
  },
];

export const SIDEBAR_DARK_PRESETS: SidebarThemePreset[] = [
  {
    id: 'obsidiana_imperial',
    name: 'Obsidiana Imperial',
    subtitle: 'Predeterminado nocturno',
    mode: 'dark',
    bg: '#0f172a',
    border: '#1e293b',
    text: '#e2e8f0',
    mutedText: '#94a3b8',
    hoverBg: 'rgba(30, 41, 59, 0.75)',
    activeBg: 'rgba(59, 130, 246, 0.28)',
    activeText: '#ffffff',
    activeBar: '#60a5fa',
    footerBg: 'rgba(2, 6, 23, 0.5)',
    isDarkSurface: true,
  },
  {
    id: 'medianoche_profundo',
    name: 'Medianoche OLED',
    subtitle: 'Negro abismal de alto contraste',
    mode: 'dark',
    bg: '#070b14',
    border: '#151f32',
    text: '#cbd5e1',
    mutedText: '#64748b',
    hoverBg: 'rgba(21, 31, 50, 0.8)',
    activeBg: 'rgba(99, 102, 241, 0.32)',
    activeText: '#ffffff',
    activeBar: '#818cf8',
    footerBg: '#04070d',
    isDarkSurface: true,
  },
  {
    id: 'azul_real_cis',
    name: 'Azul Real CIS',
    subtitle: 'Azul institucional profundo',
    mode: 'dark',
    bg: '#0c192c',
    border: '#172a46',
    text: '#dbeafe',
    mutedText: '#93c5fd',
    hoverBg: 'rgba(23, 42, 70, 0.85)',
    activeBg: 'rgba(37, 99, 235, 0.38)',
    activeText: '#ffffff',
    activeBar: '#38bdf8',
    footerBg: '#081220',
    isDarkSurface: true,
  },
  {
    id: 'esmeralda_nocturno',
    name: 'Esmeralda Nocturno',
    subtitle: 'Verde quirúrgico oscuro',
    mode: 'dark',
    bg: '#062019',
    border: '#0d352a',
    text: '#d1fae5',
    mutedText: '#6ee7b7',
    hoverBg: 'rgba(13, 53, 42, 0.8)',
    activeBg: 'rgba(16, 185, 129, 0.32)',
    activeText: '#ffffff',
    activeBar: '#10b981',
    footerBg: '#041611',
    isDarkSurface: true,
  },
  {
    id: 'purpura_imperial',
    name: 'Púrpura Imperial',
    subtitle: 'Violeta ejecutivo nocturno',
    mode: 'dark',
    bg: '#130d26',
    border: '#241a45',
    text: '#ede9fe',
    mutedText: '#a78bfa',
    hoverBg: 'rgba(36, 26, 69, 0.8)',
    activeBg: 'rgba(139, 92, 246, 0.35)',
    activeText: '#ffffff',
    activeBar: '#a855f7',
    footerBg: '#0c0819',
    isDarkSurface: true,
  },
  {
    id: 'grafito_carbon',
    name: 'Grafito Carbón',
    subtitle: 'Gris neutro profesional',
    mode: 'dark',
    bg: '#18181b',
    border: '#27272a',
    text: '#e4e4e7',
    mutedText: '#a1a1aa',
    hoverBg: '#27272a',
    activeBg: 'rgba(59, 130, 246, 0.3)',
    activeText: '#ffffff',
    activeBar: '#3b82f6',
    footerBg: '#121215',
    isDarkSurface: true,
  },
  {
    id: 'oceano_abismal',
    name: 'Océano Abismal',
    subtitle: 'Cian petróleo profundo',
    mode: 'dark',
    bg: '#08202b',
    border: '#103747',
    text: '#cffafe',
    mutedText: '#67e8f9',
    hoverBg: 'rgba(16, 55, 71, 0.8)',
    activeBg: 'rgba(6, 182, 212, 0.32)',
    activeText: '#ffffff',
    activeBar: '#06b6d4',
    footerBg: '#05161e',
    isDarkSurface: true,
  },
  {
    id: 'carmesi_nocturno',
    name: 'Carmesí Nocturno',
    subtitle: 'Burdeos profundo elegante',
    mode: 'dark',
    bg: '#1f0913',
    border: '#3b1124',
    text: '#ffe4e6',
    mutedText: '#fda4af',
    hoverBg: 'rgba(59, 17, 36, 0.8)',
    activeBg: 'rgba(225, 29, 72, 0.34)',
    activeText: '#ffffff',
    activeBar: '#f43f5e',
    footerBg: '#15050c',
    isDarkSurface: true,
  },
  {
    id: 'ambar_imperial',
    name: 'Ámbar Imperial',
    subtitle: 'Bronce y oro nocturno',
    mode: 'dark',
    bg: '#1c1306',
    border: '#36250c',
    text: '#fef3c7',
    mutedText: '#fcd34d',
    hoverBg: 'rgba(54, 37, 12, 0.8)',
    activeBg: 'rgba(245, 158, 11, 0.32)',
    activeText: '#ffffff',
    activeBar: '#f59e0b',
    footerBg: '#120c03',
    isDarkSurface: true,
  },
  {
    id: 'indigo_cosmos',
    name: 'Índigo Cosmos',
    subtitle: 'Azul estelar profundo',
    mode: 'dark',
    bg: '#0d0f2b',
    border: '#1c2052',
    text: '#e0e7ff',
    mutedText: '#a5b4fc',
    hoverBg: 'rgba(28, 32, 82, 0.8)',
    activeBg: 'rgba(99, 102, 241, 0.35)',
    activeText: '#ffffff',
    activeBar: '#6366f1',
    footerBg: '#08091c',
    isDarkSurface: true,
  },
  {
    id: 'turquesa_boreal',
    name: 'Turquesa Boreal',
    subtitle: 'Verde-cian polar oscuro',
    mode: 'dark',
    bg: '#042222',
    border: '#0b3d3d',
    text: '#ccfbf1',
    mutedText: '#5eead4',
    hoverBg: 'rgba(11, 61, 61, 0.8)',
    activeBg: 'rgba(20, 184, 166, 0.32)',
    activeText: '#ffffff',
    activeBar: '#14b8a6',
    footerBg: '#021717',
    isDarkSurface: true,
  },
  {
    id: 'pizarra_titanio',
    name: 'Pizarra Titanio',
    subtitle: 'Gris azulado metálico',
    mode: 'dark',
    bg: '#111827',
    border: '#1f2937',
    text: '#f3f4f6',
    mutedText: '#9ca3af',
    hoverBg: 'rgba(31, 41, 55, 0.85)',
    activeBg: 'rgba(56, 189, 248, 0.3)',
    activeText: '#ffffff',
    activeBar: '#0ea5e9',
    footerBg: '#0b0f19',
    isDarkSurface: true,
  },
];

export interface GlobalUIConfig {
  // Typography
  fontFamily: string;
  fontSizeTitle: number;
  fontSizeSubtitle: number;
  fontSizeBase: number;
  fontSizeScale: string; // '13px' | '14px' | '15px' | '16px' | '18px' | '20px'
  globalFontWeight: 'normal' | 'semibold' | 'bold';

  // Theme & Palette (from customization.blade.php)
  palette:
    | 'default'
    | 'gray'
    | 'darkgray'
    | 'ocean'
    | 'cobalt'
    | 'cyan'
    | 'teal'
    | 'emerald'
    | 'violet'
    | 'indigo'
    | 'fuchsia'
    | 'rose'
    | 'crimson'
    | 'amber';
  containerWidth: 'fluid' | 'wide' | 'standard' | 'compact';
  resolutionScale: 'auto' | '85%' | '90%' | '95%' | '100%' | '110%' | '120%';

  // Sidebar Customization (Light & Dark presets + custom colors)
  sidebarTheme: string; // 'auto' | 'light' | 'dark'
  sidebarLightPreset: string;
  sidebarDarkPreset: string;
  sidebarLightCustomBg?: string;
  sidebarLightActiveBg?: string;
  sidebarLightActiveText?: string;
  sidebarLightFooterBg?: string;
  sidebarDarkCustomBg?: string;
  sidebarDarkActiveBg?: string;
  sidebarDarkActiveText?: string;
  sidebarDarkFooterBg?: string;
  sidebarCustomBg?: string;
  sidebarActiveBg: string;
  sidebarActiveText: string;
  sidebarGroupTitleColor: string;
  sidebarGroupTitleFontWeight: 'normal' | 'semibold' | 'bold';
  sidebarPaddingDensity: 'compact' | 'normal' | 'spacious';
  sidebarItemFontSize: '12px' | '13px' | '14px' | '15px' | '16px';
  sidebarItemFontWeight: 'normal' | 'medium' | 'semibold' | 'bold';
  sidebarCollapsed: boolean;

  // Header & Footer Customization
  headerTheme: string;
  headerCustomBg?: string;
  footerTheme: string;
  footerCustomBg?: string;
  showHeaderSearch: boolean;
  searchMode: 'expanded' | 'icon';
  showHeaderNotifications: boolean;
}

export const DEFAULT_UI_CONFIG: GlobalUIConfig = {
  fontFamily: 'Plus Jakarta Sans',
  fontSizeTitle: 22,
  fontSizeSubtitle: 13,
  fontSizeBase: 15,
  fontSizeScale: '15px',
  globalFontWeight: 'normal',

  palette: 'default',
  containerWidth: 'fluid',
  resolutionScale: '100%',

  sidebarTheme: 'auto',
  sidebarLightPreset: 'blanco_ejecutivo',
  sidebarDarkPreset: 'obsidiana_imperial',
  sidebarLightCustomBg: '',
  sidebarLightActiveBg: '',
  sidebarLightActiveText: '',
  sidebarLightFooterBg: '',
  sidebarDarkCustomBg: '',
  sidebarDarkActiveBg: '',
  sidebarDarkActiveText: '',
  sidebarDarkFooterBg: '',
  sidebarCustomBg: '',
  sidebarActiveBg: '',
  sidebarActiveText: '',
  sidebarGroupTitleColor: '#94a3b8',
  sidebarGroupTitleFontWeight: 'semibold',
  sidebarPaddingDensity: 'normal',
  sidebarItemFontSize: '14px',
  sidebarItemFontWeight: 'medium',
  sidebarCollapsed: false,

  headerTheme: 'default',
  headerCustomBg: '',
  footerTheme: 'default',
  footerCustomBg: '',
  showHeaderSearch: false,
  searchMode: 'expanded',
  showHeaderNotifications: true,
};

export type GlobalConfig = GlobalUIConfig & TableConfig;

export const DEFAULT_CONFIG: GlobalConfig = {
  ...DEFAULT_UI_CONFIG,
  ...DEFAULT_TABLE_CONFIG,
};

interface GlobalConfigContextType {
  config: GlobalConfig;
  activeTableMeta: TableMeta;
  activeTableKey: string;
  updateConfig: (partial: Partial<GlobalConfig>) => void;
  resetConfig: () => void;
  resetUiConfig: () => void;
  applyToAllTables: () => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  isTableSettingsOpen: boolean;
  setIsTableSettingsOpen: (open: boolean) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  isHydrated: boolean;
}

const GlobalConfigContext = createContext<GlobalConfigContextType>({
  config: DEFAULT_CONFIG,
  activeTableMeta: { key: 'default_table', name: 'Tabla General' },
  activeTableKey: 'default_table',
  updateConfig: () => {},
  resetConfig: () => {},
  resetUiConfig: () => {},
  applyToAllTables: () => {},
  isSettingsOpen: false,
  setIsSettingsOpen: () => {},
  isTableSettingsOpen: false,
  setIsTableSettingsOpen: () => {},
  sidebarCollapsed: false,
  setSidebarCollapsed: () => {},
  isHydrated: false,
});

const PALETTE_COLORS: Record<string, { primary: string; hover: string; light: string; rgb: string }> = {
  default: { primary: '#465fff', hover: '#3641f5', light: 'rgba(70, 95, 255, 0.12)', rgb: '70, 95, 255' },
  gray: { primary: '#475569', hover: '#334155', light: 'rgba(71, 85, 105, 0.12)', rgb: '71, 85, 105' },
  darkgray: { primary: '#334155', hover: '#1e293b', light: 'rgba(51, 65, 85, 0.15)', rgb: '51, 65, 85' },
  ocean: { primary: '#0284c7', hover: '#0369a1', light: 'rgba(2, 132, 199, 0.12)', rgb: '2, 132, 199' },
  cobalt: { primary: '#1d4ed8', hover: '#1e40af', light: 'rgba(29, 78, 216, 0.12)', rgb: '29, 78, 216' },
  cyan: { primary: '#0891b2', hover: '#0e7490', light: 'rgba(8, 145, 178, 0.12)', rgb: '8, 145, 178' },
  teal: { primary: '#0d9488', hover: '#0f766e', light: 'rgba(13, 148, 136, 0.12)', rgb: '13, 148, 136' },
  emerald: { primary: '#059669', hover: '#047857', light: 'rgba(5, 150, 105, 0.12)', rgb: '5, 150, 105' },
  violet: { primary: '#7c3aed', hover: '#6d28d9', light: 'rgba(124, 58, 237, 0.12)', rgb: '124, 58, 237' },
  indigo: { primary: '#4f46e5', hover: '#4338ca', light: 'rgba(79, 70, 229, 0.12)', rgb: '79, 70, 229' },
  fuchsia: { primary: '#c026d3', hover: '#a21caf', light: 'rgba(192, 38, 211, 0.12)', rgb: '192, 38, 211' },
  rose: { primary: '#e11d48', hover: '#be123c', light: 'rgba(225, 29, 72, 0.12)', rgb: '225, 29, 72' },
  crimson: { primary: '#dc2626', hover: '#b91c1c', light: 'rgba(220, 38, 38, 0.12)', rgb: '220, 38, 38' },
  amber: { primary: '#d97706', hover: '#b45309', light: 'rgba(217, 119, 6, 0.12)', rgb: '217, 119, 6' },
};

function PathnameSync({ onPathnameChange }: { onPathnameChange: (pathname: string | null) => void }) {
  const pathname = usePathname();
  useEffect(() => {
    onPathnameChange(pathname);
  }, [pathname, onPathnameChange]);
  return null;
}

export const GlobalConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [pathname, setPathname] = useState<string | null>(null);
  const activeTableMeta = useMemo(() => resolveTableMeta(pathname), [pathname]);
  const activeTableKey = activeTableMeta.key;

  const [uiConfig, setUiConfig] = useState<GlobalUIConfig>(DEFAULT_UI_CONFIG);
  const [tableConfigs, setTableConfigs] = useState<Record<string, TableConfig>>({});
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isTableSettingsOpen, setIsTableSettingsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Load UI config once
  useEffect(() => {
    try {
      const storedUi = localStorage.getItem('cis_global_config_v3');
      if (storedUi) {
        const parsed = JSON.parse(storedUi);
        setUiConfig((prev) => ({ ...prev, ...parsed }));
      }
    } catch (e) {
      console.warn('Could not read global UI config from localStorage:', e);
    }
    setMounted(true);
  }, []);

  // Keep sidebar collapsed state & hydration marker synced on <html>
  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    if (uiConfig.sidebarCollapsed) {
      root.setAttribute('data-sidebar-collapsed', 'true');
    } else {
      root.removeAttribute('data-sidebar-collapsed');
    }
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        root.setAttribute('data-sb-hydrated', 'true');
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [mounted, uiConfig.sidebarCollapsed]);

  // Load table-specific config whenever active table changes
  useEffect(() => {
    if (!mounted) return;
    try {
      const storageKey = `cis_table_settings_v2_${activeTableKey}`;
      const storedTable = localStorage.getItem(storageKey);
      let loadedConfig: TableConfig;

      if (storedTable) {
        const parsed = JSON.parse(storedTable);
        loadedConfig = {
          ...DEFAULT_TABLE_CONFIG,
          ...(activeTableMeta.defaultConfig || {}),
          ...parsed,
        };
      } else {
        loadedConfig = {
          ...DEFAULT_TABLE_CONFIG,
          ...(activeTableMeta.defaultConfig || {}),
        };
      }

      setTableConfigs((prev) => ({
        ...prev,
        [activeTableKey]: loadedConfig,
      }));
    } catch (e) {
      console.warn(`Could not load table settings for ${activeTableKey}:`, e);
    }
  }, [activeTableKey, activeTableMeta, mounted]);

  // Current active table config
  const activeTableConfig = useMemo<TableConfig>(() => {
    return (
      tableConfigs[activeTableKey] || {
        ...DEFAULT_TABLE_CONFIG,
        ...(activeTableMeta.defaultConfig || {}),
      }
    );
  }, [tableConfigs, activeTableKey, activeTableMeta]);

  // Combined full config
  const combinedConfig = useMemo<GlobalConfig>(() => {
    return {
      ...uiConfig,
      ...activeTableConfig,
    };
  }, [uiConfig, activeTableConfig]);

  // Apply CSS variables & dynamic style injection to :root
  useEffect(() => {
    if (!mounted) return;

    const root = document.documentElement;

    // 1. Load Google Font dynamically if needed
    const cleanFont = uiConfig.fontFamily.replace(/['"]/g, '').split(',')[0].trim();
    const fontMap: Record<string, string> = {
      Outfit: 'Outfit:wght@300;400;500;600;700',
      Inter: 'Inter:wght@300;400;500;600;700',
      Roboto: 'Roboto:wght@300;400;500;700',
      Poppins: 'Poppins:wght@300;400;500;600;700',
      'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@400;500;600;700',
      Lexend: 'Lexend:wght@300;400;500;600;700',
      'Fira Code': 'Fira+Code:wght@400;500;600;700',
      Manrope: 'Manrope:wght@400;500;600;700;800',
      'DM Sans': 'DM+Sans:wght@400;500;600;700',
      Montserrat: 'Montserrat:wght@400;500;600;700',
      Nunito: 'Nunito:wght@400;500;600;700;800',
      'Open Sans': 'Open+Sans:wght@400;500;600;700',
      Lato: 'Lato:wght@400;700;900',
      Raleway: 'Raleway:wght@400;500;600;700',
      Ubuntu: 'Ubuntu:wght@400;500;700',
      Rubik: 'Rubik:wght@400;500;600;700',
      'Work Sans': 'Work+Sans:wght@400;500;600;700',
      Quicksand: 'Quicksand:wght@400;500;600;700',
      Urbanist: 'Urbanist:wght@400;500;600;700',
      'Space Grotesk': 'Space+Grotesk:wght@400;500;600;700',
      'Source Sans 3': 'Source+Sans+3:wght@400;500;600;700',
      'IBM Plex Sans': 'IBM+Plex+Sans:wght@400;500;600;700',
      'IBM Plex Mono': 'IBM+Plex+Mono:wght@400;500;600;700',
      'JetBrains Mono': 'JetBrains+Mono:wght@400;500;600;700',
      'Atkinson Hyperlegible': 'Atkinson+Hyperlegible:wght@400;700',
      Merriweather: 'Merriweather:wght@400;700',
      'Playfair Display': 'Playfair+Display:wght@500;600;700',
    };
    if (fontMap[cleanFont]) {
      const fontId = 'dynamic-google-font-' + cleanFont.replace(/\s+/g, '-').toLowerCase();
      if (!document.getElementById(fontId)) {
        const link = document.createElement('link');
        link.id = fontId;
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${fontMap[cleanFont]}&display=swap`;
        document.head.appendChild(link);
      }
    }

    // 2. Typography & Global UI variables
    const serifFonts = ['Times New Roman', 'Georgia', 'Merriweather', 'Playfair Display'];
    const fontStack =
      cleanFont.includes('sans-serif') || cleanFont.includes('monospace')
        ? uiConfig.fontFamily
        : cleanFont === 'Arial Nova'
        ? `'Arial Nova', Arial, sans-serif`
        : serifFonts.includes(cleanFont)
        ? `'${cleanFont}', serif`
        : `'${cleanFont}', sans-serif`;

    root.style.setProperty('--font-family-global', fontStack);

    const scalePx = parseInt(uiConfig.fontSizeScale || '15px', 10) || uiConfig.fontSizeBase || 15;
    let scaleRatio = 1;
    if (uiConfig.resolutionScale && uiConfig.resolutionScale !== 'auto') {
      const parsedPct = parseFloat(uiConfig.resolutionScale);
      if (!Number.isNaN(parsedPct) && parsedPct >= 70 && parsedPct <= 140) {
        scaleRatio = parsedPct / 100;
      }
    }
    const baseTitle = uiConfig.fontSizeTitle || 22;
    const baseSubtitle = uiConfig.fontSizeSubtitle || 13;
    root.style.setProperty('--font-title-size', `${Math.round(baseTitle * scaleRatio)}px`);
    root.style.setProperty('--font-subtitle-size', `${Math.round(baseSubtitle * scaleRatio)}px`);
    root.style.setProperty('--font-title-addon-size', `${Math.round((baseSubtitle + 1) * scaleRatio)}px`);

    const effectiveRootPx = Math.round(scalePx * scaleRatio);
    root.style.setProperty('--font-base-size', `${effectiveRootPx}px`);
    root.style.fontSize = `${effectiveRootPx}px`;

    // Clear non-standard CSS zoom so 100vh/100vw never overflow or clip menus
    (root.style as any).zoom = '';

    // 4. Container Max Width
    const widthMap: Record<string, string> = {
      fluid: '100%',
      wide: '1920px',
      standard: '1536px',
      compact: '1280px',
    };
    root.style.setProperty('--app-container-max-w', widthMap[uiConfig.containerWidth] || '100%');

    // 5. Palette Colors
    const pal = PALETTE_COLORS[uiConfig.palette] || PALETTE_COLORS.default;
    root.style.setProperty('--color-primary', pal.primary);
    root.style.setProperty('--color-primary-hover', pal.hover);
    root.style.setProperty('--color-primary-light', pal.light);
    root.style.setProperty('--color-primary-rgb', pal.rgb);

    // 6. Sidebar Customizations
    if (uiConfig.sidebarCustomBg) {
      root.style.setProperty('--sidebar-custom-bg', uiConfig.sidebarCustomBg);
    } else {
      root.style.removeProperty('--sidebar-custom-bg');
    }
    if (uiConfig.headerCustomBg) {
      root.style.setProperty('--navbar-custom-bg', uiConfig.headerCustomBg);
    } else {
      root.style.removeProperty('--navbar-custom-bg');
    }

    // Dynamic style sheet for sidebar density, active colors, and global font weights
    let styleEl = document.getElementById('cis-customization-dynamic-styles') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'cis-customization-dynamic-styles';
      document.head.appendChild(styleEl);
    }

    const pyMap: Record<string, string> = { compact: '0.25rem', normal: '0.375rem', spacious: '0.55rem' };
    const pySubMap: Record<string, string> = { compact: '0.2rem', normal: '0.3rem', spacious: '0.45rem' };
    const gapMap: Record<string, string> = { compact: '0.1rem', normal: '0.2rem', spacious: '0.35rem' };
    const weightMap: Record<string, string> = { normal: '400', medium: '500', semibold: '600', bold: '700' };

    const py = pyMap[uiConfig.sidebarPaddingDensity] || '0.375rem';
    const pySub = pySubMap[uiConfig.sidebarPaddingDensity] || '0.3rem';
    const gap = gapMap[uiConfig.sidebarPaddingDensity] || '0.2rem';
    const itemFw = weightMap[uiConfig.sidebarItemFontWeight] || '500';
    const titleFw = weightMap[uiConfig.sidebarGroupTitleFontWeight] || '600';

    let dynamicCss = `
      body, p, span, div, td, th, input, select, button, textarea, a {
        font-family: ${fontStack};
      }
      #app-sidebar {
        background-color: var(--sb-bg) !important;
        border-right: 1px solid var(--sb-border) !important;
        color: var(--sb-text) !important;
        box-shadow: var(--sb-shadow) !important;
      }
      #app-sidebar .sidebar-footer {
        background-color: var(--sb-footer-bg) !important;
        border-top: 1px solid var(--sb-border) !important;
      }
      #app-sidebar .menu-item {
        padding-top: ${py} !important;
        padding-bottom: ${py} !important;
        font-size: ${uiConfig.sidebarItemFontSize || '14px'} !important;
        font-weight: ${itemFw} !important;
      }
      #app-sidebar .menu-dropdown-item {
        padding-top: ${pySub} !important;
        padding-bottom: ${pySub} !important;
        font-size: calc(${uiConfig.sidebarItemFontSize || '14px'} - 1px) !important;
        font-weight: ${itemFw} !important;
      }
      #app-sidebar ul.sidebar-menu-list {
        gap: ${gap} !important;
      }
      #app-sidebar .sidebar-group-title {
        color: var(--sb-group-title, ${uiConfig.sidebarGroupTitleColor || '#94a3b8'}) !important;
        font-weight: ${titleFw} !important;
      }
      #app-sidebar .menu-item-active,
      #app-sidebar .menu-dropdown-item-active {
        background-color: var(--sb-active-bg, rgba(${pal.rgb}, 0.14)) !important;
        color: var(--sb-active-text, ${pal.primary}) !important;
      }
      #app-sidebar .menu-item-active .menu-item-text,
      #app-sidebar .menu-dropdown-item-active .menu-item-text {
        color: var(--sb-active-text, ${pal.primary}) !important;
        font-weight: 700 !important;
      }
      #app-sidebar .menu-item-active svg,
      #app-sidebar .menu-dropdown-item-active svg {
        color: var(--sb-active-text, ${pal.primary}) !important;
      }
      #app-sidebar .menu-item-inactive:hover,
      #app-sidebar .menu-dropdown-item-inactive:hover {
        background-color: var(--sb-hover-bg, rgba(148, 163, 184, 0.12)) !important;
      }
    `;

    if (uiConfig.globalFontWeight && uiConfig.globalFontWeight !== 'normal') {
      const gfw = weightMap[uiConfig.globalFontWeight] || '600';
      dynamicCss += `
        body, p, span, div, a, li, td, th, label, input, select, textarea, button {
          font-weight: ${gfw} !important;
        }
      `;
    }

    styleEl.textContent = dynamicCss;

    // 7. Active Table-specific variables
    root.style.setProperty('--table-font-size', `${activeTableConfig.tableFontSize}px`);
    root.style.setProperty('--table-th-font-size', `${activeTableConfig.tableHeaderFontSize ?? 12}px`);
    root.style.setProperty('--table-th-font-weight', activeTableConfig.tableHeaderBold !== false ? '700' : '400');
    root.style.setProperty('--table-th-text-decoration', activeTableConfig.tableHeaderUnderline ? 'underline' : 'none');
    root.style.setProperty('--table-cell-py', `${activeTableConfig.tableCellPaddingY ?? 4}px`);

    if (activeTableConfig.tableHeaderBgLight) {
      root.style.setProperty('--table-th-bg-light', activeTableConfig.tableHeaderBgLight);
    }
    if (activeTableConfig.tableHeaderBgDark) {
      root.style.setProperty('--table-th-bg-dark', activeTableConfig.tableHeaderBgDark);
    }
    root.style.setProperty('--table-crosshair-color', activeTableConfig.tableCrosshairColor);
    root.style.setProperty(
      '--table-crosshair-color-light',
      activeTableConfig.tableCrosshairColorLight || activeTableConfig.tableCrosshairColor
    );
    root.style.setProperty(
      '--table-crosshair-color-dark',
      activeTableConfig.tableCrosshairColorDark || activeTableConfig.tableCrosshairColor
    );

    if (activeTableConfig.tableContainerWidth === 'fluid') {
      root.style.setProperty('--table-container-max-w', '100%');
    } else {
      root.style.setProperty('--table-container-max-w', activeTableConfig.tableContainerWidth);
    }

    // 8. Grid borders attributes
    document.documentElement.setAttribute(
      'data-table-grid-v',
      activeTableConfig.tableGridVertical !== false ? 'true' : 'false'
    );
    document.documentElement.setAttribute(
      'data-table-grid-h',
      activeTableConfig.tableGridHorizontal !== false ? 'true' : 'false'
    );
    document.documentElement.setAttribute(
      'data-table-grid-headers',
      activeTableConfig.tableGridHeaders !== false ? 'true' : 'false'
    );
  }, [uiConfig, activeTableConfig, mounted]);

  // Update configuration: saves table properties individually for active table
  const updateConfig = useCallback(
    (partial: Partial<GlobalConfig>) => {
      const tableProps: Partial<TableConfig> = {};
      const uiProps: Partial<GlobalUIConfig> = {};

      const tableKeys: (keyof TableConfig)[] = [
        'tableFontSize',
        'tableHeaderFontSize',
        'tableHeaderBgLight',
        'tableHeaderBgDark',
        'tableHeaderTextColor',
        'tableHeaderBold',
        'tableHeaderUnderline',
        'tableCrosshairEnabled',
        'tableCrosshairColor',
        'tableCrosshairColorLight',
        'tableCrosshairColorDark',
        'tableContainerWidth',
        'tableDensity',
        'tableCellPaddingY',
        'tableGridVertical',
        'tableGridHorizontal',
        'tableGridHeaders',
      ];

      for (const key in partial) {
        if (tableKeys.includes(key as keyof TableConfig)) {
          (tableProps as any)[key] = (partial as any)[key];
        } else {
          (uiProps as any)[key] = (partial as any)[key];
        }
      }

      if (Object.keys(tableProps).length > 0) {
        setTableConfigs((prev) => {
          const current = prev[activeTableKey] || {
            ...DEFAULT_TABLE_CONFIG,
            ...(activeTableMeta.defaultConfig || {}),
          };
          const updated = { ...current, ...tableProps };
          try {
            localStorage.setItem(`cis_table_settings_v2_${activeTableKey}`, JSON.stringify(updated));
          } catch (e) {
            console.warn(`Could not save table config for ${activeTableKey}:`, e);
          }
          return {
            ...prev,
            [activeTableKey]: updated,
          };
        });
      }

      if (Object.keys(uiProps).length > 0) {
        setUiConfig((prev) => {
          const updated = { ...prev, ...uiProps };
          try {
            localStorage.setItem('cis_global_config_v3', JSON.stringify(updated));
          } catch (e) {
            console.warn('Could not save global UI config:', e);
          }
          return updated;
        });
      }
    },
    [activeTableKey, activeTableMeta]
  );

  // Reset active table configuration to defaults
  const resetConfig = useCallback(() => {
    try {
      localStorage.removeItem(`cis_table_settings_v2_${activeTableKey}`);
    } catch (e) {
      console.warn(`Could not reset table config for ${activeTableKey}:`, e);
    }
    const restored: TableConfig = {
      ...DEFAULT_TABLE_CONFIG,
      ...(activeTableMeta.defaultConfig || {}),
    };
    setTableConfigs((prev) => ({
      ...prev,
      [activeTableKey]: restored,
    }));
  }, [activeTableKey, activeTableMeta]);

  // Reset global UI customization to defaults
  const resetUiConfig = useCallback(() => {
    try {
      localStorage.removeItem('cis_global_config_v3');
    } catch (e) {
      console.warn('Could not reset global UI config:', e);
    }
    setUiConfig(DEFAULT_UI_CONFIG);
  }, []);

  // Apply current table configuration to all known tables
  const applyToAllTables = useCallback(() => {
    try {
      const current = activeTableConfig;
      for (const route in TABLE_METADATA) {
        const meta = TABLE_METADATA[route];
        localStorage.setItem(`cis_table_settings_v2_${meta.key}`, JSON.stringify(current));
      }
      setTableConfigs((prev) => {
        const next = { ...prev };
        for (const route in TABLE_METADATA) {
          const meta = TABLE_METADATA[route];
          next[meta.key] = current;
        }
        return next;
      });
    } catch (e) {
      console.warn('Could not apply config to all tables:', e);
    }
  }, [activeTableConfig]);

  const setSidebarCollapsed = useCallback(
    (collapsed: boolean) => {
      updateConfig({ sidebarCollapsed: collapsed });
    },
    [updateConfig]
  );

  return (
    <GlobalConfigContext.Provider
      value={{
        config: combinedConfig,
        activeTableMeta,
        activeTableKey,
        updateConfig,
        resetConfig,
        resetUiConfig,
        applyToAllTables,
        isSettingsOpen,
        setIsSettingsOpen,
        isTableSettingsOpen,
        setIsTableSettingsOpen,
        sidebarCollapsed: uiConfig.sidebarCollapsed,
        setSidebarCollapsed,
        isHydrated: mounted,
      }}
    >
      <React.Suspense fallback={null}>
        <PathnameSync onPathnameChange={setPathname} />
      </React.Suspense>
      {children}
    </GlobalConfigContext.Provider>
  );
};

export function useGlobalConfig() {
  return useContext(GlobalConfigContext);
}
