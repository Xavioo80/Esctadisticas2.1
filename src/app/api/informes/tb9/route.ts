import { NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';

const MESES_MAP: Record<string, number> = {
  ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4,
  MAYO: 5, JUNIO: 6, JULIO: 7, AGOSTO: 8,
  SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12
};

const DIAS_LETRAS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

const SINTOMATICOS_DIAGS = new Set([
  'DETECCION DE CASOS PRESUNTIVOS DE TUBERCULOSIS',
  'CASO PRESUNTIVO DE TUBERCULOSIS',
  'SINTOMATICO RESPIRATORIO',
]);

function cleanText(text: string | null | undefined): string {
  if (!text) return '';
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
}

function resolveColumnaProfesion(prof: string = '', medico: string = ''): number | null {
  const p = cleanText(prof);
  const m = cleanText(medico);

  if (m.includes('GINECOL') || m.includes('PEDIATR') || m.includes('PSIQUIAT') || m.includes('ESPECIALISTA')) {
    return 4;
  }
  if (p === 'MEDICO ESPECIALISTA' || p.includes('ESPECIALISTA')) return 4;
  if (p === 'MEDICO GENERAL') return 3;

  const mapping: Record<string, number> = {
    'ENFERMERAS AUXILIARES': 1,
    'ENFERMERA AUXILIAR': 1,
    'LICENCIADA EN ENFERMERIA': 2,
    'LICENCIADAS EN ENFERMERIA': 2,
    'ENFERMERA PROFESIONAL': 2,
    'NUTRICION': 2,
    'NUTRICIONISTA': 2,
    'LICENCIADA EN NUTRICION': 2,
    'LICENCIADAS EN NUTRICION': 2,
    'PSICOLOGIA': 2,
    'PSICOLOGO': 2,
    'CONSEJERIA': 2,
    'SALUD MENTAL': 2,
    'PSIQUIATRA': 4,
    'PSIQUIATRIA': 4,
  };

  if (mapping[p]) return mapping[p];
  if (p.includes('AUXILIAR')) return 1;
  if (p.includes('ENFERMER') || p.includes('NUTRICI') || p.includes('PSICOLOG')) return 2;
  if (p.includes('ESPECIALISTA') || p.includes('PSIQUIATR') || p.includes('GINECOL') || p.includes('PEDIATR')) return 4;

  const omitir = ['TRABAJO SOCIAL', 'ODONTOLOGIA'];
  if (omitir.includes(p)) return null;

  return 4;
}

function getCondRecord(r: any): string {
  let c = (r.cond || '').trim().toUpperCase();
  if (!c) c = (r.cond_1 || '').trim().toUpperCase();
  return c;
}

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
    const profs = searchParams.getAll('profesiones');
    const rangosFilter = searchParams.getAll('rangos').map((r) => r.trim().toUpperCase()).filter(Boolean);

    const mesNum = MESES_MAP[mes] || 8;
    const daysInMonth = new Date(yearNum, mesNum, 0).getDate();

    // 1. Días del mes y agrupación semanal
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
      // Semana del año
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

    // 2. Consulta a registros_globales por rango_5 y fecha
    const whereConditions = ['ano = ?', 'mes = ?'];
    const params: any[] = [yearNum, mes];

    if (jornada && jornada !== 'TODAS') {
      whereConditions.push('jornada = ?');
      params.push(jornada);
    }

    if (profs && profs.length > 0) {
      whereConditions.push(`prof IN (${profs.map(() => '?').join(',')})`);
      params.push(...profs);
    }

    const rawData = await queryDatabase<{
      rango_5: string;
      dia: number;
      total: number;
    }>(
      `
      SELECT 
        COALESCE(NULLIF(rango_5, ''), 'SIN RANGO') as rango_5,
        DAY(fecha) as dia,
        COUNT(id) as total
      FROM registros_globales
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY COALESCE(NULLIF(rango_5, ''), 'SIN RANGO'), DAY(fecha)
      ORDER BY rango_5 ASC
      `,
      params
    );

    // 3. Estructurar matriz por rangos oficiales
    const rangosOficiales = ['MENORES DE 5 AÑOS', 'DE 5 A 14 AÑOS', 'MAYORES DE 15 AÑOS'];
    const matrizMap = new Map<string, {
      rango: string;
      dias: Record<number, number>;
      total: number;
    }>();

    // Inicializar rangos
    for (const r of rangosOficiales) {
      matrizMap.set(r, { rango: r, dias: {}, total: 0 });
    }

    for (const row of rawData) {
      let rName = row.rango_5.trim().toUpperCase();
      if (!matrizMap.has(rName)) {
        matrizMap.set(rName, { rango: rName, dias: {}, total: 0 });
      }

      const item = matrizMap.get(rName)!;
      const dayNum = Number(row.dia) || 0;

      if (dayNum >= 1 && dayNum <= daysInMonth) {
        const count = Number(row.total) || 0;
        item.dias[dayNum] = (item.dias[dayNum] || 0) + count;
        item.total += count;
      }
    }

    const allFilas = Array.from(matrizMap.values());
    const availableRangos = allFilas.map((f) => f.rango);
    const filteredFilas =
      rangosFilter.length > 0
        ? allFilas.filter((f) => rangosFilter.includes(f.rango.toUpperCase()))
        : allFilas;

    // Totales diarios (sobre los rangos filtrados)
    const totalesDia: Record<number, number> = {};
    let granTotal = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      totalesDia[d] = 0;
    }

    for (const item of filteredFilas) {
      for (let d = 1; d <= daysInMonth; d++) {
        totalesDia[d] += (item.dias[d] || 0);
      }
      granTotal += item.total;
    }

    // 4. Consulta para Indicadores TB (AT2R) y Comparativa AT2R-N por rango etario
    const registrosAt2r = await queryDatabase<any>(
      `
      SELECT id, prof, medico, edad, tipo, cond,
             DAY(fecha) as dia,
             diagnostico_1, cond_1,
             diagnostico_2, cond_2,
             diagnostico_3, cond_3,
             diagnostico_4, cond_4,
             diagnostico_5, cond_5,
             diagnostico_6, cond_6,
             diagnostico_7, cond_7
      FROM registros_globales
      WHERE ${whereConditions.join(' AND ')}
      `,
      params
    );

    const sintomaticosDias: Record<number, number> = {};
    let sintomaticosTotal = 0;

    const tuberculosisDias: Record<number, number> = {};
    let tuberculosisTotal = 0;
    let tuberculosisNuevos = 0;
    let tuberculosisSubs = 0;

    const at2rnMap: Record<string, { total: number; nuevos: number; subs: number }> = {
      'MENORES DE 5 AÑOS': { total: 0, nuevos: 0, subs: 0 },
      'DE 5 A 14 AÑOS': { total: 0, nuevos: 0, subs: 0 },
      'MAYORES DE 15 AÑOS': { total: 0, nuevos: 0, subs: 0 },
      'SIN RANGO': { total: 0, nuevos: 0, subs: 0 },
    };

    for (const r of registrosAt2r) {
      const dayNum = Number(r.dia) || 0;
      const colProf = resolveColumnaProfesion(r.prof, r.medico || '');
      const condRec = getCondRecord(r);
      const tipo = String(r.tipo || '').trim().toUpperCase();
      const edad = Number(r.edad) || 0;

      // AT2R-N: Solo profesiones incluidas y condición N o S
      if (colProf && (condRec === 'N' || condRec === 'S')) {
        let rangoAt2rn = 'SIN RANGO';
        if (tipo === 'D' || tipo === 'M' || (tipo === 'A' && edad >= 1 && edad <= 4)) {
          rangoAt2rn = 'MENORES DE 5 AÑOS';
        } else if (tipo === 'A' && edad >= 5 && edad <= 14) {
          rangoAt2rn = 'DE 5 A 14 AÑOS';
        } else if (tipo === 'A' && edad >= 15) {
          rangoAt2rn = 'MAYORES DE 15 AÑOS';
        }

        if (rangoAt2rn !== 'SIN RANGO') {
          at2rnMap[rangoAt2rn].total += 1;
          if (condRec === 'N') at2rnMap[rangoAt2rn].nuevos += 1;
          else at2rnMap[rangoAt2rn].subs += 1;
        }
      }

      // Sintomáticos Respiratorios / Casos Presuntivos (AT2R: cond N, profesiones incluidas)
      // Casos de Tuberculosis (N y S)
      let countedSintomatico = false;
      let countedTb = false;
      let tbCondForRecord = '';

      for (let i = 1; i <= 7; i++) {
        const dClean = cleanText(r[`diagnostico_${i}`]);
        if (!dClean) continue;
        const cDiag = String(r[`cond_${i}`] || '').toUpperCase().trim();

        if (colProf && !countedSintomatico && SINTOMATICOS_DIAGS.has(dClean) && cDiag === 'N') {
          countedSintomatico = true;
          if (dayNum >= 1 && dayNum <= daysInMonth) {
            sintomaticosDias[dayNum] = (sintomaticosDias[dayNum] || 0) + 1;
          }
          sintomaticosTotal += 1;
        }

        if (
          !countedTb &&
          (dClean === 'TUBERCULOSIS' ||
            dClean === 'TUBERCULOSIS RESPIRATORIA' ||
            (dClean.startsWith('TUBERCULOSIS') && !dClean.includes('PRESUNTIV')))
        ) {
          countedTb = true;
          tbCondForRecord = cDiag || condRec;
          if (dayNum >= 1 && dayNum <= daysInMonth) {
            tuberculosisDias[dayNum] = (tuberculosisDias[dayNum] || 0) + 1;
          }
          tuberculosisTotal += 1;
          if (tbCondForRecord === 'N') tuberculosisNuevos += 1;
          else if (tbCondForRecord === 'S') tuberculosisSubs += 1;
        }
      }
    }

    const indicadoresTB = [
      {
        id: 'sintomaticos',
        label: 'SINTOMÁTICOS RESPIRATORIOS / CASOS PRESUNTIVOS (AT2R)',
        dias: sintomaticosDias,
        total: sintomaticosTotal,
      },
      {
        id: 'tuberculosis',
        label: 'CASOS DE TUBERCULOSIS',
        dias: tuberculosisDias,
        total: tuberculosisTotal,
        nuevos: tuberculosisNuevos,
        subsiguientes: tuberculosisSubs,
      },
    ];

    // Comparativa TB9 vs AT2R-N por rango
    const rangosComparativa = [...rangosOficiales];
    if (allFilas.some((f) => f.rango === 'SIN RANGO' && f.total > 0)) {
      rangosComparativa.push('SIN RANGO');
    }

    const comparativaAt2rn = rangosComparativa.map((rangoName) => {
      const tb9Val = matrizMap.get(rangoName)?.total || 0;
      const at2rnData = at2rnMap[rangoName] || { total: 0, nuevos: 0, subs: 0 };
      const diff = tb9Val - at2rnData.total;
      return {
        rango: rangoName,
        tb9: tb9Val,
        at2rn: at2rnData.total,
        at2rnNuevos: at2rnData.nuevos,
        at2rnSubs: at2rnData.subs,
        diferencia: diff,
        cuadra: diff === 0,
      };
    });

    const compTotalTb9 = comparativaAt2rn.reduce((acc, item) => acc + item.tb9, 0);
    const compTotalAt2rn = comparativaAt2rn.reduce((acc, item) => acc + item.at2rn, 0);
    const compTotalAt2rnNuevos = comparativaAt2rn.reduce((acc, item) => acc + item.at2rnNuevos, 0);
    const compTotalAt2rnSubs = comparativaAt2rn.reduce((acc, item) => acc + item.at2rnSubs, 0);
    const compDiff = compTotalTb9 - compTotalAt2rn;

    // Dropdowns
    const profesiones = cachedPeriodos.profesiones;

    return NextResponse.json({
      success: true,
      ano: yearNum,
      mes,
      diasMes,
      semanas,
      semanasMap,
      filas: filteredFilas,
      totalesDia,
      granTotal,
      indicadoresTB,
      comparativaAt2rn,
      comparativaTotales: {
        tb9: compTotalTb9,
        at2rn: compTotalAt2rn,
        at2rnNuevos: compTotalAt2rnNuevos,
        at2rnSubs: compTotalAt2rnSubs,
        diferencia: compDiff,
        cuadra: compDiff === 0,
      },
      dropdowns: {
        anos: anosDisponibles,
        rangos: availableRangos,
        meses: [
          'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
          'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
        ],
        jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'NOCTURNA', 'JORNADA EXTENDIDA'],
        profesiones,
      }
    });

  } catch (error: any) {
    console.error('[TB9 API Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al procesar reporte TB9' },
      { status: 500 }
    );
  }
}
