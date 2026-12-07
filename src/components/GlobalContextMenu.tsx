'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, Copy, RefreshCw, ArrowLeft, Layers } from 'lucide-react';

interface ContextMenuState {
  x: number;
  y: number;
  targetUrl: string | null;
  targetLabel: string | null;
}

function resolveClickableTarget(el: HTMLElement | null): { url: string | null; label: string | null } {
  if (!el) return { url: null, label: null };

  // 1. Vínculo <a> (incluye Next.js <Link>)
  const anchor = el.closest('a[href]') as HTMLAnchorElement | null;
  if (anchor && anchor.href && !anchor.href.startsWith('javascript:')) {
    const label = (anchor.getAttribute('title') || anchor.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48);
    return { url: anchor.href, label: label || null };
  }

  // 2. Botón o elemento con data-href / data-url
  const dataEl = el.closest('[data-href], [data-url]') as HTMLElement | null;
  if (dataEl) {
    const raw = dataEl.getAttribute('data-href') || dataEl.getAttribute('data-url') || '';
    if (raw) {
      try {
        const url = new URL(raw, window.location.origin).href;
        const label = (dataEl.getAttribute('title') || dataEl.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48);
        return { url, label: label || null };
      } catch {}
    }
  }

  return { url: null, label: null };
}

export default function GlobalContextMenu() {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menu, setMenu] = useState<ContextMenuState | null>(null);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      // Respetar menús contextuales personalizados ya manejados (ej. tabla Atenciones)
      if (e.defaultPrevented) return;

      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Permitir menú normal de copiar/pegar en campos de texto
      const tag = target.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target.isContentEditable) {
        return;
      }

      const { url, label } = resolveClickableTarget(target);
      const isButton = Boolean(target.closest('button, [role="button"]'));

      // Mostrar siempre sobre vínculos, botones o áreas generales de la app
      if (!url && !isButton && target.closest('.swal2-container')) {
        return;
      }

      e.preventDefault();

      const menuW = 248;
      const menuH = url ? 188 : 132;
      const x = Math.min(e.clientX, window.innerWidth - menuW - 10);
      const y = Math.min(e.clientY, window.innerHeight - menuH - 10);

      setMenu({
        x: Math.max(8, x),
        y: Math.max(8, y),
        targetUrl: url,
        targetLabel: label,
      });
    };

    const closeMenu = () => setMenu(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };

    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('click', closeMenu);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', closeMenu);

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', closeMenu);
    };
  }, []);

  if (!menu) return null;

  const openInNewWindow = (url: string) => {
    setMenu(null);
    window.open(url, '_blank', 'width=1320,height=840,resizable=yes,scrollbars=yes');
  };

  const openHere = (url: string) => {
    setMenu(null);
    try {
      const parsed = new URL(url, window.location.origin);
      if (parsed.origin === window.location.origin) {
        router.push(`${parsed.pathname}${parsed.search}${parsed.hash}`);
      } else {
        window.location.href = url;
      }
    } catch {
      window.location.href = url;
    }
  };

  const copyLink = (url: string) => {
    setMenu(null);
    navigator.clipboard?.writeText(url).catch(() => {});
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <div
      ref={menuRef}
      style={{
        position: 'fixed',
        top: menu.y,
        left: menu.x,
        zIndex: 9999,
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-color)',
        color: 'var(--text-primary)',
      }}
      onContextMenu={(e) => e.preventDefault()}
      className="w-60 rounded-xl border shadow-2xl py-1.5 text-xs select-none backdrop-blur-md"
    >
      {menu.targetUrl ? (
        <>
          {menu.targetLabel && (
            <div
              className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider truncate border-b mb-1"
              style={{ color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}
            >
              {menu.targetLabel}
            </div>
          )}
          <button
            type="button"
            onClick={() => openInNewWindow(menu.targetUrl!)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-blue-500/15 text-blue-600 dark:text-blue-400 font-semibold transition-colors cursor-pointer"
          >
            <ExternalLink size={14} className="shrink-0" />
            <span>Abrir en otra ventana</span>
          </button>
          <button
            type="button"
            onClick={() => openHere(menu.targetUrl!)}
            className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left hover:bg-slate-500/10 transition-colors cursor-pointer"
          >
            <Layers size={14} className="shrink-0 opacity-70" />
            <span>Abrir en esta ventana</span>
          </button>
          <button
            type="button"
            onClick={() => copyLink(menu.targetUrl!)}
            className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left hover:bg-slate-500/10 transition-colors cursor-pointer"
          >
            <Copy size={14} className="shrink-0 opacity-70" />
            <span>Copiar enlace</span>
          </button>
          <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
        </>
      ) : null}

      <button
        type="button"
        onClick={() => openInNewWindow(currentUrl)}
        className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-blue-500/15 font-medium transition-colors cursor-pointer"
      >
        <ExternalLink size={14} className="shrink-0 text-emerald-500" />
        <span>Abrir esta vista en otra ventana</span>
      </button>

      <button
        type="button"
        onClick={() => {
          setMenu(null);
          router.back();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left hover:bg-slate-500/10 transition-colors cursor-pointer"
      >
        <ArrowLeft size={14} className="shrink-0 opacity-70" />
        <span>Volver atrás</span>
      </button>

      <button
        type="button"
        onClick={() => {
          setMenu(null);
          window.location.reload();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left hover:bg-slate-500/10 transition-colors cursor-pointer"
      >
        <RefreshCw size={14} className="shrink-0 opacity-70" />
        <span>Recargar ventana</span>
      </button>
    </div>
  );
}
