import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    let sql = 'SELECT * FROM referencias';
    const params: any[] = [];
    if (search) {
      sql += ' WHERE nombre LIKE ? OR tipo LIKE ? OR direccion LIKE ? OR contacto LIKE ?';
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    sql += ' ORDER BY nombre ASC';
    const data = await queryDatabase<any>(sql, params);
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error cargando referencias' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  try {
    const b = await request.json();
    const nombre = String(b?.nombre || '').trim().toUpperCase();
    if (!nombre) return NextResponse.json({ success: false, message: 'El nombre es obligatorio' }, { status: 400 });

    const dup = await queryDatabase<any>('SELECT id FROM referencias WHERE UPPER(TRIM(nombre)) = ? LIMIT 1', [nombre]);
    if (dup.length > 0) return NextResponse.json({ success: false, message: 'Ya existe una referencia con ese nombre' }, { status: 409 });

    const res: any = await queryDatabase(
      `INSERT INTO referencias (nombre, tipo, direccion, telefono, email, contacto, estado, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [nombre, b.tipo || 'HOSPITAL', b.direccion || '', b.telefono || '', b.email || '', b.contacto || '', b.estado || 'ACTIVO']
    );
    return NextResponse.json({ success: true, id: res?.insertId });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error creando referencia' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  try {
    const b = await request.json();
    const id = Number(b?.id);
    if (!id) return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });

    await queryDatabase(
      `UPDATE referencias SET nombre=?, tipo=?, direccion=?, telefono=?, email=?, contacto=?, estado=?, updated_at=NOW() WHERE id=?`,
      [String(b.nombre || '').trim().toUpperCase(), b.tipo || 'HOSPITAL', b.direccion || '', b.telefono || '', b.email || '', b.contacto || '', b.estado || 'ACTIVO', id]
    );
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error actualizando referencia' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  try {
    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!id) return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });
    await queryDatabase('DELETE FROM referencias WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error eliminando referencia' }, { status: 500 });
  }
}
