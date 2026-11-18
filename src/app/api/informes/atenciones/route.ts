import { NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';

const MESES_MAP: Record<string, number> = {
  ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4,
  MAYO: 5, JUNIO: 6, JULIO: 7, AGOSTO: 8,
  SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12
};

const DIAS_LETRAS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

function getEpiWeek(date: Date): number {
  const d = new Date(date.getTime());
  d.setHours(12, 0, 0, 0);
  const dayOfWeek = d.getDay(); // 0 domingo .. 6 sábado
  const target = new Date(d.valueOf());
  // Miércoles de la semana
  target.setDate(target.getDate() + (3 - dayOfWeek));
  const year = target.getFullYear();
  const jan4 = new Date(year, 0, 4, 12, 0, 0);
  const wedOfJan4 = new Date(jan4.valueOf());
  wedOfJan4.setDate(wedOfJan4.getDate() + (3 - jan4.getDay()));
  const diffDays = Math.round((target.getTime() - wedOfJan4.getTime()) / 86400000);
  return Math.round(diffDays / 7) + 1;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    // 1. Obtener lista de años disponibles dinámicos desde caché (~2ms)
    const cachedPeriodos = await getCachedPeriodos();
    const anos = cachedPeriodos.anos.map(Number).filter(Boolean);
    const defaultAno = anos[0] ? String(anos[0]) : '2026';

    const ano = searchParams.get('ano') || defaultAno;
    const yearNum = Number(ano) || Number(defaultAno);
    if (!anos.includes(yearNum)) anos.unshift(yearNum);

    // Obtener último mes con datos para ese año si no viene especificado
    let mes = searchParams.get('mes')?.toUpperCase() || '';
    if (!mes) {
      const mList = cachedPeriodos.mesesPorAno[String(yearNum)] || [];
      mes = mList[mList.length - 1] || 'ENERO';
    }

    const personal = searchParams.get('personal') || 'MEDICOS';
    const profFilter = searchParams.get('prof') || 'TODAS';
    const search = searchParams.get('search') || 'TODOS';
    const jornada = searchParams.get('jornada') || 'TODAS';

    const meses = [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
    ];

    // 2. Construir días del mes y semanas epidemiológicas
    const mesNum = MESES_MAP[mes] || 8;
    const daysInMonth = new Date(yearNum, mesNum, 0).getDate();

    const diasMes: {
      dia: number;
      letra: string;
      fechaStr: string; // DD/MM/YYYY
      fechaIso: string; // YYYY-MM-DD
      se: number;
      esFinDeSemana: boolean;
    }[] = [];

    const semanasMap: Record<number, number[]> = {};

    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(yearNum, mesNum - 1, d, 12, 0, 0);
      const dayOfWeek = dateObj.getDay();
      const se = getEpiWeek(dateObj);
      const fechaStr = `${String(d).padStart(2, '0')}/${String(mesNum).padStart(2, '0')}/${yearNum}`;
      const fechaIso = `${yearNum}-${String(mesNum).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

      diasMes.push({
        dia: d,
        letra: DIAS_LETRAS[dayOfWeek],
        fechaStr,
        fechaIso,
        se,
        esFinDeSemana: dayOfWeek === 0 || dayOfWeek === 6,
      });

      if (!semanasMap[se]) semanasMap[se] = [];
      semanasMap[se].push(d);
    }

    const semanas = Object.keys(semanasMap).map(Number).sort((a, b) => a - b);

    // 3. Filtros SQL
    const whereConditions: string[] = ['ano = ?', 'mes = ?'];
    const params: any[] = [yearNum, mes];

    const medicoProfs = ['MEDICO GENERAL', 'PEDIATRA', 'GINECOLOGIA', 'PSIQUIATRA', 'MÉDICO GENERAL', 'MEDICO ASISTENCIAL'];
    const otrosProfs = ['CONSEJERIA', 'PSICOLOGIA', 'ENFERMERAS AUXILIARES', 'LICENCIADAS EN ENFERMERIA'];

    if (profFilter && profFilter !== 'TODAS') {
      whereConditions.push('prof = ?');
      params.push(profFilter);
    } else {
      if (personal === 'MEDICOS') {
        whereConditions.push(`(${medicoProfs.map(() => 'prof LIKE ?').join(' OR ')})`);
        params.push(...medicoProfs.map(p => `%${p}%`));
      } else {
        whereConditions.push(`(${otrosProfs.map(() => 'prof LIKE ?').join(' OR ')})`);
        params.push(...otrosProfs.map(p => `%${p}%`));
      }
    }

    if (jornada && jornada !== 'TODAS') {
      whereConditions.push('jornada = ?');
      params.push(jornada);
    }

    if (search && search !== 'TODOS') {
      whereConditions.push('medico = ?');
      params.push(search);
    }

    whereConditions.push("medico IS NOT NULL AND medico != ''");

    // 4. Consultar atenciones agrupadas por médico y fecha
    // 4. Consultar atenciones agrupadas por médico y día
    // Primero intentamos en `informes`, y si no hay datos, en `registros_globales`
    let rawData = await queryDatabase<{
      medico: string;
      prof: string;
      dia: number;
      total: number;
    }>(
      `
      SELECT medico, COALESCE(NULLIF(prof, ''), 'MEDICO') as prof, DAY(fecha) as dia, COUNT(DISTINCT registro_id) as total
      FROM informes
      WHERE ${whereConditions.join(' AND ')} AND cond IN ('N', 'S')
      GROUP BY medico, prof, DAY(fecha)
      ORDER BY medico ASC
      `,
      params
    );

    if (rawData.length === 0) {
      // Fallback a registros_globales
      rawData = await queryDatabase<{
        medico: string;
        prof: string;
        dia: number;
        total: number;
      }>(
        `
        SELECT medico, COALESCE(NULLIF(prof, ''), 'MEDICO') as prof, DAY(fecha) as dia, COUNT(DISTINCT id) as total
        FROM registros_globales
        WHERE ${whereConditions.join(' AND ')}
        GROUP BY medico, prof, DAY(fecha)
        ORDER BY medico ASC
        `,
        params
      );
    }

    // 5. Organizar por médico en matriz
    const medicosDataMap = new Map<string, {
      medico: string;
      prof: string;
      dias: Record<number, number>;
      semanasTotales: Record<number, number>;
      totalMes: number;
    }>();

    for (const r of rawData) {
      const mName = r.medico.trim();
      if (!medicosDataMap.has(mName)) {
        medicosDataMap.set(mName, {
          medico: mName,
          prof: r.prof,
          dias: {},
          semanasTotales: {},
          totalMes: 0,
        });
      }

      const mObj = medicosDataMap.get(mName)!;
      const dayNum = Number(r.dia) || 0;

      if (dayNum >= 1 && dayNum <= daysInMonth) {
        const count = Number(r.total) || 0;
        mObj.dias[dayNum] = (mObj.dias[dayNum] || 0) + count;
        mObj.totalMes += count;
      }
    }

    // Calcular subtotales semanales para cada médico
    for (const mObj of medicosDataMap.values()) {
      for (const se of semanas) {
        const daysInSe = semanasMap[se] || [];
        const sumSe = daysInSe.reduce((acc, d) => acc + (mObj.dias[d] || 0), 0);
        mObj.semanasTotales[se] = sumSe;
      }
    }

    // Calcular totales de pie de página por día y por semana
    const totalesDia: Record<number, number> = {};
    const totalesSemana: Record<number, number> = {};
    let granTotalMes = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      totalesDia[d] = 0;
    }
    for (const se of semanas) {
      totalesSemana[se] = 0;
    }

    for (const mObj of medicosDataMap.values()) {
      for (let d = 1; d <= daysInMonth; d++) {
        totalesDia[d] += (mObj.dias[d] || 0);
      }
      for (const se of semanas) {
        totalesSemana[se] += (mObj.semanasTotales[se] || 0);
      }
      granTotalMes += mObj.totalMes;
    }

    const filasMedicos = Array.from(medicosDataMap.values()).sort((a, b) => a.medico.localeCompare(b.medico));

    // Listas para los dropdowns de filtro
    const medicosDropdown = await queryDatabase<{ medico: string }>(
      `SELECT medico FROM registros_globales WHERE ano = ? AND mes = ? AND medico IS NOT NULL AND medico != '' GROUP BY medico ORDER BY medico ASC`,
      [yearNum, mes]
    );

    const profesionesDropdown = cachedPeriodos.profesiones;

    return NextResponse.json({
      success: true,
      ano: yearNum,
      mes,
      anos,
      meses,
      diasMes,
      semanas,
      semanasMap,
      filasMedicos,
      totalesDia,
      totalesSemana,
      granTotalMes,
      dropdowns: {
        medicos: medicosDropdown.map(r => r.medico),
        profesiones: profesionesDropdown,
        jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'NOCTURNA', 'JORNADA EXTENDIDA'],
      }
    });

  } catch (error: any) {
    console.error('[Atenciones API Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al procesar reporte de atenciones' },
      { status: 500 }
    );
  }
}
