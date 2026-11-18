import { NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let fecha = searchParams.get('fecha');
    let medico = searchParams.get('medico');
    const ids = searchParams.get('ids');

    if (!fecha) {
      return NextResponse.json(
        { success: false, message: 'El parámetro fecha es requerido' },
        { status: 400 }
      );
    }

    // Normalizar fecha si viene en formato DD-MM-YYYY o DD/MM/YYYY o con timestamp
    if (fecha.includes(' ')) {
      fecha = fecha.split(' ')[0];
    }
    if (fecha.includes('/')) {
      const parts = fecha.split('/');
      if (parts.length === 3) {
        fecha = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    } else if (fecha.includes('-')) {
      const parts = fecha.split('-');
      if (parts.length === 3 && parts[0].length === 2) {
        // Formato DD-MM-YYYY -> convertir a YYYY-MM-DD
        fecha = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }

    const whereClauses: string[] = ['fecha = ?'];
    const queryParams: any[] = [fecha];

    if (medico && medico.trim() !== '' && medico !== 'Todos los médicos') {
      whereClauses.push('medico = ?');
      queryParams.push(medico.trim());
    }

    if (ids) {
      const idList = ids.split(',').map((id) => Number(id.trim())).filter((n) => !isNaN(n));
      if (idList.length > 0) {
        whereClauses.push(`id IN (${idList.map(() => '?').join(',')})`);
        queryParams.push(...idList);
      }
    }

    const sql = `
      SELECT *
      FROM registros_globales
      WHERE ${whereClauses.join(' AND ')}
      ORDER BY CAST(numero AS UNSIGNED) ASC, id ASC
    `;

    const rawRegistros = await queryDatabase<any>(sql, queryParams);

    // Formatear registros para el spreadsheet
    const registros = rawRegistros.map((item: any, idx: number) => {
      let fDisplay = '';
      if (item.fecha) {
        let fStr = String(item.fecha);
        if (fStr.includes('T')) fStr = fStr.split('T')[0];
        if (fStr.includes('-')) {
          const p = fStr.split('-');
          if (p.length === 3) fDisplay = `${p[2].padStart(2, '0')}/${p[1].padStart(2, '0')}/${p[0]}`;
        } else {
          fDisplay = fStr;
        }
      }

      let fNacDisplay = '';
      if (item.fecha_nacimiento) {
        let fnStr = String(item.fecha_nacimiento);
        if (fnStr.includes('T')) fnStr = fnStr.split('T')[0];
        if (fnStr.includes('-')) {
          const p = fnStr.split('-');
          if (p.length === 3) fNacDisplay = `${p[2].padStart(2, '0')}/${p[1].padStart(2, '0')}/${p[0]}`;
        } else {
          fNacDisplay = fnStr;
        }
      }

      // Convertir nulos en strings vacíos
      const rowClean: Record<string, any> = {};
      for (const k of Object.keys(item)) {
        rowClean[k] = item[k] === null || item[k] === undefined ? '' : String(item[k]);
      }

      return {
        ...rowClean,
        id: item.id,
        numero: item.numero || idx + 1,
        fecha: fDisplay,
        fecha_iso: item.fecha ? String(item.fecha).split('T')[0] : fecha,
        fecha_nacimiento: fNacDisplay,
      };
    });

    const medicosUnicos = Array.from(new Set(rawRegistros.map((r: any) => r.medico).filter(Boolean)));
    const medicoNombre = medico || (registros.length > 0 ? (registros[0] as any).medico : 'Médico no especificado');

    // Estadísticas
    const estadisticas = {
      total_registros: registros.length,
      total_medicos: medicosUnicos.length,
      por_jornada: registros.reduce((acc: Record<string, number>, r: any) => {
        const j = r.jornada || 'SIN JORNADA';
        acc[j] = (acc[j] || 0) + 1;
        return acc;
      }, {}),
    };

    return NextResponse.json({
      success: true,
      fecha,
      medico: medico || '',
      medicoNombre,
      estadisticas,
      registros,
    });
  } catch (error: any) {
    console.error('[Ingresos Detalles API Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al obtener detalles de ingresos' },
      { status: 500 }
    );
  }
}
