import { NextResponse } from 'next/server';
import { getAuthSession, clearAuthSession } from '@/lib/auth';
import { queryDatabase } from '@/lib/db';

export async function GET() {
  const session = await getAuthSession();
  if (!session || !session.id) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  try {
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
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }
    const dbUser = rows[0];
    return NextResponse.json({
      authenticated: true,
      user: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        mustChangePassword: Number(dbUser.must_change_password) === 1,
      },
    });
  } catch {
    return NextResponse.json({ authenticated: true, user: session });
  }
}

export async function POST() {
  await clearAuthSession();
  return NextResponse.json({ success: true, message: 'Sesión cerrada correctamente.' });
}
