import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { queryDatabase } from './db';
import { User } from '@/types/models';
import {
  SESSION_COOKIE,
  SESSION_IDLE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from './session-token';

export { SESSION_COOKIE, SESSION_IDLE_SECONDS };

export async function ensureAuthSecuritySchema() {
  try {
    const passCol = await queryDatabase<any>(`SHOW COLUMNS FROM users LIKE 'password_plain'`);
    if (passCol.length === 0) {
      await queryDatabase(`ALTER TABLE users ADD COLUMN password_plain VARCHAR(255) NULL AFTER password`);
    }
    await queryDatabase(
      `UPDATE users SET password_plain = 'password' WHERE password_plain IS NULL OR password_plain = ''`
    );
  } catch {
    // ignore if restricted
  }

  try {
    const mustCol = await queryDatabase<any>(`SHOW COLUMNS FROM users LIKE 'must_change_password'`);
    if (mustCol.length === 0) {
      await queryDatabase(
        `ALTER TABLE users ADD COLUMN must_change_password TINYINT(1) NOT NULL DEFAULT 0 AFTER password_plain`
      );
      // Cuentas existentes con contraseña por defecto 'password' deben cambiarla en su primer acceso
      await queryDatabase(
        `UPDATE users SET must_change_password = 1 WHERE COALESCE(NULLIF(password_plain, ''), 'password') = 'password'`
      );
    }
  } catch {
    // ignore if restricted
  }
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!hash) return false;
  // Laravel usa el prefijo $2y$ de PHP; bcryptjs requiere $2a$ para comparaciones exactas
  const normalizedHash = hash.replace(/^\$2y\$/, '$2a$');
  try {
    return await bcrypt.compare(plain, normalizedHash);
  } catch (err) {
    console.error('[Auth Error]: Fallo en comparación de hash bcrypt:', err);
    return false;
  }
}

export async function findUserByEmail(emailOrName: string): Promise<User | null> {
  await ensureAuthSecuritySchema();
  const clean = emailOrName.trim();
  const users = await queryDatabase<User>(
    `SELECT id, name, email, password,
            COALESCE(NULLIF(password_plain, ''), 'password') AS password_plain,
            role,
            COALESCE(must_change_password, 0) AS must_change_password,
            created_at, updated_at
     FROM users
     WHERE LOWER(email) = LOWER(?) OR LOWER(name) = LOWER(?)
     LIMIT 1`,
    [clean, clean]
  );
  return users[0] || null;
}

export async function listPublicUsers(): Promise<Array<Pick<User, 'id' | 'name' | 'email'>>> {
  return queryDatabase<Pick<User, 'id' | 'name' | 'email'>>(
    'SELECT id, name, email FROM users ORDER BY id ASC'
  );
}

export async function setAuthSession(user: Partial<User>) {
  const cookieStore = await cookies();
  const mustChange = Boolean(
    user.mustChangePassword ?? (Number(user.must_change_password || 0) === 1)
  );

  const token = await signSessionToken({
    id: Number(user.id || 0),
    name: String(user.name || ''),
    email: String(user.email || ''),
    role: String(user.role || 'usuario'),
    mustChangePassword: mustChange,
  });

  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_IDLE_SECONDS, // 10 minutos
  });
}

export async function getAuthSession(): Promise<Partial<User> | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE);
    const parsed = await verifySessionToken(sessionCookie?.value);
    if (!parsed) return null;

    return {
      id: parsed.id,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
      mustChangePassword: Boolean(parsed.mustChangePassword),
    };
  } catch {
    return null;
  }
}

export async function clearAuthSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/**
 * Verificación de sesión y rol en Route Handlers (defensa en profundidad independiente del proxy).
 */
export async function requireSession(
  allowedRoles?: string[]
): Promise<
  | { ok: true; session: { id: number; name: string; email: string; role: string } }
  | { ok: false; response: NextResponse }
> {
  const session = await getAuthSession();
  if (!session || !session.id) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, authenticated: false, message: 'Sesión no iniciada o expirada.' },
        { status: 401 }
      ),
    };
  }

  const rows = await queryDatabase<{
    id: number;
    name: string;
    email: string;
    role: string;
    must_change_password: number;
  }>(
    `SELECT id, name, email, role, COALESCE(must_change_password, 0) AS must_change_password
     FROM users WHERE id = ? LIMIT 1`,
    [session.id]
  );

  if (rows.length === 0) {
    await clearAuthSession();
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, authenticated: false, message: 'Usuario no válido o eliminado.' },
        { status: 401 }
      ),
    };
  }

  const dbUser = rows[0];
  if (Number(dbUser.must_change_password) === 1) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, mustChangePassword: true, message: 'Debe cambiar su contraseña temporal primero.' },
        { status: 403 }
      ),
    };
  }

  const normalizedRole = String(dbUser.role || '').toLowerCase();
  if (allowedRoles && allowedRoles.length > 0) {
    const allowed = allowedRoles.map((r) => r.toLowerCase());
    if (!allowed.includes(normalizedRole)) {
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, message: 'Acceso denegado: no cuenta con permisos suficientes.' },
          { status: 403 }
        ),
      };
    }
  }

  return {
    ok: true,
    session: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
    },
  };
}
