import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';
import { requireSession } from '@/lib/auth';

const MESES_ORDEN = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

const RANGOS_ORDEN = [
  '1. MENOR DE 1 MES',
  '2. DE 1 MES A 1 AÑO',
  '3. DE 1 A 4 AÑOS',
  '4. DE 5 A 9 AÑOS',
  '5. DE 10 A 14 AÑOS',
  '6. DE 15 A 19 AÑOS',
  '7. DE 20 A 49 AÑOS',
  '8. DE 50 A 59 AÑOS',
  '9. MAYORES DE 60 AÑOS',
];

export async function GET(request: NextRequest) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const periodos = await getCachedPeriodos();

    const ano = (searchParams.get('ano') || periodos.latestYear || '').trim();
    const mes = (searchParams.get('mes') || 'Todos').trim().toUpperCase();
    const sexo = (searchParams.get('sexo') || 'Todos').trim().toUpperCase();
    const jornada = (searchParams.get('jornada') || 'Todos').trim();
    const patologia = (searchParams.get('patologia') || '').trim();
    const colonia = (searchParams.get('colonia') || '').trim();

    const where: string[] = [];
    const params: any[] = [];

    if (ano && ano.toUpperCase() !== 'TODOS') {
      where.push('ANO = ?');
      params.push(ano);
    }
    if (mes && mes !== 'TODOS') {
      where.push('UPPER(MES) = ?');
      params.push(mes);
    }
    if (sexo && sexo !== 'TODOS') {
      where.push('UPPER(LEFT(TRIM(COALESCE(sexo, "")), 1)) = ?');
      params.push(sexo.slice(0, 1));
    }
    if (jornada && jornada.toUpperCase() !== 'TODOS') {
      where.push('UPPER(COALESCE(jornada, "")) = ?');
      params.push(jornada.toUpperCase());
    }
    if (patologia) {
      const like = `%${patologia}%`;
      where.push(`(
        cod_1 LIKE ? OR diagnostico_1 LIKE ? OR
        cod_2 LIKE ? OR diagnostico_2 LIKE ? OR
        cod_3 LIKE ? OR diagnostico_3 LIKE ? OR
        cod_4 LIKE ? OR diagnostico_4 LIKE ? OR
        cod_5 LIKE ? OR diagnostico_5 LIKE ? OR
        cod_6 LIKE ? OR diagnostico_6 LIKE ? OR
        cod_7 LIKE ? OR diagnostico_7 LIKE ?
      )`);
      for (let i = 0; i < 14; i++) params.push(like);
    }
    if (colonia) {
      where.push('UPPER(TRIM(COALESCE(colonia, ""))) = ?');
      params.push(colonia.toUpperCase());
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

    // 1. Resumen KPI
    const [summaryRow] = await queryDatabase<any>(
      `SELECT
        COUNT(*) AS totalAtenciones,
        SUM(CASE WHEN UPPER(LEFT(TRIM(COALESCE(sexo, '')), 1)) = 'M' THEN 1 ELSE 0 END) AS mujeres,
        SUM(CASE WHEN UPPER(LEFT(TRIM(COALESCE(sexo, '')), 1)) = 'H' THEN 1 ELSE 0 END) AS hombres,
        COUNT(DISTINCT NULLIF(TRIM(COALESCE(colonia, '')), '')) AS coloniasUnicas,
        COUNT(DISTINCT NULLIF(TRIM(COALESCE(diagnostico_1, '')), '')) AS patologiasUnicas
       FROM registros_globales ${whereSql}`,
      params
    );

    const totalAtenciones = Number(summaryRow?.totalAtenciones || 0);
    const mujeres = Number(summaryRow?.mujeres || 0);
    const hombres = Number(summaryRow?.hombres || 0);

    // 2. Primeras 10 causas de morbilidad (usando diagnostico_1 + cod_1, principal causa de consulta)
    const top10Rows = await queryDatabase<any>(
      `SELECT
        TRIM(COALESCE(NULLIF(diagnostico_1, ''), NULLIF(cod_1, ''), 'SIN DIAGNÓSTICO')) AS diagnostico,
        TRIM(COALESCE(cod_1, '')) AS codigo,
        COUNT(*) AS total,
        SUM(CASE WHEN UPPER(LEFT(TRIM(COALESCE(sexo, '')), 1)) = 'M' THEN 1 ELSE 0 END) AS mujeres,
        SUM(CASE WHEN UPPER(LEFT(TRIM(COALESCE(sexo, '')), 1)) = 'H' THEN 1 ELSE 0 END) AS hombres
       FROM registros_globales
       ${whereSql ? `${whereSql} AND` : 'WHERE'}
       (TRIM(COALESCE(diagnostico_1, '')) <> '' OR TRIM(COALESCE(cod_1, '')) <> '')
       GROUP BY diagnostico, codigo
       ORDER BY total DESC
       LIMIT 10`,
      params
    );

    const top10Morbilidad = top10Rows.map((r: any) => ({
      diagnostico: String(r.diagnostico || ''),
      codigo: String(r.codigo || ''),
      total: Number(r.total || 0),
      mujeres: Number(r.mujeres || 0),
      hombres: Number(r.hombres || 0),
      porcentaje: totalAtenciones > 0 ? Number(((Number(r.total || 0) / totalAtenciones) * 100).toFixed(1)) : 0,
    }));

    // 3. Por Rango de Edad y Sexo
    const rangoRows = await queryDatabase<any>(
      `SELECT
        COALESCE(NULLIF(TRIM(rango), ''), 'SIN RANGO') AS rango,
        COUNT(*) AS total,
        SUM(CASE WHEN UPPER(LEFT(TRIM(COALESCE(sexo, '')), 1)) = 'M' THEN 1 ELSE 0 END) AS mujeres,
        SUM(CASE WHEN UPPER(LEFT(TRIM(COALESCE(sexo, '')), 1)) = 'H' THEN 1 ELSE 0 END) AS hombres
       FROM registros_globales ${whereSql}
       GROUP BY rango`,
      params
    );

    const porRangoYSexo = rangoRows
      .map((r: any) => ({
        rango: String(r.rango || 'SIN RANGO'),
        total: Number(r.total || 0),
        mujeres: Number(r.mujeres || 0),
        hombres: Number(r.hombres || 0),
        porcentaje: totalAtenciones > 0 ? Number(((Number(r.total || 0) / totalAtenciones) * 100).toFixed(1)) : 0,
      }))
      .sort((a: any, b: any) => {
        const ia = RANGOS_ORDEN.indexOf(a.rango);
        const ib = RANGOS_ORDEN.indexOf(b.rango);
        if (ia === -1 && ib === -1) return b.total - a.total;
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });

    // 4. Por Colonias (Top 15)
    const coloniaRows = await queryDatabase<any>(
      `SELECT
        COALESCE(NULLIF(TRIM(colonia), ''), 'NO ESPECIFICADA') AS colonia,
        COUNT(*) AS total,
        SUM(CASE WHEN UPPER(LEFT(TRIM(COALESCE(sexo, '')), 1)) = 'M' THEN 1 ELSE 0 END) AS mujeres,
        SUM(CASE WHEN UPPER(LEFT(TRIM(COALESCE(sexo, '')), 1)) = 'H' THEN 1 ELSE 0 END) AS hombres
       FROM registros_globales ${whereSql}
       GROUP BY colonia
       ORDER BY total DESC
       LIMIT 15`,
      params
    );

    const porColonia = coloniaRows.map((r: any) => ({
      colonia: String(r.colonia || 'NO ESPECIFICADA'),
      total: Number(r.total || 0),
      mujeres: Number(r.mujeres || 0),
      hombres: Number(r.hombres || 0),
      porcentaje: totalAtenciones > 0 ? Number(((Number(r.total || 0) / totalAtenciones) * 100).toFixed(1)) : 0,
    }));

    // 5. Tendencia Mensual (del año seleccionado)
    const trendWhere = where.filter((w) => w !== 'UPPER(MES) = ?');
    const trendParams: any[] = [];
    if (ano && ano.toUpperCase() !== 'TODOS') trendParams.push(ano);
    if (sexo && sexo !== 'TODOS') trendParams.push(sexo.slice(0, 1));
    if (jornada && jornada.toUpperCase() !== 'TODOS') trendParams.push(jornada.toUpperCase());
    if (patologia) {
      const like = `%${patologia}%`;
      for (let i = 0; i < 14; i++) trendParams.push(like);
    }
    const trendWhereSql = trendWhere.length > 0 ? `WHERE ${trendWhere.join(' AND ')}` : '';
    const trendRows = await queryDatabase<any>(
      `SELECT
        UPPER(TRIM(COALESCE(MES, ''))) AS mes,
        COUNT(*) AS total,
        SUM(CASE WHEN UPPER(LEFT(TRIM(COALESCE(sexo, '')), 1)) = 'M' THEN 1 ELSE 0 END) AS mujeres,
        SUM(CASE WHEN UPPER(LEFT(TRIM(COALESCE(sexo, '')), 1)) = 'H' THEN 1 ELSE 0 END) AS hombres
       FROM registros_globales ${trendWhereSql}
       GROUP BY mes`,
      trendParams
    );

    const trendMap = new Map<string, { total: number; mujeres: number; hombres: number }>();
    for (const r of trendRows) {
      trendMap.set(String(r.mes || ''), {
        total: Number(r.total || 0),
        mujeres: Number(r.mujeres || 0),
        hombres: Number(r.hombres || 0),
      });
    }
    const tendenciaMensual = MESES_ORDEN.map((m) => ({
      mes: m,
      short: m.slice(0, 3),
      ...(trendMap.get(m) || { total: 0, mujeres: 0, hombres: 0 }),
    }));

    // 6. Catálogo rápido de patologías presentes para el filtro selector
    const patRows = await queryDatabase<any>(
      `SELECT
        TRIM(COALESCE(NULLIF(diagnostico_1, ''), cod_1)) AS nombre,
        TRIM(COALESCE(cod_1, '')) AS codigo,
        COUNT(*) AS total
       FROM registros_globales
       WHERE TRIM(COALESCE(diagnostico_1, '')) <> ''
       ${ano && ano.toUpperCase() !== 'TODOS' ? 'AND ANO = ?' : ''}
       GROUP BY nombre, codigo
       ORDER BY total DESC
       LIMIT 80`,
      ano && ano.toUpperCase() !== 'TODOS' ? [ano] : []
    );

    return NextResponse.json({
      success: true,
      filters: { ano, mes, sexo, jornada, patologia },
      periodos: {
        anos: periodos.availableYears,
        meses: MESES_ORDEN,
        jornadas: periodos.jornadas,
      },
      summary: {
        totalAtenciones,
        mujeres,
        hombres,
        otrosSexo: Math.max(0, totalAtenciones - mujeres - hombres),
        coloniasUnicas: Number(summaryRow?.coloniasUnicas || 0),
        patologiasUnicas: Number(summaryRow?.patologiasUnicas || 0),
      },
      top10Morbilidad,
      porRangoYSexo,
      porColonia,
      tendenciaMensual,
      patologiasDisponibles: patRows.map((p: any) => ({
        nombre: String(p.nombre || ''),
        codigo: String(p.codigo || ''),
        total: Number(p.total || 0),
      })),
    });
  } catch (error: any) {
    console.error('[API Sala Situacional]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error cargando Sala Situacional' },
      { status: 500 }
    );
  }
}
