import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { medico_id, ano, mes } = body;

    if (!medico_id || !ano || !mes) {
      return NextResponse.json({ success: false, error: 'Parámetros obligatorios faltantes' }, { status: 400 });
    }

    const medicos = await queryDatabase('SELECT id, NOM_MED FROM medicos WHERE id = ?', [medico_id]);
    if (!(medicos as any[]).length) {
      return NextResponse.json({ success: false, error: 'Médico no encontrado' }, { status: 404 });
    }

    // Comprobar si ya existe en hora_sin_consultas
    const existing = await queryDatabase(
      'SELECT id FROM hora_sin_consultas WHERE medico_id = ? AND ano = ? AND UPPER(mes) = ?',
      [medico_id, ano, (mes || '').toUpperCase()]
    );

    if (!(existing as any[]).length) {
      await queryDatabase(
        `INSERT INTO hora_sin_consultas (
          medico_id, ano, mes, dias_contratados, compensatorio, esfam, promocion,
          congresos_medicos, trabajo_campo, convocatoria_general, incapacidad,
          cita_ihss, vacaciones_ordinarias, descanso_profilactico, permiso_personal,
          total_vacaciones, total_horas_personales, total_horas_oficiales, total_horas,
          observaciones, created_at, updated_at
        ) VALUES (?, ?, ?, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '', NOW(), NOW())`,
        [medico_id, ano, (mes || '').toUpperCase()]
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Médico incluido exitosamente en el reporte de Hora Médico',
    });
  } catch (error: any) {
    console.error('Error in add-medico route:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
