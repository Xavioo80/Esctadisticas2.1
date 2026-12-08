import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  SESSION_COOKIE,
  IDLE_TIMEOUT_COOKIE,
  SESSION_IDLE_SECONDS,
  SESSION_EXTENDED_SECONDS,
  refreshSessionToken,
  verifySessionToken,
} from '@/lib/session-token';

function applySecurityHeaders(response: NextResponse, isApi: boolean): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (isApi) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    response.headers.set('Pragma', 'no-cache');
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Recursos públicos / estáticos
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/uploads') ||
    pathname.startsWith('/api/uploads') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    /\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|woff|woff2|ttf|map)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const isApi = pathname.startsWith('/api/');
  const isPublicAuthRoute =
    pathname === '/login' ||
    pathname === '/api/auth/login' ||
    (pathname === '/api/login-settings' && request.method === 'GET') ||
    (pathname === '/api/excel-transfer' &&
      Boolean(process.env.AUTH_SECRET?.trim()) &&
      request.headers.get('x-desktop-secret')?.trim() === process.env.AUTH_SECRET?.trim()) ||
    (pathname === '/api/lan-sync' && Boolean(request.headers.get('x-lan-sync-secret')?.trim()));

  const rawCookie = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(rawCookie);

  if (isPublicAuthRoute) {
    const res = NextResponse.next();
    return applySecurityHeaders(res, isApi);
  }

  // Permitir /api/auth/me manejar 401/logout limpiamente, pero aplicar headers
  if (pathname === '/api/auth/me') {
    const res = NextResponse.next();
    return applySecurityHeaders(res, true);
  }

  // Sin sesión o sesión expirada (>10 minutos de inactividad)
  if (!session) {
    if (isApi) {
      const res = NextResponse.json(
        {
          success: false,
          authenticated: false,
          message: 'Sesión no iniciada o expirada tras 10 minutos de inactividad.',
        },
        { status: 401 }
      );
      if (rawCookie) res.cookies.delete(SESSION_COOKIE);
      return applySecurityHeaders(res, true);
    }

    const loginUrl = new URL('/login', request.url);
    if (rawCookie) {
      loginUrl.searchParams.set('expired', '1');
    }
    const currentTarget = `${pathname}${request.nextUrl.search || ''}`;
    if (currentTarget && currentTarget !== '/' && currentTarget !== '/login') {
      loginUrl.searchParams.set('redirect', currentTarget);
    }
    const res = NextResponse.redirect(loginUrl);
    if (rawCookie) res.cookies.delete(SESSION_COOKIE);
    return applySecurityHeaders(res, false);
  }

  // Directiva de primer acceso: usuario debe cambiar su contraseña antes de acceder al resto del sistema
  if (session.mustChangePassword && pathname !== '/api/auth/change-password') {
    if (isApi) {
      const res = NextResponse.json(
        {
          success: false,
          mustChangePassword: true,
          message: 'Debes cambiar la contraseña temporal antes de continuar.',
        },
        { status: 403 }
      );
      return applySecurityHeaders(res, true);
    }

    const forceUrl = new URL('/login', request.url);
    forceUrl.searchParams.set('forceChange', '1');
    return applySecurityHeaders(NextResponse.redirect(forceUrl), false);
  }

  // Control de acceso basado en rol (RBAC): Gestión de Usuarios y Personalización solo Administrador
  const isAdminOnly =
    pathname.startsWith('/usuarios') ||
    pathname.startsWith('/customization') ||
    pathname.startsWith('/api/usuarios') ||
    (pathname.startsWith('/api/login-settings') && request.method !== 'GET');

  const isAdmin = String(session.role || '').toLowerCase() === 'administrador';
  if (isAdminOnly && !isAdmin) {
    if (isApi) {
      const res = NextResponse.json(
        {
          success: false,
          message: 'Acceso denegado: privilegios de administrador requeridos.',
        },
        { status: 403 }
      );
      return applySecurityHeaders(res, true);
    }
    return applySecurityHeaders(NextResponse.redirect(new URL('/', request.url)), false);
  }

  // No sobreescribir la cookie en rutas que emiten su propia cookie actualizada
  if (pathname === '/api/auth/change-password') {
    return applySecurityHeaders(NextResponse.next(), true);
  }

  // Ventana deslizante: 10 minutos si modo espera está activo, o 30 días si está desactivado en Personalización
  const idleDisabled = request.cookies.get(IDLE_TIMEOUT_COOKIE)?.value === '0';
  const maxAgeSeconds = idleDisabled ? SESSION_EXTENDED_SECONDS : SESSION_IDLE_SECONDS;
  const res = NextResponse.next();
  const refreshedToken = await refreshSessionToken(session, maxAgeSeconds * 1000);
  res.cookies.set(SESSION_COOKIE, refreshedToken, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
  });

  return applySecurityHeaders(res, isApi);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};
