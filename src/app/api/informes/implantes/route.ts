import { NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';

const MESES_MAP: Record<string, number> = {
  ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4,
  MAYO: 5, JUNIO: 6, JULIO: 7, AGOSTO: 8,
  SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12
};

const DIAS_LETRAS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    // Obtener años disponibles dinámicos desde caché (~2ms)
    const cachedPeriodos = await getCachedPeriodos();
    const anosDisponibles = cachedPeriodos.anos.map(Number).filter(Boolean);
    const defaultAno = anosDisponibles[0] ? String(anosDisponibles[0]) : '2026';

    const ano = searchParams.get('ano') || defaultAno;
    const yearNum = Number(ano) || Number(defaultAno);

    // Obtener último mes con datos para ese año si no viene especificado
    let mes = searchParams.get('mes')?.toUpperCase() || '';
    if (!mes) {
      const mList = cachedPeriodos.mesesPorAno[String(yearNum)] || [];
      mes = mList[mList.length - 1] || 'ENERO';
    }

    const jornada = searchParams.get('jornada') || 'TODAS';
    const profFilter = searchParams.get('prof') || 'TODAS';
    const search = searchParams.get('search') || 'TODOS';
    const tiposFilter = searchParams
      .getAll('tipos')
      .flatMap((t) => t.split(','))
      .map((t) => t.trim().toLowerCase())
      .filter((t) => ['insercion', 'revision', 'retiro'].includes(t));
    const mesNum = MESES_MAP[mes] || 8;
    const daysInMonth = new Date(yearNum, mesNum, 0).getDate();

    // 1. Días del mes y semanas
    const diasMes: {
      dia: number;
      letra: string;
      fechaStr: string;
      semana: number;
      esFinDeSemana: boolean;
    }[] = [];

    const semanasMap: Record<number, number[]> = {};

    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(yearNum, mesNum - 1, d, 12, 0, 0);
      const dayOfWeek = dateObj.getDay();
      const firstJan = new Date(yearNum, 0, 1);
      const pastDays = (dateObj.getTime() - firstJan.getTime()) / 86400000;
      const weekOfYear = Math.ceil((pastDays + firstJan.getDay() + 1) / 7);

      const fechaStr = `${String(d).padStart(2, '0')}/${String(mesNum).padStart(2, '0')}/${yearNum}`;
      diasMes.push({
        dia: d,
        letra: DIAS_LETRAS[dayOfWeek],
        fechaStr,
        semana: weekOfYear,
        esFinDeSemana: dayOfWeek === 0 || dayOfWeek === 6,
      });

      if (!semanasMap[weekOfYear]) semanasMap[weekOfYear] = [];
      semanasMap[weekOfYear].push(d);
    }

    const semanas = Object.keys(semanasMap).map(Number).sort((a, b) => a - b);

    // 2. Diagnósticos de implantes
    const implanteKeywords = ['IMPLANTE', 'IMPLANON', 'JADELLE', 'ETONOGESTREL', 'LEVONORGESTREL', 'NXT'];

    const whereConditions = [
      'ano = ?',
      'mes = ?',
      `(${implanteKeywords.map(() => 'UPPER(diagnostico) LIKE ?').join(' OR ')})`
    ];
    const params: any[] = [yearNum, mes, ...implanteKeywords.map(k => `%${k}%`)];

    if (jornada && jornada !== 'TODAS') {
      whereConditions.push('jornada = ?');
      params.push(jornada);
    }

    if (profFilter && profFilter !== 'TODAS') {
      whereConditions.push('prof = ?');
      params.push(profFilter);
    }

    if (search && search !== 'TODOS') {
      whereConditions.push('medico = ?');
      params.push(search);
    }

    whereConditions.push("medico IS NOT NULL AND medico != ''");

    // Primero consultar en `informes`, si no hay datos, buscar en `registros_globales`
    let rawData = await queryDatabase<{
      medico: string;
      prof: string;
      dia: number;
      diagnostico: string;
      total: number;
    }>(
      `
      SELECT 
        medico, 
        COALESCE(NULLIF(prof, ''), 'MEDICO') as prof, 
        DAY(fecha) as dia, 
        diagnostico, 
        COUNT(DISTINCT registro_id) as total
      FROM informes
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY medico, prof, DAY(fecha), diagnostico
      ORDER BY medico ASC
      `,
      params
    );

    if (rawData.length === 0) {
      // Fallback a registros_globales buscando en los campos diagnostico_1..7
      rawData = await queryDatabase<{
        medico: string;
        prof: string;
        dia: number;
        diagnostico: string;
        total: number;
      }>(
        `
        SELECT 
          medico, 
          COALESCE(NULLIF(prof, ''), 'MEDICO') as prof, 
          DAY(fecha) as dia, 
          COALESCE(NULLIF(diagnostico_1, ''), 'IMPLANTE') as diagnostico, 
          COUNT(id) as total
        FROM registros_globales
        WHERE ano = ? AND mes = ? AND (
          UPPER(diagnostico_1) LIKE '%IMPLANTE%' OR UPPER(diagnostico_1) LIKE '%IMPLANON%' OR UPPER(diagnostico_1) LIKE '%JADELLE%' OR
          UPPER(diagnostico_2) LIKE '%IMPLANTE%' OR UPPER(diagnostico_2) LIKE '%IMPLANON%' OR UPPER(diagnostico_2) LIKE '%JADELLE%' OR
          UPPER(diagnostico_3) LIKE '%IMPLANTE%' OR UPPER(diagnostico_3) LIKE '%IMPLANON%' OR UPPER(diagnostico_3) LIKE '%JADELLE%'
        )
        GROUP BY medico, prof, DAY(fecha), diagnostico
        ORDER BY medico ASC
        `,
        [yearNum, mes]
      );
    }

    const classifyTipo = (diag: string): 'insercion' | 'revision' | 'retiro' => {
      const d = (diag || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      if (d.includes('RETIRO') || d.includes('EXTRACCION') || d.includes('REMOCION')) {
        return 'retiro';
      }
      if (d.includes('REVISION') || d.includes('CONTROL')) {
        return 'revision';
      }
      return 'insercion';
    };

    // 3. Estructurar por médico
    const medicosMap = new Map<string, {
      medico: string;
      prof: string;
      dias: Record<number, { total: number; jadelle: number; nxt: number }>;
      totalJadelle: number;
      totalNxt: number;
      totalMes: number;
    }>();

    const resumenTipos = { insercion: 0, revision: 0, retiro: 0 };

    for (const r of rawData) {
      const tipoProc = classifyTipo(r.diagnostico);
      resumenTipos[tipoProc] += Number(r.total) || 0;

      if (tiposFilter.length > 0 && !tiposFilter.includes(tipoProc)) {
        continue;
      }

      const mName = r.medico.trim();
      if (!medicosMap.has(mName)) {
        medicosMap.set(mName, {
          medico: mName,
          prof: r.prof,
          dias: {},
          totalJadelle: 0,
          totalNxt: 0,
          totalMes: 0,
        });
      }

      const mObj = medicosMap.get(mName)!;
      const dayNum = Number(r.dia) || 0;

      if (dayNum >= 1 && dayNum <= daysInMonth) {
        if (!mObj.dias[dayNum]) {
          mObj.dias[dayNum] = { total: 0, jadelle: 0, nxt: 0 };
        }

        const count = Number(r.total) || 0;
        const diagUpper = (r.diagnostico || '').toUpperCase();
        const isJadelle = diagUpper.includes('JADELLE') || diagUpper.includes('5 AÑOS') || diagUpper.includes('LEVONORGESTREL');

        mObj.dias[dayNum].total += count;
        mObj.totalMes += count;

        if (isJadelle) {
          mObj.dias[dayNum].jadelle += count;
          mObj.totalJadelle += count;
        } else {
          mObj.dias[dayNum].nxt += count;
          mObj.totalNxt += count;
        }
      }
    }

    // Totales diarios
    const totalesDia: Record<number, number> = {};
    let granTotal = 0;
    let granTotalJadelle = 0;
    let granTotalNxt = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      totalesDia[d] = 0;
    }

    for (const m of medicosMap.values()) {
      for (let d = 1; d <= daysInMonth; d++) {
        totalesDia[d] += (m.dias[d]?.total || 0);
      }
      granTotal += m.totalMes;
      granTotalJadelle += m.totalJadelle;
      granTotalNxt += m.totalNxt;
    }

    return NextResponse.json({
      success: true,
      ano: yearNum,
      mes,
      diasMes,
      semanas,
      semanasMap,
      filas: Array.from(medicosMap.values()),
      totalesDia,
      granTotal,
      granTotalJadelle,
      granTotalNxt,
      resumenTipos,
      dropdowns: {
        anos: anosDisponibles,
        meses: [
          'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
          'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
        ],
        jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'NOCTURNA', 'JORNADA EXTENDIDA'],
        medicos: Array.from(medicosMap.keys()),
      }
    });

    } catch (error: any) {
      console.error('[Implantes API Error]:', error);
      return NextResponse.json(
        { success: false, message: error?.message || 'Error al procesar reporte de implantes' },
        { status: 500 }
      );
    }
  }

