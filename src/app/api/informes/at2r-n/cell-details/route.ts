import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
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

    const ano = searchParams.get('ano') || '';
    const mes = searchParams.get('mes') || '';
    const jornada = searchParams.get('jornada') || 'TODAS';
    const profFilter = searchParams.get('prof') || 'TODAS';
    const medicoFilter = searchParams.get('medico') || 'TODOS';
    const sexoFilter = searchParams.get('sexo') || 'AMBOS';
    const rowIdx = parseInt(searchParams.get('row_idx') || '0', 10);
    const colIdx = parseInt(searchParams.get('col_idx') || '0', 10);

    const whereConditions: string[] = ['ano = ?', 'mes = ?'];
    const queryParams: any[] = [ano, mes];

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

    const registrosRaw = await queryDatabase<any>(
      `SELECT id, fecha, prof, medico, edad, tipo, cond, sexo, referido_de,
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

    // Optimización de rendimiento: Filtrar previamente por columna de profesión (colIdx)
    const registrosFiltrados = registrosRaw.filter(r => resolveColumnaProfesion(r.prof, r.medico) === colIdx);

    const isAgeRow = rowIdx < 22;
    const diagnosticosRaw: any[] = [];

    // Solo descomponer diagnósticos si la fila consultada realmente es un programa de diagnóstico
    if (!isAgeRow) {
      for (const reg of registrosFiltrados) {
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
            fecha: reg.fecha,
            edad: Number(reg.edad) || 0,
            tipo: reg.tipo || '',
            sexo: reg.sexo || '',
            cond: reg.cond || '',
            original_record: reg,
          });
        }
      }
    }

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
      { label: 'TOTAL PACIENTES ATENDIDOS', sum: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17] },
      { label: 'No. Atenciones de mujeres', match: (r: any) => (r.sexo || '').toUpperCase().trim() === 'M' },
      { label: 'No. Atenciones de hombres', match: (r: any) => (r.sexo || '').toUpperCase().trim() === 'H' },
      { label: 'Total atenciones a mujeres y hombres', sum: [19, 20] },
      { label: 'No. Consultas espontaneas', diff: [24, 23] },
      {
        label: 'No. Consultas referidas',
        match: (r: any) =>
          Boolean(r.referido_de && String(r.referido_de).trim() !== '') ||
          [1, 2, 3, 4, 5, 6, 7].some(
            i => cleanText(r[`diagnostico_${i}`]) === 'REFERENCIAS RECIBIDAS'
          ),
      },
      { label: 'TOTAL DE CONSULTAS', sum: [21] },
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
      { label: 'Numero de Atenciones del Recién Nacido para Control Temprano antes de los 5 dias', match_atencion: (r: any) => String(r.tipo || '').toUpperCase().trim() === 'D' && Number(r.edad) < 5 },
      { label: 'No. De niños/as menores de 5 años con diarrea nuevo', diag: ['DIARREAS', 'DIARREAS CON DESHIDRATACION', 'DIARREAS SIN SANGRE'], cond: 'N', age_max: 4 },
      { label: 'No. De niños/as menores de 5 años con diarrea que acuden a cita de seguimiento', diag: ['DIARREAS', 'DIARREAS CON DESHIDRATACION', 'DIARREAS SIN SANGRE'], cond: 'S', age_max: 4 },
      { label: 'No. De Niños/as menores de 5 años con deshidratación rehidratados en la US', diag: 'REHIDRATACION ORAL', age_max: 4, is_manual: true },
      { label: 'No. De Niños/as menores de 5 años con casos de Neumonía nuevos en el año', diag: ['NEUMONIAS', 'NEUMONIAS/BRONCONEUMONIAS'], cond: 'N', age_max: 4 },
      { label: 'No. De Niños/as menores de 5 años con Neumonía que acuden a su cita de Seguimiento', diag: ['NEUMONIAS', 'NEUMONIAS/BRONCONEUMONIAS'], cond: 'S', age_max: 4 },
      { label: 'No. de niños/as menores de 5 años con algun grado de Síndrome anémico diagnosticado', diag: 'ANEMIAS', cond: 'N', age_max: 4 },
      { label: 'Número de menores de 5 años con crecimiento adecuado (Gráficas peso/talla y talla/edad)', diff: [27, 37, 39, 40, 41] },
      { label: 'Número de menores de 5 años sin desnutrición crónica (Gráfica talla/edad)', diff: [27, 37, 39, 40, 41] },
      { label: 'Número de menores de 5 años con baja talla y baja talla severa (Gráfica talla/edad)', match: (r: any) => ['BAJA TALLA', 'BAJA TALLA SEVERA', 'TALLA BAJA', 'TALLA BAJA SEVERA'].includes(cleanText(r.diagnostico)) && (r.tipo === 'D' || r.tipo === 'M' || (r.tipo === 'A' && Number(r.edad) < 5)) },
      { label: 'Número de menores de 5 años sin desnutrición aguda ni sobrepeso/obesidad (Gráfica peso/talla)', diff: [27, 37, 39, 40, 41] },
      { label: 'Número de menores de 5 años emaciados y severamente emaciados (Gráfica peso/talla)', match: (r: any) => ['DESNUTRICION AGUDA', 'DESNUTRICION AGUDA SEVERA', 'EMACIADO', 'EMACIADO SEVERO'].includes(cleanText(r.diagnostico)) && (r.tipo === 'D' || r.tipo === 'M' || (r.tipo === 'A' && Number(r.edad) < 5)) },
      { label: 'Número de menores de 5 años con sobrepeso y obesidad (Gráfica peso para la Longitud/Talla mayor o igual a +2 DE)', diag: ['OBESIDAD', 'SOBREPESO', 'OBESIDAD SEVERA'], age_max: 4 },
      { label: 'Número de menores de 5 años con crecimiento inadecuado persistente (en 2 controles sucesivos) en el mes.', diag: ['CRECIMIENTO INADECUADO', 'CRECIMIENTO INADECUADO PERSISTENTE'], age_max: 4 },
      { label: 'Número de menores de 5 años con Discapacidad Nuevos', diag: ['DISCAPACIDAD', 'DISCAPACITADO', 'DISCAPACIDAD NUEVO'], cond: 'N', age_max: 4 },
      { label: 'Número de menores de 5 años con Probable Alteración del Desarrollo', diag: ['PROBABLE ALTERACION DEL DESARROLLO', 'ALTERACION DEL DESARROLLO'], age_max: 4 },
      { label: 'Total de menores de 5 años Atendidos', sum_rows: [27] },
      { label: 'Número de mujeres atendidas que se les entrego Anticonceptivo Oral Combinado', diag: ['ANTICONCEPTIVO ORAL COMBINADO', 'ACO COMBINADO', 'ANTICONCEPTIVO ORAL 1 CICLO', 'ANTICONCEPTIVO ORAL 3 CICLO', 'ANTICONCEPTIVO ORAL 6 CICLO'] },
      { label: 'Número de mujeres atendidas que se les entregó Anticonceptivos Orales con Progestina sola', diag: ['ANTICONCEPTIVOS ORALES CON PROGESTINA SOLA', 'ACO CON PROGESTINA'] },
      { label: 'Número de mujeres que se les aplicó inyectables trimestral', diag: ['MUJERES QUE SE LES APLICO INYECTABLES TRIMESTRAL', 'DEPO PROVERAS APLICADAS', 'INYECTABLE TRIMESTRAL', 'METODO INYECTABLE TRIMESTRAL'] },
      { label: 'Número de mujeres que se les aplicó autoinyectables trimestral', diag: 'MUJERES QUE SE LES APLICO AUTOINYECTABLES TRIMESTRAL' },
      { label: 'Número de DIU con cobre insertados', diag: ['DIU CON COBRE INSERTADOS', 'DIU INSERTADOS', 'DIU CON COBRE'] },
      { label: 'Número de DIU con levonorgestrel insertados', diag: ['DIU CON LEVONORGESTREL INSERTADOS', 'DIU CON LEVONORGESTREL', 'DIU LNG', 'MIRENA'] },
      { label: 'Número de mujeres que se les insertó Implante con levonorgestrel 5 años (JADELLE)', diag: 'INSERCION DE IMPLANTE CON LEVONORGESTREL 5 ANOS (JADELLE)' },
      { label: 'Número de mujeres que se les insertó Implante con Etonogestrel 3 años (NXT)', diag: ['INSERCION DE IMPLANTE CON ETONOGESTREL 3 ANOS (NXT)', 'IMPLANTE SUB DERMICO', 'IMPLANTE CON ETONOGESTREL', 'NXT'] },
      { label: 'Número de mujeres que se les retiró implante', diag: ['RETIRO DE IMPLANTE', 'RETIRO IMPLANON'] },
      { label: 'Número de mujeres que se les retiró DIU', diag: 'RETIRO DE DIU' },
      {
        label: 'Detección de Cáncer Cérvico Uterino',
        match: (r: any) => ccuDiags.includes(cleanText(r.diagnostico)),
      },
      { label: 'Número de consejerías de planificación familiar brindadas', diag: ['CONSEJERIAS DE PLANIFICACION FAMILIAR BRINDADAS', 'CONSEJERIA PF/EMB/ZIKA', 'CONSEJERIA EN PLANIFICACION FAMILIAR'] },
      { label: 'Número de mujeres que se les realizó AQV Ambulatoria', diag: ['AQV AMBULATORIA MUJERES', 'AQV REALIZADOS', 'AQV'] },
      { label: 'Número de hombres que se les realizó AQV Ambulatoria', diag: ['AQV AMBULATORIA HOMBRES', 'VASECTORMIAS REALIZADAS'] },
      { label: 'Número de mujeres que se les brindó PAE', diag: 'PAE' },
      { label: 'Número de personas atendidas que se les entregó condones', diag: ['CONDONES ENTREGADOS', 'CONDONES 10 UNIDADES', 'CONDONES 30 UNIDADES', 'CONDONES'] },
      { label: 'Número de mujeres atendidas por aborto ambulatorio', diag: ['ABORTO AMBULATORIO', 'AMEU REALIZADAS'] },
      {
        label: 'Atención Prenatal NUEVA en las edades de 10 a 19 años (Adolescentes)',
        match: (r: any) => {
          if (r.tipo !== 'A' || Number(r.edad) < 10 || Number(r.edad) > 19) return false;
          const cond = (r.cond_diag || '').toUpperCase().trim();
          if (cond !== 'N') return false;
          const diagClean = cleanText(r.diagnostico);
          return diagClean.includes('ATENCION PRENATAL') || diagClean.includes('PRENATAL');
        },
      },
      {
        label: 'Atención Prenatal NUEVA en las primeras 12 Semanas de Gestación',
        match: (r: any) => {
          const diag = cleanText(r.diagnostico);
          return diag.includes('ATENCION PRENATAL') && diag.includes('ANTES') && (r.cond_diag || '').toUpperCase().trim() === 'N';
        },
      },
      {
        label: 'Atención prenatal NUEVA después de las 12 semanas de gestación',
        match: (r: any) => {
          const diag = cleanText(r.diagnostico);
          return diag.includes('ATENCION PRENATAL') && diag.includes('DESPUES') && (r.cond_diag || '').toUpperCase().trim() === 'N';
        },
      },
      {
        label: 'Total de atenciones prenatales subsiguientes',
        match: (r: any) => {
          const diag = cleanText(r.diagnostico);
          return diag.includes('ATENCION PRENATAL') && (r.cond_diag || '').toUpperCase().trim() === 'S';
        },
      },
      {
        label: 'Número de atenciones puerperales entre los 3 a 7 días',
        match: (r: any) => {
          const diag = cleanText(r.diagnostico);
          return diag.includes('ATENCION PUERPERAL') && diag.includes('PRIMEROS 7') && ['N', 'S'].includes((r.cond_diag || '').toUpperCase().trim());
        },
      },
      {
        label: 'Número de Atenciones puerperales después de los 7 días',
        match: (r: any) => {
          const diag = cleanText(r.diagnostico);
          return diag.includes('ATENCION PUERPERAL') && diag.includes('DESPUES DE LOS 7') && ['N', 'S'].includes((r.cond_diag || '').toUpperCase().trim());
        },
      },
      {
        label: 'Controles Puerperales',
        sum_rows: [66, 67],
      },
      { label: 'Número de atenciones por Violencia Sexual', diag: ['VIOLENCIA SEXUAL', 'ABUSO SEXUAL'] },
      {
        label: 'Número de atencion de adolescentes de 10 a 19 años mujeres',
        match_atencion: (r: any) => r.tipo === 'A' && Number(r.edad) >= 10 && Number(r.edad) <= 19 && (r.sexo || '').toUpperCase().trim() === 'M' && !isPrenatalNuevaRecord(r),
      },
      {
        label: 'Número de atencion de adolescentes de 10 a 19 años varones',
        match_atencion: (r: any) => r.tipo === 'A' && Number(r.edad) >= 10 && Number(r.edad) <= 19 && (r.sexo || '').toUpperCase().trim() === 'H',
      },
      { label: 'Detección de Casos presuntivos de Tuberculosis', diag: ['DETECCION DE CASOS PRESUNTIVOS DE TUBERCULOSIS', 'CASO PRESUNTIVO DE TUBERCULOSIS', 'SINTOMATICO RESPIRATORIO'], cond: 'N' },
      { label: 'Número de atenciones brindadas Nuevas de Diabetes Mellitus', diag: ['DIABETES', 'DIABETES MELLITUS', 'DM2', 'DIABETES MELLITUS TIPO 2'], cond: 'N' },
      { label: 'Número de atenciones brindadas Subsiguientes de Diabetes Mellitus', diag: ['DIABETES', 'DIABETES MELLITUS', 'DM2', 'DIABETES MELLITUS TIPO 2'], cond: 'S' },
      { label: 'Número de atenciones brindadas Nuevas de Hipertensión Arterial', diag: ['ATENCIONES BRINDADAS NUEVAS DE HIPERTENSION ARTERIAL', 'HIPERTENSION ARTERIAL'], cond: 'N' },
      { label: 'Número de atenciones brindadas Subsiguientes de Hipertensión Arterial', diag: ['ATENCIONES BRINDADAS SUBSIGUIENTES DE HIPERTENSION ARTERIAL', 'HIPERTENSION ARTERIAL'], cond: 'S' },
      { label: 'Número de atenciones brindadas Nuevas de Enfermedad Renal Crónica', diag: ['ENFERMEDAD RENAL CRONICA', 'ERC'], cond: 'N' },
      { label: 'Número de atenciones brindadas Subsiguientes de Enfermedad Renal Crónica', diag: ['ENFERMEDAD RENAL CRONICA', 'ERC'], cond: 'S' },
      { label: 'Número de atenciones brindadas Nuevas de Cáncer Cérvico Uterino', diag: ['CANCER DE CERVIX', 'CCU', 'CANCER CCU', 'CANCER CERVICO UTERINO'], cond: 'N' },
      { label: 'Número de atenciones brindadas Subsiguientes de Cáncer Cérvico Uterino', diag: ['CANCER DE CERVIX', 'CCU', 'CANCER CCU', 'CANCER CERVICO UTERINO'], cond: 'S' },
      {
        label: 'Número de atenciones brindadas Nuevas de Cáncer Priorizados',
        match: (r: any) => cleanText(r.diagnostico).includes('CANCER') && (r.cond_diag || '').toUpperCase().trim() === 'N',
      },
      {
        label: 'Número de atenciones brindadas Subsiguientes de Cáncer Priorizados',
        match: (r: any) => cleanText(r.diagnostico).includes('CANCER') && (r.cond_diag || '').toUpperCase().trim() === 'S',
      },
      {
        label: 'Número de atenciones por psicología-psiquiatría',
        match_atencion: (r: any) => cleanText(r.prof).includes('PSICOLOG') || cleanText(r.prof).includes('PSIQ'),
      },
      { label: 'Número de atenciones brindadas a Migrantes Irregulares', diag: 'MIGRANTES IRREGULARES' },
      { label: 'Número de atenciones brindadas a Migrantes hondureños retornados', diag: 'MIGRANTES HONDURENOS RETORNADOS' },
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

    const allRows = [...ageRowsDef, ...progRowsDef];
    const targetRow = allRows[rowIdx];
    if (!targetRow) {
      return NextResponse.json({ error: 'Concepto no encontrado' }, { status: 404 });
    }

    const numAgeRows = ageRowsDef.length;

    const resolveRecordsForRow = (rIdx: number): any[] => {
      const row = allRows[rIdx];
      if (!row) return [];

      if (row.sum) {
        const map = new Map<number, any>();
        for (const srcIdx of row.sum) {
          const sub = resolveRecordsForRow(srcIdx);
          for (const item of sub) map.set(item.id, item);
        }
        return Array.from(map.values());
      }

      if (row.sum_rows) {
        const map = new Map<number, any>();
        for (const srcIdx of row.sum_rows) {
          const sub = resolveRecordsForRow(srcIdx);
          for (const item of sub) map.set(item.id, item);
        }
        return Array.from(map.values());
      }

      if (row.diff) {
        const baseIdx = row.diff[0];
        const base = resolveRecordsForRow(baseIdx);
        const excludedIds = new Set<number>();
        for (let i = 1; i < row.diff.length; i++) {
          const sub = resolveRecordsForRow(row.diff[i]);
          for (const s of sub) excludedIds.add(s.id);
        }
        return base.filter(r => !excludedIds.has(r.id));
      }

      const isProgRow = rIdx >= numAgeRows;
      const recordsMap = new Map<number, any>();

      if (row.match) {
        if (isProgRow) {
          for (const d of diagnosticosRaw) {
            if (recordsMap.has(d.reg_id)) continue;
            if (row.match(d)) {
              recordsMap.set(d.reg_id, d.original_record);
            }
          }
        } else {
          for (const r of registrosFiltrados) {
            if (row.match(r)) {
              recordsMap.set(r.id, r);
            }
          }
        }
      } else if (row.match_atencion) {
        for (const r of registrosFiltrados) {
          if (row.match_atencion(r)) {
            recordsMap.set(r.id, r);
          }
        }
      } else if (row.code || row.diag) {
        for (const d of diagnosticosRaw) {
          if (recordsMap.has(d.reg_id)) continue;
          const c = resolveColumnaProfesion(d.prof, d.medico);
          if (c !== colIdx) continue;

          let match = false;
          if (row.diag) {
            const diags = Array.isArray(row.diag) ? row.diag : [row.diag];
            const cleanTargetDiags = diags.map((dg: string) => cleanText(dg));
            if (cleanTargetDiags.includes(cleanText(d.diagnostico))) match = true;
          } else if (row.code) {
            const codes = Array.isArray(row.code) ? row.code : [row.code];
            if (codes.includes(d.cod)) match = true;
          }

          if (match && row.cond) {
            if ((d.cond_diag || '').toUpperCase().trim() !== row.cond) match = false;
          }
          if (match && row.age_max !== undefined) {
            if (String(d.tipo).toUpperCase() === 'A' && Number(d.edad) > row.age_max) match = false;
          }

          if (match) {
            recordsMap.set(d.reg_id, d.original_record);
          }
        }
      }

      return Array.from(recordsMap.values());
    };

    const matchingRecords = resolveRecordsForRow(rowIdx);

    // Group by medico
    const medicosMap = new Map<string, { medico: string; profesion: string; count: number; fechas: Map<string, number> }>();

    for (const r of matchingRecords) {
      const medicoName = (r.medico || '').trim() || 'NO ESPECIFICADO';
      const prof = r.prof || 'Sin Profesión';
      const fechaStr = r.fecha ? new Date(r.fecha).toISOString().slice(0, 10).split('-').reverse().join('/') : 'SIN FECHA';

      if (!medicosMap.has(medicoName)) {
        medicosMap.set(medicoName, {
          medico: medicoName,
          profesion: prof,
          count: 0,
          fechas: new Map<string, number>(),
        });
      }

      const entry = medicosMap.get(medicoName)!;
      entry.count++;
      entry.fechas.set(fechaStr, (entry.fechas.get(fechaStr) || 0) + 1);
    }

    const groupedByMedico = Array.from(medicosMap.values())
      .map(m => ({
        medico: m.medico,
        profesion: m.profesion,
        count: m.count,
        fechas: Array.from(m.fechas.entries())
          .map(([fecha, count]) => ({ fecha, count }))
          .sort((a, b) => {
            if (a.fecha === 'SIN FECHA') return 1;
            if (b.fecha === 'SIN FECHA') return -1;
            const pa = a.fecha.split('/');
            const pb = b.fecha.split('/');
            return `${pa[2]}-${pa[1]}-${pa[0]}`.localeCompare(`${pb[2]}-${pb[1]}-${pb[0]}`);
          }),
      }))
      .sort((a, b) => b.count - a.count);

    const colNames: Record<number, string> = {
      1: 'ENFERMERAS AUXILIARES',
      2: 'PROFESIONAL / NUTRICIÓN / PSICOLOGÍA',
      3: 'MÉDICO GENERAL',
      4: 'MÉDICO ESPECIALISTA',
    };

    return NextResponse.json({
      concepto: targetRow.label,
      columna_nombre: colNames[colIdx] || `Columna ${colIdx}`,
      total_registros: matchingRecords.length,
      medicos: groupedByMedico,
    });
  } catch (error: any) {
    console.error('Error in AT2-r N cell details:', error);
    return NextResponse.json(
      { error: 'Error al obtener los detalles de la casilla: ' + (error.message || error) },
      { status: 500 }
    );
  }
}
