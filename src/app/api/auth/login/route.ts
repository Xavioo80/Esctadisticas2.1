import { NextResponse } from 'next/server';
import {
  findUserByEmail,
  verifyPassword,
  setAuthSession,
  listPublicUsers,
} from '@/lib/auth';

// Limitador de intentos fallidos en memoria (OWASP A07: Identification and Authentication Failures)
const loginAttempts = new Map<string, { count: number; firstAttempt: number; blockedUntil: number }>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 5 * 60 * 1000;
const BLOCK_MS = 60 * 1000;

function getClientKey(request: Request, email: string): string {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local';
  return `${ip}:${email.trim().toLowerCase()}`;
}

export async function GET() {
  try {
    const users = await listPublicUsers();
    return NextResponse.json({ success: true, users });
  } catch (error) {
    console.error('[Login Users GET Error]:', error);
    return NextResponse.json({ success: false, users: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'El usuario/correo y la contraseña son obligatorios.' },
        { status: 400 }
      );
    }

    const clientKey = getClientKey(request, String(email));
    const now = Date.now();
    const record = loginAttempts.get(clientKey);
    if (record && record.blockedUntil > now) {
      const waitSecs = Math.ceil((record.blockedUntil - now) / 1000);
      return NextResponse.json(
        {
          success: false,
          message: `Demasiados intentos fallidos. Por seguridad espere ${waitSecs} segundos antes de intentar de nuevo.`,
        },
        { status: 429 }
      );
    }

    const user = await findUserByEmail(String(email));
    const isValid = user && user.password ? await verifyPassword(String(password), user.password) : false;

    if (!user || !isValid) {
      const base = record && now - record.firstAttempt < WINDOW_MS
        ? { ...record, count: record.count + 1 }
        : { count: 1, firstAttempt: now, blockedUntil: 0 };
      if (base.count >= MAX_ATTEMPTS) {
        base.blockedUntil = now + BLOCK_MS;
      }
      loginAttempts.set(clientKey, base);

      return NextResponse.json(
        {
          success: false,
          message: 'Usuario/correo o contraseña incorrectos.',
        },
        { status: 401 }
      );
    }

    loginAttempts.delete(clientKey);
    const mustChangePassword = Number(user.must_change_password || 0) === 1;

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      mustChangePassword,
    };

    await setAuthSession(safeUser);

    return NextResponse.json({
      success: true,
      mustChangePassword,
      message: mustChangePassword
        ? 'Por directivas de seguridad debes establecer una contraseña personal en tu primer acceso.'
        : 'Inicio de sesión exitoso.',
      user: safeUser,
    });
  } catch (error) {
    console.error('[Login API Error]:', error);
    return NextResponse.json(
      { success: false, message: 'Error interno en el servidor de autenticación.' },
      { status: 500 }
    );
  }
}
