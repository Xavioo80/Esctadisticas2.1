import React from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { ClientProviders } from '@/components/ClientProviders';

export const metadata: Metadata = {
  title: 'Estadísticas 1.7 - Salud Pública CIS',
  description:
    'Sistema Estadístico y Epidemiológico de Salud Pública en Next.js, React 19 y TypeScript',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@300;400;500;600;700&family=Poppins:wght@300;400;500;600;700&family=Roboto:wght@300;400;500;700&family=Lexend:wght@300;400;500;600;700&family=Fira+Code:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        {/* Anti-FOUC Theme & Sidebar Customization Script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('sing_theme');
                  var theme = saved || 'light';
                  var root = document.documentElement;
                  root.setAttribute('data-theme', theme);
                  if (theme === 'dark') root.classList.add('dark');
                  else root.classList.remove('dark');

                  var LIGHT_PRESETS = {
                    blanco_ejecutivo: { bg: '#ffffff', border: '#e2e8f0', text: '#334155', mutedText: '#64748b', hoverBg: '#f1f5f9', activeBg: '#eff6ff', activeText: '#2563eb', activeBar: '#2563eb', footerBg: '#f8fafc', dark: false },
                    pizarra_clinico: { bg: '#f8fafc', border: '#cbd5e1', text: '#1e293b', mutedText: '#64748b', hoverBg: '#e2e8f0', activeBg: '#e0f2fe', activeText: '#0284c7', activeBar: '#0284c7', footerBg: '#f1f5f9', dark: false },
                    azul_cielo: { bg: '#f0f7ff', border: '#bfdbfe', text: '#1e3a8a', mutedText: '#3b82f6', hoverBg: '#e0effe', activeBg: '#dbeafe', activeText: '#1d4ed8', activeBar: '#1d4ed8', footerBg: '#e6f1fe', dark: false },
                    menta_salud: { bg: '#f0fdf4', border: '#bbf7d0', text: '#14532d', mutedText: '#16a34a', hoverBg: '#dcfce7', activeBg: '#d1fae5', activeText: '#047857', activeBar: '#059669', footerBg: '#e6faed', dark: false },
                    lavanda_sutil: { bg: '#f5f3ff', border: '#ddd6fe', text: '#3b0764', mutedText: '#7c3aed', hoverBg: '#ede9fe', activeBg: '#ddd6fe', activeText: '#6d28d9', activeBar: '#7c3aed', footerBg: '#ede9fe', dark: false },
                    marfil_calido: { bg: '#fafaf9', border: '#e7e5e4', text: '#292524', mutedText: '#78716c', hoverBg: '#f5f5f4', activeBg: '#ccfbf1', activeText: '#0f766e', activeBar: '#0d9488', footerBg: '#f5f5f4', dark: false },
                    contraste_navy: { bg: '#0f172a', border: '#1e293b', text: '#e2e8f0', mutedText: '#94a3b8', hoverBg: '#1e293b', activeBg: 'rgba(59, 130, 246, 0.3)', activeText: '#ffffff', activeBar: '#60a5fa', footerBg: '#090d16', dark: true },
                    rosa_clinico: { bg: '#fff1f2', border: '#fecdd3', text: '#881337', mutedText: '#e11d48', hoverBg: '#ffe4e6', activeBg: '#fecdd3', activeText: '#be123c', activeBar: '#e11d48', footerBg: '#ffe4e6', dark: false },
                    turquesa_brisa: { bg: '#f0fdfa', border: '#99f6e4', text: '#134e4a', mutedText: '#0d9488', hoverBg: '#ccfbf1', activeBg: '#99f6e4', activeText: '#0f766e', activeBar: '#0d9488', footerBg: '#ccfbf1', dark: false },
                    ambar_solar: { bg: '#fffbeb', border: '#fde68a', text: '#78350f', mutedText: '#d97706', hoverBg: '#fef3c7', activeBg: '#fde68a', activeText: '#b45309', activeBar: '#d97706', footerBg: '#fef3c7', dark: false },
                    indigo_cristal: { bg: '#eef2ff', border: '#c7d2fe', text: '#312e81', mutedText: '#4f46e5', hoverBg: '#e0e7ff', activeBg: '#c7d2fe', activeText: '#4338ca', activeBar: '#4f46e5', footerBg: '#e0e7ff', dark: false },
                    contraste_esmeralda: { bg: '#062019', border: '#0d352a', text: '#d1fae5', mutedText: '#6ee7b7', hoverBg: '#0d352a', activeBg: 'rgba(16, 185, 129, 0.32)', activeText: '#ffffff', activeBar: '#10b981', footerBg: '#041611', dark: true }
                  };

                  var DARK_PRESETS = {
                    obsidiana_imperial: { bg: '#0f172a', border: '#1e293b', text: '#e2e8f0', mutedText: '#94a3b8', hoverBg: 'rgba(30, 41, 59, 0.75)', activeBg: 'rgba(59, 130, 246, 0.28)', activeText: '#ffffff', activeBar: '#60a5fa', footerBg: 'rgba(2, 6, 23, 0.5)', dark: true },
                    medianoche_profundo: { bg: '#070b14', border: '#151f32', text: '#cbd5e1', mutedText: '#64748b', hoverBg: 'rgba(21, 31, 50, 0.8)', activeBg: 'rgba(99, 102, 241, 0.32)', activeText: '#ffffff', activeBar: '#818cf8', footerBg: '#04070d', dark: true },
                    azul_real_cis: { bg: '#0c192c', border: '#172a46', text: '#dbeafe', mutedText: '#93c5fd', hoverBg: 'rgba(23, 42, 70, 0.85)', activeBg: 'rgba(37, 99, 235, 0.38)', activeText: '#ffffff', activeBar: '#38bdf8', footerBg: '#081220', dark: true },
                    esmeralda_nocturno: { bg: '#062019', border: '#0d352a', text: '#d1fae5', mutedText: '#6ee7b7', hoverBg: 'rgba(13, 53, 42, 0.8)', activeBg: 'rgba(16, 185, 129, 0.32)', activeText: '#ffffff', activeBar: '#10b981', footerBg: '#041611', dark: true },
                    purpura_imperial: { bg: '#130d26', border: '#241a45', text: '#ede9fe', mutedText: '#a78bfa', hoverBg: 'rgba(36, 26, 69, 0.8)', activeBg: 'rgba(139, 92, 246, 0.35)', activeText: '#ffffff', activeBar: '#a855f7', footerBg: '#0c0819', dark: true },
                    grafito_carbon: { bg: '#18181b', border: '#27272a', text: '#e4e4e7', mutedText: '#a1a1aa', hoverBg: '#27272a', activeBg: 'rgba(59, 130, 246, 0.3)', activeText: '#ffffff', activeBar: '#3b82f6', footerBg: '#121215', dark: true },
                    oceano_abismal: { bg: '#08202b', border: '#103747', text: '#cffafe', mutedText: '#67e8f9', hoverBg: 'rgba(16, 55, 71, 0.8)', activeBg: 'rgba(6, 182, 212, 0.32)', activeText: '#ffffff', activeBar: '#06b6d4', footerBg: '#05161e', dark: true },
                    carmesi_nocturno: { bg: '#1f0913', border: '#3b1124', text: '#ffe4e6', mutedText: '#fda4af', hoverBg: 'rgba(59, 17, 36, 0.8)', activeBg: 'rgba(225, 29, 72, 0.34)', activeText: '#ffffff', activeBar: '#f43f5e', footerBg: '#15050c', dark: true },
                    ambar_imperial: { bg: '#1c1306', border: '#36250c', text: '#fef3c7', mutedText: '#fcd34d', hoverBg: 'rgba(54, 37, 12, 0.8)', activeBg: 'rgba(245, 158, 11, 0.32)', activeText: '#ffffff', activeBar: '#f59e0b', footerBg: '#120c03', dark: true },
                    indigo_cosmos: { bg: '#0d0f2b', border: '#1c2052', text: '#e0e7ff', mutedText: '#a5b4fc', hoverBg: 'rgba(28, 32, 82, 0.8)', activeBg: 'rgba(99, 102, 241, 0.35)', activeText: '#ffffff', activeBar: '#6366f1', footerBg: '#08091c', dark: true },
                    turquesa_boreal: { bg: '#042222', border: '#0b3d3d', text: '#ccfbf1', mutedText: '#5eead4', hoverBg: 'rgba(11, 61, 61, 0.8)', activeBg: 'rgba(20, 184, 166, 0.32)', activeText: '#ffffff', activeBar: '#14b8a6', footerBg: '#021717', dark: true },
                    pizarra_titanio: { bg: '#111827', border: '#1f2937', text: '#f3f4f6', mutedText: '#9ca3af', hoverBg: 'rgba(31, 41, 55, 0.85)', activeBg: 'rgba(56, 189, 248, 0.3)', activeText: '#ffffff', activeBar: '#0ea5e9', footerBg: '#0b0f19', dark: true }
                  };

                  function isDarkHex(hex) {
                    if (!hex || hex.charAt(0) !== '#') return false;
                    var c = hex.replace('#', '');
                    if (c.length !== 6) return false;
                    var r = parseInt(c.substring(0, 2), 16);
                    var g = parseInt(c.substring(2, 4), 16);
                    var b = parseInt(c.substring(4, 6), 16);
                    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
                  }

                  var cfg = {};
                  try {
                    var raw = localStorage.getItem('cis_global_config_v3');
                    if (raw) cfg = JSON.parse(raw);
                  } catch (e) {}

                  var effectiveMode = cfg.sidebarTheme === 'dark'
                    ? 'dark'
                    : cfg.sidebarTheme === 'light'
                    ? 'light'
                    : theme === 'dark'
                    ? 'dark'
                    : 'light';

                  var presets = effectiveMode === 'dark' ? DARK_PRESETS : LIGHT_PRESETS;
                  var presetId = effectiveMode === 'dark'
                    ? (cfg.sidebarDarkPreset || 'obsidiana_imperial')
                    : (cfg.sidebarLightPreset || 'blanco_ejecutivo');
                  var base = presets[presetId] || (effectiveMode === 'dark' ? DARK_PRESETS.obsidiana_imperial : LIGHT_PRESETS.blanco_ejecutivo);

                  var customBg = effectiveMode === 'dark'
                    ? (cfg.sidebarDarkCustomBg || cfg.sidebarCustomBg)
                    : (cfg.sidebarLightCustomBg || cfg.sidebarCustomBg);
                  var activeBg = effectiveMode === 'dark'
                    ? (cfg.sidebarDarkActiveBg || cfg.sidebarActiveBg)
                    : (cfg.sidebarLightActiveBg || cfg.sidebarActiveBg);
                  var activeText = effectiveMode === 'dark'
                    ? (cfg.sidebarDarkActiveText || cfg.sidebarActiveText)
                    : (cfg.sidebarLightActiveText || cfg.sidebarActiveText);
                  var customFooterBg = effectiveMode === 'dark'
                    ? (cfg.sidebarDarkFooterBg || cfg.footerCustomBg)
                    : (cfg.sidebarLightFooterBg || cfg.footerCustomBg);

                  var bg = customBg || base.bg;
                  var isDarkSurface = customBg ? isDarkHex(customBg) : base.dark;
                  var border = customBg ? (isDarkSurface ? '#1e293b' : '#e2e8f0') : base.border;
                  var text = customBg ? (isDarkSurface ? '#e2e8f0' : '#334155') : base.text;
                  var mutedText = customBg ? (isDarkSurface ? '#94a3b8' : '#64748b') : base.mutedText;
                  var hoverBg = customBg
                    ? (isDarkSurface ? 'rgba(30, 41, 59, 0.7)' : 'rgba(241, 245, 249, 0.9)')
                    : base.hoverBg;
                  var footerBg = customFooterBg || (customBg
                    ? (isDarkSurface ? 'rgba(2, 6, 23, 0.45)' : 'rgba(248, 250, 252, 0.9)')
                    : base.footerBg);

                  var actBg = activeBg || base.activeBg;
                  var actText = activeText || (isDarkSurface ? ((actBg.charAt(0) === '#' && !isDarkHex(actBg)) ? '#0f172a' : '#ffffff') : base.activeText);
                  var actBar = activeText || base.activeBar;
                  var groupTitle = cfg.sidebarGroupTitleColor || mutedText;

                  root.style.setProperty('--sb-bg', bg);
                  root.style.setProperty('--sb-border', border);
                  root.style.setProperty('--sb-text', text);
                  root.style.setProperty('--sb-muted-text', mutedText);
                  root.style.setProperty('--sb-hover-bg', hoverBg);
                  root.style.setProperty('--sb-active-bg', actBg);
                  root.style.setProperty('--sb-active-text', actText);
                  root.style.setProperty('--sb-active-bar', actBar);
                  root.style.setProperty('--sb-footer-bg', footerBg);
                  root.style.setProperty('--sb-group-title', groupTitle);
                  root.style.setProperty(
                    '--sb-shadow',
                    isDarkSurface
                      ? '0 25px 50px -12px rgba(2, 6, 23, 0.6)'
                      : '0 20px 25px -5px rgba(226, 232, 240, 0.7)'
                  );

                  if (isDarkSurface) {
                    root.setAttribute('data-sidebar-dark', 'true');
                  } else {
                    root.removeAttribute('data-sidebar-dark');
                  }

                  var isCollapsed = cfg.sidebarCollapsed === true;
                  if (isCollapsed) {
                    root.setAttribute('data-sidebar-collapsed', 'true');
                  } else {
                    root.removeAttribute('data-sidebar-collapsed');
                  }

                  var pyMap = { compact: '0.25rem', normal: '0.375rem', spacious: '0.55rem' };
                  var pySubMap = { compact: '0.2rem', normal: '0.3rem', spacious: '0.45rem' };
                  var gapMap = { compact: '0.1rem', normal: '0.2rem', spacious: '0.35rem' };
                  var weightMap = { normal: '400', medium: '500', semibold: '600', bold: '700' };

                  var py = pyMap[cfg.sidebarPaddingDensity] || '0.375rem';
                  var pySub = pySubMap[cfg.sidebarPaddingDensity] || '0.3rem';
                  var gap = gapMap[cfg.sidebarPaddingDensity] || '0.2rem';
                  var itemFw = weightMap[cfg.sidebarItemFontWeight] || '500';
                  var titleFw = weightMap[cfg.sidebarGroupTitleFontWeight] || '600';
                  var itemFs = cfg.sidebarItemFontSize || '14px';

                  var rawFont = (cfg.fontFamily || 'Outfit').replace(/['"]/g, '').split(',')[0].trim();
                  var fontStack = (rawFont.indexOf('sans-serif') !== -1 || rawFont.indexOf('monospace') !== -1)
                    ? (cfg.fontFamily || 'Outfit')
                    : ("'" + rawFont + "', sans-serif");
                  root.style.setProperty('--font-family-global', fontStack);

                  var scalePx = parseInt(cfg.fontSizeScale || '16px', 10) || cfg.fontSizeBase || 16;
                  var scaleRatio = 1;
                  if (cfg.resolutionScale && cfg.resolutionScale !== 'auto') {
                    var pct = parseFloat(cfg.resolutionScale);
                    if (!isNaN(pct) && pct >= 70 && pct <= 140) scaleRatio = pct / 100;
                  }
                  var baseTitlePx = cfg.fontSizeTitle || 22;
                  var baseSubPx = cfg.fontSizeSubtitle || 13;
                  root.style.setProperty('--font-title-size', Math.round(baseTitlePx * scaleRatio) + 'px');
                  root.style.setProperty('--font-subtitle-size', Math.round(baseSubPx * scaleRatio) + 'px');
                  root.style.setProperty('--font-title-addon-size', Math.round((baseSubPx + 1) * scaleRatio) + 'px');
                  var effectivePx = Math.round(scalePx * scaleRatio);
                  root.style.setProperty('--font-base-size', effectivePx + 'px');
                  root.style.fontSize = effectivePx + 'px';
                  root.style.zoom = '';
                  if (cfg.headerCustomBg) {
                    root.style.setProperty('--navbar-custom-bg', cfg.headerCustomBg);
                  }
                  if (cfg.sidebarCustomBg) {
                    root.style.setProperty('--sidebar-custom-bg', cfg.sidebarCustomBg);
                  }

                  var globalBoldRule = (cfg.globalFontWeight && cfg.globalFontWeight !== 'normal')
                    ? ('body, p, span, div, a, li, td, th, label, input, select, textarea, button { font-weight: ' + (weightMap[cfg.globalFontWeight] || '600') + ' !important; } ')
                    : '';

                  var dynamicCss =
                    'body, p, span, div, td, th, input, select, button, textarea, a { font-family: ' + fontStack + '; } '
                    + globalBoldRule
                    + ':root { '
                    + '--sb-bg: ' + bg + ' !important; '
                    + '--sb-border: ' + border + ' !important; '
                    + '--sb-text: ' + text + ' !important; '
                    + '--sb-muted-text: ' + mutedText + ' !important; '
                    + '--sb-hover-bg: ' + hoverBg + ' !important; '
                    + '--sb-active-bg: ' + actBg + ' !important; '
                    + '--sb-active-text: ' + actText + ' !important; '
                    + '--sb-active-bar: ' + actBar + ' !important; '
                    + '--sb-footer-bg: ' + footerBg + ' !important; '
                    + '--sb-group-title: ' + groupTitle + ' !important; '
                    + '--sb-shadow: ' + (isDarkSurface ? '0 25px 50px -12px rgba(2, 6, 23, 0.6)' : '0 20px 25px -5px rgba(226, 232, 240, 0.7)') + ' !important; '
                    + '} '
                    + '#app-sidebar { '
                    + 'background-color: var(--sb-bg) !important; '
                    + 'border-right: 1px solid var(--sb-border) !important; '
                    + 'color: var(--sb-text) !important; '
                    + 'box-shadow: var(--sb-shadow) !important; '
                    + '} '
                    + '#app-sidebar .sidebar-footer { background-color: var(--sb-footer-bg) !important; border-top: 1px solid var(--sb-border) !important; } '
                    + '#app-sidebar .menu-item { padding-top: ' + py + ' !important; padding-bottom: ' + py + ' !important; font-size: ' + itemFs + ' !important; font-weight: ' + itemFw + ' !important; } '
                    + '#app-sidebar .menu-dropdown-item { padding-top: ' + pySub + ' !important; padding-bottom: ' + pySub + ' !important; font-size: calc(' + itemFs + ' - 1px) !important; font-weight: ' + itemFw + ' !important; } '
                    + '#app-sidebar ul.sidebar-menu-list { gap: ' + gap + ' !important; } '
                    + '#app-sidebar .sidebar-group-title { color: var(--sb-group-title, ' + groupTitle + ') !important; font-weight: ' + titleFw + ' !important; } '
                    + '#app-sidebar .menu-item-active, #app-sidebar .menu-dropdown-item-active { background-color: var(--sb-active-bg, ' + actBg + ') !important; color: var(--sb-active-text, ' + actText + ') !important; } '
                    + '#app-sidebar .menu-item-active .menu-item-text, #app-sidebar .menu-dropdown-item-active .menu-item-text { color: var(--sb-active-text, ' + actText + ') !important; font-weight: 700 !important; } '
                    + '#app-sidebar .menu-item-active svg, #app-sidebar .menu-dropdown-item-active svg { color: var(--sb-active-text, ' + actText + ') !important; } '
                    + '#app-sidebar .menu-item-inactive:hover, #app-sidebar .menu-dropdown-item-inactive:hover { background-color: var(--sb-hover-bg, ' + hoverBg + ') !important; } '
                    + 'html:not([data-sb-hydrated="true"]) #app-sidebar, html:not([data-sb-hydrated="true"]) #app-sidebar *, html:not([data-sb-hydrated="true"]) #app-main-shell { transition: none !important; animation: none !important; } '
                    + '@media (max-width: 1023px) { #app-sidebar:not([data-narrow-open="true"]) { transform: translateX(-100%) !important; pointer-events: none !important; } } '
                    + 'html[data-sidebar-collapsed="true"]:not([data-sb-hydrated="true"]) #app-sidebar { width: var(--sidebar-collapsed-width, 72px) !important; } '
                    + 'html[data-sidebar-collapsed="true"]:not([data-sb-hydrated="true"]) #app-sidebar .whitespace-nowrap { opacity: 0 !important; } '
                    + 'html[data-sidebar-collapsed="true"]:not([data-sb-hydrated="true"]) #app-sidebar .sb-accordion { grid-template-rows: 0fr !important; opacity: 0 !important; margin-top: 0 !important; } '
                    + 'html[data-sidebar-collapsed="true"]:not([data-sb-hydrated="true"]) #app-main-shell { margin-left: var(--sidebar-collapsed-width, 72px) !important; }';

                  var st = document.getElementById('cis-customization-dynamic-styles');
                  if (!st) {
                    st = document.createElement('style');
                    st.id = 'cis-customization-dynamic-styles';
                    document.head.appendChild(st);
                  }
                  st.textContent = dynamicCss;

                  // Anti-FOUC Table Design & Grid Settings
                  var TABLE_ROUTE_KEYS = {
                    '/ingresos': 'ingresos_at1',
                    '/tables': 'registros_globales',
                    '/informes/atenciones': 'informe_atenciones',
                    '/informes/implantes': 'informe_implantes',
                    '/informes/morbilidad': 'informe_morbilidad',
                    '/informes/alerta-semanal': 'alerta_semanal',
                    '/informes/tb9': 'informe_tb9',
                    '/informes/sm1-07': 'informe_sm1_07',
                    '/informes/sm2': 'informe_sm2',
                    '/informes/sm3-07': 'informe_sm3_07',
                    '/informes/trans-2': 'informe_trans_2',
                    '/informes/its': 'informe_its',
                    '/informes/at2r-n': 'informe_at2rn',
                    '/informesat1': 'informe_at1',
                    '/notificacion-svs': 'notificacion_svs',
                    '/calendario-epi': 'calendario_epi',
                    '/adulto-mayor': 'adulto_mayor',
                    '/adolescentes': 'adolescentes',
                    '/diagnosticos': 'diagnosticos_cie10',
                    '/diagnosticos/condicionamientos': 'diagnosticos_condicionamientos'
                  };
                  var pathNow = (window.location && window.location.pathname) ? window.location.pathname : '';
                  var tableKey = TABLE_ROUTE_KEYS[pathNow];
                  if (!tableKey) {
                    for (var rt in TABLE_ROUTE_KEYS) {
                      if (rt !== '/' && pathNow.indexOf(rt) === 0) {
                        tableKey = TABLE_ROUTE_KEYS[rt];
                        break;
                      }
                    }
                  }
                  if (!tableKey) {
                    tableKey = pathNow.replace(/^\\/+|\\/+$/g, '').replace(/[^a-zA-Z0-9]/g, '_') || 'default_table';
                  }

                  var defaultTbl = {
                    tableFontSize: 13.5,
                    tableHeaderFontSize: 12,
                    tableHeaderBgLight: '#f1f5f9',
                    tableHeaderBgDark: '#161f30',
                    tableHeaderBold: true,
                    tableHeaderUnderline: false,
                    tableCrosshairColor: 'rgba(77, 124, 254, 0.12)',
                    tableCrosshairColorLight: 'rgba(77, 124, 254, 0.12)',
                    tableCrosshairColorDark: 'rgba(77, 124, 254, 0.25)',
                    tableContainerWidth: 'fluid',
                    tableCellPaddingY: (tableKey === 'ingresos_at1' || tableKey === 'registros_globales') ? 3 : 4,
                    tableGridVertical: true,
                    tableGridHorizontal: true,
                    tableGridHeaders: true
                  };
                  try {
                    var rawTbl = localStorage.getItem('cis_table_settings_v2_' + tableKey);
                    if (rawTbl) {
                      var parsedTbl = JSON.parse(rawTbl);
                      for (var tk in parsedTbl) {
                        defaultTbl[tk] = parsedTbl[tk];
                      }
                    }
                  } catch (e) {}

                  root.style.setProperty('--table-font-size', defaultTbl.tableFontSize + 'px');
                  root.style.setProperty('--table-th-font-size', (defaultTbl.tableHeaderFontSize != null ? defaultTbl.tableHeaderFontSize : 12) + 'px');
                  root.style.setProperty('--table-th-font-weight', defaultTbl.tableHeaderBold !== false ? '700' : '400');
                  root.style.setProperty('--table-th-text-decoration', defaultTbl.tableHeaderUnderline ? 'underline' : 'none');
                  root.style.setProperty('--table-cell-py', (defaultTbl.tableCellPaddingY != null ? defaultTbl.tableCellPaddingY : 4) + 'px');
                  if (defaultTbl.tableHeaderBgLight) {
                    root.style.setProperty('--table-th-bg-light', defaultTbl.tableHeaderBgLight);
                  }
                  if (defaultTbl.tableHeaderBgDark) {
                    root.style.setProperty('--table-th-bg-dark', defaultTbl.tableHeaderBgDark);
                  }
                  root.style.setProperty('--table-crosshair-color', defaultTbl.tableCrosshairColor);
                  root.style.setProperty('--table-crosshair-color-light', defaultTbl.tableCrosshairColorLight || defaultTbl.tableCrosshairColor);
                  root.style.setProperty('--table-crosshair-color-dark', defaultTbl.tableCrosshairColorDark || defaultTbl.tableCrosshairColor);
                  root.style.setProperty('--table-container-max-w', defaultTbl.tableContainerWidth === 'fluid' ? '100%' : defaultTbl.tableContainerWidth);
                  root.setAttribute('data-table-grid-v', defaultTbl.tableGridVertical !== false ? 'true' : 'false');
                  root.setAttribute('data-table-grid-h', defaultTbl.tableGridHorizontal !== false ? 'true' : 'false');
                  root.setAttribute('data-table-grid-headers', defaultTbl.tableGridHeaders !== false ? 'true' : 'false');
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
