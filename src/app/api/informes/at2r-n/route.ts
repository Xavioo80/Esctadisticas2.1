import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';
import { buildAt2rnProfSql } from '@/lib/at1SqlFilters';


function cleanText(text: string | null | undefined): string {
  if (!text) return '';
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
}

function resolveColumnaProfesion(prof: string = '', medico: string = '', force: boolean = false): number | null {
  const p = cleanText(prof);
  const m = cleanText(medico);

  if (m.includes('GINECOL') || m.includes('PEDIATR') || m.includes('PSIQUIAT') || m.includes('ESPECIALISTA')) {
    return 4;
  }
  if (p === 'MEDICO ESPECIALISTA' || p.includes('ESPECIALISTA')) {
    return 4;
  }
  if (p === 'MEDICO GENERAL') {
    return 3;
  }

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

  if (mapping[p]) {
    return mapping[p];
  }

  if (p.includes('AUXILIAR')) return 1;
  if (p.includes('ENFERMER') || p.includes('NUTRICI') || p.includes('PSICOLOG')) return 2;
  if (p.includes('ESPECIALISTA') || p.includes('PSIQUIATR') || p.includes('GINECOL') || p.includes('PEDIATR')) return 4;

  const omitir = ['TRABAJO SOCIAL', 'ODONTOLOGIA'];
  if (!force && omitir.includes(p)) return null;

  return 4;
}

function getCondRecord(r: any): string {
  let c = (r.cond || '').trim().toUpperCase();
  if (!c) c = (r.cond_1 || '').trim().toUpperCase();
  return c;
}

function isPrenatalNuevaRecord(r: any): boolean {
  for (let i = 1; i <= 7; i++) {
    const diag = cleanText(r[`diagnostico_${i}`]);
    const cond = (r[`cond_${i}`] || '').trim().toUpperCase();
    if ((diag.includes('PRENATAL') || diag.includes('EMBARAZ')) && cond === 'N') {
      return true;
    }
  }
  const diagMain = cleanText(r.diagnostico);
  const condMain = (r.cond_diag || getCondRecord(r)).trim().toUpperCase();
  if ((diagMain.includes('PRENATAL') || diagMain.includes('EMBARAZ')) && condMain === 'N') {
    return true;
  }
  return false;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Filter params
    const anosParam = (searchParams.get('anos') || searchParams.get('ano') || '').trim();
    let mes = (searchParams.get('mes') || '').trim().toUpperCase();
    const rango = searchParams.get('rango') || '';
    const fechaInicio = searchParams.get('fecha_inicio') || '';
    const fechaFin = searchParams.get('fecha_fin') || '';
    const jornada = searchParams.get('jornada') || 'TODAS';
    const profFilter = searchParams.get('prof') || 'TODAS';
    const medicoFilter = searchParams.get('medico') || 'TODOS';
    const sexoFilter = searchParams.get('sexo') || 'AMBOS';

    // Parse anos array
    const selectedAnos = anosParam
      ? anosParam.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    // Get available anos and meses from in-memory loose-index-scan cache (~2ms)
    const cachedPeriodos = await getCachedPeriodos();
    const anos = cachedPeriodos.anos;

    const activeAno = selectedAnos.length > 0 ? selectedAnos[0] : (anos.length > 0 ? anos[0] : String(new Date().getFullYear()));
    const effectiveAnos = selectedAnos.length > 0 ? selectedAnos : [activeAno];

    const ordenMeses = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
    const meses = cachedPeriodos.mesesPorAno[activeAno] || ordenMeses;

    // Resolve month list based on rango or individual month
    const RANGO_MESES: Record<string, string[]> = {
      ANUAL: ordenMeses,
      S1: ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO'],
      S2: ['JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
      T1: ['ENERO', 'FEBRERO', 'MARZO'],
      T2: ['ABRIL', 'MAYO', 'JUNIO'],
      T3: ['JULIO', 'AGOSTO', 'SEPTIEMBRE'],
      T4: ['OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
    };

    let effectiveMeses: string[] = [];
    if (rango && RANGO_MESES[rango]) {
      effectiveMeses = RANGO_MESES[rango];
    } else if (mes && mes !== 'TODOS') {
      effectiveMeses = [mes.toUpperCase()];
    } else if (!fechaInicio && !fechaFin) {
      mes = meses.length > 0 ? meses[meses.length - 1] : 'ENERO';
      effectiveMeses = [mes];
    }

    // Jornadas, Profesiones, Medicos
    const jornadas = cachedPeriodos.jornadas;
    const profesiones = cachedPeriodos.profesiones;

    const medicosRows = await queryDatabase<{ medico: string }>(
      `SELECT medico FROM registros_globales WHERE ano IN (${effectiveAnos.map(() => '?').join(',')}) AND medico IS NOT NULL AND medico != '' GROUP BY medico ORDER BY medico ASC`,
      effectiveAnos
    );
    const nombresMedicos = medicosRows.map(r => r.medico);

    // Build base query
    const whereConditions: string[] = [];
    const queryParams: any[] = [];

    if (fechaInicio && fechaFin) {
      whereConditions.push('fecha BETWEEN ? AND ?');
      queryParams.push(fechaInicio, fechaFin);
    } else if (fechaInicio) {
      whereConditions.push('fecha >= ?');
      queryParams.push(fechaInicio);
    } else if (fechaFin) {
      whereConditions.push('fecha <= ?');
      queryParams.push(fechaFin);
    } else {
      whereConditions.push(`ano IN (${effectiveAnos.map(() => '?').join(',')})`);
      queryParams.push(...effectiveAnos);

      if (effectiveMeses.length > 0) {
        whereConditions.push(`mes IN (${effectiveMeses.map(() => '?').join(',')})`);
        queryParams.push(...effectiveMeses);
      }
    }

    if (jornada !== 'TODAS') {
      whereConditions.push('jornada = ?');
      queryParams.push(jornada);
    }
    buildAt2rnProfSql(profFilter, whereConditions, queryParams);
    if (medicoFilter !== 'TODOS') {
      whereConditions.push('medico = ?');
      queryParams.push(medicoFilter);
    }
    if (sexoFilter !== 'AMBOS') {
      whereConditions.push('sexo = ?');
      queryParams.push(sexoFilter);
    }

    const whereSql = whereConditions.join(' AND ');

    // Query raw records
    const registrosRaw = await queryDatabase<any>(
      `SELECT id, prof, medico, edad, tipo, cond, sexo, referido_de,
              cod_1, diagnostico_1, cond_1,
              cod_2, diagnostico_2, cond_2,
              cod_3, diagnostico_3, cond_3,
              cod_4, diagnostico_4, cond_4,
              cod_5, diagnostico_5, cond_5,
              cod_6, diagnostico_6, cond_6,
              cod_7, diagnostico_7, cond_7
       FROM registros_globales
       WHERE ${whereSql}`,
      queryParams
    );

    // Flatten diagnostics
    const diagnosticosRaw: any[] = [];
    for (const reg of registrosRaw) {
      for (let i = 1; i <= 7; i++) {
        const cod = reg[`cod_${i}`];
        const diag = reg[`diagnostico_${i}`];
        if ((!cod || String(cod).trim() === '') && (!diag || String(diag).trim() === '')) {
          continue;
        }
        diagnosticosRaw.push({
          reg_id: reg.id,
          cod: String(cod || '').trim(),
          diagnostico: String(diag || '').trim(),
          cond_diag: String(reg[`cond_${i}`] || '').trim(),
          prof: reg.prof,
          medico: reg.medico || '',
          edad: Number(reg.edad) || 0,
          tipo: reg.tipo || '',
          sexo: reg.sexo || '',
        });
      }
    }

    // Define age rows definitions
    const ageRowsDef: any[] = [
      { label: 'menores de 1 mes primera vez', match: (r: any) => r.tipo === 'D' && getCondRecord(r) === 'N' },
      { label: 'menores de 1 mes subsiguiente', match: (r: any) => r.tipo === 'D' && getCondRecord(r) === 'S' },
      { label: '1 mes a un año primera vez', match: (r: any) => r.tipo === 'M' && getCondRecord(r) === 'N' },
      { label: '1 mes a un año subsiguiente', match: (r: any) => r.tipo === 'M' && getCondRecord(r) === 'S' },
      { label: '1-4 años primera vez', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 1 && Number(r.edad) <= 4 && getCondRecord(r) === 'N' },
      { label: '1-4 años subsiguiente', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 1 && Number(r.edad) <= 4 && getCondRecord(r) === 'S' },
      { label: '5-9 años primera vez', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 5 && Number(r.edad) <= 9 && getCondRecord(r) === 'N' },
      { label: '5-9 años subsiguiente', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 5 && Number(r.edad) <= 9 && getCondRecord(r) === 'S' },
      { label: '10-14 años primera vez', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 10 && Number(r.edad) <= 14 && getCondRecord(r) === 'N' },
      { label: '10-14 años subsiguiente', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 10 && Number(r.edad) <= 14 && getCondRecord(r) === 'S' },
      { label: '15-19 años primera vez', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 15 && Number(r.edad) <= 19 && getCondRecord(r) === 'N' },
      { label: '15-19 años sub siguiente', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 15 && Number(r.edad) <= 19 && getCondRecord(r) === 'S' },
      { label: '20-49 años primera vez', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 20 && Number(r.edad) <= 49 && getCondRecord(r) === 'N' },
      { label: '20-49 años subsiguiente', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 20 && Number(r.edad) <= 49 && getCondRecord(r) === 'S' },
      { label: '50-59 años primera vez', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 50 && Number(r.edad) <= 59 && getCondRecord(r) === 'N' },
      { label: '50-59 años subsiguiente', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 50 && Number(r.edad) <= 59 && getCondRecord(r) === 'S' },
      { label: '60...- años primera vez', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 60 && getCondRecord(r) === 'N' },
      { label: '60...- años subsiguiente', match: (r: any) => r.tipo === 'A' && Number(r.edad) >= 60 && getCondRecord(r) === 'S' },
      { label: 'TOTAL PACIENTES ATENDIDOS', sum: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], color: 'bg-info-soft' },
      { label: 'No. Atenciones de mujeres', match: (r: any) => (r.sexo || '').toUpperCase().trim() === 'M' },
      { label: 'No. Atenciones de hombres', match: (r: any) => (r.sexo || '').toUpperCase().trim() === 'H' },
      { label: 'Total atenciones a mujeres y hombres', sum: [19, 20], color: 'bg-info-soft' },
      { label: 'No. Consultas espontaneas', diff: [24, 23] },
      {
        label: 'No. Consultas referidas',
        match: (r: any) =>
          Boolean(r.referido_de && String(r.referido_de).trim() !== '') ||
          [1, 2, 3, 4, 5, 6, 7].some(
            i => cleanText(r[`diagnostico_${i}`]) === 'REFERENCIAS RECIBIDAS'
          ),
      },
      { label: 'TOTAL DE CONSULTAS', sum: [21], color: 'bg-info-soft' },
      { label: 'H: N < 5', sum: [0, 2, 4], hidden: true },
      { label: 'H: S < 5', sum: [1, 3, 5], hidden: true },
      { label: 'H: All < 5', sum: [25, 26], hidden: true },
    ];

    const ccuDiags = [
      'VPH AUTOTOMA CIS',
      'CITA 3 ANOS POST CRIOTERAPIA',
      'IVAA',
      'IVAA POSITIVA',
      'IVAA NEGATIVA',
      'IVAA (SOSP. CCU)',
      'CITOLOGIA POSITIVA CON IVAA NEGATIVA',
      'VPH POR PROVEEDOR DE SALUD',
      'VPH POR AUTOTOMA EN ESTABLECIMIENTO',
      'VPH POR AUTOTOMA EN COMUNIDAD',
      'VPH POSITIVO POR PROVEEDOR DE SALUD',
      'VPH POSITIVO POR AUTOTOMA EN ESTABLECIMIENTO',
      'VPH POSITIVO POR AUTOTOMA EN COMUNIDAD',
      'VPH NEGATIVO POR PROVEEDOR DE SALUD',
      'VPH NEGATIVO POR AUTOTOMA EN ESTABLECIMIENTO',
      'VPH NEGATIVO POR AUTOTOMA EN COMUNIDAD',
      'IVAA POSITIVA POR VPH POSITIVO',
      'IVAA NEGATIVA POR VPH POSITIVO',
      'CRIOTERAPIA POR CITOLOGIA (NICI/IVAA+)',
      'CRIOTERAPIA POR IVAA +',
      'CRIOTERAPIA POR VPH+/IVAA+',
      'CITA POST- CRIOTERAPIA AL MES',
      'REFERENCIA PARA REALIZAR IVAA POR VPH+',
      'REFERENCIA POR SOSPECHA DE CCU',
      'REFERENCIA COLPOSCOPIA',
      'REFERENCIA NO APLICA PARA CRIOTERAPIA',
      'REFERENCIA PARA CRIOTERAPIA',
      'REFERENCIA POR OTRO MOTIVO',
      'REFERENCIA OTRO MOTIVO (IVAA/VPH)',
      'CONSEJERIA PREVIA REALIZACION DE TAMIZAJE',
      'CONSEJERIA A LA PRUEBA DE RESULTADO',
      'CONSEJERIA PREVIA A CRIOTERAPIA',
      'IVAA DUDOSA',
      'CONTROL AL MES POST- CRIOTERAPIA',
      'IVAA POS- ANO POST-CRIO',
      'IVAA NEG- ANO POST-CRIO',
      'TERMO COAGULACION',
      'CITA AL MES POS TERMO COOGULACION',
      'CITOLOGIA A EMBARAZADA',
      'CITOLOGIA A PACIENTE NO EMBARAZADA',
      'CANCER CCU',
    ];

    const progRowsDef: any[] = [
      { label: 'Numero de Atenciones del Recién Nacido para Control Temprano antes de los 5 dias', match_atencion: (r: any) => String(r.tipo || '').toUpperCase().trim() === 'D' && Number(r.edad) < 5, color: 'bg-green-soft' },
      { label: 'No. De niños/as menores de 5 años con diarrea nuevo', diag: ['DIARREAS', 'DIARREAS CON DESHIDRATACION', 'DIARREAS SIN SANGRE'], cond: 'N', age_max: 4, color: 'bg-green-soft' },
      { label: 'No. De niños/as menores de 5 años con diarrea que acuden a cita de seguimiento', diag: ['DIARREAS', 'DIARREAS CON DESHIDRATACION', 'DIARREAS SIN SANGRE'], cond: 'S', age_max: 4, color: 'bg-green-soft' },
      { label: 'No. De Niños/as menores de 5 años con deshidratación rehidratados en la US', diag: 'REHIDRATACION ORAL', age_max: 4, color: 'bg-green-soft', is_manual: true, manual_key: 'rehidratados' },
      { label: 'No. De Niños/as menores de 5 años con casos de Neumonía nuevos en el año', diag: ['NEUMONIAS', 'NEUMONIAS/BRONCONEUMONIAS'], cond: 'N', age_max: 4, color: 'bg-green-soft' },
      { label: 'No. De Niños/as menores de 5 años con Neumonía que acuden a su cita de Seguimiento', diag: ['NEUMONIAS', 'NEUMONIAS/BRONCONEUMONIAS'], cond: 'S', age_max: 4, color: 'bg-green-soft' },
      { label: 'No. de niños/as menores de 5 años con algun grado de Síndrome anémico diagnosticado', diag: 'ANEMIAS', cond: 'N', age_max: 4, color: 'bg-green-soft' },
      { label: 'Número de menores de 5 años con crecimiento adecuado (Gráficas peso/talla y talla/edad)', diff: [27, 37, 39, 40, 41], color: 'bg-green-soft' },
      { label: 'Número de menores de 5 años sin desnutrición crónica (Gráfica talla/edad)', diff: [27, 37, 39, 40, 41], color: 'bg-green-soft' },
      { label: 'Número de menores de 5 años con baja talla y baja talla severa (Gráfica talla/edad)', match: (r: any) => ['BAJA TALLA', 'BAJA TALLA SEVERA', 'TALLA BAJA', 'TALLA BAJA SEVERA'].includes(cleanText(r.diagnostico)) && (r.tipo === 'D' || r.tipo === 'M' || (r.tipo === 'A' && Number(r.edad) < 5)), color: 'bg-green-soft' },
      { label: 'Número de menores de 5 años sin desnutrición aguda ni sobrepeso/obesidad (Gráfica peso/talla)', diff: [27, 37, 39, 40, 41], color: 'bg-green-soft' },
      { label: 'Número de menores de 5 años emaciados y severamente emaciados (Gráfica peso/talla)', match: (r: any) => ['DESNUTRICION AGUDA', 'DESNUTRICION AGUDA SEVERA', 'EMACIADO', 'EMACIADO SEVERO'].includes(cleanText(r.diagnostico)) && (r.tipo === 'D' || r.tipo === 'M' || (r.tipo === 'A' && Number(r.edad) < 5)), color: 'bg-green-soft' },
      { label: 'Número de menores de 5 años con sobrepeso y obesidad (Gráfica peso para la Longitud/Talla mayor o igual a +2 DE)', diag: ['OBESIDAD', 'SOBREPESO', 'OBESIDAD SEVERA'], age_max: 4, color: 'bg-green-soft' },
      { label: 'Número de menores de 5 años con crecimiento inadecuado persistente (en 2 controles sucesivos) en el mes.', diag: ['CRECIMIENTO INADECUADO', 'CRECIMIENTO INADECUADO PERSISTENTE'], age_max: 4, color: 'bg-green-soft' },
      { label: 'Número de menores de 5 años con Discapacidad Nuevos', diag: ['DISCAPACIDAD', 'DISCAPACITADO', 'DISCAPACIDAD NUEVO'], cond: 'N', age_max: 4, color: 'bg-green-soft' },
      { label: 'Número de menores de 5 años con Probable Alteración del Desarrollo', diag: ['PROBABLE ALTERACION DEL DESARROLLO', 'ALTERACION DEL DESARROLLO'], age_max: 4, color: 'bg-green-soft' },
      { label: 'Total de menores de 5 años Atendidos', sum_rows: [27], color: 'bg-green-soft' },
      { label: 'Número de mujeres atendidas que se les entrego Anticonceptivo Oral Combinado', diag: ['ANTICONCEPTIVO ORAL COMBINADO', 'ACO COMBINADO', 'ANTICONCEPTIVO ORAL 1 CICLO', 'ANTICONCEPTIVO ORAL 3 CICLO', 'ANTICONCEPTIVO ORAL 6 CICLO'], color: 'bg-purple-lite' },
      { label: 'Número de mujeres atendidas que se les entregó Anticonceptivos Orales con Progestina sola', diag: ['ANTICONCEPTIVOS ORALES CON PROGESTINA SOLA', 'ACO CON PROGESTINA'], color: 'bg-purple-lite' },
      { label: 'Número de mujeres que se les aplicó inyectables trimestral', diag: ['MUJERES QUE SE LES APLICO INYECTABLES TRIMESTRAL', 'DEPO PROVERAS APLICADAS', 'INYECTABLE TRIMESTRAL', 'METODO INYECTABLE TRIMESTRAL'], color: 'bg-purple-lite' },
      { label: 'Número de mujeres que se les aplicó autoinyectables trimestral', diag: 'MUJERES QUE SE LES APLICO AUTOINYECTABLES TRIMESTRAL', color: 'bg-purple-lite' },
      { label: 'Número de DIU con cobre insertados', diag: ['DIU CON COBRE INSERTADOS', 'DIU INSERTADOS', 'DIU CON COBRE'], color: 'bg-purple-lite' },
      { label: 'Número de DIU con levonorgestrel insertados', diag: ['DIU CON LEVONORGESTREL INSERTADOS', 'DIU CON LEVONORGESTREL', 'DIU LNG', 'MIRENA'], color: 'bg-purple-lite' },
      { label: 'Número de mujeres que se les insertó Implante con levonorgestrel 5 años (JADELLE)', diag: 'INSERCION DE IMPLANTE CON LEVONORGESTREL 5 ANOS (JADELLE)', color: 'bg-purple-lite' },
      { label: 'Número de mujeres que se les insertó Implante con Etonogestrel 3 años (NXT)', diag: ['INSERCION DE IMPLANTE CON ETONOGESTREL 3 ANOS (NXT)', 'IMPLANTE SUB DERMICO', 'IMPLANTE CON ETONOGESTREL', 'NXT'], color: 'bg-purple-lite' },
      { label: 'Número de mujeres que se les retiró implante', diag: ['RETIRO DE IMPLANTE', 'RETIRO IMPLANON'], color: 'bg-purple-lite' },
      { label: 'Número de mujeres que se les retiró DIU', diag: 'RETIRO DE DIU', color: 'bg-purple-lite' },
      {
        label: 'Detección de Cáncer Cérvico Uterino',
        match: (r: any) => ccuDiags.includes(cleanText(r.diagnostico)),
        color: 'bg-purple-lite',
      },
      { label: 'Número de consejerías de planificación familiar brindadas', diag: ['CONSEJERIAS DE PLANIFICACION FAMILIAR BRINDADAS', 'CONSEJERIA PF/EMB/ZIKA', 'CONSEJERIA EN PLANIFICACION FAMILIAR'], color: 'bg-purple-lite' },
      { label: 'Número de mujeres que se les realizó AQV Ambulatoria', diag: ['AQV AMBULATORIA MUJERES', 'AQV REALIZADOS', 'AQV'], color: 'bg-purple-lite' },
      { label: 'Número de hombres que se les realizó AQV Ambulatoria', diag: ['AQV AMBULATORIA HOMBRES', 'VASECTORMIAS REALIZADAS'], color: 'bg-purple-lite' },
      { label: 'Número de mujeres que se les brindó PAE', diag: 'PAE', color: 'bg-purple-lite' },
      { label: 'Número de personas atendidas que se les entregó condones', diag: ['CONDONES ENTREGADOS', 'CONDONES 10 UNIDADES', 'CONDONES 30 UNIDADES', 'CONDONES'], color: 'bg-purple-lite' },
      { label: 'Número de mujeres atendidas por aborto ambulatorio', diag: ['ABORTO AMBULATORIO', 'AMEU REALIZADAS'], color: 'bg-purple-lite' },
      {
        label: 'Atención Prenatal NUEVA en las edades de 10 a 19 años (Adolescentes)',
        match: (r: any) => {
          if (r.tipo !== 'A' || Number(r.edad) < 10 || Number(r.edad) > 19) return false;
          const cond = (r.cond_diag || '').toUpperCase().trim();
          if (cond !== 'N') return false;
          const diagClean = cleanText(r.diagnostico);
          return diagClean.includes('ATENCION PRENATAL') || diagClean.includes('PRENATAL');
        },
        color: 'bg-fuchsia-soft',
      },
      {
        label: 'Atención Prenatal NUEVA en las primeras 12 Semanas de Gestación',
        match: (r: any) => {
          const diag = cleanText(r.diagnostico);
          return diag.includes('ATENCION PRENATAL') && diag.includes('ANTES') && (r.cond_diag || '').toUpperCase().trim() === 'N';
        },
        color: 'bg-fuchsia-soft',
      },
      {
        label: 'Atención prenatal NUEVA después de las 12 semanas de gestación',
        match: (r: any) => {
          const diag = cleanText(r.diagnostico);
          return diag.includes('ATENCION PRENATAL') && diag.includes('DESPUES') && (r.cond_diag || '').toUpperCase().trim() === 'N';
        },
        color: 'bg-fuchsia-soft',
      },
      {
        label: 'Total de atenciones prenatales subsiguientes',
        match: (r: any) => {
          const diag = cleanText(r.diagnostico);
          return diag.includes('ATENCION PRENATAL') && (r.cond_diag || '').toUpperCase().trim() === 'S';
        },
        color: 'bg-fuchsia-soft',
      },
      {
        label: 'Número de atenciones puerperales entre los 3 a 7 días',
        match: (r: any) => {
          const diag = cleanText(r.diagnostico);
          return diag.includes('ATENCION PUERPERAL') && diag.includes('PRIMEROS 7') && ['N', 'S'].includes((r.cond_diag || '').toUpperCase().trim());
        },
        color: 'bg-orange-soft',
      },
      {
        label: 'Número de Atenciones puerperales después de los 7 días',
        match: (r: any) => {
          const diag = cleanText(r.diagnostico);
          return diag.includes('ATENCION PUERPERAL') && diag.includes('DESPUES DE LOS 7') && ['N', 'S'].includes((r.cond_diag || '').toUpperCase().trim());
        },
        color: 'bg-orange-soft',
      },
      {
        label: 'Controles Puerperales',
        sum_rows: [66, 67],
        color: 'bg-orange-soft',
      },
      { label: 'Número de atenciones por Violencia Sexual', diag: ['VIOLENCIA SEXUAL', 'ABUSO SEXUAL'], color: 'bg-info-soft' },
      {
        label: 'Número de atencion de adolescentes de 10 a 19 años mujeres',
        match_atencion: (r: any) => r.tipo === 'A' && Number(r.edad) >= 10 && Number(r.edad) <= 19 && (r.sexo || '').toUpperCase().trim() === 'M' && !isPrenatalNuevaRecord(r),
        color: 'bg-info-soft',
      },
      {
        label: 'Número de atencion de adolescentes de 10 a 19 años varones',
        match_atencion: (r: any) => r.tipo === 'A' && Number(r.edad) >= 10 && Number(r.edad) <= 19 && (r.sexo || '').toUpperCase().trim() === 'H',
        color: 'bg-info-soft',
      },
      { label: 'Detección de Casos presuntivos de Tuberculosis', diag: ['DETECCION DE CASOS PRESUNTIVOS DE TUBERCULOSIS', 'CASO PRESUNTIVO DE TUBERCULOSIS', 'SINTOMATICO RESPIRATORIO'], cond: 'N', color: 'bg-info-soft' },
      { label: 'Número de atenciones brindadas Nuevas de Diabetes Mellitus', diag: ['DIABETES', 'DIABETES MELLITUS', 'DM2', 'DIABETES MELLITUS TIPO 2'], cond: 'N', color: 'bg-green-soft' },
      { label: 'Número de atenciones brindadas Subsiguientes de Diabetes Mellitus', diag: ['DIABETES', 'DIABETES MELLITUS', 'DM2', 'DIABETES MELLITUS TIPO 2'], cond: 'S', color: 'bg-green-soft' },
      { label: 'Número de atenciones brindadas Nuevas de Hipertensión Arterial', diag: ['ATENCIONES BRINDADAS NUEVAS DE HIPERTENSION ARTERIAL', 'HIPERTENSION ARTERIAL'], cond: 'N', color: 'bg-green-soft' },
      { label: 'Número de atenciones brindadas Subsiguientes de Hipertensión Arterial', diag: ['ATENCIONES BRINDADAS SUBSIGUIENTES DE HIPERTENSION ARTERIAL', 'HIPERTENSION ARTERIAL'], cond: 'S', color: 'bg-green-soft' },
      { label: 'Número de atenciones brindadas Nuevas de Enfermedad Renal Crónica', diag: ['ENFERMEDAD RENAL CRONICA', 'ERC'], cond: 'N', color: 'bg-orange-soft' },
      { label: 'Número de atenciones brindadas Subsiguientes de Enfermedad Renal Crónica', diag: ['ENFERMEDAD RENAL CRONICA', 'ERC'], cond: 'S', color: 'bg-orange-soft' },
      { label: 'Número de atenciones brindadas Nuevas de Cáncer Cérvico Uterino', diag: ['CANCER DE CERVIX', 'CCU', 'CANCER CCU', 'CANCER CERVICO UTERINO'], cond: 'N', color: 'bg-orange-soft' },
      { label: 'Número de atenciones brindadas Subsiguientes de Cáncer Cérvico Uterino', diag: ['CANCER DE CERVIX', 'CCU', 'CANCER CCU', 'CANCER CERVICO UTERINO'], cond: 'S', color: 'bg-orange-soft' },
      {
        label: 'Número de atenciones brindadas Nuevas de Cáncer Priorizados',
        match: (r: any) => cleanText(r.diagnostico).includes('CANCER') && (r.cond_diag || '').toUpperCase().trim() === 'N',
        color: 'bg-orange-soft',
      },
      {
        label: 'Número de atenciones brindadas Subsiguientes de Cáncer Priorizados',
        match: (r: any) => cleanText(r.diagnostico).includes('CANCER') && (r.cond_diag || '').toUpperCase().trim() === 'S',
        color: 'bg-orange-soft',
      },
      {
        label: 'Número de atenciones por psicología-psiquiatría',
        match_atencion: (r: any) => cleanText(r.prof).includes('PSICOLOG') || cleanText(r.prof).includes('PSIQ'),
        color: 'bg-info-soft',
      },
      { label: 'Número de atenciones brindadas a Migrantes Irregulares', diag: 'MIGRANTES IRREGULARES', color: 'bg-info-soft' },
      { label: 'Número de atenciones brindadas a Migrantes hondureños retornados', diag: 'MIGRANTES HONDURENOS RETORNADOS', color: 'bg-info-soft' },
      { label: 'ETNIAS', header: true },
      { label: 'Garífuna', diag: 'GARIFUNA' },
      { label: 'Negro Inglés', diag: 'NEGRO INGLES' },
      { label: 'Tolupán', diag: 'TOLUPAN' },
      { label: 'Pech(Paya)', diag: 'PECH(PAYA)' },
      { label: 'Misquito', diag: 'MISQUITO' },
      { label: 'Nahoa', diag: 'NAHOA' },
      { label: 'Lenca', diag: 'LENCA' },
      { label: 'Tawaka(Sumo)', diag: 'TAWAKA(SUMO)' },
      { label: 'Maya Chortí', diag: 'MAYA CHORTI' },
      { label: 'Otro', diff: [21, 87, 88, 89, 90, 91, 92, 93, 94, 95, 97] },
      { label: 'No Sabe/ Ninguno', diag: 'NO SABE/ NINGUNO ( ETNIA)' },
    ];

    // Compute results matrix
    const results: Record<number, Record<number, number>> = {};

    // 1. Process ageRows
    ageRowsDef.forEach((def, idx) => {
      results[idx] = { 1: 0, 2: 0, 3: 0, 4: 0 };
      if (def.match) {
        for (const r of registrosRaw) {
          const col = resolveColumnaProfesion(r.prof, r.medico || '');
          if (col && def.match(r)) {
            results[idx][col] = (results[idx][col] || 0) + 1;
          }
        }
      }
    });

    ageRowsDef.forEach((def, idx) => {
      if (def.sum) {
        for (const srcIdx of def.sum) {
          for (let c = 1; c <= 4; c++) {
            results[idx][c] = (results[idx][c] || 0) + (results[srcIdx]?.[c] || 0);
          }
        }
      }
    });

    ageRowsDef.forEach((def, idx) => {
      if (def.diff) {
        const baseIdx = def.diff[0];
        for (let c = 1; c <= 4; c++) {
          let val = results[baseIdx]?.[c] || 0;
          for (let i = 1; i < def.diff.length; i++) {
            const srcIdx = def.diff[i];
            val -= results[srcIdx]?.[c] || 0;
          }
          results[idx][c] = Math.max(0, val);
        }
      }
    });

    // 2. Fetch manual settings if any
    const settingKey = `at2rn_manual_rehidratados_${activeAno}_${mes}_${jornada}_${profFilter}_${medicoFilter}_${sexoFilter}`;
    let manualRehidratados = { 1: 0, 2: 0, 3: 0, 4: 0 };
    try {
      const settingRows = await queryDatabase<{ value: string }>(
        `SELECT value FROM settings WHERE \`key\` = ? LIMIT 1`,
        [settingKey]
      );
      if (settingRows.length > 0 && settingRows[0].value) {
        manualRehidratados = JSON.parse(settingRows[0].value);
      }
    } catch (e) {
      // ignore
    }

    // 3. Process progRows
    const startIdx = ageRowsDef.length;
    progRowsDef.forEach((def, pIdx) => {
      const absIdx = startIdx + pIdx;
      results[absIdx] = { 1: 0, 2: 0, 3: 0, 4: 0 };

      if (def.match) {
        const countedInRow: Record<number, boolean> = {};
        for (const r of diagnosticosRaw) {
          if (countedInRow[r.reg_id]) continue;
          const col = resolveColumnaProfesion(r.prof, r.medico || '');
          if (col && def.match(r)) {
            results[absIdx][col] = (results[absIdx][col] || 0) + 1;
            countedInRow[r.reg_id] = true;
          }
        }
      } else if (def.match_atencion) {
        const countedInRow: Record<number, boolean> = {};
        for (const r of registrosRaw) {
          const col = resolveColumnaProfesion(r.prof, r.medico || '');
          if (col && !countedInRow[r.id] && def.match_atencion(r)) {
            results[absIdx][col] = (results[absIdx][col] || 0) + 1;
            countedInRow[r.id] = true;
          }
        }
      } else if (def.is_manual) {
        results[absIdx][1] = Number(manualRehidratados[1]) || 0;
        results[absIdx][2] = Number(manualRehidratados[2]) || 0;
        results[absIdx][3] = Number(manualRehidratados[3]) || 0;
        results[absIdx][4] = Number(manualRehidratados[4]) || 0;
      } else if (def.code || def.diag) {
        const countedInRow: Record<number, boolean> = {};
        for (const r of diagnosticosRaw) {
          if (countedInRow[r.reg_id]) continue;
          const col = resolveColumnaProfesion(r.prof, r.medico || '');
          if (!col) continue;

          let match = false;
          if (def.diag) {
            const diags = Array.isArray(def.diag) ? def.diag : [def.diag];
            const cleanTargetDiags = diags.map((d: string) => cleanText(d));
            const rDiag = cleanText(r.diagnostico);
            if (cleanTargetDiags.includes(rDiag)) match = true;
          } else if (def.code) {
            const codes = Array.isArray(def.code) ? def.code : [def.code];
            if (codes.includes(r.cod)) match = true;
          }

          if (match) {
            if (def.cond) {
              const rCond = (r.cond_diag || '').toUpperCase().trim();
              if (rCond !== def.cond) match = false;
            }
            if (match && def.age_max !== undefined) {
              if (String(r.tipo).toUpperCase() === 'A' && Number(r.edad) > def.age_max) {
                match = false;
              }
            }
            if (match) {
              results[absIdx][col] = (results[absIdx][col] || 0) + 1;
              countedInRow[r.reg_id] = true;
            }
          }
        }
      }
    });

    // 4. Recalculate sums / diff of progRows
    progRowsDef.forEach((def, pIdx) => {
      const absIdx = startIdx + pIdx;
      if (def.sum_rows) {
        for (const srcIdx of def.sum_rows) {
          if (results[srcIdx]) {
            for (let c = 1; c <= 4; c++) {
              results[absIdx][c] = (results[absIdx][c] || 0) + (results[srcIdx][c] || 0);
            }
          }
        }
      } else if (def.diff) {
        const baseIdx = def.diff[0];
        for (let c = 1; c <= 4; c++) {
          let val = results[baseIdx]?.[c] || 0;
          for (let i = 1; i < def.diff.length; i++) {
            const srcIdx = def.diff[i];
            if (results[srcIdx]) {
              val -= results[srcIdx][c] || 0;
            }
          }
          results[absIdx][c] = Math.max(0, val);
        }
      }
    });

    // 5. Square check for adolescent females
    let idxPrenatalAdol: number | null = null;
    let idxMujeresAdol: number | null = null;
    progRowsDef.forEach((def, pIdx) => {
      const absIdx = startIdx + pIdx;
      if (def.label === 'Atención Prenatal NUEVA en las edades de 10 a 19 años (Adolescentes)') {
        idxPrenatalAdol = absIdx;
      }
      if (def.label === 'Número de atencion de adolescentes de 10 a 19 años mujeres') {
        idxMujeresAdol = absIdx;
      }
    });

    if (idxPrenatalAdol !== null && idxMujeresAdol !== null) {
      const totalMujeres1019: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
      for (const r of registrosRaw) {
        const col = resolveColumnaProfesion(r.prof, r.medico || '');
        if (col && r.tipo === 'A' && Number(r.edad) >= 10 && Number(r.edad) <= 19 && (r.sexo || '').toUpperCase().trim() === 'M') {
          totalMujeres1019[col] = (totalMujeres1019[col] || 0) + 1;
        }
      }
      for (let c = 1; c <= 4; c++) {
        results[idxMujeresAdol][c] = Math.max(0, (totalMujeres1019[c] || 0) - (results[idxPrenatalAdol][c] || 0));
      }
    }

    // 6. Agrupación de Atenciones por Rangos de Edad en columna Morbilidad
    const colSum = (indices: number[]) => {
      const cols: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
      for (const i of indices) {
        if (results[i]) {
          for (let c = 1; c <= 4; c++) {
            cols[c] += results[i][c] || 0;
          }
        }
      }
      return cols;
    };

    // Menores de 5 años: rows 0, 2, 4 (Nuevas) y 1, 3, 5 (Subsiguientes)
    const m5N_cols = colSum([0, 2, 4]);
    const m5S_cols = colSum([1, 3, 5]);
    const m5N = Object.values(m5N_cols).reduce((a, b) => a + b, 0);
    const m5S = Object.values(m5S_cols).reduce((a, b) => a + b, 0);
    const m5Tot = m5N + m5S;

    // 5-9 años: row 6 (N), row 7 (S)
    const r59N_cols = colSum([6]);
    const r59S_cols = colSum([7]);
    const r59N = Object.values(r59N_cols).reduce((a, b) => a + b, 0);
    const r59S = Object.values(r59S_cols).reduce((a, b) => a + b, 0);
    const r59Tot = r59N + r59S;

    // 10-14 años: row 8 (N), row 9 (S)
    const r1014N_cols = colSum([8]);
    const r1014S_cols = colSum([9]);
    const r1014N = Object.values(r1014N_cols).reduce((a, b) => a + b, 0);
    const r1014S = Object.values(r1014S_cols).reduce((a, b) => a + b, 0);
    const r1014Tot = r1014N + r1014S;

    // 15-19 años: row 10 (N), row 11 (S)
    const r1519N_cols = colSum([10]);
    const r1519S_cols = colSum([11]);
    const r1519N = Object.values(r1519N_cols).reduce((a, b) => a + b, 0);
    const r1519S = Object.values(r1519S_cols).reduce((a, b) => a + b, 0);
    const r1519Tot = r1519N + r1519S;

    // 20-49 años: row 12 (N), row 13 (S)
    const r2049N_cols = colSum([12]);
    const r2049S_cols = colSum([13]);
    const r2049N = Object.values(r2049N_cols).reduce((a, b) => a + b, 0);
    const r2049S = Object.values(r2049S_cols).reduce((a, b) => a + b, 0);
    const r2049Tot = r2049N + r2049S;

    // 50-59 años: row 14 (N), row 15 (S)
    const r5059N_cols = colSum([14]);
    const r5059S_cols = colSum([15]);
    const r5059N = Object.values(r5059N_cols).reduce((a, b) => a + b, 0);
    const r5059S = Object.values(r5059S_cols).reduce((a, b) => a + b, 0);
    const r5059Tot = r5059N + r5059S;

    // 60 y más: row 16 (N), row 17 (S)
    const r60N_cols = colSum([16]);
    const r60S_cols = colSum([17]);
    const r60N = Object.values(r60N_cols).reduce((a, b) => a + b, 0);
    const r60S = Object.values(r60S_cols).reduce((a, b) => a + b, 0);
    const r60Tot = r60N + r60S;

    // Total Atendidos: row 18
    const totAtendN = m5N + r59N + r1014N + r1519N + r2049N + r5059N + r60N;
    const totAtendS = m5S + r59S + r1014S + r1519S + r2049S + r5059S + r60S;
    const totAtendTot = totAtendN + totAtendS;

    const fmtTooltip = (nCols: Record<number, number>, sCols: Record<number, number>) =>
      `Nuevas: Aux: ${nCols[1]}, Prof: ${nCols[2]}, Méd: ${nCols[3]}, Esp: ${nCols[4]} | Subsig: Aux: ${sCols[1]}, Prof: ${sCols[2]}, Méd: ${sCols[3]}, Esp: ${sCols[4]}`;

    const morbGroupMap: Record<number, any> = {
      0: { rowspan: 6, title: '< 5 AÑOS', nuevas: m5N, subs: m5S, total: m5Tot, is_menores5: true, tooltip: fmtTooltip(m5N_cols, m5S_cols) },
      1: { skip: true },
      2: { skip: true },
      3: { skip: true },
      4: { skip: true },
      5: { skip: true },
      6: { rowspan: 2, title: '5 A 9 AÑOS', nuevas: r59N, subs: r59S, total: r59Tot, tooltip: fmtTooltip(r59N_cols, r59S_cols) },
      7: { skip: true },
      8: { rowspan: 2, title: '10 A 14 AÑOS', nuevas: r1014N, subs: r1014S, total: r1014Tot, tooltip: fmtTooltip(r1014N_cols, r1014S_cols) },
      9: { skip: true },
      10: { rowspan: 2, title: '15 A 19 AÑOS', nuevas: r1519N, subs: r1519S, total: r1519Tot, tooltip: fmtTooltip(r1519N_cols, r1519S_cols) },
      11: { skip: true },
      12: { rowspan: 2, title: '20 A 49 AÑOS', nuevas: r2049N, subs: r2049S, total: r2049Tot, tooltip: fmtTooltip(r2049N_cols, r2049S_cols) },
      13: { skip: true },
      14: { rowspan: 2, title: '50 A 59 AÑOS', nuevas: r5059N, subs: r5059S, total: r5059Tot, tooltip: fmtTooltip(r5059N_cols, r5059S_cols) },
      15: { skip: true },
      16: { rowspan: 2, title: '60 Y MÁS', nuevas: r60N, subs: r60S, total: r60Tot, tooltip: fmtTooltip(r60N_cols, r60S_cols) },
      17: { skip: true },
      18: { rowspan: 1, title: 'TOTAL ATENDIDOS', nuevas: totAtendN, subs: totAtendS, total: totAtendTot, is_total: true },
    };

    // 7. Extraer morbilidad reference para cotejo en patologías
    let diarreasN = 0, diarreasS = 0, neumoniasN = 0, neumoniasS = 0, anemiasN = 0;
    let diabetesN = 0, diabetesS = 0, htaN = 0, htaS = 0, ercN = 0, ercS = 0;

    for (const r of registrosRaw) {
      const tipo = (r.tipo || '').toUpperCase().trim();
      const edad = parseInt(r.edad, 10) || 0;
      const isMenor5 = tipo === 'D' || tipo === 'M' || (tipo === 'A' && edad <= 4);

      for (let i = 1; i <= 20; i++) {
        const diagRaw = r[`diagnostico_${i}`] || '';
        if (!diagRaw.trim()) continue;
        const diag = cleanText(diagRaw);
        const cod = (r[`cod_${i}`] || '').toUpperCase().trim();
        let cond = (r[`cond_${i}`] || r.cond || 'N').toUpperCase().trim();
        if (cond !== 'N' && cond !== 'S') cond = 'N';

        if (isMenor5 && (diag.includes('DIARREA') || cod === 'A09.X')) {
          if (cond === 'N') diarreasN++; else diarreasS++;
        }
        if (isMenor5 && (diag.includes('NEUMONIA') || diag.includes('BRONCONEUMONIA'))) {
          if (cond === 'N') neumoniasN++; else neumoniasS++;
        }
        if (isMenor5 && diag.includes('ANEMIA')) {
          if (cond === 'N') anemiasN++;
        }
        if (diag.includes('DIABETES') || cod === 'E14.9' || diag === 'DM2') {
          if (cond === 'N') diabetesN++; else diabetesS++;
        }
        if (diag.includes('HIPERTENSION') || diag === 'HTA' || cod === 'I10.X') {
          if (cond === 'N') htaN++; else htaS++;
        }
        if (diag.includes('RENAL CRONICA') || diag.includes('ENFERMEDAD RENAL') || diag === 'ERC') {
          if (cond === 'N') ercN++; else ercS++;
        }
      }
    }

    const morbMap: Record<string, { val: number; key: string }> = {
      'Número de menores de 5 años con Diarrea': { val: diarreasN, key: 'diarreas_nuevas' },
      'Número de menores de 5 años con Diarrea que acuden a la cita de SEGUIMIENTO': { val: diarreasS, key: 'diarreas_subs' },
      'Número de menores de 5 años con Casos de Neumonía nuevos': { val: neumoniasN, key: 'neumonias_nuevas' },
      'Número de menores de 5 años con Casos de Neumonía en SEGUIMIENTO': { val: neumoniasS, key: 'neumonias_subs' },
      'Número de menores de 5 años con Síndrome Anémico Diagnosticado por Laboratorio': { val: anemiasN, key: 'anemias_nuevas' },
      'Número de de atenciones brindadas Nuevas de Diabetes Mellitus': { val: diabetesN, key: 'diabetes_nuevas' },
      'Número de de atenciones brindadas Subsiguientes de Diabetes Mellitus': { val: diabetesS, key: 'diabetes_subs' },
      'Número de de atenciones brindadas Nuevas de HTA': { val: htaN, key: 'hta_nuevas' },
      'Número de de atenciones brindadas Subsiguientes de HTA': { val: htaS, key: 'hta_subs' },
      'Número de de atenciones brindadas Nuevas de Enfermedad Renal Crónica': { val: ercN, key: 'erc_nuevas' },
      'Número de de atenciones brindadas Subsiguientes de Enfermedad Renal Crónica': { val: ercS, key: 'erc_subs' },
    };

    // 8. Build final Data
    const allRowsDef = [...ageRowsDef, ...progRowsDef];
    const finalData = allRowsDef.map((row, idx) => {
      const cols = results[idx] || { 1: 0, 2: 0, 3: 0, 4: 0 };
      const total = (cols[1] || 0) + (cols[2] || 0) + (cols[3] || 0) + (cols[4] || 0);
      const label = row.label;
      return {
        idx,
        label,
        cols,
        total,
        color: row.color || '',
        hidden: row.hidden || false,
        header: row.header || false,
        is_manual: row.is_manual || false,
        manual_key: row.manual_key || null,
        morbilidad_val: morbMap[label] ? morbMap[label].val : null,
        morbilidad_key: morbMap[label] ? morbMap[label].key : null,
        morb_group: morbGroupMap[idx] || null,
      };
    });

    return NextResponse.json({
      success: true,
      anos,
      meses,
      jornadas,
      profesiones,
      medicos: nombresMedicos,
      selectedAno: activeAno,
      selectedAnos: effectiveAnos,
      selectedMes: mes,
      selectedRango: rango,
      selectedFechaInicio: fechaInicio,
      selectedFechaFin: fechaFin,
      selectedJornada: jornada,
      selectedProf: profFilter,
      selectedMedico: medicoFilter,
      selectedSexo: sexoFilter,
      finalData,
    });
  } catch (error: any) {
    console.error('Error calculating AT2-r N report:', error);
    return NextResponse.json(
      { error: 'Error al generar el informe AT2-r N: ' + (error.message || error) },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      ano = '',
      mes = '',
      jornada = 'TODAS',
      prof = 'TODAS',
      medico = 'TODOS',
      sexo = 'AMBOS',
      manual_key = 'rehidratados',
      col1 = 0,
      col2 = 0,
      col3 = 0,
      col4 = 0,
    } = body;

    const settingKey = `at2rn_manual_${manual_key}_${ano}_${mes}_${jornada}_${prof}_${medico}_${sexo}`;
    const value = JSON.stringify({
      1: Number(col1) || 0,
      2: Number(col2) || 0,
      3: Number(col3) || 0,
      4: Number(col4) || 0,
    });

    await queryDatabase(
      `INSERT INTO settings (\`key\`, value, created_at, updated_at)
       VALUES (?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = NOW()`,
      [settingKey, value]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error saving manual data in AT2-r N:', error);
    return NextResponse.json(
      { error: 'Error al guardar el dato manual: ' + (error.message || error) },
      { status: 500 }
    );
  }
}
