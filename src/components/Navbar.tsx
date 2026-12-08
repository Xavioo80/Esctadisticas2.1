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
  ArrowRight,
  Stethoscope,
  BookOpen,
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

const QUICK_COMMAND_ROUTES = [
  { label: 'Panel Principal', hint: 'Resumen estadístico y serie temporal', path: '/', icon: Activity },
  { label: 'Registros AT1', hint: 'Tabla completa con filtros por columna', path: '/tables', icon: TableIcon },
  { label: 'Ingresos Diarios', hint: 'Consolidado diario de atenciones', path: '/ingresos', icon: FilePenLine },
  { label: 'Nuevo Registro AT1', hint: 'Capturar nueva consulta clínica', path: '/ingresos/create', icon: Plus },
  { label: 'Sala Situacional', hint: 'Top patologías CIE-10 y demografía', path: '/sala-situacional', icon: ShieldAlert },
  { label: 'Análisis Gráfico', hint: 'Curvas interactivas y exportación CSV', path: '/charts', icon: BarChart2 },
  { label: 'Catálogo CIE-10', hint: 'Diagnósticos y códigos epidemiológicos', path: '/diagnosticos', icon: BookOpen },
  { label: 'Médicos', hint: 'Productividad y personal médico', path: '/medicos', icon: Stethoscope },
  { label: 'Alerta Semanal', hint: 'Vigilancia epidemiológica por semana', path: '/informes/alerta-semanal', icon: AlertTriangle },
  { label: 'Notificación SVS', hint: 'Eventos de notificación obligatoria', path: '/notificacion-svs', icon: FileWarning },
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
  const [searchFocused, setSearchFocused] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [activeCmdIndex, setActiveCmdIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [currentUser, setCurrentUser] = useState<SessionUser>({
    name: 'Usuario',
    email: '',
    role: '',
  });
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const paletteInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setInformesMenuOpen(false);
    setAlertsOpen(false);
    setUserMenuOpen(false);
    setSearchFocused(false);
    setCommandPaletteOpen(false);
    setIconSearchOpen(false);
  }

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

  const filteredCommands = QUICK_COMMAND_ROUTES.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q);
  }).slice(0, 6);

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
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInformesMenuOpen(false);
        setAlertsOpen(false);
        setUserMenuOpen(false);
        setSearchFocused(false);
        setCommandPaletteOpen(false);
        setIconSearchOpen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveCmdIndex(0);
        if (config.showHeaderSearch === false) {
          setCommandPaletteOpen((prev) => {
            const next = !prev;
            if (next) {
              requestAnimationFrame(() => {
                paletteInputRef.current?.focus();
                paletteInputRef.current?.select();
              });
            }
            return next;
          });
        } else {
          if (config.searchMode === 'icon') {
            setIconSearchOpen(true);
          }
          setSearchFocused(true);
          requestAnimationFrame(() => {
            searchInputRef.current?.focus();
            searchInputRef.current?.select();
          });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [config.searchMode, config.showHeaderSearch]);

  const handleSearchSubmit = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setSearchFocused(false);
    setIconSearchOpen(false);
    setCommandPaletteOpen(false);
    router.push(`/tables?search=${encodeURIComponent(trimmed)}`);
  };

  const handleQuickRoute = (path: string) => {
    setSearchFocused(false);
    setIconSearchOpen(false);
    setCommandPaletteOpen(false);
    setSearchQuery('');
    setActiveCmdIndex(0);
    router.push(path);
  };

  const hasSearchOption = searchQuery.trim().length > 0;
  const totalNavItems = (hasSearchOption ? 1 : 0) + filteredCommands.length;
  const safeActiveIndex = totalNavItems > 0 ? Math.min(activeCmdIndex, totalNavItems - 1) : 0;

  const handleCommandKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (totalNavItems > 0) {
        setActiveCmdIndex((prev) => (prev + 1) % totalNavItems);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (totalNavItems > 0) {
        setActiveCmdIndex((prev) => (prev - 1 + totalNavItems) % totalNavItems);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (hasSearchOption && safeActiveIndex === 0) {
        handleSearchSubmit();
      } else {
        const cmdIdx = hasSearchOption ? safeActiveIndex - 1 : safeActiveIndex;
        const target = filteredCommands[cmdIdx];
        if (target) {
          handleQuickRoute(target.path);
        } else if (hasSearchOption) {
          handleSearchSubmit();
        }
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIconSearchOpen(false);
      setSearchFocused(false);
      setCommandPaletteOpen(false);
      searchInputRef.current?.blur();
    }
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
          aria-label="Expandir o ocultar menú lateral"
          className="flex lg:hidden items-center justify-center w-9 h-9 rounded-lg border transition-all hover:bg-slate-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 shadow-xs cursor-pointer shrink-0"
          style={{
            borderColor: 'var(--border-color)',
            backgroundColor: 'var(--bg-surface-elevated)',
            color: 'var(--text-primary)',
          }}
        >
          <Menu size={17} />
        </button>

        {config.showHeaderSearch !== false && (
          <div className="relative" ref={searchContainerRef}>
            {/* Icono acoplado en pantallas reducidas (< xl) o cuando searchMode === 'icon' */}
            {!iconSearchOpen && (
              <button
                type="button"
                onClick={() => {
                  setIconSearchOpen(true);
                  setSearchFocused(true);
                  requestAnimationFrame(() => searchInputRef.current?.focus());
                }}
                title="Abrir buscador rápido (Ctrl + K)"
                aria-label="Abrir buscador rápido"
                className={`${
                  config.searchMode === 'icon' ? 'flex' : 'flex xl:hidden'
                } items-center justify-center w-9 h-9 rounded-lg border transition-all hover:bg-slate-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 shadow-xs cursor-pointer shrink-0`}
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
                  ? 'fixed left-3 right-3 top-2 z-50 sm:static sm:w-64 md:w-72'
                  : config.searchMode === 'icon'
                  ? 'hidden'
                  : 'hidden xl:block w-60 2xl:w-72'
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
                  onFocus={() => {
                    setSearchFocused(true);
                    setActiveCmdIndex(0);
                  }}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                    setActiveCmdIndex(0);
                  }}
                  onKeyDown={handleCommandKeyDown}
                  placeholder="Ir a vista o buscar AT1..."
                  aria-label="Buscar paciente, CIE-10, médico o módulo"
                  aria-expanded={searchFocused}
                  aria-controls="navbar-quick-command-list"
                  role="combobox"
                  aria-autocomplete="list"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    color: 'var(--input-text)',
                    borderColor: 'var(--input-border)',
                  }}
                  className="w-full text-xs sm:text-sm pl-9 pr-14 py-2 rounded-lg border outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all placeholder:text-slate-400 shadow-sm"
                />
                {iconSearchOpen || config.searchMode === 'icon' || searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (searchQuery) {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      } else {
                        setIconSearchOpen(false);
                        setSearchFocused(false);
                      }
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title="Limpiar o cerrar búsqueda"
                    aria-label="Limpiar búsqueda"
                  >
                    <X size={15} />
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-flex items-center gap-0.5 absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-500/10 rounded border border-slate-500/20">
                    <Command size={11} /> K
                  </kbd>
                )}
              </div>

              {searchFocused && (
                <div
                  id="navbar-quick-command-list"
                  role="listbox"
                  className="absolute left-0 right-0 sm:w-80 mt-2 rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-slate-700/80 shadow-2xl z-50 p-1.5"
                >
                  {hasSearchOption && (
                    <button
                      type="button"
                      role="option"
                      aria-selected={safeActiveIndex === 0}
                      onMouseEnter={() => setActiveCmdIndex(0)}
                      onClick={handleSearchSubmit}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer mb-1 ${
                        safeActiveIndex === 0
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-blue-600/10 hover:bg-blue-600/15 text-blue-700 dark:text-blue-300'
                      }`}
                    >
                      <span className="truncate">
                        Buscar &ldquo;{searchQuery.trim()}&rdquo; en Registros AT1
                      </span>
                      <ArrowRight size={13} className="shrink-0" />
                    </button>
                  )}
                  <div className="px-2.5 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <span>Navegación Rápida</span>
                    <span className="font-normal normal-case text-[10px]">↑↓ • Enter</span>
                  </div>
                  <div className="space-y-0.5 max-h-64 overflow-y-auto">
                    {filteredCommands.map((cmd, idx) => {
                      const CmdIcon = cmd.icon;
                      const itemIndex = hasSearchOption ? idx + 1 : idx;
                      const isActive = safeActiveIndex === itemIndex;
                      return (
                        <button
                          key={cmd.path}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveCmdIndex(itemIndex)}
                          onClick={() => handleQuickRoute(cmd.path)}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-blue-600/12 dark:bg-blue-500/20 ring-1 ring-blue-500/30'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800/80'
                          }`}
                        >
                          <CmdIcon
                            size={14}
                            className={
                              isActive
                                ? 'text-blue-600 dark:text-blue-400 shrink-0'
                                : 'text-slate-500 dark:text-slate-400 shrink-0'
                            }
                          />
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-xs font-semibold truncate ${
                                isActive
                                  ? 'text-blue-700 dark:text-blue-200'
                                  : 'text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              {cmd.label}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {cmd.hint}
                            </div>
                          </div>
                          {isActive && <ArrowRight size={12} className="text-blue-500 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Paleta de comandos flotante (Ctrl + K) cuando el buscador del header está oculto */}
        {commandPaletteOpen && (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-950/45 backdrop-blur-[2px]"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setCommandPaletteOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menú rápido de navegación"
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden"
            >
              <div className="relative flex items-center border-b border-slate-200 dark:border-slate-800 px-3.5 py-2.5">
                <Search size={16} className="text-slate-400 shrink-0 mr-2.5" />
                <input
                  ref={paletteInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setActiveCmdIndex(0);
                  }}
                  onKeyDown={handleCommandKeyDown}
                  placeholder="Ir a módulo o buscar en Registros AT1..."
                  aria-label="Buscar módulo o paciente"
                  className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(false)}
                  aria-label="Cerrar menú rápido"
                  className="ml-2 p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <div role="listbox" className="p-2 max-h-80 overflow-y-auto space-y-0.5">
                {hasSearchOption && (
                  <button
                    type="button"
                    role="option"
                    aria-selected={safeActiveIndex === 0}
                    onMouseEnter={() => setActiveCmdIndex(0)}
                    onClick={handleSearchSubmit}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer mb-1 ${
                      safeActiveIndex === 0
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-blue-600/10 hover:bg-blue-600/15 text-blue-700 dark:text-blue-300'
                    }`}
                  >
                    <span className="truncate">
                      Buscar &ldquo;{searchQuery.trim()}&rdquo; en Registros AT1
                    </span>
                    <ArrowRight size={14} className="shrink-0" />
                  </button>
                )}
                {filteredCommands.map((cmd, idx) => {
                  const CmdIcon = cmd.icon;
                  const itemIndex = hasSearchOption ? idx + 1 : idx;
                  const isActive = safeActiveIndex === itemIndex;
                  return (
                    <button
                      key={cmd.path}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveCmdIndex(itemIndex)}
                      onClick={() => handleQuickRoute(cmd.path)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-blue-600/12 dark:bg-blue-500/20 ring-1 ring-blue-500/30'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <CmdIcon
                        size={15}
                        className={
                          isActive
                            ? 'text-blue-600 dark:text-blue-400 shrink-0'
                            : 'text-slate-500 dark:text-slate-400 shrink-0'
                        }
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-xs font-semibold truncate ${
                            isActive
                              ? 'text-blue-700 dark:text-blue-200'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {cmd.label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {cmd.hint}
                        </div>
                      </div>
                      {isActive && <ArrowRight size={13} className="text-blue-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              <div className="px-3.5 py-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/60">
                <span>↑ ↓ para navegar • Enter para abrir</span>
                <span>Esc para cerrar</span>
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
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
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
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 ${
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
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/40 ${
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
          className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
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
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/40 ${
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
                  <span className="text-[10px] font-semibold text-purple-600 dark:text-purple-400 tabular-nums">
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
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-semibold text-xs transition-all shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
          >
            <Palette size={15} className="text-indigo-500" />
            <span className="hidden lg:inline">Personalización</span>
          </Link>
        )}

        {/* Dark/Light Mode Switcher (Solo Icono) */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          title={
            theme === 'dark'
              ? 'Modo Oscuro activo — Clic para cambiar a Modo Claro (Alt + Shift + D)'
              : 'Modo Claro activo — Clic para cambiar a Modo Oscuro (Alt + Shift + D)'
          }
          className="relative flex items-center justify-center w-9 h-9 rounded-lg border transition-all hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 shadow-xs cursor-pointer shrink-0"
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
            type="button"
            onClick={() => setIsTableSettingsOpen(true)}
            title="Diseño y Ajustes de Tablas (Right Sidebar) - Alt + T"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-500/40 bg-blue-600/10 hover:bg-blue-600/20 text-blue-600 dark:text-blue-400 font-semibold text-xs transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <Sliders size={15} className="text-blue-500" />
            <span className="hidden xl:inline font-medium">Diseño Tablas</span>
          </button>
        )}

        {/* Notifications Icon */}
        {config.showHeaderNotifications !== false && (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAlertsOpen((prev) => !prev);
                setUserMenuOpen(false);
              }}
              aria-label="Alertas Epidemiológicas"
              className="relative flex items-center justify-center w-9 h-9 rounded-lg border transition-all hover:bg-slate-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 shadow-xs cursor-pointer shrink-0"
              style={{
                borderColor: 'var(--border-color)',
                backgroundColor: 'var(--bg-surface-elevated)',
                color: 'var(--text-primary)',
              }}
              title="Alertas Epidemiológicas"
            >
              <Bell size={17} />
              <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-amber-500" />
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
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">SESAL</span>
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
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Monitoreo semanal de eventos</div>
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
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Notificación obligatoria de casos</div>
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
            className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-slate-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 transition-colors cursor-pointer text-left"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-xs text-white shadow-sm ring-2 ring-blue-500/20 shrink-0">
              {getUserInitials(currentUser.name)}
            </div>
            <div className="hidden sm:flex flex-col">
              <span
                className="text-sm font-semibold leading-tight truncate max-w-[140px]"
                style={{ color: 'var(--text-primary)' }}
              >
                {currentUser.name}
              </span>
              <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">{currentUser.role}</span>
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
