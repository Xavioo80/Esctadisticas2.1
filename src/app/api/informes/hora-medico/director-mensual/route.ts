import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ano, mes, medico_id } = body;

    if (!ano || !mes || !medico_id) {
      return NextResponse.json({ success: false, error: 'Parámetros obligatorios faltantes' }, { status: 400 });
    }

    const key = `director_medico_id_${ano}_${(mes || '').toUpperCase()}`;
    const val = String(medico_id);

    // Actualizar o insertar en settings
    const existing = await queryDatabase('SELECT id FROM settings WHERE `key` = ?', [key]);
    if ((existing as any[]).length > 0) {
      await queryDatabase('UPDATE settings SET `value` = ?, updated_at = NOW() WHERE `key` = ?', [val, key]);
    } else {
      await queryDatabase('INSERT INTO settings (`key`, `value`, created_at, updated_at) VALUES (?, ?, NOW(), NOW())', [key, val]);
    }

    // Resetear posiciones históricas de este mes para que el nuevo director encabece la posición #1
    await queryDatabase(
      'DELETE FROM hora_medico_posiciones WHERE ano = ? AND mes = ?',
      [ano, (mes || '').toUpperCase()]
    );

    return NextResponse.json({
      success: true,
      message: 'Director del mes asignado correctamente',
    });
  } catch (error: any) {
    console.error('Error saving director mensual:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
