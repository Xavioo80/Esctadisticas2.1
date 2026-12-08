'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Layers,
  ChevronLeft,
  ChevronRight,
  Menu,
  KeyRound,
  ShieldCheck,
  Clock,
} from 'lucide-react';

interface PublicUser {
  id: number;
  name: string;
  email: string;
}

interface LoginSlide {
  id: number;
  title: string | null;
  subtitle: string | null;
  image_url: string;
  orden: number;
  active: number;
}

const FALLBACK_GRADIENTS = [
  'linear-gradient(135deg, #172554 0%, #1d4ed8 55%, #fde68a 100%)',
  'linear-gradient(135deg, #042f2e 0%, #0284c7 55%, #a7f3d0 100%)',
  'linear-gradient(135deg, #1e1b4b 0%, #4338ca 55%, #f5d0fe 100%)',
];

export default function LoginPage() {
  const router = useRouter();
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const [users, setUsers] = useState<PublicUser[]>([]);
  const [slides, setSlides] = useState<LoginSlide[]>([]);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [showUserPicker, setShowUserPicker] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  // Flujo obligatorio de cambio de contraseña en primer inicio
  const [mustChangeMode, setMustChangeMode] = useState(false);
  const [loggedUserName, setLoggedUserName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  useEffect(() => {
    let active = true;
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    if (params?.get('expired') === '1') {
      setSessionExpiredNotice(true);
    }

    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.authenticated && data?.user?.mustChangePassword) {
          setMustChangeMode(true);
          setLoggedUserName(data.user.name || data.user.email || '');
        }
      })
      .catch(() => {});

    fetch('/api/auth/login', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const list: PublicUser[] = data?.users || [];
        setUsers(list);
        if (list.length > 0 && !email) {
          setEmail(list[0].name);
        }
      })
      .catch(() => {});

    fetch('/api/login-settings', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const list: LoginSlide[] = (data?.slides || []).filter((s: LoginSlide) => s.active !== 0);
        setSlides(list);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-rotación del carrusel cada 5 segundos
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const handleSelectUser = (u: PublicUser) => {
    setEmail(u.name);
    setShowUserPicker(false);
    setError(null);
    setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 30);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSessionExpiredNotice(false);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Credenciales inválidas');
      }

      if (data.mustChangePassword) {
        setLoggedUserName(data.user?.name || email);
        setMustChangeMode(true);
        setNewPassword('');
        setConfirmPassword('');
        setError(null);
        return;
      }

      const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const rawRedirect = params?.get('redirect') || '/';
      const safeRedirect =
        rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && !rawRedirect.startsWith('/login')
          ? rawRedirect
          : '/';

      router.push(safeRedirect);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (newPassword.trim().length < 6) {
        throw new Error('La nueva contraseña debe tener al menos 6 caracteres.');
      }
      if (newPassword !== confirmPassword) {
        throw new Error('Las contraseñas no coinciden.');
      }

      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'No se pudo actualizar la contraseña.');
      }

      const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const rawRedirect = params?.get('redirect') || '/';
      const safeRedirect =
        rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && !rawRedirect.startsWith('/login')
          ? rawRedirect
          : '/';

      router.push(safeRedirect);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Error al actualizar la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelForceChange = async () => {
    await fetch('/api/auth/me', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    }).catch(() => {});
    setMustChangeMode(false);
    setPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError(null);
  };

  const currentSlide = slides[activeSlideIdx];
  const totalDots = Math.max(slides.length, 3);

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-3 sm:p-5 lg:p-6 bg-[#1b2a6b] relative overflow-hidden">
      {/* Sutiles luces ambientales en el fondo exterior */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-indigo-400/15 blur-3xl" />

      {/* Tarjeta Central Dividida (Ampliada y Ultra-HD) */}
      <div className="w-full max-w-[1380px] 2xl:max-w-[1520px] min-h-[680px] lg:min-h-[750px] rounded-[32px] bg-white shadow-[0_28px_80px_rgba(6,12,42,0.55)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative z-10">
        {/* ==================== PANEL IZQUIERDO BLANCO CON ILUSTRACIONES DE ANALÍTICA E INFORMÁTICA ==================== */}
        <div className="lg:col-span-5 bg-white text-[#1e2f75] p-8 sm:p-12 xl:p-14 flex flex-col justify-between relative overflow-hidden">
          {/* Fondo vectorial alusivo al análisis de datos, estadística e informática */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 820"
            fill="none"
            className="pointer-events-none select-none absolute inset-0 w-full h-full z-0"
            preserveAspectRatio="xMidYMid slice"
          >
            {/* Cuadrícula sutil de hoja de datos */}
            <defs>
              <pattern id="cis-data-grid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#1e2f75" strokeOpacity="0.045" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="600" height="820" fill="url(#cis-data-grid)" />

            {/* Gráfico de barras + tendencia superior derecha */}
            <g opacity="0.11" stroke="#1e2f75" fill="#1e2f75">
              <rect x="405" y="138" width="16" height="44" rx="4" />
              <rect x="430" y="114" width="16" height="68" rx="4" />
              <rect x="455" y="128" width="16" height="54" rx="4" />
              <rect x="480" y="92" width="16" height="90" rx="4" />
              <rect x="505" y="72" width="16" height="110" rx="4" />
              <path
                d="M398 118 L438 94 L463 108 L488 74 L526 52"
                fill="none"
                stroke="#2563eb"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="398" cy="118" r="4.5" fill="#2563eb" />
              <circle cx="438" cy="94" r="4.5" fill="#2563eb" />
              <circle cx="488" cy="74" r="4.5" fill="#2563eb" />
              <circle cx="526" cy="52" r="5" fill="#2563eb" />
            </g>

            {/* Gráfico circular (Donut Chart) medio izquierdo */}
            <g opacity="0.10" transform="translate(36 250)">
              <circle cx="52" cy="52" r="40" stroke="#1e2f75" strokeWidth="12" strokeDasharray="150 260" fill="none" />
              <circle cx="52" cy="52" r="40" stroke="#0284c7" strokeWidth="12" strokeDasharray="65 260" strokeDashoffset="-160" fill="none" />
              <circle cx="52" cy="52" r="18" stroke="#1e2f75" strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
            </g>

            {/* Nodo de red neuronal / analítica derecha media */}
            <g opacity="0.11" stroke="#1e2f75" strokeWidth="1.75">
              <line x1="485" y1="315" x2="545" y2="285" />
              <line x1="485" y1="315" x2="552" y2="345" />
              <line x1="545" y1="285" x2="575" y2="320" />
              <line x1="552" y1="345" x2="575" y2="320" />
              <circle cx="485" cy="315" r="7" fill="#dbeafe" />
              <circle cx="545" cy="285" r="6" fill="#bfdbfe" />
              <circle cx="552" cy="345" r="6" fill="#bfdbfe" />
              <circle cx="575" cy="320" r="8" fill="#1e2f75" />
            </g>

            {/* Cilindro de Base de Datos & Etiquetas de Código inferior izquierdo */}
            <g opacity="0.11" stroke="#1e2f75" strokeWidth="2.2" fill="none">
              <ellipse cx="78" cy="635" rx="34" ry="11" fill="#dbeafe" fillOpacity="0.6" />
              <path d="M44 635 V695 C44 702 112 702 112 695 V635" />
              <path d="M44 656 C44 663 112 663 112 656" />
              <path d="M44 676 C44 683 112 683 112 676" />
              <path d="M36 732 L22 746 L36 760" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M74 732 L88 746 L74 760" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="60" y1="726" x2="50" y2="766" strokeWidth="2.8" strokeLinecap="round" />
            </g>

            {/* Serie temporal / señal analítica & circuito inferior derecho */}
            <g opacity="0.11" stroke="#1e2f75" fill="none">
              <path
                d="M360 725 C405 680 430 745 470 690 C505 642 535 675 580 618"
                stroke="#0284c7"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="405" cy="706" r="4.5" fill="#0284c7" />
              <circle cx="470" cy="690" r="4.5" fill="#0284c7" />
              <circle cx="535" cy="656" r="4.5" fill="#0284c7" />
              {/* Matriz binaria decorativa */}
              <text x="415" y="758" fill="#1e2f75" fontSize="13" fontWeight="800" fontFamily="monospace" letterSpacing="3">
                0101 • DATA • 1011
              </text>
            </g>
          </svg>

          {/* Header Brand */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#1e2f75] text-white flex items-center justify-center shadow-sm">
                <Layers size={22} />
              </div>
              <div className="leading-tight">
                <div className="text-base sm:text-lg font-black text-[#172554] tracking-tight">
                  CIS Estadísticas 2.0
                </div>
                <div className="text-xs font-bold text-slate-600">
                  Salud Pública CIS
                </div>
              </div>
            </div>

            {!mustChangeMode && users.length > 0 && (
              <button
                type="button"
                onClick={() => setShowUserPicker((prev) => !prev)}
                className="text-xs font-bold px-3.5 py-1.5 rounded-full border-2 border-[#1e2f75]/25 bg-white/90 text-[#172554] hover:bg-[#1e2f75]/5 transition cursor-pointer"
              >
                {showUserPicker ? 'Ocultar lista' : `Usuarios (${users.length})`}
              </button>
            )}
          </div>

          {/* Lista desplegable de usuarios registrados (SIN MOSTRAR ROLES POR SEGURIDAD) */}
          {!mustChangeMode && showUserPicker && users.length > 0 && (
            <div className="relative z-10 my-4 p-3 rounded-2xl bg-slate-50/95 border border-slate-200 space-y-1.5 max-h-48 overflow-y-auto shadow-inner">
              {users.map((u) => {
                const isSelected =
                  email.trim().toLowerCase() === u.name.toLowerCase() ||
                  email.trim().toLowerCase() === u.email.toLowerCase();
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleSelectUser(u)}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between text-xs sm:text-sm transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#1e2f75] text-white font-bold'
                        : 'hover:bg-slate-200/70 text-slate-700'
                    }`}
                  >
                    <span className="truncate font-semibold">{u.name}</span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        isSelected ? 'bg-white' : 'bg-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}

          {/* Avatar circular y Formulario Pill / Cambio Obligatorio */}
          <div className="relative z-10 my-auto py-6">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#1e2f75] text-white mx-auto mb-6 flex items-center justify-center shadow-lg shadow-[#1e2f75]/25">
              {mustChangeMode ? (
                <KeyRound size={42} strokeWidth={1.85} />
              ) : (
                <User size={46} strokeWidth={1.85} />
              )}
            </div>

            {sessionExpiredNotice && !mustChangeMode && (
              <div className="mb-4 max-w-[360px] sm:max-w-[390px] mx-auto px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm font-medium flex items-center gap-2">
                <Clock size={16} className="shrink-0 text-amber-600" />
                <span>
                  Su sesión expiró tras 10 minutos de inactividad por seguridad. Inicie sesión nuevamente.
                </span>
              </div>
            )}

            {error && (
              <div className="mb-4 max-w-[360px] sm:max-w-[390px] mx-auto px-4 py-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {mustChangeMode ? (
              <form onSubmit={handleChangePassword} className="space-y-4 max-w-[360px] sm:max-w-[390px] mx-auto">
                <div className="p-3.5 rounded-2xl bg-blue-50/90 border border-blue-200 text-xs text-[#172554] space-y-1">
                  <div className="font-extrabold flex items-center gap-1.5 text-sm">
                    <ShieldCheck size={16} className="text-blue-600 shrink-0" />
                    Cambio Obligatorio de Contraseña
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Hola <span className="font-bold text-[#172554]">{loggedUserName || 'Usuario'}</span>, por directivas de seguridad debe elegir una contraseña personal nueva (mínimo 6 caracteres, distinta a la inicial) en su primer acceso.
                  </p>
                </div>

                {/* Nueva Contraseña */}
                <div className="h-12 rounded-full border-2 border-[#1e2f75] px-5 py-3 flex items-center gap-3 bg-white focus-within:ring-2 focus-within:ring-[#1e2f75]/20 transition">
                  <KeyRound size={18} className="text-[#1e2f75] shrink-0" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="NUEVA CONTRASEÑA"
                    className="w-full bg-transparent text-sm sm:text-[15px] font-bold text-[#172554] placeholder:text-slate-400 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="text-slate-400 hover:text-[#1e2f75] cursor-pointer shrink-0"
                    tabIndex={-1}
                  >
                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {/* Confirmar Nueva Contraseña */}
                <div className="h-12 rounded-full border-2 border-[#1e2f75] px-5 py-3 flex items-center gap-3 bg-white focus-within:ring-2 focus-within:ring-[#1e2f75]/20 transition">
                  <Lock size={18} className="text-[#1e2f75] shrink-0" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="CONFIRMAR CONTRASEÑA"
                    className="w-full bg-transparent text-sm sm:text-[15px] font-bold text-[#172554] placeholder:text-slate-400 outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#1e2f75] hover:bg-[#273e99] active:scale-[0.99] text-white font-black text-xs sm:text-sm tracking-[0.14em] uppercase py-3.5 shadow-md shadow-[#1e2f75]/25 transition-all cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'GUARDANDO...' : 'GUARDAR CONTRASEÑA Y ENTRAR'}
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={handleCancelForceChange}
                    className="text-xs font-bold text-slate-500 hover:text-[#172554] hover:underline cursor-pointer"
                  >
                    Cancelar y volver al inicio de sesión
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 max-w-[360px] sm:max-w-[390px] mx-auto">
                {/* Pill Input: Usuario / Correo */}
                <div className="h-12 rounded-full border-2 border-[#1e2f75] px-5 py-3 flex items-center gap-3 bg-white focus-within:ring-2 focus-within:ring-[#1e2f75]/20 transition">
                  <User size={18} className="text-[#1e2f75] shrink-0" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="USUARIO O CORREO"
                    className="w-full bg-transparent text-sm sm:text-[15px] font-bold text-[#172554] placeholder:text-slate-400 outline-none"
                  />
                </div>

                {/* Pill Input: Contraseña */}
                <div className="h-12 rounded-full border-2 border-[#1e2f75] px-5 py-3 flex items-center gap-3 bg-white focus-within:ring-2 focus-within:ring-[#1e2f75]/20 transition">
                  <Lock size={18} className="text-[#1e2f75] shrink-0" />
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full bg-transparent text-sm sm:text-[15px] font-bold text-[#172554] placeholder:text-slate-400 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-slate-400 hover:text-[#1e2f75] cursor-pointer shrink-0"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {/* Pill Button: LOGIN */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#1e2f75] hover:bg-[#273e99] active:scale-[0.99] text-white font-black text-sm tracking-[0.2em] uppercase py-3.5 shadow-md shadow-[#1e2f75]/25 transition-all cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'VALIDANDO...' : 'INGRESAR'}
                </button>

                {/* Opciones debajo del botón */}
                <div className="flex items-center justify-between text-xs sm:text-[13px] font-bold text-slate-600 pt-1.5 px-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-[#1e2f75] text-[#1e2f75] focus:ring-0"
                    />
                    <span>Recordarme</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowUserPicker((prev) => !prev)}
                    className="text-[#172554] font-bold hover:underline cursor-pointer"
                  >
                    Cambiar usuario
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Puntos indicadores del carrusel abajo en el panel izquierdo */}
          <div className="relative z-10 flex items-center justify-center gap-2.5 pt-3">
            {Array.from({ length: totalDots }).map((_, idx) => {
              const targetIdx = slides.length > 0 ? idx % slides.length : idx;
              const isCurrent = slides.length > 0 ? activeSlideIdx === idx : idx === 0;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Imagen ${idx + 1}`}
                  onClick={() => slides.length > 0 && setActiveSlideIdx(targetIdx)}
                  className={`transition-all rounded-full cursor-pointer ${
                    isCurrent
                      ? 'w-3 h-3 bg-[#1e2f75]'
                      : 'w-2.5 h-2.5 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* ==================== PANEL DERECHO CARRUSEL (CADA 5 SEGUNDOS) ==================== */}
        <div className="lg:col-span-7 relative min-h-[340px] lg:min-h-[750px] overflow-hidden bg-[#132158] flex flex-col justify-between p-8 sm:p-12 xl:p-14">
          {/* Capas de imágenes con transición opacity sin escalado borroso */}
          {slides.length > 0 ? (
            slides.map((slide, idx) => {
              const isActive = idx === activeSlideIdx;
              return (
                <div
                  key={slide.id}
                  className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                    isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  <img
                    src={slide.image_url}
                    alt={slide.title || `Slide ${idx + 1}`}
                    decoding="sync"
                    draggable={false}
                    className="w-full h-full object-cover object-center select-none"
                  />
                </div>
              );
            })
          ) : (
            <div
              className="absolute inset-0"
              style={{ background: FALLBACK_GRADIENTS[0] }}
            />
          )}

          {/* Velo sutil de contraste para texto blanco nítido */}
          <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-[#091236]/80 via-[#0d1946]/15 to-[#091236]/30" />

          {/* Barra superior decorativa dentro del panel derecho */}
          <div className="relative z-10 flex items-center justify-end gap-6 text-xs sm:text-[13px] font-extrabold tracking-[0.12em] uppercase text-white">
            <span className="hidden sm:inline [text-shadow:0_1px_6px_rgba(6,12,42,0.5)]">Vigilancia</span>
            <span className="hidden sm:inline [text-shadow:0_1px_6px_rgba(6,12,42,0.5)]">Informes</span>
            <span className="hidden sm:inline [text-shadow:0_1px_6px_rgba(6,12,42,0.5)]">Monitoría</span>
            <span className="px-5 py-2 rounded-full bg-[#172554]/95 border border-white/35 text-white shadow-md">
              CIS Sistema
            </span>
            <Menu size={20} className="text-white/90 hidden sm:inline" />
          </div>

          {/* Controles discretos izquierda/derecha cuando hay múltiples imágenes */}
          {slides.length > 1 && (
            <div className="relative z-10 flex items-center justify-between my-auto pointer-events-none">
              <button
                type="button"
                onClick={() =>
                  setActiveSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)
                }
                className="pointer-events-auto w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center border border-white/20 backdrop-blur-xs transition cursor-pointer"
                title="Imagen anterior"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                onClick={() => setActiveSlideIdx((prev) => (prev + 1) % slides.length)}
                className="pointer-events-auto w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center border border-white/20 backdrop-blur-xs transition cursor-pointer"
                title="Siguiente imagen"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}

          {/* Bloque Inferior Derecho: Welcome / Bienvenido */}
          <div className="relative z-10 text-right max-w-xl ml-auto">
            <h2 className="text-5xl sm:text-6xl font-black tracking-tight text-white [text-shadow:0_2px_14px_rgba(6,12,42,0.55)]">
              {currentSlide?.title || 'Bienvenido.'}
            </h2>
            <p className="text-sm sm:text-base font-medium text-white/95 mt-3 max-w-xl ml-auto leading-relaxed [text-shadow:0_1px_8px_rgba(6,12,42,0.65)]">
              {currentSlide?.subtitle ||
                'Sistema de Información Estadística y Vigilancia Epidemiológica • Región Metropolitana del Distrito Central.'}
            </p>
            {slides.length > 1 && (
              <div className="inline-flex items-center gap-2 mt-4 px-4 py-1.5 rounded-full bg-[#091236]/75 border border-white/25 text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.14em] text-white shadow-sm">
                Imagen {activeSlideIdx + 1} de {slides.length} • Rotación automática 5s
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
