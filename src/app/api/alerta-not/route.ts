import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET() {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const data = await queryDatabase<any>('SELECT * FROM alerta_not_enlaces ORDER BY orden ASC, id DESC');
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error cargando enlaces' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const b = await request.json();
    if (!b?.titulo || !b?.url) {
      return NextResponse.json({ success: false, message: 'Título y URL son obligatorios' }, { status: 400 });
    }
    const res: any = await queryDatabase(
      `INSERT INTO alerta_not_enlaces (titulo, url, icono, descripcion, orden, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, NOW(), NOW())`,
      [String(b.titulo).trim(), String(b.url).trim(), b.icono || 'globe', b.descripcion || '', Number(b.orden) || 0]
    );
    return NextResponse.json({ success: true, id: res?.insertId });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error guardando enlace' }, { status: 500 });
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
      `UPDATE alerta_not_enlaces SET titulo=?, url=?, icono=?, descripcion=?, orden=?, is_active=?, updated_at=NOW() WHERE id=?`,
      [String(b.titulo || '').trim(), String(b.url || '').trim(), b.icono || 'globe', b.descripcion || '', Number(b.orden) || 0, b.is_active ? 1 : 0, id]
    );
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error actualizando enlace' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!id) return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });
    await queryDatabase('DELETE FROM alerta_not_enlaces WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error eliminando enlace' }, { status: 500 });
  }
}
