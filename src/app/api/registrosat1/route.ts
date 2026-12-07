import { NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos, getDbPool, invalidateMetadataCache } from '@/lib/db';
import { buildColumnFilterSql, getDistinctColumnExpr } from '@/lib/at1SqlFilters';
import { requireSession } from '@/lib/auth';

const MESES_ES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

function normalizeSqlDate(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (!s || s === '-') return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length === 3) {
      const d = parts[0].padStart(2, '0');
      const m = parts[1].padStart(2, '0');
      const y = parts[2].trim();
      if (/^\d{4}$/.test(y) && /^\d{2}$/.test(m) && /^\d{2}$/.test(d)) {
        return `${y}-${m}-${d}`;
      }
    }
  }
  return null;
}

const ALLOWED_REGISTROS_FILTER_COLS = new Set([
  'numero', 'cm', 'medico', 'prof', 'fecha', 'se', 'exp', 'identidad',
  'nombre_paciente', 'telefono', 'fecha_nacimiento', 'etnia', 'sexo', 'edad', 'tipo',
  'rango', 'rango_2', 'rango_3', 'rango_4', 'rango_5', 'cond', 'cod_col', 'colonia',
  'cod_1', 'diagnostico_1', 'cond_1', 'sg',
  'cod_2', 'diagnostico_2', 'cond_2',
  'cod_3', 'diagnostico_3', 'cond_3',
  'cod_4', 'diagnostico_4', 'cond_4',
  'cod_5', 'diagnostico_5', 'cond_5',
  'cod_6', 'diagnostico_6', 'cond_6',
  'cod_7', 'diagnostico_7', 'cond_7',
  'any_cod', 'any_diagnostico', 'any_cond',
  'referido_a', 'referido_de', 'pg_emb', 'jornada', 'sm', 'sg2', 'ano', 'mes',
]);

async function getAvailableYearsRegistros(): Promise<string[]> {
  const cached = await getCachedPeriodos();
  return cached.anos.length > 0 ? cached.anos : ['2026', '2025', '2024'];
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  // Acción rápida para obtener TODOS los valores únicos de una columna en el año/mes filtrado
  if (searchParams.get('action') === 'filterValues') {
    const col = searchParams.get('col') || '';
    const multiUnionMap: Record<string, string[]> = {
      any_cod: ['cod_1', 'cod_2', 'cod_3', 'cod_4', 'cod_5', 'cod_6', 'cod_7'],
      any_diagnostico: [
        'diagnostico_1', 'diagnostico_2', 'diagnostico_3', 'diagnostico_4',
        'diagnostico_5', 'diagnostico_6', 'diagnostico_7',
      ],
      any_cond: ['cond_1', 'cond_2', 'cond_3', 'cond_4', 'cond_5', 'cond_6', 'cond_7'],
    };
    const isMultiUnion = !!multiUnionMap[col];
    const expr = isMultiUnion ? 'multi' : getDistinctColumnExpr(col, ALLOWED_REGISTROS_FILTER_COLS);
    if (!expr) {
      return NextResponse.json({ success: false, message: 'Columna no permitida' }, { status: 400 });
    }
    try {
      const fAnos = searchParams.get('anos')?.split(',').filter(Boolean) || [];
      const fMeses = searchParams.get('meses')?.split(',').filter(Boolean) || [];
      const fSearch = searchParams.get('search') || '';
      const fColFiltersRaw = searchParams.get('colFilters');
      const fWhere = ['1=1'];
      const fParams: (string | number | null)[] = [];

      if (fAnos.length > 0 && !fAnos.includes('Todos')) {
        fWhere.push(`ano IN (${fAnos.map(() => '?').join(',')})`);
        fParams.push(...fAnos);
      }
      if (fMeses.length > 0 && !fMeses.includes('Todos')) {
        const upperMeses = fMeses.map((m) => m.trim().toUpperCase());
        fWhere.push(`mes IN (${upperMeses.map(() => '?').join(',')})`);
        fParams.push(...upperMeses);
      }
      if (fSearch.trim()) {
        fWhere.push(`(
          nombre_paciente LIKE ? OR 
          identidad LIKE ? OR 
          exp LIKE ? OR 
          cod_1 LIKE ? OR 
          diagnostico_1 LIKE ? OR 
          medico LIKE ? OR
          colonia LIKE ?
        )`);
        const term = `%${fSearch.trim()}%`;
        fParams.push(term, term, term, term, term, term, term);
      }
      const fColSql = buildColumnFilterSql(fColFiltersRaw, ALLOWED_REGISTROS_FILTER_COLS);
      if (fColSql.clauses.length > 0) {
        fWhere.push(...fColSql.clauses);
        fParams.push(...fColSql.params);
      }

      let rows: Array<{ val: string | null; count: number }>;
      if (isMultiUnion) {
        const baseWhere = fWhere.join(' AND ');
        const unionCols = multiUnionMap[col];
        const unionSelects = unionCols.map(
          (c) =>
            `SELECT id, TRIM(CAST(${c} AS CHAR)) AS val FROM registros_globales WHERE ${baseWhere} AND ${c} IS NOT NULL AND TRIM(CAST(${c} AS CHAR)) != ''`
        );
        const unionParams = unionCols.flatMap(() => fParams);
        const sql = `SELECT val, COUNT(DISTINCT id) AS count FROM (${unionSelects.join(' UNION ALL ')}) AS u GROUP BY val ORDER BY val ASC LIMIT 5000`;
        rows = await queryDatabase<{ val: string | null; count: number }>(sql, unionParams);
      } else {
        const sql = `SELECT ${expr} AS val, COUNT(*) AS count FROM registros_globales WHERE ${fWhere.join(' AND ')} GROUP BY val ORDER BY val ASC LIMIT 5000`;
        rows = await queryDatabase<{ val: string | null; count: number }>(sql, fParams);
      }
      return NextResponse.json({
        success: true,
        values: rows.map((r) => ({ val: r.val == null ? '' : String(r.val), count: Number(r.count) || 0 })),
      });
    } catch (error) {
      console.error('[RegistrosAT1 FilterValues Error]:', error);
      return NextResponse.json({ success: false, message: 'Error al consultar valores de filtro' }, { status: 500 });
    }
  }

  // Acción rápida para consultar períodos (años disponibles y último año/mes con datos)
  if (searchParams.get('action') === 'periodos') {
    try {
      const availableYears = await getAvailableYearsRegistros();
      const currentYear = String(new Date().getFullYear());
      const targetYear = availableYears.find((y) => y <= currentYear) || availableYears[0] || '2026';
      const latestResult = await queryDatabase<{ ano: string; mes: string }>(
        "SELECT ano, mes FROM registros_globales WHERE ano = ? AND fecha IS NOT NULL ORDER BY fecha DESC, id DESC LIMIT 1",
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
      console.error('[RegistrosAT1 Periodos Error]:', error);
      return NextResponse.json({ success: false, message: 'Error al consultar periodos' }, { status: 500 });
    }
  }

  // Consulta de registro individual por ID
  const singleId = searchParams.get('id');
  if (singleId) {
    try {
      const recs = await queryDatabase<Record<string, unknown>>(
        'SELECT * FROM registros_globales WHERE id = ?',
        [singleId]
      );
      if (recs.length === 0) {
        return NextResponse.json({ success: false, message: 'Registro no encontrado' }, { status: 404 });
      }
      const r = recs[0];
      return NextResponse.json({
        success: true,
        record: {
          ...r,
          fecha: r.fecha ? (r.fecha instanceof Date ? r.fecha.toISOString().slice(0, 10) : String(r.fecha).slice(0, 10)) : '',
          fecha_nacimiento: r.fecha_nacimiento ? (r.fecha_nacimiento instanceof Date ? r.fecha_nacimiento.toISOString().slice(0, 10) : String(r.fecha_nacimiento).slice(0, 10)) : '',
        },
      });
    } catch (error) {
      console.error('[RegistrosAT1 Get By ID Error]:', error);
      return NextResponse.json({ success: false, message: 'Error al consultar registro' }, { status: 500 });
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
  const colFiltersRaw = searchParams.get('colFilters');

  try {
    const whereClauses = ['1=1'];
    const params: (string | number | null)[] = [];

    if (anos.length > 0 && !anos.includes('Todos')) {
      whereClauses.push(`ano IN (${anos.map(() => '?').join(',')})`);
      params.push(...anos);
    }

    if (meses.length > 0 && !meses.includes('Todos')) {
      whereClauses.push(`mes IN (${meses.map(() => '?').join(',')})`);
      params.push(...meses.map((m) => m.toUpperCase()));
    }

    const periodWhereSql = whereClauses.join(' AND ');
    const periodParams = [...params];

    if (search.trim()) {
      whereClauses.push(`(
        nombre_paciente LIKE ? OR 
        identidad LIKE ? OR 
        exp LIKE ? OR 
        cod_1 LIKE ? OR 
        diagnostico_1 LIKE ? OR 
        medico LIKE ? OR
        colonia LIKE ?
      )`);
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term, term, term, term);
    }

    const colSql = buildColumnFilterSql(colFiltersRaw, ALLOWED_REGISTROS_FILTER_COLS);
    if (colSql.clauses.length > 0) {
      whereClauses.push(...colSql.clauses);
      params.push(...colSql.params);
    }

    const whereSql = whereClauses.join(' AND ');

    // 1. Conteo total filtrado y total del período (año/mes)
    let total: number | undefined;
    let periodTotal: number | undefined;
    if (!skipCount && !isExport) {
      const hasNarrowingFilters = whereSql !== periodWhereSql;
      if (hasNarrowingFilters) {
        const [countResult, periodResult] = await Promise.all([
          queryDatabase<{ total: number }>(`SELECT COUNT(*) as total FROM registros_globales WHERE ${whereSql}`, params),
          queryDatabase<{ total: number }>(`SELECT COUNT(*) as total FROM registros_globales WHERE ${periodWhereSql}`, periodParams),
        ]);
        total = countResult[0]?.total || 0;
        periodTotal = periodResult[0]?.total || 0;
      } else {
        const countResult = await queryDatabase<{ total: number }>(`SELECT COUNT(*) as total FROM registros_globales WHERE ${whereSql}`, params);
        total = countResult[0]?.total || 0;
        periodTotal = total;
      }
    }

    // 2. Registros paginados (200 en 200) o exportación completa con todos los filtros aplicados
    // ORDEN indexado: fecha DESC, id DESC (evita filesort sobre decenas de miles de filas)
    const limitClause = isExport ? '' : 'LIMIT ? OFFSET ?';
    const dataSql = `
      SELECT 
        id, ano, mes, numero, cm, medico, prof, fecha, se, exp, identidad,
        nombre_paciente, telefono, fecha_nacimiento, etnia, sexo, edad, tipo,
        rango, rango_2, rango_3, rango_4, rango_5, cond, cod_col, colonia,
        cod_1, diagnostico_1, cond_1, sg,
        cod_2, diagnostico_2, cond_2,
        cod_3, diagnostico_3, cond_3,
        cod_4, diagnostico_4, cond_4,
        cod_5, diagnostico_5, cond_5,
        cod_6, diagnostico_6, cond_6,
        cod_7, diagnostico_7, cond_7,
        referido_a, referido_de, pg_emb, jornada, sm, sg2, user_id, created_at
      FROM registros_globales
      WHERE ${whereSql}
      ORDER BY fecha DESC, id DESC
      ${limitClause}
    `;
    const queryParams = isExport ? params : [...params, limit, offset];
    const records = await queryDatabase<Record<string, unknown>>(dataSql, queryParams);
    if (isExport) {
      total = records.length;
      periodTotal = records.length;
    }

    const formattedRecords = records.map((r) => ({
      ...r,
      fecha: r.fecha ? (r.fecha instanceof Date ? r.fecha.toISOString().slice(0, 10).split('-').reverse().join('/') : String(r.fecha)) : '-',
      fecha_nacimiento: r.fecha_nacimiento ? (r.fecha_nacimiento instanceof Date ? r.fecha_nacimiento.toISOString().slice(0, 10).split('-').reverse().join('/') : String(r.fecha_nacimiento)) : '-'
    }));

    // Años disponibles en base de datos para los selectores dinámicos (con caché de 60s)
    const availableYears = skipCount ? undefined : await getAvailableYearsRegistros();

    return NextResponse.json({
      success: true,
      data: formattedRecords,
      registros: formattedRecords,
      ...(typeof total === 'number' ? { total } : {}),
      ...(typeof periodTotal === 'number' ? { periodTotal } : {}),
      ...(availableYears ? { availableYears } : {}),
      pagination: {
        page,
        limit,
        ...(typeof total === 'number' ? { total, totalPages: Math.ceil(total / limit) || 1 } : {}),
      },
    });
  } catch (error) {
    console.error('[RegistrosAT1 API Error]:', error);
    return NextResponse.json(
      { success: false, message: 'Error al consultar registros AT1' },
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

    // 1. Acción: updateFull (Actualización integral preservando campos no enviados)
    if (action === 'update-full' && body.id) {
      const db = getDbPool();
      const [existingRows] = await db.query<any[]>(
        `SELECT * FROM registros_globales WHERE id = ? LIMIT 1`,
        [body.id]
      );
      const existing = existingRows?.[0];
      if (!existing) {
        return NextResponse.json({ success: false, message: 'Registro no encontrado.' }, { status: 404 });
      }

      const pick = (key: string, fallback: any = '') =>
        body[key] !== undefined ? body[key] : existing[key] ?? fallback;

      const dbDate = normalizeSqlDate(pick('fecha', null));
      const dbNacDate = normalizeSqlDate(pick('fecha_nacimiento', null));

      let resolvedAno = String(pick('ano', '') || '').trim();
      let resolvedMes = String(pick('mes', '') || '').trim().toUpperCase();
      if (dbDate && /^\d{4}-\d{2}-\d{2}$/.test(dbDate)) {
        const [yStr, mStr] = dbDate.split('-');
        const mIdx = parseInt(mStr, 10) - 1;
        if (!resolvedAno || body.fecha !== undefined) resolvedAno = yStr;
        if ((!resolvedMes || body.fecha !== undefined) && mIdx >= 0 && mIdx < 12) {
          resolvedMes = MESES_ES[mIdx];
        }
      }

      const merged = {
        numero: pick('numero', '0'),
        cm: pick('cm', ''),
        medico: pick('medico', ''),
        prof: pick('prof', ''),
        fecha: dbDate,
        se: pick('se', ''),
        exp: pick('exp', ''),
        identidad: pick('identidad', ''),
        nombre_paciente: pick('nombre_paciente', ''),
        telefono: pick('telefono', ''),
        fecha_nacimiento: dbNacDate,
        etnia: pick('etnia', 'MESTIZO'),
        sexo: pick('sexo', ''),
        edad: pick('edad', ''),
        tipo: pick('tipo', ''),
        rango: pick('rango', ''),
        rango_2: pick('rango_2', ''),
        rango_3: pick('rango_3', ''),
        rango_4: pick('rango_4', ''),
        rango_5: pick('rango_5', ''),
        cond: pick('cond', ''),
        cod_col: pick('cod_col', ''),
        colonia: pick('colonia', ''),
        cod_1: pick('cod_1', ''),
        diagnostico_1: pick('diagnostico_1', ''),
        cond_1: pick('cond_1', ''),
        sg: pick('sg', ''),
        cod_2: pick('cod_2', ''),
        diagnostico_2: pick('diagnostico_2', ''),
        cond_2: pick('cond_2', ''),
        cod_3: pick('cod_3', ''),
        diagnostico_3: pick('diagnostico_3', ''),
        cond_3: pick('cond_3', ''),
        cod_4: pick('cod_4', ''),
        diagnostico_4: pick('diagnostico_4', ''),
        cond_4: pick('cond_4', ''),
        cod_5: pick('cod_5', ''),
        diagnostico_5: pick('diagnostico_5', ''),
        cond_5: pick('cond_5', ''),
        cod_6: pick('cod_6', ''),
        diagnostico_6: pick('diagnostico_6', ''),
        cond_6: pick('cond_6', ''),
        cod_7: pick('cod_7', ''),
        diagnostico_7: pick('diagnostico_7', ''),
        cond_7: pick('cond_7', ''),
        referido_a: pick('referido_a', ''),
        referido_de: pick('referido_de', ''),
        pg_emb: pick('pg_emb', ''),
        jornada: pick('jornada', ''),
        sm: pick('sm', ''),
        sg2: pick('sg2', ''),
        ano: resolvedAno,
        mes: resolvedMes,
      };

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
      await db.query(sql, [
        merged.numero ?? '',
        merged.cm ?? '',
        merged.medico ?? '',
        merged.prof ?? '',
        merged.fecha,
        merged.se ?? '',
        merged.exp ?? '',
        merged.identidad ?? '',
        merged.nombre_paciente ?? '',
        merged.telefono ?? '',
        merged.fecha_nacimiento,
        merged.etnia ?? '',
        merged.sexo ?? '',
        merged.edad ?? '',
        merged.tipo ?? '',
        merged.rango ?? '',
        merged.rango_2 ?? '',
        merged.rango_3 ?? '',
        merged.rango_4 ?? '',
        merged.rango_5 ?? '',
        merged.cond ?? '',
        merged.cod_col ?? '',
        merged.colonia ?? '',
        merged.cod_1 ?? '',
        merged.diagnostico_1 ?? '',
        merged.cond_1 ?? '',
        merged.sg ?? '',
        merged.cod_2 ?? '',
        merged.diagnostico_2 ?? '',
        merged.cond_2 ?? '',
        merged.cod_3 ?? '',
        merged.diagnostico_3 ?? '',
        merged.cond_3 ?? '',
        merged.cod_4 ?? '',
        merged.diagnostico_4 ?? '',
        merged.cond_4 ?? '',
        merged.cod_5 ?? '',
        merged.diagnostico_5 ?? '',
        merged.cond_5 ?? '',
        merged.cod_6 ?? '',
        merged.diagnostico_6 ?? '',
        merged.cond_6 ?? '',
        merged.cod_7 ?? '',
        merged.diagnostico_7 ?? '',
        merged.cond_7 ?? '',
        merged.referido_a ?? '',
        merged.referido_de ?? '',
        merged.pg_emb ?? '',
        merged.jornada ?? '',
        merged.sm ?? '',
        merged.sg2 ?? '',
        merged.ano,
        merged.mes,
        body.id,
      ]);
      invalidateMetadataCache();

      // Sincronizar en cascada con la tabla `informes`
      try {
        await db.query('DELETE FROM informes WHERE registro_id = ?', [body.id]);
        const diags = [
          { index: 1, cod: merged.cod_1, diag: merged.diagnostico_1, cond: merged.cond_1 },
          { index: 2, cod: merged.cod_2, diag: merged.diagnostico_2, cond: merged.cond_2 },
          { index: 3, cod: merged.cod_3, diag: merged.diagnostico_3, cond: merged.cond_3 },
          { index: 4, cod: merged.cod_4, diag: merged.diagnostico_4, cond: merged.cond_4 },
          { index: 5, cod: merged.cod_5, diag: merged.diagnostico_5, cond: merged.cond_5 },
          { index: 6, cod: merged.cod_6, diag: merged.diagnostico_6, cond: merged.cond_6 },
          { index: 7, cod: merged.cod_7, diag: merged.diagnostico_7, cond: merged.cond_7 },
        ];
        for (const d of diags) {
          if (d.cod || d.diag) {
            await db.query(`
              INSERT INTO informes (
                id, registro_id, diag_index, ano, mes, numero, cm, medico, prof, fecha, se,
                exp, identidad, nombre_paciente, telefono, fecha_nacimiento, etnia, sexo,
                edad, tipo, rango, rango_2, rango_3, rango_4, rango_5, cond, cod_col,
                colonia, cod, diagnostico, cond_diagnostico, sg, referido_a, referido_de,
                pg_emb, jornada, sm, sg2, created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
            `, [
              `${body.id}_${d.index}`, body.id, d.index, merged.ano || '', merged.mes || '', merged.numero || 0, merged.cm || '', merged.medico || '', merged.prof || '', merged.fecha || null, merged.se || 0,
              merged.exp || '', merged.identidad || '', merged.nombre_paciente || '', merged.telefono || '', merged.fecha_nacimiento || null, merged.etnia || '', merged.sexo || '',
              merged.edad || 0, merged.tipo || '', merged.rango || '', merged.rango_2 || '', merged.rango_3 || '', merged.rango_4 || '', merged.rango_5 || '', merged.cond || '', merged.cod_col || '',
              merged.colonia || '', d.cod || '', d.diag || '', d.cond || '', merged.sg || '', merged.referido_a || '', merged.referido_de || '',
              merged.pg_emb || '', merged.jornada || '', merged.sm || '', merged.sg2 || ''
            ]);
          }
        }
      } catch (errInf) {
        console.warn('Advertencia al sincronizar tabla informes:', errInf);
      }

      return NextResponse.json({ success: true, message: 'Registro actualizado correctamente', record: { id: body.id, ...merged } });
    }

    // 2. Acción: update-diagnostico
    if (action === 'update-diagnostico' && body.id && 'cod' in body) {
      const slotNum = Number(body.slot || 1);
      if (!Number.isInteger(slotNum) || slotNum < 1 || slotNum > 7) {
        return NextResponse.json({ success: false, message: 'Slot de diagnóstico inválido' }, { status: 400 });
      }
      const colCod = `cod_${slotNum}`;
      const colDiag = `diagnostico_${slotNum}`;
      const sql = `UPDATE registros_globales SET ${colCod} = ?, ${colDiag} = ? WHERE id = ?`;
      await queryDatabase(sql, [String(body.cod || ''), String(body.diagnostico || ''), body.id]);
      try {
        await queryDatabase(
          `UPDATE informes SET cod = ?, diagnostico = ?, updated_at = NOW() WHERE registro_id = ? AND diag_index = ?`,
          [String(body.cod || ''), String(body.diagnostico || ''), body.id, slotNum]
        );
      } catch {}
      return NextResponse.json({ success: true, message: 'Diagnóstico actualizado' });
    }

    // 3. Acción: update-date (Actualización directa de fecha o fecha de nacimiento)
    if (action === 'update-date' && body.id && body.field) {
      if (body.field === 'fecha' || body.field === 'fecha_nacimiento') {
        const db = getDbPool();
        const dbDate = normalizeSqlDate(body.date);
        if (body.field === 'fecha' && dbDate && /^\d{4}-\d{2}-\d{2}$/.test(dbDate)) {
          const [yStr, mStr] = dbDate.split('-');
          const mIdx = parseInt(mStr, 10) - 1;
          const mesNombre = mIdx >= 0 && mIdx < 12 ? MESES_ES[mIdx] : '';
          await db.query(
            `UPDATE registros_globales SET fecha = ?, ano = ?, mes = ? WHERE id = ?`,
            [dbDate, yStr, mesNombre, body.id]
          );
          try {
            await db.query(`UPDATE informes SET fecha = ?, ano = ?, mes = ? WHERE registro_id = ?`, [dbDate, yStr, mesNombre, body.id]);
          } catch {}
        } else {
          await db.query(`UPDATE registros_globales SET ${body.field} = ? WHERE id = ?`, [dbDate, body.id]);
        }
        invalidateMetadataCache();
        return NextResponse.json({ success: true, message: 'Fecha actualizada correctamente', dbDate });
      }
    }

    // 3. Acción: delete-multiple
    if (action === 'delete-multiple' && Array.isArray(body.ids) && body.ids.length > 0) {
      const ids = body.ids.map((v: unknown) => Number(v)).filter((n: number) => Number.isInteger(n) && n > 0);
      if (ids.length === 0) {
        return NextResponse.json({ success: false, message: 'IDs inválidos' }, { status: 400 });
      }
      try {
        await queryDatabase(`DELETE FROM informes WHERE registro_id IN (${ids.map(() => '?').join(',')})`, ids);
      } catch {}
      const sql = `DELETE FROM registros_globales WHERE id IN (${ids.map(() => '?').join(',')})`;
      await queryDatabase(sql, ids);
      return NextResponse.json({ success: true, message: `Se eliminaron ${ids.length} registros.` });
    }

    return NextResponse.json({ success: false, message: 'Acción no reconocida' }, { status: 400 });
  } catch (error) {
    console.error('[RegistrosAT1 Action Error]:', error);
    return NextResponse.json({ success: false, message: 'Error al procesar la acción' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ success: false, message: 'ID no proporcionado' }, { status: 400 });
  }

  try {
    try {
      await queryDatabase('DELETE FROM informes WHERE registro_id = ?', [id]);
    } catch {}
    await queryDatabase('DELETE FROM registros_globales WHERE id = ?', [id]);
    return NextResponse.json({ success: true, message: 'Registro eliminado correctamente' });
  } catch (error) {
    console.error('[RegistrosAT1 Delete Error]:', error);
    return NextResponse.json({ success: false, message: 'Error al eliminar el registro' }, { status: 500 });
  }
}
