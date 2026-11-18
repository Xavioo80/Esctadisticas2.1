import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { queryDatabase } from '@/lib/db';
import { ensureAuthSecuritySchema, getAuthSession } from '@/lib/auth';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  role: string;
  password_plain?: string | null;
  must_change_password?: number;
  created_at: string | null;
  updated_at: string | null;
}

export interface RoleRow {
  id: number;
  slug: string;
  nombre: string;
  descripcion: string | null;
  permisos: string | null;
  color: string;
}

const DEFAULT_ROLES: Array<Omit<RoleRow, 'id'>> = [
  {
    slug: 'administrador',
    nombre: 'Administrador',
    descripcion: 'Acceso total al sistema, configuración, usuarios e informes.',
    permisos: 'todos,usuarios,personalizacion,informes,ingresos',
    color: 'indigo',
  },
  {
    slug: 'analista',
    nombre: 'Analista / Estadístico',
    descripcion: 'Gestión de ingresos AT-1, generación de informes y monitoreo.',
    permisos: 'informes,ingresos,monitoria,pacientes',
    color: 'emerald',
  },
  {
    slug: 'medico',
    nombre: 'Médico Asistencial',
    descripcion: 'Registro de consultas, diagnósticos CIE-10 y revisión médica.',
    permisos: 'ingresos,diagnosticos,pacientes',
    color: 'sky',
  },
  {
    slug: 'enfermeria',
    nombre: 'Enfermería',
    descripcion: 'Atenciones preventivas, vacunación, planificación y citologías.',
    permisos: 'ingresos,tabla-3-1,pacientes',
    color: 'pink',
  },
  {
    slug: 'supervisor',
    nombre: 'Supervisor / Dirección',
    descripcion: 'Supervisión de metas, rendimiento hora médico y auditorías.',
    permisos: 'informes,monitoria,hora-medico',
    color: 'amber',
  },
];

async function ensureUsersAndRolesSchema() {
  await queryDatabase(`
    CREATE TABLE IF NOT EXISTS roles_catalogo (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(60) NOT NULL UNIQUE,
      nombre VARCHAR(100) NOT NULL,
      descripcion VARCHAR(255) NULL,
      permisos VARCHAR(500) NULL,
      color VARCHAR(40) NOT NULL DEFAULT 'indigo',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Permitir cualquier rol personalizado en users.role (reemplazando ENUM rígido)
  try {
    const colInfo = await queryDatabase<any>(`SHOW COLUMNS FROM users LIKE 'role'`);
    if (colInfo[0] && String(colInfo[0].Type || '').toLowerCase().startsWith('enum(')) {
      await queryDatabase(`ALTER TABLE users MODIFY COLUMN role VARCHAR(60) NOT NULL DEFAULT 'analista'`);
    }
  } catch {
    // ignore if already varchar
  }

  await ensureAuthSecuritySchema();

  const existingRoles = await queryDatabase<{ id: number }>(`SELECT id FROM roles_catalogo LIMIT 1`);
  if (existingRoles.length === 0) {
    for (const r of DEFAULT_ROLES) {
      await queryDatabase(
        `INSERT IGNORE INTO roles_catalogo (slug, nombre, descripcion, permisos, color)
         VALUES (?, ?, ?, ?, ?)`,
        [r.slug, r.nombre, r.descripcion, r.permisos, r.color]
      );
    }
  }
}

async function requireAdminSession() {
  const session = await getAuthSession();
  if (!session || !session.id) {
    return { ok: false as const, status: 401, message: 'Sesión no iniciada o expirada.' };
  }
  if (String(session.role || '').toLowerCase() !== 'administrador') {
    return {
      ok: false as const,
      status: 403,
      message: 'Acceso denegado: solo el rol Administrador puede gestionar usuarios y roles.',
    };
  }
  return { ok: true as const, session };
}

export async function GET() {
  try {
    const auth = await requireAdminSession();
    if (!auth.ok) {
      return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
    }
    await ensureUsersAndRolesSchema();
    const users = await queryDatabase<UserRow>(
      `SELECT id, name, email, role, COALESCE(NULLIF(password_plain, ''), 'password') AS password_plain, COALESCE(must_change_password, 0) AS must_change_password, created_at, updated_at FROM users ORDER BY id ASC`
    );
    const roles = await queryDatabase<RoleRow>(
      `SELECT id, slug, nombre, descripcion, permisos, color FROM roles_catalogo ORDER BY id ASC`
    );
    return NextResponse.json({ success: true, users, roles });
  } catch (error: any) {
    console.error('[Usuarios GET Error]:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdminSession();
    if (!auth.ok) {
      return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
    }
    await ensureUsersAndRolesSchema();
    const body = await request.json();

    // Gestión de Roles
    if (body.action === 'save_role') {
      const id = body.id ? Number(body.id) : null;
      const nombre = String(body.nombre || '').trim();
      const rawSlug = String(body.slug || nombre)
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const slug = rawSlug || `rol_${Date.now()}`;
      const descripcion = String(body.descripcion || '').trim();
      const permisos = String(body.permisos || '').trim();
      const color = String(body.color || 'indigo').trim();

      if (!nombre) {
        return NextResponse.json({ success: false, message: 'El nombre del rol es obligatorio.' }, { status: 400 });
      }

      if (id) {
        const old = await queryDatabase<{ slug: string }>(`SELECT slug FROM roles_catalogo WHERE id = ? LIMIT 1`, [id]);
        const oldSlug = old[0]?.slug;
        await queryDatabase(
          `UPDATE roles_catalogo SET slug = ?, nombre = ?, descripcion = ?, permisos = ?, color = ? WHERE id = ?`,
          [slug, nombre, descripcion, permisos, color, id]
        );
        if (oldSlug && oldSlug !== slug) {
          await queryDatabase(`UPDATE users SET role = ? WHERE role = ?`, [slug, oldSlug]);
        }
      } else {
        await queryDatabase(
          `INSERT INTO roles_catalogo (slug, nombre, descripcion, permisos, color)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), descripcion = VALUES(descripcion), permisos = VALUES(permisos), color = VALUES(color)`,
          [slug, nombre, descripcion, permisos, color]
        );
      }

      return NextResponse.json({ success: true, message: 'Rol guardado correctamente.' });
    }

    if (body.action === 'delete_role') {
      const id = Number(body.id);
      if (!id) {
        return NextResponse.json({ success: false, message: 'ID de rol requerido.' }, { status: 400 });
      }
      const roleRow = await queryDatabase<{ slug: string }>(`SELECT slug FROM roles_catalogo WHERE id = ? LIMIT 1`, [id]);
      if (roleRow[0]?.slug === 'administrador') {
        return NextResponse.json({ success: false, message: 'No se puede eliminar el rol principal Administrador.' }, { status: 400 });
      }
      await queryDatabase(`DELETE FROM roles_catalogo WHERE id = ?`, [id]);
      return NextResponse.json({ success: true, message: 'Rol eliminado correctamente.' });
    }

    // Crear nuevo Usuario
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const role = String(body.role || 'analista').trim().toLowerCase();

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, message: 'Nombre, correo electrónico y contraseña son obligatorios.' },
        { status: 400 }
      );
    }

    const dup = await queryDatabase<{ id: number }>(
      `SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1`,
      [email]
    );
    if (dup.length > 0) {
      return NextResponse.json(
        { success: false, message: 'Ya existe un usuario registrado con ese correo electrónico.' },
        { status: 409 }
      );
    }

    const hashed = (await bcrypt.hash(password, 10)).replace(/^\$2a\$/, '$2y$');
    await queryDatabase(
      `INSERT INTO users (name, email, password, password_plain, must_change_password, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, ?, NOW(), NOW())`,
      [name, email, hashed, password, role]
    );

    return NextResponse.json({ success: true, message: 'Usuario creado correctamente.' });
  } catch (error: any) {
    console.error('[Usuarios POST Error]:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireAdminSession();
    if (!auth.ok) {
      return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
    }
    await ensureUsersAndRolesSchema();
    const body = await request.json();
    const id = Number(body.id);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const role = String(body.role || 'analista').trim().toLowerCase();
    const password = String(body.password || '');

    if (!id || !name || !email) {
      return NextResponse.json(
        { success: false, message: 'ID, nombre y correo electrónico son obligatorios.' },
        { status: 400 }
      );
    }

    const dup = await queryDatabase<{ id: number }>(
      `SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND id <> ? LIMIT 1`,
      [email, id]
    );
    if (dup.length > 0) {
      return NextResponse.json(
        { success: false, message: 'Ese correo electrónico ya pertenece a otro usuario.' },
        { status: 409 }
      );
    }

    const cleanPass = password.trim();
    if (cleanPass) {
      const hashed = (await bcrypt.hash(cleanPass, 10)).replace(/^\$2a\$/, '$2y$');
      await queryDatabase(
        `UPDATE users SET name = ?, email = ?, role = ?, password = ?, password_plain = ?, must_change_password = CASE WHEN ? = 'password' THEN 1 ELSE 0 END, updated_at = NOW() WHERE id = ?`,
        [name, email, role, hashed, cleanPass, cleanPass, id]
      );
    } else {
      await queryDatabase(
        `UPDATE users SET name = ?, email = ?, role = ?, updated_at = NOW() WHERE id = ?`,
        [name, email, role, id]
      );
    }

    return NextResponse.json({ success: true, message: 'Usuario actualizado correctamente.' });
  } catch (error: any) {
    console.error('[Usuarios PUT Error]:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAdminSession();
    if (!auth.ok) {
      return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
    }
    await ensureUsersAndRolesSchema();
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID requerido.' }, { status: 400 });
    }

    const target = await queryDatabase<{ role: string }>(`SELECT role FROM users WHERE id = ? LIMIT 1`, [id]);
    if (target[0]?.role === 'administrador') {
      const admins = await queryDatabase<{ cnt: number }>(
        `SELECT COUNT(*) AS cnt FROM users WHERE role = 'administrador'`
      );
      if (Number(admins[0]?.cnt || 0) <= 1) {
        return NextResponse.json(
          { success: false, message: 'No se puede eliminar al último administrador del sistema.' },
          { status: 400 }
        );
      }
    }

    await queryDatabase(`DELETE FROM users WHERE id = ?`, [id]);
    return NextResponse.json({ success: true, message: 'Usuario eliminado correctamente.' });
  } catch (error: any) {
    console.error('[Usuarios DELETE Error]:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
