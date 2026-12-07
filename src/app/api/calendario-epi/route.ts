import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const anio = Number(new URL(request.url).searchParams.get('anio')) || new Date().getFullYear();
    const eventos = await queryDatabase<any>(
      'SELECT * FROM calendario_epi_eventos WHERE anio = ? ORDER BY fecha ASC, id ASC',
      [anio]
    );
    return NextResponse.json({ success: true, data: eventos });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error cargando eventos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const b = await request.json();
    const fecha = String(b?.fecha || '').slice(0, 10);
    if (!fecha || !b?.titulo) {
      return NextResponse.json({ success: false, message: 'Fecha y título son obligatorios' }, { status: 400 });
    }
    const anio = Number(fecha.slice(0, 4)) || new Date().getFullYear();
    const mes = Number(fecha.slice(5, 7)) || 1;
    const res: any = await queryDatabase(
      `INSERT INTO calendario_epi_eventos (fecha, anio, mes, se, titulo, descripcion, tipo, color, completado, user_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, NOW(), NOW())`,
      [fecha, anio, mes, Number(b.se) || 1, String(b.titulo).trim(), b.descripcion || '', b.tipo || 'evento', b.color || '#3b82f6', auth.session?.id || 1]
    );
    return NextResponse.json({ success: true, id: res?.insertId });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error creando evento' }, { status: 500 });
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
      `UPDATE calendario_epi_eventos SET titulo = COALESCE(?, titulo), descripcion = COALESCE(?, descripcion), completado = COALESCE(?, completado), updated_at = NOW() WHERE id = ?`,
      [b.titulo ?? null, b.descripcion ?? null, b.completado !== undefined ? (b.completado ? 1 : 0) : null, id]
    );
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error actualizando evento' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!id) return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });
    await queryDatabase('DELETE FROM calendario_epi_eventos WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error eliminando evento' }, { status: 500 });
  }
}
