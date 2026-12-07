import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET() {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const notas = await queryDatabase<any>('SELECT * FROM notas ORDER BY pinned DESC, updated_at DESC, id DESC LIMIT 200');
    const tareas = await queryDatabase<any>('SELECT * FROM tareas ORDER BY FIELD(estado, "pendiente", "en_progreso", "completada"), fecha_limite ASC, id DESC LIMIT 200');
    return NextResponse.json({ success: true, notas, tareas });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error cargando notas y tareas' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const b = await request.json();
    if (b?.entity === 'tarea') {
      const res: any = await queryDatabase(
        `INSERT INTO tareas (user_id, assigned_to, titulo, descripcion, fecha_asignacion, fecha_limite, prioridad, estado, created_at, updated_at)
         VALUES (?, ?, ?, ?, CURDATE(), ?, ?, ?, NOW(), NOW())`,
        [auth.session?.id || 1, b.assigned_to || null, String(b.titulo || '').trim(), b.descripcion || '', b.fecha_limite || null, b.prioridad || 'media', b.estado || 'pendiente']
      );
      return NextResponse.json({ success: true, id: res?.insertId });
    }

    const res: any = await queryDatabase(
      `INSERT INTO notas (user_id, titulo, contenido, tipo, checklist_items, etiqueta, color, pinned, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        auth.session?.id || 1,
        String(b.titulo || 'Nota sin título').trim(),
        b.contenido || '',
        b.tipo || 'nota',
        b.checklist_items ? JSON.stringify(b.checklist_items) : null,
        b.etiqueta || 'General',
        b.color || 'blue',
        b.pinned ? 1 : 0,
      ]
    );
    return NextResponse.json({ success: true, id: res?.insertId });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error guardando' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const b = await request.json();
    const id = Number(b?.id);
    if (!id) return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });

    if (b?.entity === 'tarea') {
      await queryDatabase(
        `UPDATE tareas SET titulo = COALESCE(?, titulo), descripcion = COALESCE(?, descripcion), fecha_limite = COALESCE(?, fecha_limite), prioridad = COALESCE(?, prioridad), estado = COALESCE(?, estado), updated_at = NOW() WHERE id = ?`,
        [b.titulo ?? null, b.descripcion ?? null, b.fecha_limite ?? null, b.prioridad ?? null, b.estado ?? null, id]
      );
      return NextResponse.json({ success: true });
    }

    await queryDatabase(
      `UPDATE notas SET titulo = COALESCE(?, titulo), contenido = COALESCE(?, contenido), etiqueta = COALESCE(?, etiqueta), color = COALESCE(?, color), pinned = COALESCE(?, pinned), checklist_items = COALESCE(?, checklist_items), updated_at = NOW() WHERE id = ?`,
      [
        b.titulo ?? null,
        b.contenido ?? null,
        b.etiqueta ?? null,
        b.color ?? null,
        b.pinned !== undefined ? (b.pinned ? 1 : 0) : null,
        b.checklist_items !== undefined ? JSON.stringify(b.checklist_items) : null,
        id,
      ]
    );
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error actualizando' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;
  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    const entity = searchParams.get('entity') || 'nota';
    if (!id) return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });
    await queryDatabase(entity === 'tarea' ? 'DELETE FROM tareas WHERE id = ?' : 'DELETE FROM notas WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Error eliminando' }, { status: 500 });
  }
}
