import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { queryDatabase } from '@/lib/db';
import {
  ensureAuthSecuritySchema,
  getAuthSession,
  setAuthSession,
} from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const session = await getAuthSession();
    if (!session || !session.id) {
      return NextResponse.json(
        { success: false, message: 'Sesión no válida o expirada. Inicia sesión nuevamente.' },
        { status: 401 }
      );
    }

    await ensureAuthSecuritySchema();
    const body = await request.json();
    const newPassword = String(body.newPassword || '').trim();
    const confirmPassword = String(body.confirmPassword || '').trim();

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { success: false, message: 'La nueva contraseña debe tener al menos 6 caracteres.' },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, message: 'La confirmación de contraseña no coincide.' },
        { status: 400 }
      );
    }

    if (newPassword.toLowerCase() === 'password' || newPassword === '123456') {
      return NextResponse.json(
        {
          success: false,
          message: 'Por directivas de seguridad debes escoger una contraseña distinta a las claves predeterminadas ("password" o "123456").',
        },
        { status: 400 }
      );
    }

    const existingRows = await queryDatabase<{ password_plain: string | null }>(
      `SELECT password_plain FROM users WHERE id = ? LIMIT 1`,
      [session.id]
    );
    const previousPlain = existingRows[0]?.password_plain;
    if (previousPlain && previousPlain === newPassword) {
      return NextResponse.json(
        {
          success: false,
          message: 'Debes ingresar una contraseña diferente a la temporal actual.',
        },
        { status: 400 }
      );
    }

    const hashed = (await bcrypt.hash(newPassword, 10)).replace(/^\$2a\$/, '$2y$');
    await queryDatabase(
      `UPDATE users
       SET password = ?, password_plain = ?, must_change_password = 0, updated_at = NOW()
       WHERE id = ?`,
      [hashed, newPassword, session.id]
    );

    const updatedUser = {
      id: session.id,
      name: session.name,
      email: session.email,
      role: session.role,
      mustChangePassword: false,
    };

    await setAuthSession(updatedUser);

    return NextResponse.json({
      success: true,
      message: 'Contraseña actualizada correctamente según directivas de seguridad.',
      user: updatedUser,
    });
  } catch (error: any) {
    console.error('[Change Password Error]:', error);
    return NextResponse.json(
      { success: false, message: 'Error al actualizar la contraseña.' },
      { status: 500 }
    );
  }
}
