import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase, withTransaction } from '@/lib/db';
import { requireSession } from '@/lib/auth';
import { ensureEpiBasesSchema, normalizeSqlDate, extractPeriodo } from '@/lib/bases-epi-schema';

export async function GET(request: NextRequest) {
  try {
    await ensureEpiBasesSchema();
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || '';
    const expediente = (searchParams.get('expediente') || '').trim();

    if (action === 'seguimientos' && expediente) {
      const seguimientos = await queryDatabase<any>(
        `SELECT * FROM menores_5_seguimientos WHERE numero_expediente = ? ORDER BY fecha_consulta DESC, id DESC`,
        [expediente]
      );
      return NextResponse.json({ success: true, seguimientos });
    }

    const ano = searchParams.get('ano') || '';
    const mes = searchParams.get('mes') || '';
    const patologia = searchParams.get('patologia') || '';
    const search = (searchParams.get('search') || '').trim();

    const where: string[] = ['1=1'];
    const params: any[] = [];

    if (ano && ano !== 'Todos') {
      where.push(`(
        p.ano = ? OR EXISTS (
          SELECT 1 FROM menores_5_seguimientos s
          WHERE s.numero_expediente = p.numero_expediente AND s.ano = ?
        )
      )`);
      params.push(Number(ano), Number(ano));
    }

    if (mes && mes !== 'Todos') {
      where.push(`(
        UPPER(p.mes) = UPPER(?) OR EXISTS (
          SELECT 1 FROM menores_5_seguimientos s
          WHERE s.numero_expediente = p.numero_expediente AND UPPER(s.mes) = UPPER(?)
        )
      )`);
      params.push(mes.trim(), mes.trim());
    }

    if (patologia && patologia !== 'Todas') {
      where.push(`(
        p.patologia = ? OR EXISTS (
          SELECT 1 FROM menores_5_seguimientos s
          WHERE s.numero_expediente = p.numero_expediente AND s.patologia = ?
        )
      )`);
      params.push(patologia, patologia);
    }

    if (search) {
      where.push(`(
        p.numero_expediente LIKE ? OR
        p.nombre_completo LIKE ? OR
        p.identidad LIKE ? OR
        p.nombre_madre_tutor LIKE ? OR
        p.colonia LIKE ? OR
        p.patologia LIKE ?
      )`);
      const like = `%${search}%`;
      params.push(like, like, like, like, like, like);
    }

    const rows = await queryDatabase<any>(
      `SELECT p.*,
              (SELECT COUNT(*) FROM menores_5_seguimientos s WHERE s.numero_expediente = p.numero_expediente) AS total_seguimientos,
              (SELECT MAX(s.fecha_consulta) FROM menores_5_seguimientos s WHERE s.numero_expediente = p.numero_expediente) AS ultima_visita,
              (SELECT GROUP_CONCAT(DISTINCT s.patologia SEPARATOR ', ') FROM menores_5_seguimientos s WHERE s.numero_expediente = p.numero_expediente) AS patologias_seguimiento
       FROM menores_5_pacientes p
       WHERE ${where.join(' AND ')}
       ORDER BY p.updated_at DESC
       LIMIT 1000`,
      params
    );

    const [yearsRows, patRows] = await Promise.all([
      queryDatabase<{ ano: number }>(
        `SELECT DISTINCT ano FROM (
           SELECT ano FROM menores_5_pacientes WHERE ano IS NOT NULL
           UNION
           SELECT ano FROM menores_5_seguimientos WHERE ano IS NOT NULL
         ) y ORDER BY ano DESC`
      ),
      queryDatabase<{ patologia: string }>(
        `SELECT DISTINCT patologia FROM (
           SELECT patologia FROM menores_5_pacientes WHERE patologia IS NOT NULL AND patologia != ''
           UNION
           SELECT patologia FROM menores_5_seguimientos WHERE patologia IS NOT NULL AND patologia != ''
         ) pat ORDER BY patologia ASC`
      ),
    ]);

    const currentYear = new Date().getFullYear();
    const yearsSet = new Set<number>([currentYear, ...yearsRows.map((r) => Number(r.ano)).filter(Boolean)]);

    return NextResponse.json({
      success: true,
      rows,
      total: rows.length,
      availableYears: Array.from(yearsSet).sort((a, b) => b - a).map(String),
      patologias: patRows.map((r) => r.patologia).filter(Boolean),
    });
  } catch (error: any) {
    console.error('[Menores-5 GET Error]:', error);
    return NextResponse.json({ success: false, message: error?.message || 'Error consultando menores de 5 años' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;
    await ensureEpiBasesSchema();

    const body = await request.json();

    // 1. Registrar seguimiento a un paciente existente por número de expediente
    if (body.action === 'add-seguimiento') {
      const exp = String(body.numero_expediente || '').trim();
      const pat = String(body.patologia || '').trim();
      if (!exp || !pat) {
        return NextResponse.json(
          { success: false, message: 'Número de expediente y patología son obligatorios' },
          { status: 400 }
        );
      }

      const fechaConsulta = normalizeSqlDate(body.fecha_consulta) || new Date().toISOString().slice(0, 10);
      const periodo = extractPeriodo(fechaConsulta);

      await withTransaction(async (conn) => {
        await conn.query(
          `INSERT INTO menores_5_seguimientos (
            numero_expediente, fecha_consulta, ano, mes, edad_consulta, peso, talla,
            cod_cie, patologia, diagnostico, tratamiento, medico, observaciones
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            exp,
            fechaConsulta,
            periodo.ano,
            periodo.mes,
            body.edad_consulta || null,
            body.peso || null,
            body.talla || null,
            body.cod_cie || null,
            pat.toUpperCase(),
            body.diagnostico || null,
            body.tratamiento || null,
            body.medico || null,
            body.observaciones || null,
          ]
        );

        await conn.query(
          `UPDATE menores_5_pacientes SET updated_at = NOW() WHERE numero_expediente = ?`,
          [exp]
        );
      });

      return NextResponse.json({ success: true, message: 'Seguimiento registrado correctamente' });
    }

    // 2. Registrar nuevo paciente menor de 5 años (ID = numero_expediente)
    const exp = String(body.numero_expediente || '').trim();
    const nombre = String(body.nombre_completo || '').trim();
    if (!exp || !nombre) {
      return NextResponse.json(
        { success: false, message: 'El número de expediente y nombre completo son obligatorios' },
        { status: 400 }
      );
    }

    const fechaNac = normalizeSqlDate(body.fecha_nacimiento);
    const fechaReg = normalizeSqlDate(body.fecha_registro) || new Date().toISOString().slice(0, 10);
    const periodo = extractPeriodo(fechaReg);

    await queryDatabase(
      `INSERT INTO menores_5_pacientes (
        numero_expediente, identidad, nombre_completo, fecha_nacimiento, sexo, edad, tipo_edad,
        nombre_madre_tutor, telefono, colonia, cod_cie, patologia, diagnostico,
        fecha_registro, ano, mes, observaciones
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        exp,
        body.identidad || null,
        nombre.toUpperCase(),
        fechaNac,
        body.sexo || null,
        body.edad !== '' && body.edad !== null && body.edad !== undefined ? Number(body.edad) : null,
        body.tipo_edad || 'A',
        body.nombre_madre_tutor ? String(body.nombre_madre_tutor).toUpperCase() : null,
        body.telefono || null,
        body.colonia ? String(body.colonia).toUpperCase() : null,
        body.cod_cie ? String(body.cod_cie).toUpperCase() : null,
        body.patologia ? String(body.patologia).toUpperCase() : null,
        body.diagnostico || null,
        fechaReg,
        periodo.ano,
        periodo.mes,
        body.observaciones || null,
      ]
    );

    return NextResponse.json({ success: true, message: 'Paciente menor de 5 años registrado correctamente' });
  } catch (error: any) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { success: false, message: 'Ya existe un paciente registrado con ese número de expediente. Usa el botón Seguimiento para agregar nuevas consultas.' },
        { status: 409 }
      );
    }
    console.error('[Menores-5 POST Error]:', error);
    return NextResponse.json({ success: false, message: error?.message || 'Error guardando registro' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;
    await ensureEpiBasesSchema();

    const body = await request.json();
    const exp = String(body.numero_expediente || '').trim();
    if (!exp) {
      return NextResponse.json({ success: false, message: 'Número de expediente requerido' }, { status: 400 });
    }

    const fechaNac = normalizeSqlDate(body.fecha_nacimiento);
    const fechaReg = normalizeSqlDate(body.fecha_registro);
    const periodo = extractPeriodo(fechaReg);

    await queryDatabase(
      `UPDATE menores_5_pacientes SET
        identidad = ?,
        nombre_completo = ?,
        fecha_nacimiento = ?,
        sexo = ?,
        edad = ?,
        tipo_edad = ?,
        nombre_madre_tutor = ?,
        telefono = ?,
        colonia = ?,
        cod_cie = ?,
        patologia = ?,
        diagnostico = ?,
        fecha_registro = COALESCE(?, fecha_registro),
        ano = ?,
        mes = ?,
        observaciones = ?
       WHERE numero_expediente = ?`,
      [
        body.identidad || null,
        String(body.nombre_completo || '').trim().toUpperCase(),
        fechaNac,
        body.sexo || null,
        body.edad !== '' && body.edad !== null && body.edad !== undefined ? Number(body.edad) : null,
        body.tipo_edad || 'A',
        body.nombre_madre_tutor ? String(body.nombre_madre_tutor).toUpperCase() : null,
        body.telefono || null,
        body.colonia ? String(body.colonia).toUpperCase() : null,
        body.cod_cie ? String(body.cod_cie).toUpperCase() : null,
        body.patologia ? String(body.patologia).toUpperCase() : null,
        body.diagnostico || null,
        fechaReg,
        periodo.ano,
        periodo.mes,
        body.observaciones || null,
        exp,
      ]
    );

    return NextResponse.json({ success: true, message: 'Paciente actualizado correctamente' });
  } catch (error: any) {
    console.error('[Menores-5 PUT Error]:', error);
    return NextResponse.json({ success: false, message: error?.message || 'Error actualizando paciente' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;
    await ensureEpiBasesSchema();

    const { searchParams } = new URL(request.url);
    const segId = searchParams.get('segId');
    const expediente = (searchParams.get('expediente') || '').trim();

    if (segId) {
      await queryDatabase(`DELETE FROM menores_5_seguimientos WHERE id = ?`, [segId]);
      return NextResponse.json({ success: true, message: 'Seguimiento eliminado' });
    }

    if (!expediente) {
      return NextResponse.json({ success: false, message: 'Número de expediente requerido' }, { status: 400 });
    }

    await withTransaction(async (conn) => {
      await conn.query(`DELETE FROM menores_5_seguimientos WHERE numero_expediente = ?`, [expediente]);
      await conn.query(`DELETE FROM menores_5_pacientes WHERE numero_expediente = ?`, [expediente]);
    });

    return NextResponse.json({ success: true, message: 'Paciente y sus seguimientos eliminados' });
  } catch (error: any) {
    console.error('[Menores-5 DELETE Error]:', error);
    return NextResponse.json({ success: false, message: error?.message || 'Error eliminando registro' }, { status: 500 });
  }
}
