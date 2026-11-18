import { NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';

const MESES_MAP: Record<string, number> = {
  ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4,
  MAYO: 5, JUNIO: 6, JULIO: 7, AGOSTO: 8,
  SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12,
};

const DIAS_LETRAS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

function cleanText(text: string | null | undefined): string {
  if (!text) return '';
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
}

interface MetodoDef {
  id: string;
  metodo: string;
  categoria: string;
}

const METODOS_CATALOGO: MetodoDef[] = [
  { id: 'aco_combinado', metodo: 'ACO Combinado (Anticonceptivo Oral)', categoria: 'Hormonales Orales' },
  { id: 'aco_progestina', metodo: 'ACO Progestina Sola', categoria: 'Hormonales Orales' },
  { id: 'inyectable_trimestral', metodo: 'Inyectable Trimestral (Depo Provera)', categoria: 'Inyectables' },
  { id: 'inyectable_mensual', metodo: 'Inyectable Mensual', categoria: 'Inyectables' },
  { id: 'autoinyectable', metodo: 'Autoinyectable Trimestral', categoria: 'Inyectables' },
  { id: 'condones', metodo: 'Condones / Preservativos', categoria: 'Métodos de Barrera' },
  { id: 'implante_insercion', metodo: 'Implante Subdérmico - Inserción (Jadelle / NXT)', categoria: 'Implantes Subdérmicos' },
  { id: 'implante_revision', metodo: 'Implante Subdérmico - Revisión', categoria: 'Implantes Subdérmicos' },
  { id: 'implante_retiro', metodo: 'Implante Subdérmico - Retiro', categoria: 'Implantes Subdérmicos' },
  { id: 'diu_cobre', metodo: 'DIU con Cobre (Inserción)', categoria: 'Dispositivos Intrauterinos' },
  { id: 'diu_lng', metodo: 'DIU con Levonorgestrel (Inserción)', categoria: 'Dispositivos Intrauterinos' },
  { id: 'diu_revision', metodo: 'DIU - Revisión', categoria: 'Dispositivos Intrauterinos' },
  { id: 'diu_retiro', metodo: 'DIU - Retiro', categoria: 'Dispositivos Intrauterinos' },
  { id: 'pae', metodo: 'PAE (Anticoncepción de Emergencia)', categoria: 'Emergencia y Quirúrgicos' },
  { id: 'aqv', metodo: 'AQV Ambulatoria / Esterilización', categoria: 'Emergencia y Quirúrgicos' },
  { id: 'consejeria_pf', metodo: 'Consejería en Planificación Familiar', categoria: 'Consejería y Otros' },
  { id: 'otras_pf', metodo: 'Otras Actividades / Otros Métodos PF', categoria: 'Consejería y Otros' },
];

function classifyMetodo(diag: string): string | null {
  const d = cleanText(diag);
  if (!d) return null;

  // Excluir falsos positivos
  if (d.includes('EPISODIO MANIACO') || d.includes('INTOLERANCIA A LA VIA ORAL') || d.includes('AGRESION SEXUAL')) {
    return null;
  }

  // Implantes (Inserción, Revisión, Retiro)
  if (d.includes('IMPLANTE') || d.includes('IMPLANON') || d.includes('JADELLE') || d.includes('ETONOGESTREL') || d.includes('LEVONORGESTREL') || d === 'NXT') {
    if (d.includes('DIU')) {
      // handled below in DIU
    } else if (d.includes('RETIRO') || d.includes('EXTRACCION') || d.includes('REMOCION')) {
      return 'implante_retiro';
    } else if (d.includes('REVISION') || d.includes('CONTROL')) {
      return 'implante_revision';
    } else {
      return 'implante_insercion';
    }
  }

  // DIU
  if (d.includes('DIU') || d.includes('MIRENA')) {
    if (d.includes('RETIRO')) return 'diu_retiro';
    if (d.includes('REVISION')) return 'diu_revision';
    if (d.includes('LEVONORGESTREL') || d.includes('LNG') || d.includes('MIRENA')) return 'diu_lng';
    return 'diu_cobre';
  }

  // Autoinyectable (antes que inyectable general)
  if (d.includes('AUTOINYECTABLE')) {
    return 'autoinyectable';
  }

  // Inyectables
  if (d.includes('INYECTABLE') || d.includes('DEPO PROVERA') || d.includes('DEPO-PROVERA')) {
    if (d.includes('MENSUAL')) return 'inyectable_mensual';
    return 'inyectable_trimestral';
  }

  // ACO / Anticonceptivo Oral
  if (d.includes('PROGESTINA') && (d.includes('ACO') || d.includes('ANTICONCEPTIVO') || d.includes('ORAL'))) {
    return 'aco_progestina';
  }
  if (d.includes('ACO') || d.includes('ANTICONCEPTIVO ORAL')) {
    return 'aco_combinado';
  }

  // Condones
  if (d.includes('CONDON') || d.includes('PRESERVATIV')) {
    return 'condones';
  }

  // PAE
  if (d === 'PAE' || d.includes('ANTICONCEPCION DE EMERGENCIA') || d.includes('PASTILLA DE EMERGENCIA')) {
    return 'pae';
  }

  // AQV / Vasectomía
  if (d.includes('AQV') || d.includes('VASECTOM') || d.includes('SALPING') || d.includes('ESTERILIZACION')) {
    return 'aqv';
  }

  // Consejería PF
  if (d.includes('CONSEJER') && (d.includes('PLANIFICACION FAMILIAR') || d.includes('PF/'))) {
    return 'consejeria_pf';
  }

  // Otras actividades PF
  if (d.includes('PLANIFICACION FAMILIAR') || d.includes('METODO ANTICONCEPT')) {
    return 'otras_pf';
  }

  return null;
}

const PF_SQL_KEYWORDS = [
  'ACO', 'ANTICONCEPT', 'INYEC', 'CONDON', 'PRESERVATIV',
  'DIU', 'MIRENA', 'IMPLANTE', 'IMPLANON', 'JADELLE',
  'ETONOGESTREL', 'LEVONORGESTREL', 'NXT', 'PLANIFICACION FAMILIAR',
  'DEPO', 'AQV', 'VASECTOM', 'PAE', 'PF/'
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const cachedPeriodos = await getCachedPeriodos();
    const anosDisponibles = cachedPeriodos.anos.map(Number).filter(Boolean);
    const defaultAno = anosDisponibles[0] ? String(anosDisponibles[0]) : '2026';

    const ano = searchParams.get('ano') || defaultAno;
    const yearNum = Number(ano) || Number(defaultAno);

    let mes = searchParams.get('mes')?.toUpperCase() || '';
    if (!mes) {
      const mList = cachedPeriodos.mesesPorAno[String(yearNum)] || [];
      mes = mList[mList.length - 1] || 'ENERO';
    }

    const jornada = searchParams.get('jornada') || 'TODAS';
    const medicoFilter = searchParams.get('medico') || 'TODOS';

    const mesNum = MESES_MAP[mes] || 1;
    const daysInMonth = new Date(yearNum, mesNum, 0).getDate();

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

    // Query `informes`
    const whereConditions = [
      'ano = ?',
      'mes = ?',
      `(${PF_SQL_KEYWORDS.map(() => 'UPPER(diagnostico) LIKE ?').join(' OR ')})`,
    ];
    const params: any[] = [yearNum, mes, ...PF_SQL_KEYWORDS.map((k) => `%${k}%`)];

    if (jornada && jornada !== 'TODAS') {
      whereConditions.push('jornada = ?');
      params.push(jornada);
    }

    if (medicoFilter && medicoFilter !== 'TODOS') {
      whereConditions.push('medico = ?');
      params.push(medicoFilter);
    }

    const rawRows = await queryDatabase<{
      medico: string | null;
      diagnostico: string;
      cond_eff: string;
      dia: number;
      total: number;
    }>(
      `
      SELECT
        COALESCE(NULLIF(medico, ''), 'SIN MÉDICO') as medico,
        diagnostico,
        UPPER(TRIM(COALESCE(NULLIF(cond_diagnostico, ''), NULLIF(cond, ''), 'N'))) as cond_eff,
        DAY(fecha) as dia,
        COUNT(DISTINCT registro_id) as total
      FROM informes
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY medico, diagnostico, cond_eff, DAY(fecha)
      `,
      params
    );

    const metodosMap = new Map<string, {
      id: string;
      metodo: string;
      categoria: string;
      dias: Record<number, number>;
      nuevos: number;
      subsiguientes: number;
      totalMes: number;
    }>();

    for (const def of METODOS_CATALOGO) {
      metodosMap.set(def.id, {
        id: def.id,
        metodo: def.metodo,
        categoria: def.categoria,
        dias: {},
        nuevos: 0,
        subsiguientes: 0,
        totalMes: 0,
      });
    }

    const diagDesgloseMap = new Map<string, {
      diagnostico: string;
      metodoId: string;
      metodoNombre: string;
      nuevos: number;
      subsiguientes: number;
      total: number;
    }>();

    const medicosSet = new Set<string>();

    for (const row of rawRows) {
      if (row.medico && row.medico !== 'SIN MÉDICO') {
        medicosSet.add(row.medico.trim());
      }
      const metodoId = classifyMetodo(row.diagnostico);
      if (!metodoId) continue;

      const mObj = metodosMap.get(metodoId);
      if (!mObj) continue;

      const count = Number(row.total) || 0;
      const dayNum = Number(row.dia) || 0;
      const isSub = row.cond_eff === 'S';

      if (dayNum >= 1 && dayNum <= daysInMonth) {
        mObj.dias[dayNum] = (mObj.dias[dayNum] || 0) + count;
      }
      mObj.totalMes += count;
      if (isSub) {
        mObj.subsiguientes += count;
      } else {
        mObj.nuevos += count;
      }

      const diagKey = row.diagnostico.trim().toUpperCase();
      if (!diagDesgloseMap.has(diagKey)) {
        diagDesgloseMap.set(diagKey, {
          diagnostico: diagKey,
          metodoId,
          metodoNombre: mObj.metodo,
          nuevos: 0,
          subsiguientes: 0,
          total: 0,
        });
      }
      const dItem = diagDesgloseMap.get(diagKey)!;
      dItem.total += count;
      if (isSub) dItem.subsiguientes += count;
      else dItem.nuevos += count;
    }

    // Obtener médicos disponibles para el periodo
    const medicosRows = await queryDatabase<{ medico: string }>(
      `SELECT DISTINCT medico FROM informes WHERE ano = ? AND mes = ? AND (${PF_SQL_KEYWORDS.map(() => 'UPPER(diagnostico) LIKE ?').join(' OR ')}) AND medico IS NOT NULL AND medico != '' ORDER BY medico ASC`,
      [yearNum, mes, ...PF_SQL_KEYWORDS.map((k) => `%${k}%`)]
    );

    const filas = Array.from(metodosMap.values());
    const totalesDia: Record<number, number> = {};
    for (let d = 1; d <= daysInMonth; d++) totalesDia[d] = 0;

    let granTotal = 0;
    let granTotalNuevos = 0;
    let granTotalSubs = 0;

    for (const f of filas) {
      for (let d = 1; d <= daysInMonth; d++) {
        totalesDia[d] += f.dias[d] || 0;
      }
      granTotal += f.totalMes;
      granTotalNuevos += f.nuevos;
      granTotalSubs += f.subsiguientes;
    }

    return NextResponse.json({
      success: true,
      ano: yearNum,
      mes,
      diasMes,
      semanas,
      semanasMap,
      filas,
      diagDesglose: Array.from(diagDesgloseMap.values()).sort((a, b) => b.total - a.total),
      totalesDia,
      granTotal,
      granTotalNuevos,
      granTotalSubs,
      dropdowns: {
        anos: anosDisponibles,
        meses: [
          'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
          'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
        ],
        jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'NOCTURNA', 'JORNADA EXTENDIDA'],
        medicos: medicosRows.map((m) => m.medico),
      },
    });
  } catch (error: any) {
    console.error('[Tabla 3.1 API Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error al procesar Tabla 3.1' },
      { status: 500 }
    );
  }
}

