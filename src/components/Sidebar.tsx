'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from '@/context/ThemeContext';
import {
  useGlobalConfig,
  SIDEBAR_LIGHT_PRESETS,
  SIDEBAR_DARK_PRESETS,
  SidebarThemePreset,
} from '@/context/GlobalConfigContext';
import {
  Gauge,
  Grid2X2,
  ShieldCheck,
  Activity,
  FileText,
  CalendarDays,
  CheckSquare,
  FilePenLine,
  FileSpreadsheet,
  ChevronDown,
  Table,
  BarChart2,
  BookOpen,
  Users,
  Baby,
  HeartHandshake,
  Stethoscope,
  MapPin,
  Palette,
  UserCheck,
  ClipboardList,
  Bandage,
  ListChecks,
  Biohazard,
  ShieldPlus,
  AlertTriangle,
  HeartPulse,
  Building2,
  FileBadge,
  Clock,
  Sliders,
  RefreshCw,
  Sun,
  Moon,
  Target,
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

interface SubItem {
  name: string;
  path: string;
  icon: React.ReactNode;
  badge?: { text: string; color: 'emerald' | 'blue' | 'amber' };
}

interface MenuItem {
  id: string;
  name: string;
  path?: string;
  icon: React.ReactNode;
  badge?: { text: string; color: 'emerald' | 'blue' | 'amber' };
  subItems?: SubItem[];
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

// Helper para detectar si un color hexadecimal personalizado es oscuro
function isHexDark(hex?: string): boolean {
  if (!hex || !hex.startsWith('#')) return false;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

export function Sidebar({ collapsed, onToggle, onHoverChange }: SidebarProps) {
  const pathname = usePathname();
  const { theme, toggleTheme, themeHydrated } = useTheme();
  const { config, isHydrated } = useGlobalConfig();
  const [isHovered, setIsHovered] = useState(false);
  const [isNarrowScreen, setIsNarrowScreen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userRole, setUserRole] = useState<string>('');
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const syncNarrow = () => {
      setIsNarrowScreen(mq.matches);
      if (!mq.matches) {
        setMobileOpen(false);
      }
    };
    syncNarrow();
    mq.addEventListener('change', syncNarrow);

    const handleToggleMobile = () => {
      setMobileOpen((prev) => !prev);
    };
    window.addEventListener('cis:toggle-mobile-sidebar', handleToggleMobile);

    return () => {
      mq.removeEventListener('change', syncNarrow);
      window.removeEventListener('cis:toggle-mobile-sidebar', handleToggleMobile);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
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

  const isAdmin = userRole === 'administrador';

  // En pantalla reducida oculto por defecto; al hacer hover en borde izquierdo o abrir menú se expande completo
  const isExpanded = isNarrowScreen ? isHovered || mobileOpen : !collapsed || isHovered;

  // Determinar si estamos usando el banco de temas claros u oscuros del sidebar
  const effectiveMode: 'light' | 'dark' =
    config.sidebarTheme === 'dark'
      ? 'dark'
      : config.sidebarTheme === 'light'
      ? 'light'
      : theme === 'dark'
      ? 'dark'
      : 'light';

  // Resolver preset activo según el modo (claro u oscuro) + colores personalizados
  const resolvedTheme = useMemo(() => {
    const presetList = effectiveMode === 'dark' ? SIDEBAR_DARK_PRESETS : SIDEBAR_LIGHT_PRESETS;
    const presetId =
      effectiveMode === 'dark'
        ? config.sidebarDarkPreset || 'obsidiana_imperial'
        : config.sidebarLightPreset || 'blanco_ejecutivo';

    const basePreset: SidebarThemePreset =
      presetList.find((p) => p.id === presetId) || presetList[0];

    const modeCustomBg =
      effectiveMode === 'dark'
        ? config.sidebarDarkCustomBg || config.sidebarCustomBg
        : config.sidebarLightCustomBg || config.sidebarCustomBg;

    const modeActiveBg =
      effectiveMode === 'dark'
        ? config.sidebarDarkActiveBg || config.sidebarActiveBg
        : config.sidebarLightActiveBg || config.sidebarActiveBg;

    const modeActiveText =
      effectiveMode === 'dark'
        ? config.sidebarDarkActiveText || config.sidebarActiveText
        : config.sidebarLightActiveText || config.sidebarActiveText;

    const modeFooterBg =
      effectiveMode === 'dark'
        ? config.sidebarDarkFooterBg || config.footerCustomBg
        : config.sidebarLightFooterBg || config.footerCustomBg;

    const bg = modeCustomBg || basePreset.bg;
    const isDarkSurface = modeCustomBg ? isHexDark(modeCustomBg) : basePreset.isDarkSurface;
    const resolvedActiveBg = modeActiveBg || basePreset.activeBg;
    const resolvedActiveText =
      modeActiveText ||
      (isDarkSurface
        ? resolvedActiveBg.startsWith('#') && !isHexDark(resolvedActiveBg)
          ? '#0f172a'
          : '#ffffff'
        : basePreset.activeText);

    return {
      ...basePreset,
      bg,
      isDarkSurface,
      activeBg: resolvedActiveBg,
      activeText: resolvedActiveText,
      activeBar: modeActiveText || basePreset.activeBar,
      border: modeCustomBg ? (isDarkSurface ? '#1e293b' : '#e2e8f0') : basePreset.border,
      text: modeCustomBg ? (isDarkSurface ? '#e2e8f0' : '#334155') : basePreset.text,
      mutedText: modeCustomBg ? (isDarkSurface ? '#94a3b8' : '#64748b') : basePreset.mutedText,
      hoverBg: modeCustomBg
        ? isDarkSurface
          ? 'rgba(30, 41, 59, 0.7)'
          : 'rgba(241, 245, 249, 0.9)'
        : basePreset.hoverBg,
      footerBg:
        modeFooterBg ||
        (modeCustomBg
          ? isDarkSurface
            ? 'rgba(2, 6, 23, 0.45)'
            : 'rgba(248, 250, 252, 0.9)'
          : basePreset.footerBg),
    };
  }, [
    effectiveMode,
    config.sidebarDarkPreset,
    config.sidebarLightPreset,
    config.sidebarDarkCustomBg,
    config.sidebarLightCustomBg,
    config.sidebarCustomBg,
    config.sidebarDarkActiveBg,
    config.sidebarLightActiveBg,
    config.sidebarActiveBg,
    config.sidebarDarkActiveText,
    config.sidebarLightActiveText,
    config.sidebarActiveText,
    config.sidebarDarkFooterBg,
    config.sidebarLightFooterBg,
    config.footerCustomBg,
  ]);

  const isSidebarDark = resolvedTheme.isDarkSurface;
  const isFooterDark = resolvedTheme.footerBg.startsWith('#')
    ? isHexDark(resolvedTheme.footerBg)
    : isSidebarDark;

  // Estados de acordeones de submenús
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({
    dashboard: true,
    informes: false,
    adolescentes: false,
  });

  // Cargar submenús desplegados guardados; solo auto-abrir si aún no hay preferencia guardada
  useEffect(() => {
    try {
      const saved = localStorage.getItem('cis_sidebar_submenus_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setOpenSubmenus((prev) => ({ ...prev, ...parsed }));
          return;
        }
      }
    } catch {
      // ignore localStorage errors
    }

    if (!pathname) return;
    if (pathname === '/' || pathname === '/visits' || pathname === '/charts') {
      setOpenSubmenus((prev) => ({ ...prev, dashboard: true }));
    } else if (pathname.startsWith('/informes') && pathname !== '/informesat1') {
      setOpenSubmenus((prev) => ({ ...prev, informes: true }));
    } else if (pathname.startsWith('/adolescentes')) {
      setOpenSubmenus((prev) => ({ ...prev, adolescentes: true }));
    }
  }, [pathname]);

  // Sincronizar variables CSS dinámicas del sidebar en :root al cambiar el tema/personalización
  useEffect(() => {
    if (!isHydrated || !themeHydrated) return;
    const root = document.documentElement;
    root.style.setProperty('--sb-bg', resolvedTheme.bg);
    root.style.setProperty('--sb-border', resolvedTheme.border);
    root.style.setProperty('--sb-text', resolvedTheme.text);
    root.style.setProperty('--sb-muted-text', resolvedTheme.mutedText);
    root.style.setProperty('--sb-hover-bg', resolvedTheme.hoverBg);
    root.style.setProperty('--sb-active-bg', resolvedTheme.activeBg);
    root.style.setProperty('--sb-active-text', resolvedTheme.activeText);
    root.style.setProperty('--sb-active-bar', resolvedTheme.activeBar);
    root.style.setProperty('--sb-footer-bg', resolvedTheme.footerBg);
    root.style.setProperty('--sb-group-title', config.sidebarGroupTitleColor || resolvedTheme.mutedText);
    root.style.setProperty(
      '--sb-shadow',
      isSidebarDark ? '0 25px 50px -12px rgba(2, 6, 23, 0.6)' : '0 20px 25px -5px rgba(226, 232, 240, 0.7)'
    );
    if (isSidebarDark) {
      root.setAttribute('data-sidebar-dark', 'true');
    } else {
      root.removeAttribute('data-sidebar-dark');
    }
  }, [isHydrated, themeHydrated, resolvedTheme, isSidebarDark, config.sidebarGroupTitleColor]);

  useEffect(() => {
    if (!isNarrowScreen && !collapsed) {
      setIsHovered(false);
      onHoverChange?.(false);
    }
  }, [collapsed, isNarrowScreen, onHoverChange]);

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  const handleMouseEnter = () => {
    if (!collapsed && !isNarrowScreen) return;
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setIsHovered(true);
    if (!isNarrowScreen) {
      onHoverChange?.(true);
    }
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setIsHovered(false);
    if (isNarrowScreen) {
      setMobileOpen(false);
    }
    onHoverChange?.(false);
  };

  const toggleSubmenu = (id: string) => {
    setOpenSubmenus((prev) => {
      const next = {
        ...prev,
        [id]: !prev[id],
      };
      try {
        localStorage.setItem('cis_sidebar_submenus_v1', JSON.stringify(next));
      } catch {
        // ignore localStorage errors
      }
      return next;
    });
  };

  const isPathActive = (path?: string) => {
    if (!path || !pathname) return false;
    if (path === '/') return pathname === '/';
    if (path === '/ingresos') {
      return pathname.startsWith('/ingresos') && !pathname.includes('/importar');
    }
    if (path === '/diagnosticos') {
      return pathname === '/diagnosticos';
    }
    return pathname === path || pathname.startsWith(path + '/');
  };

  const isSubmenuActive = (subItems?: SubItem[]) => {
    if (!subItems || !pathname) return false;
    return subItems.some((sub) => pathname === sub.path || (sub.path !== '/' && pathname.startsWith(sub.path)));
  };

  const menuGroups: MenuGroup[] = useMemo(
    () => [
      {
        title: 'Menú Principal',
        items: [
          {
            id: 'dashboard',
            name: 'Dashboard',
            icon: <Gauge size={18} className={isSidebarDark ? 'text-indigo-400' : 'text-indigo-600'} />,
            subItems: [
              { name: 'General', path: '/', icon: <Grid2X2 size={15} className={isSidebarDark ? 'text-sky-400' : 'text-sky-600'} /> },
              { name: 'Dash. Vigilancia', path: '/visits', icon: <ShieldCheck size={15} className={isSidebarDark ? 'text-emerald-400' : 'text-emerald-600'} /> },
              { name: 'Dash. Diagnósticos', path: '/charts', icon: <Activity size={15} className={isSidebarDark ? 'text-violet-400' : 'text-violet-600'} /> },
            ],
          },
          {
            id: 'notificacion-svs',
            name: 'Notificación SVS',
            path: '/notificacion-svs',
            icon: <FileText size={18} className={isSidebarDark ? 'text-blue-400' : 'text-blue-600'} />,
          },
          {
            id: 'calendario-epi',
            name: 'Calendario Epi',
            path: '/calendario-epi',
            icon: <CalendarDays size={18} className={isSidebarDark ? 'text-amber-400' : 'text-amber-600'} />,
          },
          {
            id: 'notas',
            name: 'Notas & Tareas',
            path: '/notas',
            icon: <CheckSquare size={18} className={isSidebarDark ? 'text-teal-400' : 'text-teal-600'} />,
          },
          {
            id: 'ingresos',
            name: 'Ingresos AT-1',
            path: '/ingresos',
            icon: <FilePenLine size={18} className={isSidebarDark ? 'text-cyan-400' : 'text-cyan-600'} />,
          },
          {
            id: 'registros-excel',
            name: 'Registros Excel',
            path: '/ingresos/importar',
            icon: <FileSpreadsheet size={18} className={isSidebarDark ? 'text-emerald-400' : 'text-emerald-600'} />,
            badge: { text: 'Excel', color: 'emerald' },
          },
        ],
      },
      {
        title: 'Reportes y Salida',
        items: [
          {
            id: 'registros-at1',
            name: 'Registros AT1',
            path: '/tables',
            icon: <Table size={18} className={isSidebarDark ? 'text-emerald-400' : 'text-emerald-600'} />,
            badge: { text: 'AT1', color: 'emerald' },
          },
          {
            id: 'sala-situacional',
            name: 'Sala Situacional',
            path: '/sala-situacional',
            icon: <BarChart2 size={18} className={isSidebarDark ? 'text-cyan-400' : 'text-cyan-600'} />,
            badge: { text: 'Gráf.', color: 'blue' },
          },
          {
            id: 'informes-at1',
            name: 'Informes AT1',
            path: '/informesat1',
            icon: <FileText size={18} className={isSidebarDark ? 'text-sky-400' : 'text-sky-600'} />,
            badge: { text: 'Diag', color: 'blue' },
          },
          {
            id: 'documentacion',
            name: 'Documentación',
            path: '/documentacion',
            icon: <BookOpen size={18} className={isSidebarDark ? 'text-indigo-400' : 'text-indigo-600'} />,
          },
          {
            id: 'informes',
            name: 'Informes',
            icon: <BarChart2 size={18} className={isSidebarDark ? 'text-purple-400' : 'text-purple-600'} />,
            subItems: [
              { name: 'Atenciones', path: '/informes/atenciones', icon: <UserCheck size={15} className={isSidebarDark ? 'text-teal-400' : 'text-teal-600'} /> },
              {
                name: 'TB9',
                path: '/informes/tb9',
                icon: <ClipboardList size={15} className={isSidebarDark ? 'text-blue-400' : 'text-blue-600'} />,
              },
              { name: 'Implantes', path: '/informes/implantes', icon: <Bandage size={15} className={isSidebarDark ? 'text-pink-400' : 'text-pink-600'} /> },
              { name: 'Tabla 3.1', path: '/informes/tabla-3-1', icon: <Table size={15} className={isSidebarDark ? 'text-fuchsia-400' : 'text-fuchsia-600'} /> },
              { name: 'AT2-r N', path: '/informes/at2r-n', icon: <ListChecks size={15} className={isSidebarDark ? 'text-indigo-400' : 'text-indigo-600'} /> },
              { name: 'Morbilidad', path: '/informes/morbilidad', icon: <Biohazard size={15} className={isSidebarDark ? 'text-red-400' : 'text-red-600'} /> },
              { name: 'ITS', path: '/informes/its', icon: <ShieldPlus size={15} className={isSidebarDark ? 'text-purple-400' : 'text-purple-600'} /> },
              {
                name: 'Alerta Semanal',
                path: '/informes/alerta-semanal',
                icon: <AlertTriangle size={15} className="text-amber-500" />,
              },
              { name: 'TRANS-2', path: '/informes/trans-2', icon: <Activity size={15} className={isSidebarDark ? 'text-cyan-400' : 'text-cyan-600'} /> },
              { name: 'SM1-07', path: '/informes/sm1-07', icon: <HeartPulse size={15} className="text-rose-500" /> },
              { name: 'SM2', path: '/informes/sm2', icon: <Building2 size={15} className={isSidebarDark ? 'text-orange-400' : 'text-orange-600'} /> },
              { name: 'SM3-07', path: '/informes/sm3-07', icon: <FileBadge size={15} className={isSidebarDark ? 'text-emerald-400' : 'text-emerald-600'} /> },
              { name: 'Hora Médico', path: '/informes/hora-medico', icon: <Clock size={15} className={isSidebarDark ? 'text-violet-400' : 'text-violet-600'} /> },
              { name: 'Comparación Cruzada', path: '/informes/comparacion-cruzada', icon: <ListChecks size={15} className={isSidebarDark ? 'text-sky-400' : 'text-sky-600'} /> },
            ],
          },
        ],
      },
      {
        title: 'Monitoría y Evaluación',
        items: [
          {
            id: 'monitoria-evaluacion',
            name: 'Monitoría y Evaluación',
            path: '/monitoria-evaluacion',
            icon: <Target size={18} className={isSidebarDark ? 'text-emerald-400' : 'text-emerald-600'} />,
          },
        ],
      },
      {
        title: 'Gestión Otras Bases',
        items: [
          {
            id: 'pacientes',
            name: 'Pacientes BD',
            path: '/pacientes',
            icon: <Users size={18} className={isSidebarDark ? 'text-blue-400' : 'text-blue-600'} />,
          },
          {
            id: 'adolescentes',
            name: 'Adolescentes',
            path: '/adolescentes',
            icon: <Baby size={18} className={isSidebarDark ? 'text-pink-400' : 'text-pink-600'} />,
          },
          {
            id: 'adulto-mayor',
            name: 'Adulto Mayor',
            path: '/adulto-mayor',
            icon: <HeartHandshake size={18} className={isSidebarDark ? 'text-amber-400' : 'text-amber-600'} />,
          },
          {
            id: 'menores-5',
            name: 'Menores de 5 Años',
            path: '/menores-5',
            icon: <Baby size={18} className={isSidebarDark ? 'text-emerald-400' : 'text-emerald-600'} />,
          },
          {
            id: 'embarazadas',
            name: 'Embarazadas',
            path: '/embarazadas',
            icon: <HeartPulse size={18} className={isSidebarDark ? 'text-rose-400' : 'text-rose-600'} />,
          },
          {
            id: 'puerperas',
            name: 'Puérperas',
            path: '/puerperas',
            icon: <ShieldPlus size={18} className={isSidebarDark ? 'text-fuchsia-400' : 'text-fuchsia-600'} />,
          },
          {
            id: 'cronicos',
            name: 'Pacientes Crónicos',
            path: '/cronicos',
            icon: <Activity size={18} className={isSidebarDark ? 'text-cyan-400' : 'text-cyan-600'} />,
          },
          {
            id: 'uta',
            name: 'UTA / Vigilancia',
            path: '/uta',
            icon: <Biohazard size={18} className={isSidebarDark ? 'text-orange-400' : 'text-orange-600'} />,
          },
        ],
      },
      {
        title: 'Administración',
        items: [
          {
            id: 'medicos',
            name: 'Médicos',
            path: '/medicos',
            icon: <Stethoscope size={18} className={isSidebarDark ? 'text-teal-400' : 'text-teal-600'} />,
          },
          {
            id: 'colonias',
            name: 'Colonias',
            path: '/colonias',
            icon: <MapPin size={18} className={isSidebarDark ? 'text-emerald-400' : 'text-emerald-600'} />,
          },
          {
            id: 'diagnosticos',
            name: 'Diagnósticos CIE-10',
            path: '/diagnosticos',
            icon: <Activity size={18} className={isSidebarDark ? 'text-rose-400' : 'text-rose-600'} />,
          },
          {
            id: 'condicionamientos',
            name: 'Reglas CIE-10',
            path: '/diagnosticos/condicionamientos',
            icon: <Sliders size={18} className={isSidebarDark ? 'text-indigo-400' : 'text-indigo-600'} />,
          },
          {
            id: 'referencias',
            name: 'Referencias',
            path: '/referencias',
            icon: <Building2 size={18} className={isSidebarDark ? 'text-purple-400' : 'text-purple-600'} />,
          },
          {
            id: 'prueba-consulta',
            name: 'Consulta SNVS',
            path: '/prueba-consulta',
            icon: <ShieldCheck size={18} className={isSidebarDark ? 'text-emerald-400' : 'text-emerald-600'} />,
          },
          {
            id: 'alerta-not',
            name: 'Alerta Not (Enlaces)',
            path: '/alerta-not',
            icon: <AlertTriangle size={18} className={isSidebarDark ? 'text-sky-400' : 'text-sky-600'} />,
          },
          {
            id: 'sincronizacion-lan',
            name: 'Sincronización LAN',
            path: '/sincronizacion-lan',
            icon: <RefreshCw size={18} className={isSidebarDark ? 'text-emerald-400' : 'text-emerald-600'} />,
          },
        ],
      },
      ...(isAdmin
        ? [
            {
              title: 'Módulo Admin',
              items: [
                {
                  id: 'usuarios',
                  name: 'Usuarios y Roles',
                  path: '/usuarios',
                  icon: <ShieldCheck size={18} className={isSidebarDark ? 'text-indigo-400' : 'text-indigo-600'} />,
                },
                {
                  id: 'customization',
                  name: 'Personalización',
                  path: '/customization',
                  icon: <Palette size={18} className={isSidebarDark ? 'text-fuchsia-400' : 'text-fuchsia-600'} />,
                },
              ],
            },
          ]
        : []),
    ],
    [isSidebarDark, isAdmin]
  );

  return (
    <>
      {/* Franja sensora en borde izquierdo para pantallas reducidas (< 1024px) */}
      <div
        onMouseEnter={() => {
          if (isNarrowScreen) setIsHovered(true);
        }}
        className="fixed top-0 bottom-0 left-0 w-3.5 z-[59] lg:hidden"
        aria-hidden="true"
      />

      <aside
        id="app-sidebar"
        data-narrow-open={isNarrowScreen && isExpanded ? 'true' : undefined}
        suppressHydrationWarning
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={
          {
            width: isNarrowScreen
              ? 'var(--sidebar-width, 260px)'
              : isExpanded
              ? 'var(--sidebar-width, 260px)'
              : 'var(--sidebar-collapsed-width, 72px)',
            backgroundColor: 'var(--sb-bg)',
            borderRight: '1px solid var(--sb-border)',
            color: 'var(--sb-text)',
            boxShadow: 'var(--sb-shadow)',
            willChange: 'width, transform',
            contain: 'layout style',
          } as React.CSSProperties
        }
        className={`fixed top-0 bottom-0 left-0 z-[60] flex flex-col justify-between px-3 select-none font-sans sidebar-custom transition-[width,transform] duration-75 ease-out no-print print:hidden overflow-hidden ${
          isNarrowScreen && !isExpanded ? 'max-lg:-translate-x-full max-lg:pointer-events-none' : 'translate-x-0'
        }`}
      >
      {/* Top Header / Brand Logo — Geometría fija acoplada a --navbar-height */}
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div
          style={{
            borderColor: 'var(--sb-border)',
            height: 'var(--navbar-height, 56px)',
          }}
          className="flex flex-row items-center justify-between shrink-0 border-b transition-colors duration-200"
        >
          <button
            type="button"
            onClick={onToggle}
            title={collapsed ? 'Fijar menú abierto' : 'Colapsar menú a solo iconos'}
            className="flex items-center text-left focus:outline-none group cursor-pointer min-w-0"
          >
            {/* Slot fijo de 48px para que el logo jamás se mueva al expandir/colapsar */}
            <div className="w-12 h-10 flex items-center justify-center shrink-0">
              <div
                style={{ backgroundColor: 'var(--sb-active-bar)' }}
                className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-sm shadow-blue-500/25 group-hover:scale-105 transition-transform duration-150 shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.4"
                    d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
            </div>

            <div
              className={`flex flex-col whitespace-nowrap transition-[opacity,transform] duration-150 ease-out ${
                isExpanded
                  ? 'opacity-100 translate-x-0 pointer-events-auto'
                  : 'opacity-0 -translate-x-2 pointer-events-none'
              }`}
            >
              <span
                style={{ color: 'var(--sb-text)' }}
                className="text-[15px] font-extrabold tracking-tight leading-none transition-colors"
              >
                Estadísticas{' '}
                <span style={{ color: 'var(--sb-active-text)' }}>1.7</span>
              </span>
              <span
                style={{ color: 'var(--sb-muted-text)' }}
                className="text-[9px] font-bold uppercase tracking-[0.14em] mt-0.5"
              >
                Salud Pública CIS
              </span>
            </div>
          </button>

          {/* Botón de colapsar con doble flecha — siempre montado, animado con opacidad */}
          <button
            type="button"
            onClick={onToggle}
            title={collapsed ? 'Fijar Sidebar' : 'Contraer Sidebar'}
            className={`p-1.5 rounded-lg transition-[opacity,transform,background-color] duration-150 focus:outline-none cursor-pointer shrink-0 ${
              isExpanded
                ? 'opacity-100 translate-x-0 pointer-events-auto'
                : 'opacity-0 translate-x-2 pointer-events-none'
            } ${
              isSidebarDark
                ? 'text-slate-400 hover:text-white hover:bg-white/10'
                : 'text-slate-400 hover:text-slate-800 hover:bg-black/5'
            }`}
          >
            <svg
              className={`w-4 h-4 transition-transform duration-200 ${
                collapsed ? 'rotate-180' : ''
              }`}
              style={collapsed ? { color: 'var(--sb-active-text)' } : undefined}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>
        </div>

        {/* Navigation Menu List (scroll limpio sin franja lateral visible) */}
        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto overflow-x-hidden py-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <nav className="mb-2">
            <div className="flex flex-col gap-3">
              {menuGroups.map((group, groupIdx) => (
                <div
                  key={group.title}
                  style={groupIdx > 0 ? { borderColor: 'var(--sb-border)' } : undefined}
                  className={groupIdx > 0 ? 'pt-2.5 border-t transition-colors duration-200' : ''}
                >
                  {/* Group Title — siempre montado para evitar reflujo al hacer hover */}
                  <div className="relative h-4 mb-1.5 flex items-center overflow-hidden">
                    <h2
                      className={`sidebar-group-title px-2.5 text-[10px] uppercase leading-[16px] font-bold tracking-wider whitespace-nowrap transition-[opacity,transform] duration-150 ease-out ${
                        isExpanded
                          ? 'opacity-100 translate-x-0'
                          : 'opacity-0 -translate-x-1 pointer-events-none'
                      }`}
                    >
                      {group.title}
                    </h2>
                    <div
                      className={`absolute inset-y-0 left-0 w-12 flex items-center justify-center transition-opacity duration-150 ${
                        !isExpanded ? 'opacity-100' : 'opacity-0 pointer-events-none'
                      }`}
                    >
                      <span
                        style={{ backgroundColor: 'var(--sb-muted-text)' }}
                        className="w-4 h-[2px] rounded-full opacity-40"
                      />
                    </div>
                  </div>

                  {/* Items List */}
                  <ul className="sidebar-menu-list flex flex-col gap-0.5">
                    {group.items.map((item) => {
                      const hasSub = Boolean(item.subItems && item.subItems.length > 0);
                      const isOpen = Boolean(openSubmenus[item.id]);
                      const active = hasSub ? isSubmenuActive(item.subItems) : isPathActive(item.path);

                      const itemStateClass = active
                        ? 'menu-item-active font-semibold'
                        : 'menu-item-inactive';

                      return (
                        <li key={item.id} className="relative">
                          {/* Barra vertical sutil en el borde izquierdo solo cuando está activo */}
                          {active && (
                            <span
                              style={{ backgroundColor: 'var(--sb-active-bar)' }}
                              className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full z-10 pointer-events-none"
                            />
                          )}

                          {hasSub ? (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleSubmenu(item.id)}
                                title={!isExpanded ? item.name : undefined}
                                style={{ color: active ? 'var(--sb-active-text)' : 'var(--sb-text)' }}
                                className={`menu-item group relative w-full flex items-center rounded-lg py-1.5 text-[13.5px] font-medium transition-colors duration-150 cursor-pointer overflow-hidden ${itemStateClass}`}
                              >
                                {/* Slot fijo de 48px para el icono: cero salto horizontal */}
                                <span
                                  style={{
                                    color: active ? 'var(--sb-active-text)' : 'var(--sb-muted-text)',
                                  }}
                                  className="w-12 shrink-0 flex items-center justify-center transition-colors duration-150"
                                >
                                  {item.icon}
                                </span>

                                <span
                                  className={`menu-item-text flex-1 text-left truncate whitespace-nowrap transition-[opacity,transform] duration-150 ease-out ${
                                    isExpanded
                                      ? 'opacity-100 translate-x-0'
                                      : 'opacity-0 -translate-x-1.5 pointer-events-none'
                                  }`}
                                >
                                  {item.name}
                                </span>

                                <span
                                  className={`pr-2.5 shrink-0 flex items-center transition-[opacity,transform] duration-150 ${
                                    isExpanded
                                      ? 'opacity-100 translate-x-0'
                                      : 'opacity-0 translate-x-1 pointer-events-none'
                                  }`}
                                >
                                  <ChevronDown
                                    size={14}
                                    style={{
                                      color: isOpen ? 'var(--sb-active-text)' : 'var(--sb-muted-text)',
                                    }}
                                    className={`transition-transform duration-200 ease-out ${
                                      isOpen ? 'rotate-180' : ''
                                    }`}
                                  />
                                </span>
                              </button>

                              {/* Acordeón acelerado con CSS Grid 0fr -> 1fr (Cero lag de max-height) */}
                              <div
                                className={`sb-accordion grid ${
                                  isHydrated
                                    ? 'transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
                                    : 'transition-none'
                                } ${
                                  isOpen && isExpanded
                                    ? 'grid-rows-[1fr] opacity-100 mt-0.5'
                                    : 'grid-rows-[0fr] opacity-0 mt-0 pointer-events-none'
                                }`}
                              >
                                <div className="overflow-hidden">
                                  <ul
                                    style={{ borderColor: 'var(--sb-border)' }}
                                    className="menu-dropdown flex flex-col gap-0.5 ml-6 pl-2.5 pr-1 py-0.5 border-l"
                                  >
                                    {item.subItems!.map((subItem) => {
                                      const subActive = isPathActive(subItem.path);
                                      return (
                                        <li key={subItem.path} className="relative">
                                          <Link
                                            href={subItem.path}
                                            style={{
                                              color: subActive
                                                ? 'var(--sb-active-text)'
                                                : 'var(--sb-muted-text)',
                                            }}
                                            className={`menu-dropdown-item group flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap transition-colors duration-150 ${
                                              subActive
                                                ? 'menu-dropdown-item-active font-semibold'
                                                : 'menu-dropdown-item-inactive'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2 truncate">
                                              <span className="shrink-0 flex items-center justify-center">
                                                {subItem.icon}
                                              </span>
                                              <span className="menu-item-text truncate">{subItem.name}</span>
                                            </div>
                                          </Link>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                </div>
                              </div>
                            </>
                          ) : (
                            <Link
                              href={item.path || '#'}
                              title={!isExpanded ? item.name : undefined}
                              style={{ color: active ? 'var(--sb-active-text)' : 'var(--sb-text)' }}
                              className={`menu-item group relative w-full flex items-center rounded-lg py-1.5 text-[13.5px] font-medium transition-colors duration-150 overflow-hidden ${itemStateClass}`}
                            >
                              {/* Slot fijo de 48px para el icono */}
                              <span
                                style={{
                                  color: active ? 'var(--sb-active-text)' : 'var(--sb-muted-text)',
                                }}
                                className="w-12 shrink-0 flex items-center justify-center transition-colors duration-150"
                              >
                                {item.icon}
                              </span>

                              <span
                                className={`menu-item-text flex-1 truncate whitespace-nowrap transition-[opacity,transform] duration-150 ease-out ${
                                  isExpanded
                                    ? 'opacity-100 translate-x-0'
                                    : 'opacity-0 -translate-x-1.5 pointer-events-none'
                                }`}
                              >
                                {item.name}
                              </span>

                              {item.badge && (
                                <span
                                  className={`menu-item-badge mr-2 px-1.5 py-0.5 text-[9.5px] font-bold rounded border shrink-0 transition-opacity duration-150 ${
                                    isExpanded ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                  } ${
                                    item.badge.color === 'emerald'
                                      ? isSidebarDark
                                        ? 'bg-emerald-950/80 text-emerald-400 border-emerald-500/30'
                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : isSidebarDark
                                      ? 'bg-blue-950/80 text-blue-400 border-blue-500/30'
                                      : 'bg-blue-50 text-blue-700 border-blue-200'
                                  }`}
                                >
                                  {item.badge.text}
                                </span>
                              )}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </nav>
        </div>
      </div>

      {/* Footer Info + Quick Light/Dark Switcher — Geometría estable */}
      <div
        style={{
          borderColor: 'var(--sb-border)',
          backgroundColor: 'var(--sb-footer-bg)',
        }}
        className="sidebar-footer h-12 px-2 border-t -mx-3 flex items-center justify-between shrink-0 transition-colors duration-200"
      >
        <div
          className={`flex items-center gap-2 min-w-0 pl-2 transition-[opacity,transform] duration-150 ${
            isExpanded
              ? 'opacity-100 translate-x-0'
              : 'opacity-0 -translate-x-2 pointer-events-none w-0 overflow-hidden'
          }`}
        >
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <div
            style={{ color: isFooterDark ? '#94a3b8' : '#475569' }}
            className="text-[11px] truncate whitespace-nowrap"
          >
            Activo •{' '}
            <span className={`font-semibold ${isFooterDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
              v1.7 LAN
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          title={
            theme === 'dark'
              ? 'Modo Oscuro activo — Clic para cambiar a Modo Claro'
              : 'Modo Claro activo — Clic para cambiar a Modo Oscuro'
          }
          className={`flex items-center justify-center gap-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer shrink-0 ${
            isExpanded ? 'px-2.5 py-1 mr-1' : 'w-8 h-8 mx-auto'
          } ${
            isFooterDark
              ? 'bg-slate-800/90 border-slate-700 text-slate-200 hover:bg-slate-700'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 shadow-2xs'
          }`}
        >
          {theme === 'dark' ? (
            <>
              <Moon size={13} className="text-indigo-400 shrink-0" />
              {isExpanded && <span>Modo Oscuro</span>}
            </>
          ) : (
            <>
              <Sun size={13} className="text-amber-500 shrink-0" />
              {isExpanded && <span>Modo Claro</span>}
            </>
          )}
        </button>
      </div>
    </aside>
    {isNarrowScreen && mobileOpen && (
      <div
        onClick={() => {
          setMobileOpen(false);
          setIsHovered(false);
        }}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] z-[55] lg:hidden"
        aria-hidden="true"
      />
    )}
    </>
  );
}
