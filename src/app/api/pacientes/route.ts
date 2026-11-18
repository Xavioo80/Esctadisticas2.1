import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = (searchParams.get('search') || '').trim();
  const sexo = (searchParams.get('sexo') || '').trim();
  const limit = Math.min(200, Math.max(20, parseInt(searchParams.get('limit') || '60', 10) || 60));

  try {
    let sql = `
      SELECT
        id,
        nombre_completo,
        nombre_completo AS nombre,
        dni,
        dni_limpio,
        expediente,
        expediente AS no_expediente,
        fecha_nacimiento,
        colonia,
        telefono,
        edad,
        sexo,
        departamento,
        municipio,
        cod_municipio,
        created_at
      FROM pacientes
      WHERE 1=1
    `;
    const params: string[] = [];

    if (search) {
      if (/^\d+$/.test(search)) {
        sql += ' AND (id = ? OR nombre_completo LIKE ? OR expediente LIKE ? OR dni LIKE ? OR colonia LIKE ?)';
        const term = `%${search}%`;
        params.push(search, term, term, term, term);
      } else {
        sql += ' AND (nombre_completo LIKE ? OR expediente LIKE ? OR dni LIKE ? OR colonia LIKE ?)';
        const term = `%${search}%`;
        params.push(term, term, term, term);
      }
    }

    if (sexo && sexo !== 'Todos') {
      sql += ' AND sexo = ?';
      params.push(sexo);
    }

    sql += ` ORDER BY id DESC LIMIT ${limit}`;

    const countRows = await queryDatabase<{ total: number }>(
      'SELECT COUNT(*) as total FROM pacientes'
    );
    const rows = await queryDatabase(sql, params);

    return NextResponse.json({
      success: true,
      total: countRows[0]?.total || rows.length,
      data: rows,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: 'Error al consultar pacientes',
      },
      { status: 500 }
    );
  }
}

function parsePacientePayload(body: Record<string, unknown>) {
  const expediente = String(body.expediente || body.no_expediente || '').trim().toUpperCase();
  const nombre_completo = String(body.nombre_completo || body.nombre || '').trim().toUpperCase();
  const dni = String(body.dni || body.identidad || '').trim();
  const dni_limpio = dni.replace(/[^0-9A-Za-z]/g, '');
  const edad = parseInt(String(body.edad ?? ''), 10) || 0;
  const sexo = String(body.sexo || 'M').trim().toUpperCase();
  const colonia = String(body.colonia || '').trim().toUpperCase();
  const telefono = String(body.telefono || '').trim();
  const rawDate = String(body.fecha_nacimiento || '').trim();
  let fecha_nacimiento: string | null = rawDate || null;
  if (fecha_nacimiento && fecha_nacimiento.includes('/')) {
    const parts = fecha_nacimiento.split('/');
    if (parts.length === 3) {
      fecha_nacimiento = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  } else if (fecha_nacimiento) {
    fecha_nacimiento = fecha_nacimiento.slice(0, 10);
  }

  return {
    expediente,
    nombre_completo,
    dni,
    dni_limpio,
    edad,
    sexo,
    colonia,
    telefono,
    fecha_nacimiento,
  };
}

export async function POST(request: Request) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const p = parsePacientePayload(body);

    if (!p.nombre_completo) {
      return NextResponse.json(
        { success: false, error: 'El nombre del paciente es obligatorio' },
        { status: 400 }
      );
    }

    const result = await queryDatabase(
      `INSERT INTO pacientes
        (nombre_completo, dni, dni_limpio, expediente, fecha_nacimiento, colonia, telefono, edad, sexo, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [p.nombre_completo, p.dni || null, p.dni_limpio || null, p.expediente || null, p.fecha_nacimiento, p.colonia || null, p.telefono || null, p.edad, p.sexo]
    );

    return NextResponse.json({
      success: true,
      message: 'Paciente registrado exitosamente',
      data: result,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: 'Error al registrar paciente',
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { success: false, error: 'ID de paciente inválido' },
        { status: 400 }
      );
    }

    const p = parsePacientePayload(body);
    if (!p.nombre_completo) {
      return NextResponse.json(
        { success: false, error: 'El nombre del paciente es obligatorio' },
        { status: 400 }
      );
    }

    await queryDatabase(
      `UPDATE pacientes
       SET nombre_completo = ?, dni = ?, dni_limpio = ?, expediente = ?,
           fecha_nacimiento = ?, colonia = ?, telefono = ?, edad = ?, sexo = ?, updated_at = NOW()
       WHERE id = ?`,
      [p.nombre_completo, p.dni || null, p.dni_limpio || null, p.expediente || null, p.fecha_nacimiento, p.colonia || null, p.telefono || null, p.edad, p.sexo, id]
    );

    return NextResponse.json({
      success: true,
      message: 'Paciente actualizado exitosamente',
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: 'Error al actualizar paciente',
      },
      { status: 500 }
    );
  }
}
