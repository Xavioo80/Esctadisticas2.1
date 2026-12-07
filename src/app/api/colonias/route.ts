import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();

    let sql = `SELECT id, COD_COL, COLONIA, created_at, updated_at FROM colonias`;
    const params: any[] = [];
    if (q) {
      sql += ` WHERE COD_COL LIKE ? OR COLONIA LIKE ?`;
      const like = `%${q}%`;
      params.push(like, like);
    }
    sql += ` ORDER BY COLONIA ASC, id ASC`;

    const colonias = await queryDatabase(sql, params);
    return NextResponse.json({ success: true, colonias });
  } catch (error: any) {
    console.error('[API Colonias GET]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Error al cargar colonias' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const codCol = body.COD_COL ? String(body.COD_COL).trim().toUpperCase() : null;
    const colonia = String(body.COLONIA || '').trim().toUpperCase();

    if (!colonia) {
      return NextResponse.json({ success: false, message: 'El nombre de la colonia es obligatorio.' }, { status: 400 });
    }

    await queryDatabase(
      `INSERT INTO colonias (COD_COL, COLONIA, created_at, updated_at) VALUES (?, ?, NOW(), NOW())`,
      [codCol || null, colonia]
    );

    return NextResponse.json({ success: true, message: 'Colonia registrada correctamente.' });
  } catch (error: any) {
    console.error('[API Colonias POST]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Error al registrar colonia' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const id = Number(body.id);
    const codCol = body.COD_COL ? String(body.COD_COL).trim().toUpperCase() : null;
    const colonia = String(body.COLONIA || '').trim().toUpperCase();

    if (!id || !colonia) {
      return NextResponse.json({ success: false, message: 'ID y nombre de la colonia son obligatorios.' }, { status: 400 });
    }

    await queryDatabase(
      `UPDATE colonias SET COD_COL = ?, COLONIA = ?, updated_at = NOW() WHERE id = ?`,
      [codCol || null, colonia, id]
    );

    return NextResponse.json({ success: true, message: 'Colonia actualizada correctamente.' });
  } catch (error: any) {
    console.error('[API Colonias PUT]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Error al actualizar colonia' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID requerido.' }, { status: 400 });
    }

    await queryDatabase(`DELETE FROM colonias WHERE id = ?`, [id]);
    return NextResponse.json({ success: true, message: 'Colonia eliminada correctamente.' });
  } catch (error: any) {
    console.error('[API Colonias DELETE]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Error al eliminar colonia' }, { status: 500 });
  }
}
