import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const anio = searchParams.get('anio') || '2026';

  try {
    let sql = 'SELECT * FROM registros_globales WHERE 1=1';
    const params: (string | number | null)[] = [];

    if (anio && anio !== 'Todos') {
      sql += ' AND ano = ?';
      params.push(anio);
    }

    if (search) {
      sql += ' AND (nombre_paciente LIKE ? OR exp LIKE ? OR diagnostico_1 LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY fecha DESC, id DESC LIMIT 100';

    const records = await queryDatabase(sql, params);

    return NextResponse.json({
      success: true,
      data: records,
    });
  } catch (error) {
    console.error('[Tables API Error]:', error);
    return NextResponse.json({
      success: false,
      error: 'Error al consultar registros de la tabla',
    }, { status: 500 });
  }
}
