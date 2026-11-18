import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const ano = searchParams.get('ano') || new Date().getFullYear();
    const mes = (searchParams.get('mes') || 'ENERO').toUpperCase();

    const rows = await queryDatabase(
      `SELECT h.id, h.medico_id, m.NOM_MED as medico, m.ESPECIALIDAD as especialidad,
              m.JORNADA as jornada, h.dias_contratados, h.total_horas, h.observaciones
       FROM hora_sin_consultas h
       INNER JOIN medicos m ON h.medico_id = m.id
       WHERE h.ano = ? AND UPPER(h.mes) = ?
       ORDER BY m.NOM_MED ASC`,
      [ano, mes]
    );

    return NextResponse.json({ success: true, observaciones: rows });
  } catch (error: any) {
    console.error('Error fetching observaciones:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { medico_id, ano, mes, observaciones } = body;

    if (!medico_id || !ano || !mes) {
      return NextResponse.json({ success: false, error: 'Parámetros obligatorios faltantes' }, { status: 400 });
    }

    const existing = await queryDatabase(
      'SELECT id FROM hora_sin_consultas WHERE medico_id = ? AND ano = ? AND UPPER(mes) = ?',
      [medico_id, ano, (mes || '').toUpperCase()]
    );

    if ((existing as any[]).length > 0) {
      await queryDatabase(
        'UPDATE hora_sin_consultas SET observaciones = ?, updated_at = NOW() WHERE id = ?',
        [observaciones || '', (existing as any[])[0].id]
      );
    } else {
      await queryDatabase(
        `INSERT INTO hora_sin_consultas (
          medico_id, ano, mes, observaciones, created_at, updated_at
        ) VALUES (?, ?, ?, ?, NOW(), NOW())`,
        [medico_id, ano, (mes || '').toUpperCase(), observaciones || '']
      );
    }

    return NextResponse.json({ success: true, message: 'Observación guardada correctamente' });
  } catch (error: any) {
    console.error('Error saving observacion:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
