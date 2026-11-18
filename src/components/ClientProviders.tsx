'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ThemeProvider } from '@/context/ThemeContext';
import { GlobalConfigProvider, useGlobalConfig } from '@/context/GlobalConfigContext';
import { Sidebar } from '@/components/Sidebar';
import { Navbar } from '@/components/Navbar';
import GlobalSettingsDrawer from '@/components/GlobalSettingsDrawer';
import TableFloatingCustomizer from '@/components/TableFloatingCustomizer';
import TableCrosshairManager from '@/components/TableCrosshairManager';

const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutos

function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarCollapsed, setSidebarCollapsed } = useGlobalConfig();
  const [sidebarHovered, setSidebarHovered] = React.useState(false);

  // Cierre automático de sesión tras 10 minutos de inactividad del usuario
  useEffect(() => {
    if (pathname === '/login') return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    let loggingOut = false;

    const triggerInactivityLogout = async () => {
      if (loggingOut) return;
      loggingOut = true;
      try {
        await fetch('/api/auth/me', { method: 'POST' });
      } catch {
        // ignore network errors during timeout logout
      }
      router.replace('/login?expired=1');
      router.refresh();
    };

    const resetTimer = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(triggerInactivityLogout, INACTIVITY_TIMEOUT_MS);
    };

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
    ];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      if (timer) clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [pathname, router]);

  // Interceptor global de sesión expirada (401) o cambio obligatorio (403) en llamadas API
  useEffect(() => {
    if (pathname === '/login') return;

    const originalFetch = window.fetch.bind(window);
    let redirecting = false;

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const response = await originalFetch(input, init);
      try {
        const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        const isApiCall = urlStr.includes('/api/');
        const isAuthEndpoint = urlStr.includes('/api/auth/login') || urlStr.includes('/api/auth/me');

        if (isApiCall && !isAuthEndpoint && !redirecting) {
          if (response.status === 401) {
            redirecting = true;
            router.replace('/login?expired=1');
            router.refresh();
          } else if (response.status === 403) {
            const cloned = response.clone();
            const data = await cloned.json().catch(() => null);
            if (data?.mustChangePassword) {
              redirecting = true;
              router.replace('/login?forceChange=1');
              router.refresh();
            }
          }
        }
      } catch {
        // ignore clone/parse errors
      }
      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [pathname, router]);

  if (pathname === '/login') {
    return <React.Suspense fallback={null}>{children}</React.Suspense>;
  }

  const isSidebarExpanded = !sidebarCollapsed || sidebarHovered;

  return (
    <div className="h-screen max-h-screen overflow-hidden flex print:h-auto print:max-h-none print:overflow-visible print:block">
      {/* Sidebar Navigation */}
      <React.Suspense fallback={null}>
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          onHoverChange={setSidebarHovered}
        />
      </React.Suspense>

      {/* Main Application Area */}
      <div
        id="app-main-shell"
        className="flex-1 flex flex-col min-w-0 h-screen max-h-screen overflow-hidden transition-[margin-left] duration-75 ease-out max-lg:!ml-0 print:m-0 print:p-0 print:h-auto print:max-h-none print:overflow-visible print:w-full print:block"
        style={{
          marginLeft: isSidebarExpanded
            ? 'var(--sidebar-width, 260px)'
            : 'var(--sidebar-collapsed-width, 72px)',
        }}
      >
        <Navbar />
        <main
          suppressHydrationWarning
          className="flex-1 p-2 sm:p-3 flex flex-col min-h-0 overflow-hidden print:p-0 print:m-0 print:h-auto print:max-h-none print:overflow-visible print:w-full print:block"
        >
          <div
            className="w-full h-full flex flex-col min-h-0 mx-auto transition-all duration-300"
            style={{
              maxWidth: 'min(var(--app-container-max-w, 100%), var(--table-container-max-w, 100%))',
            }}
          >
            <React.Suspense fallback={null}>{children}</React.Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}

export function ClientProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname === '/login';

  return (
    <ThemeProvider>
      <GlobalConfigProvider>
        {!isAuthPage && <TableCrosshairManager />}
        {!isAuthPage && <TableFloatingCustomizer />}
        {!isAuthPage && <GlobalSettingsDrawer />}
        <AppShell>{children}</AppShell>
      </GlobalConfigProvider>
    </ThemeProvider>
  );
}

