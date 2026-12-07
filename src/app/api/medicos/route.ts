import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase, invalidateMetadataCache } from '@/lib/db';
import { requireSession } from '@/lib/auth';

function normalizeMedicoKey(name: string): string {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/^(DR\.?|DRA\.?|LIC\.?|MSS\.?|GO\.?|G\.O\.?)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();

    let sql = `
      SELECT id, COD_MED, NOM_MED, JORNADA, NOMINA, ESPECIALIDAD, MODALIDAD,
             DATE_FORMAT(FECHA_INGRESO, '%Y-%m-%d') AS FECHA_INGRESO,
             CORREO, TELEFONO, HORAS_CONTRATADAS, CONSULTAS,
             consultas_por_hora, consultas_dia, estado, observaciones
      FROM medicos
    `;
    const params: any[] = [];
    if (q) {
      sql += ` WHERE COD_MED LIKE ? OR NOM_MED LIKE ? OR ESPECIALIDAD LIKE ? OR JORNADA LIKE ?`;
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    sql += ` ORDER BY NOM_MED ASC, id ASC`;

    const rawMedicos = await queryDatabase<any>(sql, params);
    const seen = new Set<string>();
    const medicos = rawMedicos.filter((m) => {
      const key = normalizeMedicoKey(m.NOM_MED);
      if (!key) return true;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return NextResponse.json({ success: true, medicos });
  } catch (error: any) {
    console.error('[API Medicos GET]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Error al cargar médicos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSession(['administrador']);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const codMed = String(body.COD_MED || '').trim().toUpperCase();
    const nomMed = String(body.NOM_MED || '').trim().replace(/\s+/g, ' ').toUpperCase();

    if (!codMed || !nomMed) {
      return NextResponse.json(
        { success: false, message: 'El código (COD_MED) y nombre del médico son obligatorios.' },
        { status: 400 }
      );
    }

    // Validación anti-duplicidad por código y por nombre normalizado
    const existing = await queryDatabase<{ id: number; COD_MED: string; NOM_MED: string }>(
      `SELECT id, COD_MED, NOM_MED FROM medicos`
    );
    const targetKey = normalizeMedicoKey(nomMed);
    const dup = existing.find(
      (m) =>
        String(m.COD_MED || '').trim().toUpperCase() === codMed ||
        (targetKey && normalizeMedicoKey(m.NOM_MED) === targetKey)
    );
    if (dup) {
      return NextResponse.json(
        {
          success: false,
          message: `Ya existe un médico registrado con código "${dup.COD_MED}" o nombre "${dup.NOM_MED}". No se permiten duplicados.`,
        },
        { status: 409 }
      );
    }

    await queryDatabase(
      `INSERT INTO medicos (
        COD_MED, NOM_MED, JORNADA, NOMINA, ESPECIALIDAD, MODALIDAD,
        FECHA_INGRESO, CORREO, TELEFONO, HORAS_CONTRATADAS, CONSULTAS,
        consultas_por_hora, consultas_dia, estado, observaciones, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        codMed,
        nomMed,
        body.JORNADA ? String(body.JORNADA).trim().toUpperCase() : null,
        body.NOMINA ? String(body.NOMINA).trim().toUpperCase() : null,
        body.ESPECIALIDAD ? String(body.ESPECIALIDAD).trim().toUpperCase() : null,
        body.MODALIDAD ? String(body.MODALIDAD).trim().toUpperCase() : null,
        body.FECHA_INGRESO ? String(body.FECHA_INGRESO).trim() : null,
        body.CORREO ? String(body.CORREO).trim() : null,
        body.TELEFONO ? String(body.TELEFONO).trim() : null,
        body.HORAS_CONTRATADAS !== '' && body.HORAS_CONTRATADAS !== null && body.HORAS_CONTRATADAS !== undefined
          ? Number(body.HORAS_CONTRATADAS)
          : null,
        body.CONSULTAS ? String(body.CONSULTAS).trim() : null,
        body.consultas_por_hora !== '' && body.consultas_por_hora !== null && body.consultas_por_hora !== undefined
          ? Number(body.consultas_por_hora)
          : null,
        body.consultas_dia !== '' && body.consultas_dia !== null && body.consultas_dia !== undefined
          ? Number(body.consultas_dia)
          : null,
        body.estado ? String(body.estado).trim().toLowerCase() : 'activo',
        body.observaciones ? String(body.observaciones).trim() : null,
      ]
    );

    invalidateMetadataCache();
    return NextResponse.json({ success: true, message: 'Médico registrado correctamente.' });
  } catch (error: any) {
    console.error('[API Medicos POST]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Error al registrar médico' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireSession(['administrador']);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const id = Number(body.id);
    const codMed = String(body.COD_MED || '').trim().toUpperCase();
    const nomMed = String(body.NOM_MED || '').trim().toUpperCase();

    if (!id || !codMed || !nomMed) {
      return NextResponse.json(
        { success: false, message: 'ID, código y nombre del médico son obligatorios.' },
        { status: 400 }
      );
    }

    // Validación anti-duplicidad al editar (excluyendo el propio id)
    const existing = await queryDatabase<{ id: number; COD_MED: string; NOM_MED: string }>(
      `SELECT id, COD_MED, NOM_MED FROM medicos WHERE id != ?`,
      [id]
    );
    const targetKey = normalizeMedicoKey(nomMed);
    const dup = existing.find(
      (m) =>
        String(m.COD_MED || '').trim().toUpperCase() === codMed ||
        (targetKey && normalizeMedicoKey(m.NOM_MED) === targetKey)
    );
    if (dup) {
      return NextResponse.json(
        {
          success: false,
          message: `Ya existe otro médico con código "${dup.COD_MED}" o nombre "${dup.NOM_MED}". No se permiten duplicados.`,
        },
        { status: 409 }
      );
    }

    await queryDatabase(
      `UPDATE medicos SET
        COD_MED = ?, NOM_MED = ?, JORNADA = ?, NOMINA = ?, ESPECIALIDAD = ?, MODALIDAD = ?,
        FECHA_INGRESO = ?, CORREO = ?, TELEFONO = ?, HORAS_CONTRATADAS = ?, CONSULTAS = ?,
        consultas_por_hora = ?, consultas_dia = ?, estado = ?, observaciones = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        codMed,
        nomMed,
        body.JORNADA ? String(body.JORNADA).trim().toUpperCase() : null,
        body.NOMINA ? String(body.NOMINA).trim().toUpperCase() : null,
        body.ESPECIALIDAD ? String(body.ESPECIALIDAD).trim().toUpperCase() : null,
        body.MODALIDAD ? String(body.MODALIDAD).trim().toUpperCase() : null,
        body.FECHA_INGRESO ? String(body.FECHA_INGRESO).trim() : null,
        body.CORREO ? String(body.CORREO).trim() : null,
        body.TELEFONO ? String(body.TELEFONO).trim() : null,
        body.HORAS_CONTRATADAS !== '' && body.HORAS_CONTRATADAS !== null && body.HORAS_CONTRATADAS !== undefined
          ? Number(body.HORAS_CONTRATADAS)
          : null,
        body.CONSULTAS ? String(body.CONSULTAS).trim() : null,
        body.consultas_por_hora !== '' && body.consultas_por_hora !== null && body.consultas_por_hora !== undefined
          ? Number(body.consultas_por_hora)
          : null,
        body.consultas_dia !== '' && body.consultas_dia !== null && body.consultas_dia !== undefined
          ? Number(body.consultas_dia)
          : null,
        body.estado ? String(body.estado).trim().toLowerCase() : 'activo',
        body.observaciones ? String(body.observaciones).trim() : null,
        id,
      ]
    );

    invalidateMetadataCache();
    return NextResponse.json({ success: true, message: 'Médico actualizado correctamente.' });
  } catch (error: any) {
    console.error('[API Medicos PUT]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Error al actualizar médico' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireSession(['administrador']);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID requerido.' }, { status: 400 });
    }

    await queryDatabase(`DELETE FROM medicos WHERE id = ?`, [id]);
    invalidateMetadataCache();
    return NextResponse.json({ success: true, message: 'Médico eliminado correctamente.' });
  } catch (error: any) {
    console.error('[API Medicos DELETE]:', error);
    return NextResponse.json({ success: false, message: error.message || 'Error al eliminar médico' }, { status: 500 });
  }
}
