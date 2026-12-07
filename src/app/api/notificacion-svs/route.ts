import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';
import { syncRegistroToNotificacionesSvs } from '@/lib/sync-informes';

export async function GET(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const se = (searchParams.get('se') || '').trim();
    const estado = (searchParams.get('estado') || '').trim().toUpperCase();
    const ano = (searchParams.get('ano') || '').trim();

    const conditions: string[] = ['1=1'];
    const params: any[] = [];

    if (search) {
      conditions.push(
        `(CONCAT(COALESCE(nombres,''), ' ', COALESCE(apellidos,'')) LIKE ? OR no_documento LIKE ? OR enfermedad_svs LIKE ? OR diagnostico_consignado LIKE ? OR colonia LIKE ? OR medico LIKE ?)`
      );
      const like = `%${search}%`;
      params.push(like, like, like, like, like, like);
    }

    if (se && se !== 'Todas') {
      conditions.push('se = ?');
      params.push(Number(se));
    }

    if (ano && ano !== 'Todos') {
      conditions.push('ano = ?');
      params.push(Number(ano));
    }

    if (estado && estado !== 'TODOS') {
      if (estado === 'NOTIFICADOS' || estado === 'NOTIFICADO') {
        conditions.push(`UPPER(COALESCE(estado_notificacion, '')) = 'NOTIFICADO'`);
      } else if (estado === 'PENDIENTES' || estado === 'PENDIENTE') {
        conditions.push(`UPPER(COALESCE(estado_notificacion, 'PENDIENTE')) = 'PENDIENTE'`);
      } else if (estado === 'DESCARTADO' || estado === 'DESCARTADOS') {
        conditions.push(`UPPER(COALESCE(estado_notificacion, '')) = 'DESCARTADO'`);
      }
    }

    const rows = await queryDatabase<any>(
      `SELECT * FROM notificaciones_svs
       WHERE ${conditions.join(' AND ')}
       ORDER BY id DESC
       LIMIT 500`,
      params
    );

    const [statsRow] = await queryDatabase<any>(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN UPPER(COALESCE(estado_notificacion, '')) = 'NOTIFICADO' THEN 1 ELSE 0 END) AS notificados,
        SUM(CASE WHEN UPPER(COALESCE(estado_notificacion, 'PENDIENTE')) = 'PENDIENTE' THEN 1 ELSE 0 END) AS pendientes,
        SUM(CASE WHEN UPPER(COALESCE(estado_notificacion, '')) = 'DESCARTADO' THEN 1 ELSE 0 END) AS descartados
       FROM notificaciones_svs`
    );

    const semanasRows = await queryDatabase<any>(
      `SELECT DISTINCT se FROM notificaciones_svs WHERE se IS NOT NULL ORDER BY se DESC`
    );

    const anosRows = await queryDatabase<any>(
      `SELECT DISTINCT ano FROM notificaciones_svs WHERE ano IS NOT NULL ORDER BY ano DESC`
    );

    return NextResponse.json({
      success: true,
      data: rows.map((r) => ({
        id: r.id,
        registro_id: r.registro_id,
        folio: `SVS-${r.ano || new Date().getFullYear()}-${String(r.id).padStart(4, '0')}`,
        ano: r.ano,
        mes: r.mes || '',
        se: r.se || 0,
        fecha_consulta: r.fecha_consulta || '',
        fecha_inicio_sintomas: r.fecha_inicio_sintomas || '',
        expediente: r.expediente || '',
        no_documento: r.no_documento || '',
        nombres: r.nombres || '',
        apellidos: r.apellidos || '',
        paciente: `${r.nombres || ''} ${r.apellidos || ''}`.trim() || 'SIN NOMBRE',
        fecha_nacimiento: r.fecha_nacimiento || '',
        edad: r.edad ?? 0,
        tipo_edad: r.tipo_edad || 'A',
        sexo: r.sexo || '',
        telefono: r.telefono || '',
        colonia: r.colonia || '',
        direccion: r.direccion || '',
        medico: r.medico || '',
        diagnostico_consignado: r.diagnostico_consignado || '',
        enfermedad_svs: r.enfermedad_svs || '',
        observaciones: r.observaciones || '',
        estado_notificacion: (r.estado_notificacion || 'PENDIENTE').toUpperCase(),
      })),
      stats: {
        total: Number(statsRow?.total || 0),
        notificados: Number(statsRow?.notificados || 0),
        pendientes: Number(statsRow?.pendientes || 0),
        descartados: Number(statsRow?.descartados || 0),
      },
      semanas: semanasRows.map((x) => Number(x.se)).filter(Boolean),
      anos: anosRows.map((x) => Number(x.ano)).filter(Boolean),
    });
  } catch (error: any) {
    console.error('[GET /api/notificacion-svs Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error cargando notificaciones SVS' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();

    // Sincronización retroactiva bajo demanda desde registros_globales
    if (body?.action === 'sync') {
      const registros = await queryDatabase<any>(
        `SELECT * FROM registros_globales ORDER BY id DESC LIMIT 1000`
      );
      let synced = 0;
      for (const r of registros) {
        await syncRegistroToNotificacionesSvs(Number(r.id), r);
        synced++;
      }
      return NextResponse.json({
        success: true,
        message: `Sincronización completada (${synced} registros evaluados).`,
      });
    }

    // Crear nueva ficha manual en notificaciones_svs
    const {
      fecha_consulta,
      fecha_inicio_sintomas,
      se,
      expediente,
      no_documento,
      nombres,
      apellidos,
      fecha_nacimiento,
      edad,
      tipo_edad,
      sexo,
      telefono,
      colonia,
      direccion,
      medico,
      diagnostico_consignado,
      enfermedad_svs,
      observaciones,
      estado_notificacion,
    } = body || {};

    if (!enfermedad_svs && !diagnostico_consignado) {
      return NextResponse.json(
        { success: false, message: 'Debe indicar la enfermedad o diagnóstico vigilado.' },
        { status: 400 }
      );
    }

    const fechaStr = String(fecha_consulta || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const anoNum = Number(fechaStr.slice(0, 4)) || new Date().getFullYear();
    const meses = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
    const mesIdx = Math.max(0, Math.min(11, (Number(fechaStr.slice(5, 7)) || 1) - 1));
    const mesStr = meses[mesIdx];

    const res: any = await queryDatabase(
      `INSERT INTO notificaciones_svs (
        ano, mes, se, fecha_consulta, fecha_inicio_sintomas,
        expediente, tipo_documento, no_documento, nombres, apellidos,
        fecha_nacimiento, edad, tipo_edad, sexo, telefono,
        departamento, municipio, direccion, colonia, medico,
        diagnostico_consignado, enfermedad_svs, observaciones,
        estado_notificacion, user_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'DNI', ?, ?, ?, ?, ?, ?, ?, ?, 'FRANCISCO MORAZAN', 'DISTRITO CENTRAL', ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        anoNum,
        mesStr,
        Number(se) || 1,
        fechaStr,
        String(fecha_inicio_sintomas || fechaStr).slice(0, 10),
        String(expediente || '').trim(),
        String(no_documento || '').trim(),
        String(nombres || '').trim().toUpperCase(),
        String(apellidos || '').trim().toUpperCase(),
        String(fecha_nacimiento || '').trim(),
        Number(edad) || 0,
        String(tipo_edad || 'A').trim().toUpperCase(),
        String(sexo || '').trim().toUpperCase(),
        String(telefono || '').trim(),
        String(direccion || colonia || '').trim().toUpperCase(),
        String(colonia || '').trim().toUpperCase(),
        String(medico || '').trim().toUpperCase(),
        String(diagnostico_consignado || enfermedad_svs || '').trim().toUpperCase(),
        String(enfermedad_svs || diagnostico_consignado || '').trim().toUpperCase(),
        String(observaciones || '').trim(),
        String(estado_notificacion || 'PENDIENTE').trim().toUpperCase(),
        auth.session?.id || null,
      ]
    );

    return NextResponse.json({
      success: true,
      id: res?.insertId,
      message: 'Ficha SVS registrada correctamente.',
    });
  } catch (error: any) {
    console.error('[POST /api/notificacion-svs Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error guardando ficha SVS' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const id = Number(body?.id);
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });
    }

    const allowed = [
      'estado_notificacion',
      'fecha_inicio_sintomas',
      'observaciones',
      'telefono',
      'colonia',
      'direccion',
      'enfermedad_svs',
    ];

    const sets: string[] = [];
    const params: any[] = [];
    for (const key of allowed) {
      if (key in body) {
        sets.push(`${key} = ?`);
        params.push(body[key] ?? '');
      }
    }

    if (sets.length === 0) {
      return NextResponse.json({ success: false, message: 'Sin campos para actualizar' }, { status: 400 });
    }

    sets.push('updated_at = NOW()');
    params.push(id);

    await queryDatabase(`UPDATE notificaciones_svs SET ${sets.join(', ')} WHERE id = ?`, params);
    return NextResponse.json({ success: true, message: 'Ficha SVS actualizada.' });
  } catch (error: any) {
    console.error('[PATCH /api/notificacion-svs Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error actualizando ficha SVS' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID requerido' }, { status: 400 });
    }
    await queryDatabase('DELETE FROM notificaciones_svs WHERE id = ?', [id]);
    return NextResponse.json({ success: true, message: 'Ficha SVS eliminada.' });
  } catch (error: any) {
    console.error('[DELETE /api/notificacion-svs Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error eliminando ficha SVS' },
      { status: 500 }
    );
  }
}
