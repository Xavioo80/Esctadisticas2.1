'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useTheme } from '@/context/ThemeContext';
import { useGlobalConfig } from '@/context/GlobalConfigContext';
import {
  Sun,
  Moon,
  Search,
  Bell,
  Command,
  Sliders,
  Grid,
  Palette,
  X,
  Menu,
  ShieldAlert,
  FileWarning,
  LogOut,
  UserCheck,
  FileText,
  FilePenLine,
  Plus,
  BarChart2,
  ChevronDown,
  ClipboardList,
  Bandage,
  Table as TableIcon,
  ListChecks,
  Biohazard,
  ShieldPlus,
  AlertTriangle,
  Activity,
  HeartPulse,
  Building2,
  FileBadge,
  Clock,
} from 'lucide-react';

const HEADER_INFORMES_ITEMS = [
  { name: 'Atenciones', path: '/informes/atenciones', icon: UserCheck, color: 'text-teal-500' },
  { name: 'TB9', path: '/informes/tb9', icon: ClipboardList, color: 'text-blue-500' },
  { name: 'Implantes', path: '/informes/implantes', icon: Bandage, color: 'text-pink-500' },
  { name: 'Tabla 3.1', path: '/informes/tabla-3-1', icon: TableIcon, color: 'text-fuchsia-500' },
  { name: 'AT2-r N', path: '/informes/at2r-n', icon: ListChecks, color: 'text-indigo-500' },
  { name: 'Morbilidad', path: '/informes/morbilidad', icon: Biohazard, color: 'text-red-500' },
  { name: 'ITS', path: '/informes/its', icon: ShieldPlus, color: 'text-purple-500' },
  { name: 'Alerta Semanal', path: '/informes/alerta-semanal', icon: AlertTriangle, color: 'text-amber-500' },
  { name: 'TRANS-2', path: '/informes/trans-2', icon: Activity, color: 'text-cyan-500' },
  { name: 'SM1-07', path: '/informes/sm1-07', icon: HeartPulse, color: 'text-rose-500' },
  { name: 'SM2', path: '/informes/sm2', icon: Building2, color: 'text-orange-500' },
  { name: 'SM3-07', path: '/informes/sm3-07', icon: FileBadge, color: 'text-emerald-500' },
  { name: 'Hora Médico', path: '/informes/hora-medico', icon: Clock, color: 'text-violet-500' },
];

interface SessionUser {
  name: string;
  email: string;
  role: string;
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const {
    config,
    setIsSettingsOpen,
    setIsTableSettingsOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
  } = useGlobalConfig();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [informesMenuOpen, setInformesMenuOpen] = useState(false);
  const [iconSearchOpen, setIconSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUser, setCurrentUser] = useState<SessionUser>({
    name: 'Usuario',
    email: '',
    role: '',
  });
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.authenticated || !data?.user) return;
        setCurrentUser({
          name: data.user.name || 'Usuario',
          email: data.user.email || '',
          role: data.user.role || 'usuario',
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const isAdmin = currentUser.role.trim().toLowerCase() === 'administrador';

  const handleLogout = async () => {
    setUserMenuOpen(false);
    try {
      await fetch('/api/auth/me', { method: 'POST' });
    } catch {
      // ignore
    }
    router.push('/login');
    router.refresh();
  };

  useEffect(() => {
    setInformesMenuOpen(false);
    setAlertsOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInformesMenuOpen(false);
        setAlertsOpen(false);
        setUserMenuOpen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (config.searchMode === 'icon') {
          setIconSearchOpen(true);
        }
        requestAnimationFrame(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [config.searchMode]);

  const handleSearchSubmit = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    router.push(`/tables?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header
      style={{
        backgroundColor: 'var(--navbar-custom-bg, var(--navbar-bg))',
        borderBottom: '1px solid var(--navbar-border)',
        height: 'var(--navbar-height)',
      }}
      className="sticky top-0 z-40 w-full min-w-0 flex items-center justify-between gap-2 px-3 sm:px-5 shadow-sm navbar-custom no-print print:hidden"
    >
      {/* Mobile Sidebar Toggle + Search Input */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
              window.dispatchEvent(new CustomEvent('cis:toggle-mobile-sidebar'));
            } else {
              setSidebarCollapsed(!sidebarCollapsed);
            }
          }}
          title="Expandir o ocultar menú lateral"
          className="flex lg:hidden items-center justify-center w-9 h-9 rounded-lg border transition-all hover:bg-slate-500/10 shadow-xs cursor-pointer shrink-0"
          style={{
            borderColor: 'var(--border-color)',
            backgroundColor: 'var(--bg-surface-elevated)',
            color: 'var(--text-primary)',
          }}
        >
          <Menu size={17} />
        </button>

        {config.showHeaderSearch !== false && (
          <div className="relative">
            {/* Icono acoplado en pantallas reducidas (< xl) o cuando searchMode === 'icon' */}
            {!iconSearchOpen && (
              <button
                type="button"
                onClick={() => {
                  setIconSearchOpen(true);
                  requestAnimationFrame(() => searchInputRef.current?.focus());
                }}
                title="Abrir buscador rápido (Ctrl + K)"
                className={`${
                  config.searchMode === 'icon' ? 'flex' : 'flex xl:hidden'
                } items-center justify-center w-9 h-9 rounded-lg border transition-all hover:bg-slate-500/10 shadow-xs cursor-pointer shrink-0`}
                style={{
                  borderColor: 'var(--border-color)',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  color: 'var(--text-primary)',
                }}
              >
                <Search size={16} />
              </button>
            )}

            {/* Input visible directamente en >= xl (si searchMode !== 'icon') o desplegado al tocar el icono */}
            <div
              className={`${
                iconSearchOpen
                  ? 'fixed left-3 right-3 top-2 z-50 sm:static sm:w-56 md:w-64'
                  : config.searchMode === 'icon'
                  ? 'hidden'
                  : 'hidden xl:block w-56 2xl:w-64'
              } transition-all duration-200`}
            >
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearchSubmit();
                    } else if (e.key === 'Escape') {
                      setIconSearchOpen(false);
                    }
                  }}
                  placeholder="Buscar paciente, CIE-10, médico..."
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    color: 'var(--input-text)',
                    borderColor: 'var(--input-border)',
                  }}
                  className="w-full text-xs sm:text-sm pl-9 pr-12 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all placeholder:text-slate-400 shadow-sm"
                />
                {iconSearchOpen || config.searchMode === 'icon' ? (
                  <button
                    type="button"
                    onClick={() => setIconSearchOpen(false)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title="Cerrar búsqueda"
                  >
                    <X size={15} />
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-flex items-center gap-0.5 absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-slate-500/10 rounded border border-slate-500/20">
                    <Command size={11} /> K
                  </kbd>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Accesos Rápidos del Header: compactos en móvil para evitar desbordamiento */}
      <nav aria-label="Accesos rápidos" className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <Link
          href="/tables"
          title="Registros AT1"
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-xs ${
            pathname === '/tables' || pathname?.startsWith('/tables/')
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-emerald-500/10 text-[var(--text-primary)] hover:border-emerald-500/40'
          }`}
        >
          <TableIcon size={14} className={pathname === '/tables' ? 'text-white' : 'text-emerald-500'} />
          <span className="hidden md:inline whitespace-nowrap">Registros AT1</span>
        </Link>

        <Link
          href="/informesat1"
          title="Informes AT1"
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-xs ${
            pathname === '/informesat1' || pathname?.startsWith('/informesat1/')
              ? 'bg-sky-600 text-white border-sky-600'
              : 'border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-sky-500/10 text-[var(--text-primary)] hover:border-sky-500/40'
          }`}
        >
          <FileText size={14} className={pathname === '/informesat1' ? 'text-white' : 'text-sky-500'} />
          <span className="hidden md:inline whitespace-nowrap">Informes AT1</span>
        </Link>

        <Link
          href="/ingresos"
          title="Ingresos AT1"
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-xs ${
            pathname === '/ingresos'
              ? 'bg-cyan-600 text-white border-cyan-600'
              : 'border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-cyan-500/10 text-[var(--text-primary)] hover:border-cyan-500/40'
          }`}
        >
          <FilePenLine size={14} className={pathname === '/ingresos' ? 'text-white' : 'text-cyan-500'} />
          <span className="hidden md:inline whitespace-nowrap">Ingresos AT1</span>
        </Link>

        <Link
          href="/ingresos/create"
          title="Nuevo Registro AT1"
          className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-xs ${
            pathname === '/ingresos/create'
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          <Plus size={14} className={pathname === '/ingresos/create' ? 'text-white' : 'text-emerald-500'} />
          <span className="hidden md:inline whitespace-nowrap">Nuevo Registro</span>
        </Link>

        {/* Lista desplegable de Informes */}
        <div className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => {
              setInformesMenuOpen((prev) => !prev);
              setAlertsOpen(false);
              setUserMenuOpen(false);
            }}
            title="Lista de Informes"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-xs cursor-pointer ${
              pathname?.startsWith('/informes/')
                ? 'bg-purple-600 text-white border-purple-600'
                : 'border-[var(--border-color)] bg-[var(--bg-surface-elevated)] hover:bg-purple-500/10 text-[var(--text-primary)] hover:border-purple-500/40'
            }`}
          >
            <BarChart2 size={14} className={pathname?.startsWith('/informes/') ? 'text-white' : 'text-purple-500'} />
            <span className="hidden md:inline whitespace-nowrap">Informes</span>
            <ChevronDown
              size={13}
              className={`transition-transform duration-150 ${informesMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {informesMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setInformesMenuOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 md:left-0 md:right-auto mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700/80 p-2 z-50">
                <div className="px-2.5 py-1.5 mb-1 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Informes del Sistema
                  </span>
                  <span className="text-[10px] font-semibold text-purple-600 dark:text-purple-400">
                    {HEADER_INFORMES_ITEMS.length} reportes
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 max-h-80 overflow-y-auto">
                  {HEADER_INFORMES_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.path || pathname?.startsWith(item.path + '/');
                    return (
                      <Link
                        key={item.path}
                        href={item.path}
                        onClick={() => setInformesMenuOpen(false)}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-purple-600 text-white shadow-xs'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Icon size={14} className={isActive ? 'text-white shrink-0' : `${item.color} shrink-0`} />
                        <span className="truncate">{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </nav>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Link to Vista de Personalización General (solo Administrador) */}
        {isAdmin && (
          <Link
            href="/customization"
            title="Vista de Personalización General del Sistema"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-semibold text-xs transition-all shadow-xs"
          >
            <Palette size={15} className="text-indigo-500" />
            <span className="hidden lg:inline">Personalización</span>
          </Link>
        )}

        {/* Dark/Light Mode Switcher (Solo Icono) */}
        <button
          onClick={toggleTheme}
          title={
            theme === 'dark'
              ? 'Modo Oscuro activo — Clic para cambiar a Modo Claro (Alt + Shift + D)'
              : 'Modo Claro activo — Clic para cambiar a Modo Oscuro (Alt + Shift + D)'
          }
          className="relative flex items-center justify-center w-9 h-9 rounded-lg border transition-all hover:scale-105 active:scale-95 shadow-xs cursor-pointer shrink-0"
          style={{
            borderColor: 'var(--border-color)',
            backgroundColor: 'var(--bg-surface-elevated)',
            color: 'var(--text-primary)',
          }}
        >
          {theme === 'dark' ? (
            <Moon size={16} className="text-indigo-400 shrink-0" />
          ) : (
            <Sun size={16} className="text-amber-500 shrink-0" />
          )}
        </button>

        {/* Right Sidebar - Ajustes de Tablas (solo Administrador) */}
        {isAdmin && (
          <button
            onClick={() => setIsTableSettingsOpen(true)}
            title="Diseño y Ajustes de Tablas (Right Sidebar) - Alt + T"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-500/40 bg-blue-600/10 hover:bg-blue-600/20 text-blue-600 dark:text-blue-400 font-semibold text-xs transition-all shadow-xs cursor-pointer"
          >
            <Sliders size={15} className="text-blue-500" />
            <span className="hidden xl:inline font-medium">Diseño Tablas</span>
          </button>
        )}

        {/* Notifications Icon with Badge (Controlled by showHeaderNotifications) */}
        {config.showHeaderNotifications !== false && (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAlertsOpen((prev) => !prev);
                setUserMenuOpen(false);
              }}
              className="flex items-center justify-center w-9 h-9 rounded-lg border transition-all hover:bg-slate-500/10 shadow-xs cursor-pointer"
              style={{
                borderColor: 'var(--border-color)',
                backgroundColor: 'var(--bg-surface-elevated)',
                color: 'var(--text-primary)',
              }}
              title="Alertas Epidemiológicas"
            >
              <Bell size={17} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-blue-500/20 animate-pulse" />
            </button>

            {alertsOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setAlertsOpen(false)}
                />
                <div
                  className="absolute right-0 mt-2 w-72 rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-slate-800 shadow-xl z-40 py-2 text-xs divide-y divide-slate-100 dark:divide-slate-800"
                  style={{ animation: 'fadeInDown 0.15s ease-out' }}
                >
                  <div className="px-4 py-2 flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-100">Vigilancia Epidemiológica</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500 font-semibold">Activo</span>
                  </div>
                  <div className="py-1">
                    <Link
                      href="/informes/alerta-semanal"
                      onClick={() => setAlertsOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <ShieldAlert size={16} className="text-amber-500 shrink-0" />
                      <div>
                        <div className="font-semibold">Alerta Semanal</div>
                        <div className="text-[11px] text-slate-400">Monitoreo semanal de eventos</div>
                      </div>
                    </Link>
                    <Link
                      href="/notificacion-svs"
                      onClick={() => setAlertsOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <FileWarning size={16} className="text-rose-500 shrink-0" />
                      <div>
                        <div className="font-semibold">Notificación SVS</div>
                        <div className="text-[11px] text-slate-400">Notificación obligatoria de casos</div>
                      </div>
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* User Profile Summary with Dropdown */}
        <div className="relative pl-3 border-l" style={{ borderColor: 'var(--border-color)' }}>
          <button
            type="button"
            onClick={() => {
              setUserMenuOpen(!userMenuOpen);
              setAlertsOpen(false);
            }}
            className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-slate-500/10 transition-colors cursor-pointer text-left focus:outline-hidden"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-xs text-white shadow-sm ring-2 ring-blue-500/20">
              {getUserInitials(currentUser.name)}
            </div>
            <div className="hidden sm:flex flex-col">
              <span
                className="text-sm font-semibold leading-tight truncate max-w-[140px]"
                style={{ color: 'var(--text-primary)' }}
              >
                {currentUser.name}
              </span>
              <span className="text-xs text-blue-500 font-medium">{currentUser.role}</span>
            </div>
          </button>

          {/* Dropdown Menu */}
          {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setUserMenuOpen(false)}
              />
              <div
                className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-slate-700/80 shadow-2xl z-50 py-2 text-xs divide-y divide-slate-100 dark:divide-slate-800"
                style={{ animation: 'fadeInDown 0.15s ease-out' }}
              >
                <div className="px-4 py-2.5">
                  <p className="font-bold text-sm text-slate-800 dark:text-slate-100">{currentUser.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{currentUser.email}</p>
                  <span className="inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                    Rol: {currentUser.role}
                  </span>
                </div>

                <div className="py-1">
                  {isAdmin && (
                    <>
                      <Link
                        href="/customization"
                        onClick={() => setUserMenuOpen(false)}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        <Palette size={16} className="text-indigo-500" />
                        <div>
                          <div className="font-semibold text-xs">Vista de Personalización General</div>
                          <div className="text-[11px] text-slate-400">Temas, escala, sidebar y tipografía</div>
                        </div>
                      </Link>

                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          setIsSettingsOpen(true);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        <Sliders size={16} className="text-blue-500" />
                        <div>
                          <div className="font-semibold text-xs">Panel Rápido del Sistema</div>
                          <div className="text-[11px] text-slate-400">Fuentes, colores y encabezados</div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setUserMenuOpen(false);
                          setIsTableSettingsOpen(true);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        <Grid size={16} className="text-emerald-500" />
                        <div>
                          <div className="font-semibold text-xs">Ajustes de Tablas e Informes</div>
                          <div className="text-[11px] text-slate-400">Ancho, crosshair y tamaño de celdas</div>
                        </div>
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => {
                      toggleTheme();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {theme === 'dark' ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-indigo-500" />}
                    <div>
                      <div className="font-semibold text-xs">Cambiar a Modo {theme === 'dark' ? 'Claro' : 'Oscuro'}</div>
                      <div className="text-[11px] text-slate-400">Alternar tema visual</div>
                    </div>
                  </button>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-left text-indigo-600 dark:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    <UserCheck size={15} />
                    <span>Cambiar de Usuario</span>
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold cursor-pointer"
                  >
                    <LogOut size={15} />
                    <span>Cerrar Sesión</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
