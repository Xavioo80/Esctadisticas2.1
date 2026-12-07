'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  useGlobalConfig,
  SIDEBAR_LIGHT_PRESETS,
  SIDEBAR_DARK_PRESETS,
} from '@/context/GlobalConfigContext';
import Swal from 'sweetalert2';
import { Image as ImageIcon, Upload, Trash2, RotateCcw, ExternalLink, Plus, Eye, EyeOff } from 'lucide-react';

interface LoginSlideItem {
  id: number;
  title: string | null;
  subtitle: string | null;
  image_url: string;
  orden: number;
  active: number;
}

function compressImageToDataUrl(file: File, maxWidth = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function CustomizationPage() {
  const { config, updateConfig, resetUiConfig, sidebarCollapsed, setSidebarCollapsed } = useGlobalConfig();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [slides, setSlides] = useState<LoginSlideItem[]>([]);
  const [slidesLoading, setSlidesLoading] = useState(true);
  const [uploadingSlide, setUploadingSlide] = useState(false);
  const [slideTitle, setSlideTitle] = useState('Bienvenido.');
  const [slideSubtitle, setSlideSubtitle] = useState('Sistema de Información Estadística y Vigilancia Epidemiológica');
  const [slideUrl, setSlideUrl] = useState('');
  const [idleTimeoutEnabled, setIdleTimeoutEnabled] = useState(true);

  useEffect(() => {
    try {
      const cookieMatch = document.cookie.match(/(?:^|;\s*)sing_idle_timeout_enabled=([^;]+)/);
      if (cookieMatch) {
        setIdleTimeoutEnabled(cookieMatch[1] !== '0');
        return;
      }
      const stored = localStorage.getItem('sing_idle_timeout_enabled');
      if (stored !== null) {
        setIdleTimeoutEnabled(stored !== '0');
      }
    } catch {}
  }, []);

  const handleToggleIdleTimeout = (enabled: boolean) => {
    setIdleTimeoutEnabled(enabled);
    try {
      localStorage.setItem('sing_idle_timeout_enabled', enabled ? '1' : '0');
      document.cookie = `sing_idle_timeout_enabled=${enabled ? '1' : '0'}; path=/; max-age=31536000; SameSite=Lax`;
      window.dispatchEvent(new Event('cis-idle-setting-changed'));
    } catch {}
    Swal.fire({
      icon: 'success',
      title: enabled ? 'Modo de espera (10 min) activado' : 'Modo de espera desactivado',
      text: enabled
        ? 'La sesión se cerrará tras 10 minutos de inactividad y volverá a la misma página al reingresar.'
        : 'La sesión permanecerá abierta sin cierre automático por inactividad.',
      timer: 2200,
      showConfirmButton: false,
    });
  };

  const loadSlides = async () => {
    setSlidesLoading(true);
    try {
      const res = await fetch('/api/login-settings', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) setSlides(data.slides || []);
    } catch {
      // ignore
    } finally {
      setSlidesLoading(false);
    }
  };

  useEffect(() => {
    loadSlides();
  }, []);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingSlide(true);
    try {
      for (const file of files) {
        const dataUrl = await compressImageToDataUrl(file);
        const res = await fetch('/api/login-settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: slideTitle.trim() || 'Bienvenido.',
            subtitle: slideSubtitle.trim() || file.name.replace(/\.[^.]+$/, ''),
            image_data: dataUrl,
          }),
        });
        const data = await res.json();
        if (data.success && data.slides) setSlides(data.slides);
      }
      Swal.fire({
        icon: 'success',
        title: 'Imagen(es) agregadas al Login',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch {
      Swal.fire('Error', 'No se pudo cargar la imagen.', 'error');
    } finally {
      setUploadingSlide(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddSlideUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slideUrl.trim()) return;
    setUploadingSlide(true);
    try {
      const res = await fetch('/api/login-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: slideTitle.trim() || 'Bienvenido.',
          subtitle: slideSubtitle.trim(),
          image_url: slideUrl.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSlides(data.slides || []);
        setSlideUrl('');
      }
    } finally {
      setUploadingSlide(false);
    }
  };

  const handleToggleSlide = async (s: LoginSlideItem) => {
    const res = await fetch('/api/login-settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: s.id,
        title: s.title || 'Bienvenido.',
        subtitle: s.subtitle || '',
        active: s.active === 1 ? 0 : 1,
      }),
    });
    const data = await res.json();
    if (data.success) setSlides(data.slides || []);
  };

  const handleDeleteSlide = async (id: number) => {
    const res = await fetch(`/api/login-settings?id=${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) setSlides(data.slides || []);
  };

  const handleResetSlides = async () => {
    const res = await fetch('/api/login-settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset_defaults' }),
    });
    const data = await res.json();
    if (data.success) {
      setSlides(data.slides || []);
      Swal.fire({
        icon: 'success',
        title: 'Imágenes predeterminadas restauradas',
        timer: 1400,
        showConfirmButton: false,
      });
    }
  };

  const handleReset = async () => {
    const result = await Swal.fire({
      title: '¿Restablecer Personalización?',
      text: 'Se restaurarán los colores, fuentes, escala de resolución y opciones del menú a sus valores predeterminados.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, restablecer',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#2563eb',
    });

    if (result.isConfirmed) {
      resetUiConfig();
      Swal.fire({
        icon: 'success',
        title: 'Restablecido',
        text: 'Se han restaurado los valores predeterminados de la interfaz.',
        timer: 1600,
        showConfirmButton: false,
      });
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto custom-scrollbar p-2 sm:p-4 pb-12 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Personalización de la Interfaz</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configura la apariencia global del sistema según tus preferencias. Los cambios se guardan automáticamente en este navegador.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl shadow-xs hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Restablecer Valores por Defecto
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card Seguridad: Modalidad de Espera de 10 minutos */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs lg:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-800 dark:text-white">
                  Modalidad de Espera por Inactividad (10 minutos)
                </h2>
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full ${
                    idleTimeoutEnabled
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {idleTimeoutEnabled ? 'Activada' : 'Desactivada'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {idleTimeoutEnabled
                  ? 'Cierra la sesión automáticamente tras 10 minutos sin actividad. Al volver a iniciar sesión, regresarás automáticamente a la misma página donde estabas.'
                  : 'El cierre automático por inactividad está desactivado. La sesión permanecerá abierta de forma continua.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleToggleIdleTimeout(!idleTimeoutEnabled)}
            className={`relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              idleTimeoutEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
            role="switch"
            aria-checked={idleTimeoutEnabled}
            title="Activar o desactivar cierre automático de sesión tras 10 minutos"
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                idleTimeoutEnabled ? 'translate-x-7' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Card 0: Adaptabilidad y Resolución de Pantalla (Full Width) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs lg:col-span-2 relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
                    Adaptabilidad de Resolución y Escala de Pantalla
                  </h2>
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 rounded-full">
                    Pro Responsive
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Optimiza el espacio de trabajo para laptops pequeñas (1366x768), monitores Full HD (1080p) o pantallas Ultra-Wide (2K/4K).
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Sub-opción 1: Ancho del Contenedor Principal */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Ancho del Área de Trabajo (Contenedor)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  {
                    id: 'fluid' as const,
                    label: '100% Fluido',
                    sub: 'Ancho Completo',
                    barClass: 'w-full h-3 bg-blue-500/40 rounded-xs',
                  },
                  {
                    id: 'wide' as const,
                    label: 'Extendido (2K)',
                    sub: 'Máx 1920px',
                    barClass: 'w-5/6 h-3 bg-blue-500/40 rounded-xs',
                  },
                  {
                    id: 'standard' as const,
                    label: 'Estándar (2XL)',
                    sub: 'Máx 1536px',
                    barClass: 'w-4/6 h-3 bg-blue-500/40 rounded-xs',
                  },
                  {
                    id: 'compact' as const,
                    label: 'Compacto (XL)',
                    sub: 'Máx 1280px',
                    barClass: 'w-3/6 h-3 bg-blue-500/40 rounded-xs',
                  },
                ].map((opt) => {
                  const active = config.containerWidth === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateConfig({ containerWidth: opt.id })}
                      className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center gap-2 cursor-pointer ${
                        active
                          ? 'border-blue-500 bg-blue-50/50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500 font-semibold ring-2 ring-blue-500/20'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="w-full h-6 rounded bg-slate-200 dark:bg-slate-700 flex items-center justify-center p-1">
                        <div className={opt.barClass} />
                      </div>
                      <div className="text-xs leading-tight">{opt.label}</div>
                      <span className="text-[10px] opacity-75">{opt.sub}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Usa <strong>100% Fluido</strong> para aprovechar toda tu pantalla en tablas grandes como AT2R o Producción Médica.
              </p>
            </div>

            {/* Sub-opción 2: Escala de Resolución / Zoom de Interfaz */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Escala Global de Resolución (Densidad de Pantalla)
                </label>
                <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 rounded">
                  {config.resolutionScale === 'auto' ? 'Automático' : config.resolutionScale}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                <button
                  type="button"
                  onClick={() => updateConfig({ resolutionScale: 'auto' })}
                  className={`col-span-3 sm:col-span-6 py-2 px-3 rounded-xl border text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    config.resolutionScale === 'auto'
                      ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>Auto-Adaptativo Inteligente (Recomendado)</span>
                </button>

                {[
                  { id: '85%' as const, label: '85%', sub: 'Laptop 13"' },
                  { id: '90%' as const, label: '90%', sub: 'Compacto' },
                  { id: '95%' as const, label: '95%', sub: 'Medio' },
                  { id: '100%' as const, label: '100%', sub: '1080p Estándar' },
                  { id: '110%' as const, label: '110%', sub: 'Grande 2K' },
                  { id: '120%' as const, label: '120%', sub: 'Extra 4K' },
                ].map((scale) => {
                  const active = config.resolutionScale === scale.id;
                  return (
                    <button
                      key={scale.id}
                      type="button"
                      onClick={() => updateConfig({ resolutionScale: scale.id })}
                      className={`py-2 px-2 rounded-lg border text-xs transition-all flex flex-col items-center cursor-pointer ${
                        active
                          ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500 font-bold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{scale.label}</span>
                      <span className="text-[9px] opacity-70">{scale.sub}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                Ajusta proporcionalmente todos los elementos (menús, tablas, formularios y tarjetas) sin deformar el diseño.
              </p>
            </div>
          </div>
        </div>

        {/* Card 1: Temas Predeterminados (Full Width) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs lg:col-span-2">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Temas Predeterminados</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Selecciona una paleta de colores global para botones, enlaces, bordes y elementos destacados.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
            {[
              {
                id: 'default' as const,
                title: 'Predeterminado',
                sub: 'Azul original (#465fff)',
                ring: 'border-blue-600 bg-blue-50/40 dark:bg-blue-500/10 ring-2 ring-blue-500/20',
                badgeBg: 'bg-blue-600',
                bar1: 'bg-[#465fff]',
                bar2: 'bg-[#ecf3ff] border border-[#465fff]/30',
                dot1: 'bg-[#465fff]',
                dot2: 'bg-[#3641f5]',
                activeBg: '#ecf3ff',
                activeText: '#465fff',
              },
              {
                id: 'gray' as const,
                title: 'Modo Gris',
                sub: 'Tonos neutros y sobrios',
                ring: 'border-gray-600 bg-gray-50 dark:bg-gray-800/60 ring-2 ring-gray-500/20',
                badgeBg: 'bg-gray-700',
                bar1: 'bg-[#4b5563]',
                bar2: 'bg-[#f3f4f6] border border-[#4b5563]/30',
                dot1: 'bg-[#4b5563]',
                dot2: 'bg-[#374151]',
                activeBg: '#f3f4f6',
                activeText: '#374151',
              },
              {
                id: 'darkgray' as const,
                title: 'Gris Neutro',
                sub: 'Slate ejecutivo suave',
                ring: 'border-slate-600 bg-slate-50/70 dark:bg-slate-800/70 ring-2 ring-slate-500/20',
                badgeBg: 'bg-slate-600',
                bar1: 'bg-[#334155]',
                bar2: 'bg-[#e2e8f0] border border-[#64748b]/30',
                dot1: 'bg-[#475569]',
                dot2: 'bg-[#334155]',
                activeBg: '#f1f5f9',
                activeText: '#334155',
              },
              {
                id: 'ocean' as const,
                title: 'Azul Océano',
                sub: 'Fresco y profesional',
                ring: 'border-sky-600 bg-sky-50/40 dark:bg-sky-500/10 ring-2 ring-sky-500/20',
                badgeBg: 'bg-sky-600',
                bar1: 'bg-[#0284c7]',
                bar2: 'bg-[#e0f2fe] border border-[#0284c7]/30',
                dot1: 'bg-[#0284c7]',
                dot2: 'bg-[#0369a1]',
                activeBg: '#e0f2fe',
                activeText: '#0284c7',
              },
              {
                id: 'emerald' as const,
                title: 'Verde Esmeralda',
                sub: 'Clínico y natural',
                ring: 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-500/10 ring-2 ring-emerald-500/20',
                badgeBg: 'bg-emerald-600',
                bar1: 'bg-[#059669]',
                bar2: 'bg-[#d1fae5] border border-[#059669]/30',
                dot1: 'bg-[#059669]',
                dot2: 'bg-[#047857]',
                activeBg: '#ecfdf5',
                activeText: '#059669',
              },
              {
                id: 'violet' as const,
                title: 'Violeta Real',
                sub: 'Moderno y elegante',
                ring: 'border-violet-600 bg-violet-50/40 dark:bg-violet-500/10 ring-2 ring-violet-500/20',
                badgeBg: 'bg-violet-600',
                bar1: 'bg-[#7c3aed]',
                bar2: 'bg-[#ede9fe] border border-[#7c3aed]/30',
                dot1: 'bg-[#7c3aed]',
                dot2: 'bg-[#6d28d9]',
                activeBg: '#f5f3ff',
                activeText: '#7c3aed',
              },
              {
                id: 'rose' as const,
                title: 'Rosa Intenso',
                sub: 'Cálido y vibrante',
                ring: 'border-rose-600 bg-rose-50/40 dark:bg-rose-500/10 ring-2 ring-rose-500/20',
                badgeBg: 'bg-rose-600',
                bar1: 'bg-[#e11d48]',
                bar2: 'bg-[#ffe4e6] border border-[#e11d48]/30',
                dot1: 'bg-[#e11d48]',
                dot2: 'bg-[#be123c]',
                activeBg: '#fff1f2',
                activeText: '#e11d48',
              },
              {
                id: 'cobalt' as const,
                title: 'Azul Cobalto',
                sub: 'Corporativo intenso',
                ring: 'border-blue-700 bg-blue-50/40 dark:bg-blue-500/10 ring-2 ring-blue-600/20',
                badgeBg: 'bg-blue-700',
                bar1: 'bg-[#1d4ed8]',
                bar2: 'bg-[#dbeafe] border border-[#1d4ed8]/30',
                dot1: 'bg-[#1d4ed8]',
                dot2: 'bg-[#1e40af]',
                activeBg: '#eff6ff',
                activeText: '#1d4ed8',
              },
              {
                id: 'cyan' as const,
                title: 'Turquesa Clínico',
                sub: 'Cian médico brillante',
                ring: 'border-cyan-600 bg-cyan-50/40 dark:bg-cyan-500/10 ring-2 ring-cyan-500/20',
                badgeBg: 'bg-cyan-600',
                bar1: 'bg-[#0891b2]',
                bar2: 'bg-[#cffafe] border border-[#0891b2]/30',
                dot1: 'bg-[#0891b2]',
                dot2: 'bg-[#0e7490]',
                activeBg: '#ecfeff',
                activeText: '#0891b2',
              },
              {
                id: 'teal' as const,
                title: 'Verde Quirúrgico',
                sub: 'Teal hospitalario sereno',
                ring: 'border-teal-600 bg-teal-50/40 dark:bg-teal-500/10 ring-2 ring-teal-500/20',
                badgeBg: 'bg-teal-600',
                bar1: 'bg-[#0d9488]',
                bar2: 'bg-[#ccfbf1] border border-[#0d9488]/30',
                dot1: 'bg-[#0d9488]',
                dot2: 'bg-[#0f766e]',
                activeBg: '#f0fdfa',
                activeText: '#0d9488',
              },
              {
                id: 'indigo' as const,
                title: 'Índigo Profundo',
                sub: 'Analítico y ejecutivo',
                ring: 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-500/10 ring-2 ring-indigo-500/20',
                badgeBg: 'bg-indigo-600',
                bar1: 'bg-[#4f46e5]',
                bar2: 'bg-[#e0e7ff] border border-[#4f46e5]/30',
                dot1: 'bg-[#4f46e5]',
                dot2: 'bg-[#4338ca]',
                activeBg: '#eef2ff',
                activeText: '#4f46e5',
              },
              {
                id: 'fuchsia' as const,
                title: 'Fucsia Moderno',
                sub: 'Energía e innovación',
                ring: 'border-fuchsia-600 bg-fuchsia-50/40 dark:bg-fuchsia-500/10 ring-2 ring-fuchsia-500/20',
                badgeBg: 'bg-fuchsia-600',
                bar1: 'bg-[#c026d3]',
                bar2: 'bg-[#fae8ff] border border-[#c026d3]/30',
                dot1: 'bg-[#c026d3]',
                dot2: 'bg-[#a21caf]',
                activeBg: '#fdf4ff',
                activeText: '#c026d3',
              },
              {
                id: 'crimson' as const,
                title: 'Carmesí Urgencias',
                sub: 'Alto contraste clínico',
                ring: 'border-red-600 bg-red-50/40 dark:bg-red-500/10 ring-2 ring-red-500/20',
                badgeBg: 'bg-red-600',
                bar1: 'bg-[#dc2626]',
                bar2: 'bg-[#fee2e2] border border-[#dc2626]/30',
                dot1: 'bg-[#dc2626]',
                dot2: 'bg-[#b91c1c]',
                activeBg: '#fef2f2',
                activeText: '#dc2626',
              },
              {
                id: 'amber' as const,
                title: 'Ámbar Dorado',
                sub: 'Cálido y luminoso',
                ring: 'border-amber-600 bg-amber-50/40 dark:bg-amber-500/10 ring-2 ring-amber-500/20',
                badgeBg: 'bg-amber-600',
                bar1: 'bg-[#d97706]',
                bar2: 'bg-[#fef3c7] border border-[#d97706]/30',
                dot1: 'bg-[#d97706]',
                dot2: 'bg-[#b45309]',
                activeBg: '#fffbeb',
                activeText: '#d97706',
              },
            ].map((t) => {
              const active = config.palette === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    updateConfig({
                      palette: t.id,
                      sidebarActiveBg: '',
                      sidebarActiveText: '',
                    })
                  }
                  className={`group relative flex flex-col items-start p-4 rounded-xl border-2 transition-all text-left cursor-pointer ${
                    active
                      ? t.ring
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-3">
                    <span className="font-semibold text-sm text-slate-800 dark:text-white">{t.title}</span>
                    {active && (
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full ${t.badgeBg} text-white`}>
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                        </svg>
                      </span>
                    )}
                  </div>
                  <div className="w-full h-12 rounded-lg bg-slate-100 dark:bg-slate-800 p-2 flex items-center gap-2 border border-slate-200 dark:border-slate-700">
                    <div className="w-6 h-full rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex flex-col gap-1 p-1">
                      <div className={`w-full h-1.5 rounded-full ${t.bar1}`} />
                      <div className="w-3/4 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                    </div>
                    <div className="flex-1 flex flex-col gap-1.5">
                      <div className={`w-1/2 h-2 rounded-full ${t.bar2}`} />
                      <div className="flex gap-1">
                        <span className={`w-4 h-4 rounded-full ${t.dot1}`} />
                        <span className={`w-4 h-4 rounded-full ${t.dot2}`} />
                        <span className="w-4 h-4 rounded-full bg-slate-800" />
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">{t.sub}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card 2: Temas y Colores del Sidebar (Modo Claro y Modo Oscuro) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs lg:col-span-2">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
                Temas Predeterminados y Colores del Sidebar (Modo Claro y Modo Oscuro)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Elige un tema predeterminado independiente para Modo Claro y para Modo Oscuro, o personaliza libremente los colores de la barra lateral.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Comportamiento Automático / Fijo */}
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Sincronización del Esquema del Sidebar
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'auto', label: 'Automático Inteligente', sub: 'Usa tu tema Claro en día y Oscuro en noche' },
                  { id: 'light', label: 'Fijar Siempre Claro', sub: 'Mantiene el tema claro del Sidebar siempre' },
                  { id: 'dark', label: 'Fijar Siempre Oscuro', sub: 'Mantiene el tema oscuro del Sidebar siempre' },
                ].map((mode) => {
                  const active = (config.sidebarTheme || 'auto') === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => updateConfig({ sidebarTheme: mode.id })}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium transition-all flex flex-col items-center gap-0.5 cursor-pointer ${
                        active
                          ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500 font-semibold ring-2 ring-blue-500/15'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{mode.label}</span>
                      <span className="text-[10px] opacity-75">{mode.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid 2 Columnas: Temas Modo Claro vs Temas Modo Oscuro */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Columna 1: Temas Predeterminados para Modo Claro */}
              <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200/80 dark:border-slate-700/70 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      Temas del Sidebar para Modo Claro
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Se aplica automáticamente cuando el sistema está en Modo Claro
                    </p>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                    Modo Claro
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-500/15 ring-2 ring-blue-500/25'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div
                            className="w-8 h-6 rounded-md border flex items-center px-1 gap-1 shadow-2xs"
                            style={{ backgroundColor: preset.bg, borderColor: preset.border }}
                          >
                            <span
                              className="w-1.5 h-3.5 rounded-full"
                              style={{ backgroundColor: preset.activeBar }}
                            />
                            <span
                              className="flex-1 h-2 rounded-xs"
                              style={{ backgroundColor: preset.activeBg }}
                            />
                          </div>
                          {isSelected && (
                            <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">
                              ✓
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {preset.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {preset.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Color Personalizado Modo Claro */}
                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-700/70 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Fondo Libre (Claro)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={config.sidebarLightCustomBg || '#ffffff'}
                        onChange={(e) =>
                          updateConfig({ sidebarLightCustomBg: e.target.value, sidebarCustomBg: '' })
                        }
                        className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-white shrink-0"
                      />
                      <input
                        type="text"
                        placeholder="Tema"
                        value={config.sidebarLightCustomBg || ''}
                        onChange={(e) =>
                          updateConfig({ sidebarLightCustomBg: e.target.value, sidebarCustomBg: '' })
                        }
                        className="w-full text-[11px] font-mono px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Fondo Activo (Claro)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={config.sidebarLightActiveBg || '#eff6ff'}
                        onChange={(e) =>
                          updateConfig({ sidebarLightActiveBg: e.target.value, sidebarActiveBg: '' })
                        }
                        className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-white shrink-0"
                      />
                      <input
                        type="text"
                        placeholder="Tema"
                        value={config.sidebarLightActiveBg || ''}
                        onChange={(e) =>
                          updateConfig({ sidebarLightActiveBg: e.target.value, sidebarActiveBg: '' })
                        }
                        className="w-full text-[11px] font-mono px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Texto Activo (Claro)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={config.sidebarLightActiveText || '#2563eb'}
                        onChange={(e) =>
                          updateConfig({ sidebarLightActiveText: e.target.value, sidebarActiveText: '' })
                        }
                        className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-white shrink-0"
                      />
                      <input
                        type="text"
                        placeholder="Tema"
                        value={config.sidebarLightActiveText || ''}
                        onChange={(e) =>
                          updateConfig({ sidebarLightActiveText: e.target.value, sidebarActiveText: '' })
                        }
                        className="w-full text-[11px] font-mono px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Footer Sidebar (Claro)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={
                          config.sidebarLightFooterBg && config.sidebarLightFooterBg.startsWith('#')
                            ? config.sidebarLightFooterBg
                            : '#f8fafc'
                        }
                        onChange={(e) =>
                          updateConfig({ sidebarLightFooterBg: e.target.value, footerCustomBg: '' })
                        }
                        className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-white shrink-0"
                      />
                      <input
                        type="text"
                        placeholder="Tema"
                        value={config.sidebarLightFooterBg || ''}
                        onChange={(e) =>
                          updateConfig({ sidebarLightFooterBg: e.target.value, footerCustomBg: '' })
                        }
                        className="w-full text-[11px] font-mono px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Columna 2: Temas Predeterminados para Modo Oscuro */}
              <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200/80 dark:border-slate-700/70 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                      Temas del Sidebar para Modo Oscuro
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Se aplica automáticamente cuando el sistema está en Modo Oscuro
                    </p>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300">
                    Modo Oscuro
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-500/15 ring-2 ring-blue-500/25'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div
                            className="w-8 h-6 rounded-md border flex items-center px-1 gap-1 shadow-2xs"
                            style={{ backgroundColor: preset.bg, borderColor: preset.border }}
                          >
                            <span
                              className="w-1.5 h-3.5 rounded-full"
                              style={{ backgroundColor: preset.activeBar }}
                            />
                            <span
                              className="flex-1 h-2 rounded-xs"
                              style={{ backgroundColor: preset.activeBg }}
                            />
                          </div>
                          {isSelected && (
                            <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold">
                              ✓
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {preset.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {preset.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Color Personalizado Modo Oscuro */}
                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-700/70 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Fondo Libre (Oscuro)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={config.sidebarDarkCustomBg || '#0f172a'}
                        onChange={(e) =>
                          updateConfig({ sidebarDarkCustomBg: e.target.value, sidebarCustomBg: '' })
                        }
                        className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-slate-900 shrink-0"
                      />
                      <input
                        type="text"
                        placeholder="Tema"
                        value={config.sidebarDarkCustomBg || ''}
                        onChange={(e) =>
                          updateConfig({ sidebarDarkCustomBg: e.target.value, sidebarCustomBg: '' })
                        }
                        className="w-full text-[11px] font-mono px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Fondo Activo (Oscuro)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={
                          config.sidebarDarkActiveBg && config.sidebarDarkActiveBg.startsWith('#')
                            ? config.sidebarDarkActiveBg
                            : '#1e3a8a'
                        }
                        onChange={(e) =>
                          updateConfig({ sidebarDarkActiveBg: e.target.value, sidebarActiveBg: '' })
                        }
                        className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-slate-900 shrink-0"
                      />
                      <input
                        type="text"
                        placeholder="Tema"
                        value={config.sidebarDarkActiveBg || ''}
                        onChange={(e) =>
                          updateConfig({ sidebarDarkActiveBg: e.target.value, sidebarActiveBg: '' })
                        }
                        className="w-full text-[11px] font-mono px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Texto Activo (Oscuro)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={config.sidebarDarkActiveText || '#60a5fa'}
                        onChange={(e) =>
                          updateConfig({ sidebarDarkActiveText: e.target.value, sidebarActiveText: '' })
                        }
                        className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-slate-900 shrink-0"
                      />
                      <input
                        type="text"
                        placeholder="Tema"
                        value={config.sidebarDarkActiveText || ''}
                        onChange={(e) =>
                          updateConfig({ sidebarDarkActiveText: e.target.value, sidebarActiveText: '' })
                        }
                        className="w-full text-[11px] font-mono px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Footer Sidebar (Oscuro)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={
                          config.sidebarDarkFooterBg && config.sidebarDarkFooterBg.startsWith('#')
                            ? config.sidebarDarkFooterBg
                            : '#090d16'
                        }
                        onChange={(e) =>
                          updateConfig({ sidebarDarkFooterBg: e.target.value, footerCustomBg: '' })
                        }
                        className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer p-0.5 bg-slate-900 shrink-0"
                      />
                      <input
                        type="text"
                        placeholder="Tema"
                        value={config.sidebarDarkFooterBg || ''}
                        onChange={(e) =>
                          updateConfig({ sidebarDarkFooterBg: e.target.value, footerCustomBg: '' })
                        }
                        className="w-full text-[11px] font-mono px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Color y Estilo de Títulos de Grupo */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Color de Títulos de Sección (Grupos)
                  </label>
                  <span className="text-xs text-slate-400">
                    Ej: &quot;MENÚ PRINCIPAL&quot;, &quot;REPORTES Y SALIDA&quot;
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.sidebarGroupTitleColor || '#94a3b8'}
                    onChange={(e) => updateConfig({ sidebarGroupTitleColor: e.target.value })}
                    className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer p-0.5 bg-white dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={config.sidebarGroupTitleColor || '#94a3b8'}
                    onChange={(e) => updateConfig({ sidebarGroupTitleColor: e.target.value })}
                    className="w-24 text-xs font-mono px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white uppercase"
                  />
                </div>
              </div>

              {/* Peso de fuente de los títulos del sidebar */}
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Grosor de Letra de Títulos de Sección
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'normal' as const, label: 'Normal', cls: 'font-normal' },
                    { id: 'semibold' as const, label: 'Semi-Negrita', cls: 'font-semibold' },
                    { id: 'bold' as const, label: 'Negrita (Bold)', cls: 'font-bold' },
                  ].map((fw) => {
                    const active = config.sidebarGroupTitleFontWeight === fw.id;
                    return (
                      <button
                        key={fw.id}
                        type="button"
                        onClick={() => updateConfig({ sidebarGroupTitleFontWeight: fw.id })}
                        className={`py-2 px-3 rounded-lg border text-xs transition-all cursor-pointer ${fw.cls} ${
                          active
                            ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {fw.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Densidad y Tamaño del Menú Lateral */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
                Densidad de Padding y Tamaño de Menú
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ajusta el espaciado vertical, tamaño de letra y modo de visualización del menú lateral.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {/* Padding Density */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Espaciado entre Elementos (Padding del Sidebar)
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'compact' as const, label: 'Compacto', sub: 'Más elementos visibles' },
                  { id: 'normal' as const, label: 'Normal', sub: 'Balanceado' },
                  { id: 'spacious' as const, label: 'Espacioso', sub: 'Mayor separación' },
                ].map((d) => {
                  const active = config.sidebarPaddingDensity === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => updateConfig({ sidebarPaddingDensity: d.id })}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium transition-all flex flex-col items-center gap-1 cursor-pointer ${
                        active
                          ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{d.label}</span>
                      <span className="text-[10px] opacity-70">{d.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tamaño de letra de los botones del sidebar */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Tamaño de Letra de Botones del Menú Lateral
              </label>
              <div className="grid grid-cols-5 gap-2">
                {(['12px', '13px', '14px', '15px', '16px'] as const).map((sz) => {
                  const active = config.sidebarItemFontSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateConfig({ sidebarItemFontSize: sz })}
                      className={`py-2 px-2 rounded-lg border text-xs transition-all cursor-pointer ${
                        active
                          ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {sz} {sz === '14px' ? '(Normal)' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grosor de letra de los botones del sidebar */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Grosor de Letra de Botones del Menú Lateral
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'normal' as const, label: 'Normal', cls: 'font-normal' },
                  { id: 'medium' as const, label: 'Medio', cls: 'font-medium' },
                  { id: 'semibold' as const, label: 'Semi-Bold', cls: 'font-semibold' },
                  { id: 'bold' as const, label: 'Negrita', cls: 'font-bold' },
                ].map((fw) => {
                  const active = config.sidebarItemFontWeight === fw.id;
                  return (
                    <button
                      key={fw.id}
                      type="button"
                      onClick={() => updateConfig({ sidebarItemFontWeight: fw.id })}
                      className={`py-2 px-2 rounded-lg border text-xs transition-all cursor-pointer ${fw.cls} ${
                        active
                          ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {fw.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modo Solo Iconos */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-slate-800 dark:text-white">
                  Modo Ver Solo Iconos (Colapsar Sidebar)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mantiene el menú lateral contraído mostrando únicamente los iconos (se expande suavemente al pasar el cursor).
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={sidebarCollapsed}
                  onChange={(e) => setSidebarCollapsed(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-blue-600" />
              </label>
            </div>
          </div>
        </div>

        {/* Card 4: Tipografía y Fuente Global */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Tipografía del Sistema (Fuente)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cambia la familia tipográfica, el tamaño general y el estilo de las letras en todo el sistema.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {/* Familia de Fuente */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Tipo de Fuente (Google Fonts)
              </label>
              <select
                value={config.fontFamily.replace(/['"]/g, '').split(',')[0].trim()}
                onChange={(e) => updateConfig({ fontFamily: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              >
                <optgroup label="Clásicas de Windows / Microsoft Office">
                  <option value="Arial">Arial (Clásica Universal)</option>
                  <option value="Arial Nova">Arial Nova (Moderna Estilizada Windows)</option>
                  <option value="Calibri">Calibri (Estándar Microsoft Office)</option>
                  <option value="Tahoma">Tahoma (Compacta y Nítida en Tablas)</option>
                  <option value="Times New Roman">Times New Roman (Formal / Documento Oficial)</option>
                  <option value="Segoe UI">Segoe UI (Nativa de Windows 10/11)</option>
                  <option value="Verdana">Verdana (Alta Visibilidad en Pantalla)</option>
                  <option value="Trebuchet MS">Trebuchet MS (Humanista Clásica)</option>
                  <option value="Georgia">Georgia (Serif Clásica de Pantalla)</option>
                </optgroup>
                <optgroup label="Modernas UI & Dashboard">
                  <option value="Outfit">Outfit (Por defecto - Moderna y Geométrica)</option>
                  <option value="Inter">Inter (Estándar Clínico / Alta Legibilidad)</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans (Corporativa / Dashboard)</option>
                  <option value="Manrope">Manrope (Elegante y Limpia para Datos)</option>
                  <option value="DM Sans">DM Sans (Minimalista y Equilibrada)</option>
                  <option value="Urbanist">Urbanist (Vanguardista y Geométrica)</option>
                  <option value="Space Grotesk">Space Grotesk (Tecnológica y Precisa)</option>
                </optgroup>
                <optgroup label="Institucionales y Corporativas">
                  <option value="Roboto">Roboto (Clásica Android / Google)</option>
                  <option value="Open Sans">Open Sans (Humanista / Institucional)</option>
                  <option value="Lato">Lato (Cálida y Profesional)</option>
                  <option value="Montserrat">Montserrat (Ejecutiva y Firme)</option>
                  <option value="Nunito">Nunito (Suave y Amigable)</option>
                  <option value="Poppins">Poppins (Suave y Redondeada)</option>
                  <option value="Source Sans 3">Source Sans 3 (Adobe - Claridad Editorial)</option>
                  <option value="IBM Plex Sans">IBM Plex Sans (Corporativa Científica IBM)</option>
                  <option value="Work Sans">Work Sans (Optimizada para Pantallas)</option>
                  <option value="Rubik">Rubik (Bordes Suaves y Moderna)</option>
                  <option value="Quicksand">Quicksand (Redondeada Ligera)</option>
                  <option value="Raleway">Raleway (Elegante y Estilizada)</option>
                  <option value="Ubuntu">Ubuntu (Humanista Técnica)</option>
                </optgroup>
                <optgroup label="Lectura Rápida, Editorial y Monoespaciadas">
                  <option value="Lexend">Lexend (Especial para Lectura Rápida)</option>
                  <option value="Atkinson Hyperlegible">Atkinson Hyperlegible (Máxima Accesibilidad Visual)</option>
                  <option value="Merriweather">Merriweather (Serif Editorial Clásica)</option>
                  <option value="Playfair Display">Playfair Display (Serif Ejecutiva)</option>
                  <option value="JetBrains Mono">JetBrains Mono (Monoespaciada Analítica)</option>
                  <option value="IBM Plex Mono">IBM Plex Mono (Tablas y Código Preciso)</option>
                  <option value="Fira Code">Fira Code (Monoespaciada / Técnica)</option>
                </optgroup>
              </select>
            </div>

            {/* Escala de Tamaño de Fuente General */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Tamaño General de Texto
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {[
                  { id: '13px', label: 'Muy Compacto', sub: '13px' },
                  { id: '14px', label: 'Compacto', sub: '14px' },
                  { id: '15px', label: 'Normal', sub: '15px (Estándar)' },
                  { id: '16px', label: 'Medio', sub: '16px' },
                  { id: '18px', label: 'Grande', sub: '18px' },
                  { id: '20px', label: 'Extra Grande', sub: '20px' },
                ].map((fs) => {
                  const active = (config.fontSizeScale || '15px') === fs.id;
                  return (
                    <button
                      key={fs.id}
                      type="button"
                      onClick={() => {
                        const basePx = parseInt(fs.id, 10);
                        updateConfig({
                          fontSizeScale: fs.id,
                          fontSizeBase: basePx,
                          fontSizeTitle: Math.round(basePx * 1.25),
                          fontSizeSubtitle: Math.round(basePx * 0.85),
                        });
                      }}
                      className={`py-2 px-2 rounded-lg border text-xs transition-all cursor-pointer flex flex-col items-center ${
                        active
                          ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <span>{fs.label}</span>
                      <span className="text-[10px] opacity-70">{fs.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tamaño de Títulos y Agregados/Subtítulos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Tamaño de Títulos
                  </label>
                  <span className="text-[11px] font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 rounded">
                    {config.fontSizeTitle}px
                  </span>
                </div>
                <input
                  type="range"
                  min="14"
                  max="32"
                  step="1"
                  value={config.fontSizeTitle}
                  onChange={(e) => updateConfig({ fontSizeTitle: parseInt(e.target.value, 10) })}
                  className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Tamaño de Agregados y Subtítulos
                  </label>
                  <span className="text-[11px] font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 rounded">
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
            </div>

            {/* Negrita Global */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Grosor General del Texto (Negritas)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'normal' as const, label: 'Normal (Por Defecto)', cls: 'font-normal' },
                  { id: 'semibold' as const, label: 'Semi-Negrita Global', cls: 'font-semibold' },
                  { id: 'bold' as const, label: 'Negrita Intensa', cls: 'font-bold' },
                ].map((gfw) => {
                  const active = config.globalFontWeight === gfw.id;
                  return (
                    <button
                      key={gfw.id}
                      type="button"
                      onClick={() => updateConfig({ globalFontWeight: gfw.id })}
                      className={`py-2 px-3 rounded-lg border text-xs transition-all cursor-pointer ${gfw.cls} ${
                        active
                          ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {gfw.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Card 5: Elementos Generales del Header */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
                Elementos Generales del Header (Encabezado Superior)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Muestra, oculta o compacta las herramientas de la barra superior.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {/* Buscador General */}
            <div className="space-y-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-medium text-slate-800 dark:text-white">
                    Buscador General (Barra de Búsqueda)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Mostrar el buscador rápido en la barra superior.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showHeaderSearch !== false}
                    onChange={(e) => updateConfig({ showHeaderSearch: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-blue-600" />
                </label>
              </div>

              {/* Modo del Buscador */}
              {config.showHeaderSearch !== false && (
                <div className="pl-2 pt-1">
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Estilo del Buscador:
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => updateConfig({ searchMode: 'expanded' })}
                      className={`py-2 px-3 rounded-lg border text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        config.searchMode === 'expanded'
                          ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300 font-medium'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
                      </svg>
                      <span>Barra Completa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateConfig({ searchMode: 'icon' })}
                      className={`py-2 px-3 rounded-lg border text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        config.searchMode === 'icon'
                          ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300 font-medium'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                      </svg>
                      <span>Solo Icono (Lupa)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Notificaciones */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-slate-800 dark:text-white">
                  Icono de Notificaciones (Campana)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mostrar u ocultar el botón de alertas en el encabezado superior.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showHeaderNotifications !== false}
                  onChange={(e) => updateConfig({ showHeaderNotifications: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-blue-600" />
              </label>
            </div>
          </div>
        </div>

        {/* Card 6: Carrusel de Imágenes de Inicio de Sesión (Full Width) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs lg:col-span-2 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <ImageIcon size={20} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
                  Imágenes Laterales del Login (Carrusel automático cada 5s)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sube las fotografías o fondos institucionales que rotarán en el panel derecho de la pantalla de inicio de sesión.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/login"
                target="_blank"
                className="h-9 px-3.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center gap-1.5 hover:bg-indigo-100 transition"
              >
                <ExternalLink size={14} />
                <span>Ver Login</span>
              </Link>

              <button
                type="button"
                onClick={handleResetSlides}
                className="h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Restaurar Fondos Base</span>
              </button>
            </div>
          </div>

          {/* Formulario de carga de imágenes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end bg-slate-50/80 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/70">
            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Título sobre la imagen
              </label>
              <input
                type="text"
                value={slideTitle}
                onChange={(e) => setSlideTitle(e.target.value)}
                placeholder="Ej: Bienvenido."
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>

            <div className="lg:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subtítulo o mensaje institucional
              </label>
              <input
                type="text"
                value={slideSubtitle}
                onChange={(e) => setSlideSubtitle(e.target.value)}
                placeholder="Descripción breve"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                O agregar por URL de imagen
              </label>
              <form onSubmit={handleAddSlideUrl} className="flex gap-1.5">
                <input
                  type="text"
                  value={slideUrl}
                  onChange={(e) => setSlideUrl(e.target.value)}
                  placeholder="https://... o /ruta.jpg"
                  className="flex-1 h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <button
                  type="submit"
                  disabled={uploadingSlide || !slideUrl.trim()}
                  className="h-9 px-3 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Plus size={14} />
                </button>
              </form>
            </div>

            <div className="lg:col-span-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleUploadFiles}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingSlide}
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-9 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-60"
              >
                <Upload size={14} />
                <span>{uploadingSlide ? 'Subiendo...' : 'Subir Imagen'}</span>
              </button>
            </div>
          </div>

          {/* Cuadrícula de imágenes cargadas */}
          {slidesLoading ? (
            <div className="py-6 text-center text-xs text-slate-500">Cargando imágenes del carrusel...</div>
          ) : slides.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              No hay imágenes configuradas. Sube una imagen o restaura los fondos base.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className={`rounded-xl border overflow-hidden flex flex-col bg-slate-50 dark:bg-slate-800/50 transition ${
                    slide.active
                      ? 'border-slate-200 dark:border-slate-700'
                      : 'border-rose-300/60 dark:border-rose-500/40 opacity-60'
                  }`}
                >
                  <div className="relative h-32 bg-slate-900 overflow-hidden">
                    <img
                      src={slide.image_url}
                      alt={slide.title || `Slide ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold">
                      #{idx + 1}
                    </span>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                        {slide.title || 'Sin título'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {slide.subtitle || 'Fondo lateral de inicio de sesión'}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                      <button
                        type="button"
                        onClick={() => handleToggleSlide(slide)}
                        className={`text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                          slide.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {slide.active ? <Eye size={13} /> : <EyeOff size={13} />}
                        <span>{slide.active ? 'Visible' : 'Oculta'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSlide(slide.id)}
                        className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

