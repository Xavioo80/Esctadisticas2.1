import { NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';
import { buildColumnFilterSql, getDistinctColumnExpr } from '@/lib/at1SqlFilters';
import { requireSession } from '@/lib/auth';

const ALLOWED_INFORMES_FILTER_COLS = new Set([
  'numero', 'cm', 'medico', 'prof', 'fecha', 'se', 'exp',
  'identidad', 'nombre_paciente', 'telefono', 'fecha_nacimiento', 'etnia', 'sexo',
  'edad', 'tipo', 'rango', 'cond', 'colonia', 'num_diag', 'cod', 'diagnostico',
  'cond_diagnostico', 'sg', 'referido_a', 'referido_de', 'pg_emb', 'jornada',
  'ano', 'mes', 'id',
]);

async function getAvailableYearsInformes(): Promise<string[]> {
  const cached = await getCachedPeriodos();
  return cached.anos.length > 0 ? cached.anos : ['2026', '2025', '2024'];
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  // Acción rápida para obtener TODOS los valores únicos de una columna en el año/mes filtrado
  if (searchParams.get('action') === 'filterValues') {
    const rawCol = searchParams.get('col') || '';
    const mappedCol = rawCol === 'cod_cie' ? 'cod' : rawCol === 'condicion' ? 'cond_diagnostico' : rawCol;
    const expr = getDistinctColumnExpr(mappedCol, ALLOWED_INFORMES_FILTER_COLS);
    if (!expr) {
      return NextResponse.json({ success: false, message: 'Columna no permitida' }, { status: 400 });
    }
    try {
      const fAnos = searchParams.get('anos')?.split(',').filter(Boolean) || [];
      const fMeses = searchParams.get('meses')?.split(',').filter(Boolean) || [];
      const fSearch = searchParams.get('search') || '';
      let fColFiltersRaw = searchParams.get('colFilters');
      if (fColFiltersRaw) {
        try {
          const parsed = JSON.parse(fColFiltersRaw) as Record<string, unknown>;
          if (parsed && typeof parsed === 'object') {
            if ('cod_cie' in parsed) {
              parsed.cod = parsed.cod_cie;
              delete parsed.cod_cie;
            }
            if ('condicion' in parsed) {
              parsed.cond_diagnostico = parsed.condicion;
              delete parsed.condicion;
            }
            fColFiltersRaw = JSON.stringify(parsed);
          }
        } catch {
          // ignorar
        }
      }
      const fWhere = ['1=1'];
      const fParams: (string | number | null)[] = [];

      if (fAnos.length > 0 && !fAnos.includes('Todos')) {
        fWhere.push(`ano IN (${fAnos.map(() => '?').join(',')})`);
        fParams.push(...fAnos);
      }
      if (fMeses.length > 0 && !fMeses.includes('Todos')) {
        fWhere.push(`mes IN (${fMeses.map(() => '?').join(',')})`);
        fParams.push(...fMeses.map((m) => m.toUpperCase()));
      }
      if (fSearch.trim()) {
        fWhere.push(`(
          nombre_paciente LIKE ? OR 
          identidad LIKE ? OR 
          exp LIKE ? OR 
          cod LIKE ? OR 
          diagnostico LIKE ? OR 
          medico LIKE ? OR
          colonia LIKE ?
        )`);
        const term = `%${fSearch.trim()}%`;
        fParams.push(term, term, term, term, term, term, term);
      }
      const fColSql = buildColumnFilterSql(fColFiltersRaw, ALLOWED_INFORMES_FILTER_COLS);
      if (fColSql.clauses.length > 0) {
        fWhere.push(...fColSql.clauses);
        fParams.push(...fColSql.params);
      }

      const sql = `SELECT ${expr} AS val, COUNT(*) AS count FROM informes WHERE ${fWhere.join(' AND ')} GROUP BY val ORDER BY val ASC LIMIT 5000`;
      const rows = await queryDatabase<{ val: string | null; count: number }>(sql, fParams);
      return NextResponse.json({
        success: true,
        values: rows.map((r) => ({ val: r.val == null ? '' : String(r.val), count: Number(r.count) || 0 })),
      });
    } catch (error) {
      console.error('[InformesAT1 FilterValues Error]:', error);
      return NextResponse.json({ success: false, message: 'Error al consultar valores de filtro' }, { status: 500 });
    }
  }

  // Acción rápida para consultar períodos (años disponibles y último año/mes con datos reales)
  if (searchParams.get('action') === 'periodos') {
    try {
      const availableYears = await getAvailableYearsInformes();
      const currentYear = String(new Date().getFullYear());
      const targetYear = availableYears.find((y) => y <= currentYear) || availableYears[0] || '2026';
      const latestResult = await queryDatabase<{ ano: string; mes: string }>(
        "SELECT ano, mes FROM informes WHERE ano = ? AND fecha IS NOT NULL ORDER BY fecha DESC, id DESC LIMIT 1",
        [targetYear]
      );
      const latestYear = latestResult[0]?.ano ? String(latestResult[0].ano) : targetYear;
      const latestMonth = latestResult[0]?.mes ? String(latestResult[0].mes).toUpperCase() : 'AGOSTO';

      return NextResponse.json({
        success: true,
        availableYears,
        latestYear,
        latestMonth,
      });
    } catch (error) {
      console.error('[InformesAT1 Periodos Error]:', error);
      return NextResponse.json({ success: false, message: 'Error al consultar periodos' }, { status: 500 });
    }
  }

  const anos = searchParams.get('anos')?.split(',').filter(Boolean) || [];
  const meses = searchParams.get('meses')?.split(',').filter(Boolean) || [];
  const search = searchParams.get('search') || '';
  const isExport = searchParams.get('export') === '1';
  const skipCount = searchParams.get('skipCount') === '1';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const limit = Math.min(500, Math.max(1, Number(searchParams.get('limit')) || 200));
  const offset = (page - 1) * limit;

  // Mapear alias de columnas del frontend (cod_cie -> cod, condicion -> cond_diagnostico)
  let colFiltersRaw = searchParams.get('colFilters');
  if (colFiltersRaw) {
    try {
      const parsed = JSON.parse(colFiltersRaw) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        if ('cod_cie' in parsed) {
          parsed.cod = parsed.cod_cie;
          delete parsed.cod_cie;
        }
        if ('condicion' in parsed) {
          parsed.cond_diagnostico = parsed.condicion;
          delete parsed.condicion;
        }
        colFiltersRaw = JSON.stringify(parsed);
      }
    } catch {
      // ignorar
    }
  }

  try {
    const whereClauses = ['1=1'];
    const params: (string | number | null)[] = [];

    if (anos.length > 0 && !anos.includes('Todos')) {
      whereClauses.push(`ano IN (${anos.map(() => '?').join(',')})`);
      params.push(...anos);
    }

    if (meses.length > 0 && !meses.includes('Todos')) {
      whereClauses.push(`mes IN (${meses.map(() => '?').join(',')})`);
      params.push(...meses.map(m => m.toUpperCase()));
    }

    const periodWhereSql = whereClauses.join(' AND ');
    const periodParams = [...params];

    if (search.trim()) {
      whereClauses.push(`(
        nombre_paciente LIKE ? OR 
        identidad LIKE ? OR 
        exp LIKE ? OR 
        cod LIKE ? OR 
        diagnostico LIKE ? OR 
        medico LIKE ? OR
        colonia LIKE ?
      )`);
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term, term, term, term);
    }

    const colSql = buildColumnFilterSql(colFiltersRaw, ALLOWED_INFORMES_FILTER_COLS);
    if (colSql.clauses.length > 0) {
      whereClauses.push(...colSql.clauses);
      params.push(...colSql.params);
    }

    const whereSql = whereClauses.join(' AND ');

    // 1. Conteo total filtrado y total del período (año/mes) sin filtros de búsqueda/columna
    let total: number | undefined;
    let periodTotal: number | undefined;
    if (!skipCount && !isExport) {
      const hasNarrowingFilters = whereSql !== periodWhereSql;
      if (hasNarrowingFilters) {
        const [countResult, periodResult] = await Promise.all([
          queryDatabase<{ total: number }>(`SELECT COUNT(*) as total FROM informes WHERE ${whereSql}`, params),
          queryDatabase<{ total: number }>(`SELECT COUNT(*) as total FROM informes WHERE ${periodWhereSql}`, periodParams),
        ]);
        total = countResult[0]?.total || 0;
        periodTotal = periodResult[0]?.total || 0;
      } else {
        const countResult = await queryDatabase<{ total: number }>(`SELECT COUNT(*) as total FROM informes WHERE ${whereSql}`, params);
        total = countResult[0]?.total || 0;
        periodTotal = total;
      }
    }

    // 2. Filas paginadas (200 en 200) o exportación completa con todos los filtros aplicados
    // ORDEN indexado: fecha DESC, id DESC (evita filesort sobre decenas de miles de filas)
    const limitClause = isExport ? '' : 'LIMIT ? OFFSET ?';
    const dataSql = `
      SELECT 
        id, registro_id, diag_index, numero, cm, medico, prof, fecha, se, exp,
        identidad, nombre_paciente, telefono, fecha_nacimiento, etnia, sexo,
        edad, tipo, rango, rango_2, rango_3, rango_4, rango_5, cond, cod_col, colonia,
        cod as cod_cie, diagnostico, cond_diagnostico as condicion, sg, sg2,
        referido_a, referido_de, pg_emb, jornada, sm, ano, mes
      FROM informes 
      WHERE ${whereSql}
      ORDER BY fecha DESC, id DESC
      ${limitClause}
    `;

    const queryParams = isExport ? params : [...params, limit, offset];
    const filas = await queryDatabase<Record<string, unknown>>(dataSql, queryParams);
    if (isExport) {
      total = filas.length;
      periodTotal = filas.length;
    }

    // Años disponibles en BD (con caché en memoria de 60s para evitar full scan en cada paginación)
    const availableYears = skipCount ? undefined : await getAvailableYearsInformes();

    return NextResponse.json({
      success: true,
      ...(typeof total === 'number' ? { total } : {}),
      ...(typeof periodTotal === 'number' ? { periodTotal } : {}),
      page,
      limit,
      ...(availableYears ? { availableYears } : {}),
      filas: filas.map((r) => ({
        ...r,
        num_diag: `D${r.diag_index || 1}`,
        fecha: r.fecha ? (r.fecha instanceof Date ? r.fecha.toISOString().slice(0, 10).split('-').reverse().join('/') : String(r.fecha)) : '-',
        fecha_nacimiento: r.fecha_nacimiento ? (r.fecha_nacimiento instanceof Date ? r.fecha_nacimiento.toISOString().slice(0, 10).split('-').reverse().join('/') : String(r.fecha_nacimiento)) : '-'
      })),
    });
  } catch (error: unknown) {
    console.error('[Informes AT1 API Error]:', error);
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : 'Error al obtener Informes AT1' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const { action } = body;

    // Si viene desde informesat1 y trae registro_id o id
    const targetId = body.registro_id || body.id;
    if (action === 'update-full' && targetId) {
      let dbDate = body.fecha;
      if (dbDate && dbDate.includes('/')) {
        const parts = dbDate.split('/');
        if (parts.length === 3) dbDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }

      let dbNacDate = body.fecha_nacimiento;
      if (dbNacDate && dbNacDate.includes('/')) {
        const parts = dbNacDate.split('/');
        if (parts.length === 3) dbNacDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }

      const sql = `
        UPDATE registros_globales
        SET numero = ?, cm = ?, medico = ?, prof = ?, fecha = ?, se = ?, exp = ?,
            identidad = ?, nombre_paciente = ?, telefono = ?, fecha_nacimiento = ?,
            etnia = ?, sexo = ?, edad = ?, tipo = ?, rango = ?, rango_2 = ?,
            rango_3 = ?, rango_4 = ?, rango_5 = ?, cond = ?, cod_col = ?, colonia = ?,
            cod_1 = ?, diagnostico_1 = ?, cond_1 = ?, sg = ?,
            cod_2 = ?, diagnostico_2 = ?, cond_2 = ?,
            cod_3 = ?, diagnostico_3 = ?, cond_3 = ?,
            cod_4 = ?, diagnostico_4 = ?, cond_4 = ?,
            cod_5 = ?, diagnostico_5 = ?, cond_5 = ?,
            cod_6 = ?, diagnostico_6 = ?, cond_6 = ?,
            cod_7 = ?, diagnostico_7 = ?, cond_7 = ?,
            referido_a = ?, referido_de = ?, pg_emb = ?, jornada = ?, sm = ?, sg2 = ?,
            ano = ?, mes = ?
        WHERE id = ?
      `;
      await queryDatabase(sql, [
        body.numero || 0,
        body.cm || '',
        body.medico || '',
        body.prof || '',
        dbDate || null,
        body.se || 0,
        body.exp || '',
        body.identidad || '',
        body.nombre_paciente || '',
        body.telefono || '',
        dbNacDate || null,
        body.etnia || '',
        body.sexo || '',
        body.edad || 0,
        body.tipo || '',
        body.rango || '',
        body.rango_2 || '',
        body.rango_3 || '',
        body.rango_4 || '',
        body.rango_5 || '',
        body.cond || '',
        body.cod_col || '',
        body.colonia || '',
        body.cod_1 || '',
        body.diagnostico_1 || '',
        body.cond_1 || '',
        body.sg || '',
        body.cod_2 || '',
        body.diagnostico_2 || '',
        body.cond_2 || '',
        body.cod_3 || '',
        body.diagnostico_3 || '',
        body.cond_3 || '',
        body.cod_4 || '',
        body.diagnostico_4 || '',
        body.cond_4 || '',
        body.cod_5 || '',
        body.diagnostico_5 || '',
        body.cond_5 || '',
        body.cod_6 || '',
        body.diagnostico_6 || '',
        body.cond_6 || '',
        body.cod_7 || '',
        body.diagnostico_7 || '',
        body.cond_7 || '',
        body.referido_a || '',
        body.referido_de || '',
        body.pg_emb || '',
        body.jornada || '',
        body.sm || '',
        body.sg2 || '',
        body.ano || '',
        body.mes || '',
        targetId,
      ]);

      // Sincronizar tabla informes
      try {
        await queryDatabase('DELETE FROM informes WHERE registro_id = ?', [targetId]);
        const diags = [
          { index: 1, cod: body.cod_1, diag: body.diagnostico_1, cond: body.cond_1 },
          { index: 2, cod: body.cod_2, diag: body.diagnostico_2, cond: body.cond_2 },
          { index: 3, cod: body.cod_3, diag: body.diagnostico_3, cond: body.cond_3 },
          { index: 4, cod: body.cod_4, diag: body.diagnostico_4, cond: body.cond_4 },
          { index: 5, cod: body.cod_5, diag: body.diagnostico_5, cond: body.cond_5 },
          { index: 6, cod: body.cod_6, diag: body.diagnostico_6, cond: body.cond_6 },
          { index: 7, cod: body.cod_7, diag: body.diagnostico_7, cond: body.cond_7 },
        ];
        for (const d of diags) {
          if (d.cod || d.diag) {
            await queryDatabase(`
              INSERT INTO informes (
                id, registro_id, diag_index, ano, mes, numero, cm, medico, prof, fecha, se,
                exp, identidad, nombre_paciente, telefono, fecha_nacimiento, etnia, sexo,
                edad, tipo, rango, rango_2, rango_3, rango_4, rango_5, cond, cod_col,
                colonia, cod, diagnostico, cond_diagnostico, sg, referido_a, referido_de,
                pg_emb, jornada, sm, sg2, created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
            `, [
              `${targetId}_${d.index}`, targetId, d.index, body.ano || '', body.mes || '', body.numero || 0, body.cm || '', body.medico || '', body.prof || '', dbDate || null, body.se || 0,
              body.exp || '', body.identidad || '', body.nombre_paciente || '', body.telefono || '', dbNacDate || null, body.etnia || '', body.sexo || '',
              body.edad || 0, body.tipo || '', body.rango || '', body.rango_2 || '', body.rango_3 || '', body.rango_4 || '', body.rango_5 || '', body.cond || '', body.cod_col || '',
              body.colonia || '', d.cod || '', d.diag || '', d.cond || '', body.sg || '', body.referido_a || '', body.referido_de || '',
              body.pg_emb || '', body.jornada || '', body.sm || '', body.sg2 || ''
            ]);
          }
        }
      } catch (eInf) {
        console.warn('Error al sincronizar informes:', eInf);
      }

      return NextResponse.json({ success: true, message: 'Registro actualizado correctamente' });
    }

    if (action === 'update-diagnostico' && body.id) {
      const diagIndex = Number(body.diag_index) || 1;
      if (!Number.isInteger(diagIndex) || diagIndex < 1 || diagIndex > 7) {
        return NextResponse.json({ success: false, message: 'Índice de diagnóstico inválido' }, { status: 400 });
      }
      const codCie = String(body.cod_cie ?? '').trim();
      const diagnostico = String(body.diagnostico ?? '').trim();
      const condicion = String(body.condicion ?? '').trim();

      if (!codCie && !diagnostico) {
        return NextResponse.json(
          { success: false, message: 'Debe ingresar el código CIE-10 o el diagnóstico' },
          { status: 400 }
        );
      }

      await queryDatabase(
        'UPDATE informes SET cod = ?, diagnostico = ?, cond_diagnostico = ?, updated_at = NOW() WHERE id = ?',
        [codCie, diagnostico, condicion, body.id]
      );

      if (body.registro_id) {
        await queryDatabase(
          `UPDATE registros_globales SET cod_${diagIndex} = ?, diagnostico_${diagIndex} = ?, cond_${diagIndex} = ? WHERE id = ?`,
          [codCie, diagnostico, condicion, body.registro_id]
        );
      }

      return NextResponse.json({ success: true, message: 'Diagnóstico actualizado correctamente' });
    }

    if (action === 'delete-diagnostico' && body.id) {
      const diagIndex = Number(body.diag_index) || 1;
      if (!Number.isInteger(diagIndex) || diagIndex < 1 || diagIndex > 7) {
        return NextResponse.json({ success: false, message: 'Índice de diagnóstico inválido' }, { status: 400 });
      }

      await queryDatabase('DELETE FROM informes WHERE id = ?', [body.id]);

      if (body.registro_id) {
        await queryDatabase(
          `UPDATE registros_globales SET cod_${diagIndex} = '', diagnostico_${diagIndex} = '', cond_${diagIndex} = '' WHERE id = ?`,
          [body.registro_id]
        );
      }

      return NextResponse.json({ success: true, message: 'Diagnóstico eliminado correctamente' });
    }

    if (action === 'update-date' && body.id && body.field && body.date) {
      if (body.field !== 'fecha' && body.field !== 'fecha_nacimiento') {
        return NextResponse.json({ success: false, message: 'Campo de fecha no permitido' }, { status: 400 });
      }
      let dbDate = body.date;
      if (dbDate.includes('/')) {
        const parts = dbDate.split('/');
        if (parts.length === 3) dbDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
      await queryDatabase(`UPDATE informes SET ${body.field} = ? WHERE id = ?`, [dbDate, body.id]);
      if (body.registro_id) {
        await queryDatabase(`UPDATE registros_globales SET ${body.field} = ? WHERE id = ?`, [dbDate, body.registro_id]);
      }
      return NextResponse.json({ success: true, message: 'Fecha actualizada' });
    }

    return NextResponse.json({ success: false, message: 'Acción no válida' }, { status: 400 });
  } catch (error: unknown) {
    console.error('[Informes AT1 Action Error]:', error);
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : 'Error procesando solicitud' },
      { status: 500 }
    );
  }
}
