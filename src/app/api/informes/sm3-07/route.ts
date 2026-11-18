import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';


function cleanText(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const MES_MAP: Record<string, number> = {
  ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4, MAYO: 5, JUNIO: 6,
  JULIO: 7, AGOSTO: 8, SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12
};

export const OBVERSO_ROWS = [
  { id: '401', code: 'F00-F09', label: 'TRAST. MENTALES ORGÁNICOS INCLUIDOS LOS TRASTORNOS SINTOMÁTICOS (DEMENCIAS)', diag: ['TRAST. MENTALES ORGANICOS', 'DEMENCIA', 'ALZHEIMER', 'F00', 'F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09'] },
  { id: '402', code: 'F10-F19', label: 'TRASTORNOS MENTALES Y DEL COMPORTAMIENTO DEBIDOS AL CONSUMO DE SUSTANCIAS PSICOTROPAS', diag: ['CONSUMO DE SUSTANCIAS', 'DROGAS', 'ALCOHOLISMO', 'TABAQUISMO', 'PSICOACTIVAS', 'SINDROME DEPENDENCIA DEL ALCOHOL', 'PROBLEMAS RELACIONADOS CON EL USO DEL ALCOHOL', 'TRASTORNOS MENTALES Y DEL COMPORTAMIENTO DEBIDO AL ALCOHOL', 'TRASTORNO DEBIDO A CONSUMO DE OTRAS DROGAS', 'TRASTORNOS MENTALES Y DEL COMPORTAMIENTO DEBIDOS AL CONSUMO DE SUSTANCIAS PSICOTROPAS'] },
  { id: '403', code: 'F20-F29', label: 'ESQUIZOFRENIA, TRASTORNO ESQUIZOTIPICO Y TRASTORNO DE IDEAS DELIRANTES', diag: ['ESQUIZOFRENIA', 'TRASTORNO ESQUIZOTIPICO', 'TRASTORNO DE IDEAS DELIRANTES', 'F20', 'F21', 'F22', 'F23', 'F24', 'F25', 'F26', 'F27', 'F28', 'F29'] },
  { id: '404', code: 'F30', label: 'TRANSTORNOS DEL HUMOR (EPISODIO MANIACO)', diag: ['TRANSTORNOS DEL HUMOR (EPISODIO MANIACO)', 'MANIACO', 'F30'] },
  { id: '405', code: 'F31', label: 'TASTORNOS DEL HUMOR AFECTIVO ( BIPOLAR)', diag: ['TASTORNOS DEL HUMOR AFECTIVO ( BIPOLAR)', 'BIPOLAR', 'TRASTORNO BIPOLAR', 'F31'] },
  { id: '406', code: 'F32', label: 'TRASTORNOS DEL HUMOR, EPISODIO DEPRESIVO', diag: ['TRASTORNOS DEL HUMOR, EPISODIO DEPRESIVO', 'EPISODIO DEPRESIVO', 'F32'] },
  { id: '407', code: 'F33-F39', label: 'TRASTORNO DEPRESIVO RECURRENTE, TRASTORNO SEL HUMOR (AFECTIVOS RECURREBTES), OTROS TRASTORNOS DE HUMOR AFECTIVOS OR ESPECIFICADOS.', diag: ['TRASTORNO DEPRESIVO RECURRENTE', 'HUMOR AFECTIVO', 'F33', 'F34', 'F38', 'F39'] },
  { id: '408', code: 'F40-F48', label: 'TRASTORNOS NEURÓTICOS, TRASTORNOS RELACIONADOS CON EL ESTRÉS Y TRASTORNOS SOMATOMORFOS', diag: ['TRASTORNOS NEUROTICOS', 'TRASTORNOS NEURÓTICOS, TRASTORNOS RELACIONADOS CON EL ESTRÉS Y TRASTORNOS SOMATOMORFOS', 'ESTRES', 'SOMATOMORFO', 'F40', 'F41', 'F42', 'F43', 'F44', 'F45', 'F48'] },
  { id: '409', code: 'F50-F59', label: 'SINDROME DEL COMPORTAMIENTO ASOCIADOS CON ALTERACIONES FISIOLOGICAS Y FACTORES FISICOS', diag: ['SINDROME DEL COMPORTAMIENTO ASOCIADOS CON ALTERACIONES FISIOLOGICAS', 'TRASTORNO ALIMENTARIO', 'ANOREXIA', 'BULIMIA', 'F50', 'F51', 'F52', 'F53', 'F54', 'F55', 'F59'] },
  { id: '410', code: 'F60-F69', label: 'TRASTORNOS DE LA PERSONALIDAD Y DEL COMPORTAMIENTO DEL ADULTO', diag: ['TRASTORNOS DE LA PERSONALIDAD', 'COMPORTAMIENTO DEL ADULTO', 'F60', 'F61', 'F62', 'F63', 'F64', 'F65', 'F66', 'F67', 'F68', 'F69'] },
  { id: '411', code: 'F70-F79', label: 'RETRASO MENTAL', diag: ['RETRASO MENTAL', 'DISCAPACIDAD INTELECTUAL', 'F70', 'F71', 'F72', 'F73', 'F74', 'F75', 'F76', 'F77', 'F78', 'F79'] },
  { id: '412', code: 'F80-F89', label: 'TRASTORNOS DEL DESARROLLO PSICOLÓGICO', diag: ['TRASTORNOS DEL DESARROLLO PSICOLOGICO', 'F80', 'F81', 'F82', 'F83', 'F84', 'F88', 'F89'] },
  { id: '413', code: 'F90-F98', label: 'TRASTORNO EMOCIONALES Y DEL COMPORTAMIENTO QUE APARECEN HABITUALMENTE EN LA NIÑEZ Y LA ADOLESCENCIA.', diag: ['TRASTORNO EMOCIONALES Y DEL COMPORTAMIENTO', 'TDAH', 'HIPERACTIVIDAD', 'SINDROME HIPERCINETICO', 'F90', 'F91', 'F92', 'F93', 'F94', 'F95', 'F98'] },
  { id: '414', code: 'F99', label: 'TRASTORNO MENTAL SIN ESPECIFICACIÓN', diag: ['TRASTORNO MENTAL SIN ESPECIFICACION', 'F99'] },
  { id: '415', code: 'G40', label: 'EPILEPSIA', diag: ['EPILEPSIA', 'G40'] },
  { id: '416', code: 'G41', label: 'ESTADO DE MAL EPILÉPTICO (STATUS) GRAN MAL, Y PEQUEÑO MAL, PARCIAL, COMPLEJO, OTROS, DE TIPO NO ESPECIFICADO, Y SE AGREGA ENTRE PARENTESIS ESTATUS.', diag: ['ESTADO DE MAL EPILEPTICO', 'STATUS', 'G41'] },
  { id: '417', code: 'X40-X49', label: 'OTROS SINTOMAS QUE INVOLUCRAN EL ESTADO EMOCIONAL IDEACION SUICIDA/TENDENCIA. ENVENENAMIENTO ACCIDENTAL POR, Y EXPOSICIÓN A SUSTANCIAS NOCIVAS (X40-X49)', diag: ['IDEACION SUICIDA', 'TENDENCIA SUICIDA', 'ENVENENAMIENTO ACCIDENTAL', 'X40', 'X41', 'X42', 'X43', 'X44', 'X45', 'X46', 'X47', 'X48', 'X49'] },
];

export const REVERSO_ROWS = [
  { id: '418', code: 'X40-X49', label: 'ENVENENAMIENTO O LESIÓN INTENSIONAL-ENVENENAMIENTO ACCIDENTAL POR, Y EXPOSICIÓN A SUSTANCIAS NOCIVAS.', diag: ['ENVENENAMIENTO O LESION INTENSIONAL', 'ENVENENAMIENTO ACCIDENTAL', 'X40', 'X41', 'X42', 'X43', 'X44', 'X45', 'X46', 'X47', 'X48', 'X49'], seccion: 'CAUSAS EXTERNAS' },
  { id: '419', code: 'X60-X69', label: 'ENVENENAMIENTO O LESIÓN INTERNACIONALMENTE AUTOINFLINGIDA, INTENTO DE SUICIDIO POR DIFERENTES MEDIOS.', diag: ['INTENTO DE SUICIDIO', 'AUTOINFLINGIDA', 'X60', 'X61', 'X62', 'X63', 'X64', 'X65', 'X66', 'X67', 'X68', 'X69'], seccion: 'CAUSAS EXTERNAS' },
  { id: '420', code: 'X70-X84', label: 'SUICIDIO Y LESIÓN INTERNACIONALMENTE AUTOINFLINGIDA POR DIFERENTES MEDIOS.', diag: ['SUICIDIO', 'AUTOINFLINGIDA', 'X70', 'X71', 'X72', 'X73', 'X74', 'X75', 'X76', 'X77', 'X78', 'X79', 'X80', 'X81', 'X82', 'X83', 'X84'], seccion: 'CAUSAS EXTERNAS' },
  { id: '421', code: 'X85-Y09', label: 'INCLUYE: HOMICIDIO. LESIONES OCASIONADAS POR OTRA PERSONA CON INTENTO DE LESIONAR O MATAR (INCLUYE HOMICIDIO)', diag: ['HOMICIDIO', 'AGRESION', 'LESIONES OCASIONADAS POR OTRA PERSONA', 'X85', 'X86', 'X87', 'X88', 'X89', 'X90', 'X91', 'X92', 'X93', 'X94', 'X95', 'X96', 'X97', 'X98', 'X99', 'Y00', 'Y01', 'Y02', 'Y03', 'Y04', 'Y05', 'Y06', 'Y07', 'Y08', 'Y09'], seccion: 'CAUSAS EXTERNAS' },
  { id: '422', code: 'Y07', label: 'SINDROME DE MALTRATO POR ESPOSO O PAREJA (QUIEN EJERCE ABUSO FISICO, SEXUAL, CRUELDAD MENTAL Y TORTURA)', diag: ['SINDROME DE MALTRATO POR ESPOSO O PAREJA', 'MALTRATO POR PAREJA', 'ABUSO POR PAREJA', 'ABUSO FISICO PAREJA'], seccion: 'MALTRATO' },
  { id: '423', code: 'T74.0', label: 'NEGLIGENCIA O ABANDONO (NIÑOS Y NIÑAS)', diag: ['NEGLIGENCIA', 'ABANDONO', 'T74.0'], seccion: 'MALTRATO' },
  { id: '424', code: 'T74.1', label: 'ABUSO FÍSICO', diag: ['ABUSO FISICO', 'T74.1'], seccion: 'MALTRATO' },
  { id: '425', code: 'T74.2', label: 'ABUSO SEXUAL', diag: ['ABUSO SEXUAL', 'T74.2'], seccion: 'MALTRATO' },
  { id: '426', code: 'T74.3', label: 'ABUSO PSICOLÓGICO', diag: ['ABUSO PSICOLOGICO', 'T74.3'], seccion: 'MALTRATO' },
  { id: '427', code: '', label: 'VIOLENCIA FÍSICA', diag: ['VIOLENCIA FISICA'], seccion: 'VIOLENCIA INTRAFAMILIAR' },
  { id: '428', code: '', label: 'VIOLENCIA SEXUAL', diag: ['VIOLENCIA SEXUAL'], seccion: 'VIOLENCIA INTRAFAMILIAR' },
  { id: '429', code: '', label: 'VIOLENCIA PSICOLÓGICA', diag: ['VIOLENCIA PSICOLOGICA'], seccion: 'VIOLENCIA INTRAFAMILIAR' },
  { id: '430', code: '', label: 'VIOLENCIA PATRIMONIAL / ECONÓMICA.', diag: ['VIOLENCIA PATRIMONIAL', 'VIOLENCIA ECONOMICA'], seccion: 'VIOLENCIA INTRAFAMILIAR' },
  { id: '431', code: 'Z20-Z22', label: 'CONTACTO CON Y EXPOSICIÓN A ENFERMEDADES TRANSMISIBLES (RELACIONADO A VIH, TB Y OTRAS TRANSMISIBLES)', diag: ['ENFERMEDADES TRANSMISIBLES', 'VIH', 'TB', 'TUBERCULOSIS', 'CONTACTO CON Y EXPOSICION', 'Z20', 'Z21', 'Z22'], seccion: 'PROBLEMAS SOCIALES Y OTROS' },
  { id: '432', code: 'Z55-Z65', label: 'PERSONAS CON RIESGO POTENCIAL PARA SU SALUD RELACIONADO CON CIRCUNSTANCIAS SOCIOECONOMICAS Y PSICOSOCIALES', diag: ['RIESGO POTENCIAL PARA SU SALUD', 'CIRCUNSTANCIAS SOCIOECONOMICAS', 'Z55', 'Z56', 'Z57', 'Z59', 'Z60', 'Z61', 'Z62', 'Z63', 'Z64', 'Z65'], seccion: 'PROBLEMAS SOCIALES Y OTROS' },
  { id: '433', code: 'Z63', label: 'OTROS PROBLEMAS RELACIONADOS CON EL GRUPO PRIMARIO DE APOYO', diag: ['OTROS PROBLEMAS RELACIONADOS CON EL GRUPO PRIMARIO DE APOYO', 'Z63'], seccion: 'PROBLEMAS SOCIALES Y OTROS' },
  { id: '434', code: 'Z70', label: 'CONSULTA RELACIONADA CON ACTITUD, CONDUCTA U ORIENTACION SEXUAL', diag: ['ACTITUD, CONDUCTA U ORIENTACION SEXUAL', 'ORIENTACION SEXUAL', 'Z70'], seccion: 'PROBLEMAS SOCIALES Y OTROS' },
];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const cachedPeriodos = await getCachedPeriodos();
    const anos = cachedPeriodos.anos.map(Number).filter(Boolean);
    if (!anos.length) anos.push(new Date().getFullYear());

    const ano = parseInt(searchParams.get('ano') || '', 10) || anos[0];

    const meses = cachedPeriodos.mesesPorAno[String(ano)] || ['ENERO'];

    const mes = (searchParams.get('mes') || '').toUpperCase() || meses[meses.length - 1];
    const jornada = searchParams.get('jornada') || 'TODAS';
    const lado = searchParams.get('lado') || 'obverso';

    const diagCatalog = lado === 'reverso' ? REVERSO_ROWS : OBVERSO_ROWS;

    const textLookup: Record<string, string> = {};
    diagCatalog.forEach(row => {
      row.diag.forEach(term => {
        const norm = cleanText(term);
        if (norm) textLookup[norm] = row.id;
      });
    });

    let whereSql = 'ano = ? AND mes = ?';
    const params: any[] = [ano, mes];
    if (jornada !== 'TODAS') {
      whereSql += ' AND jornada = ?';
      params.push(jornada);
    }

    const rawData = await queryDatabase(
      `SELECT fecha, sexo, edad, tipo, cond, prof,
              cod_1, cond_1, diagnostico_1,
              cod_2, cond_2, diagnostico_2,
              cod_3, cond_3, diagnostico_3,
              cod_4, cond_4, diagnostico_4,
              cod_5, cond_5, diagnostico_5,
              cod_6, cond_6, diagnostico_6,
              cod_7, cond_7, diagnostico_7
       FROM registros_globales
       WHERE ${whereSql}`,
      params
    );

    const resultsByCode: Record<string, number[]> = {};
    diagCatalog.forEach(row => {
      resultsByCode[row.id] = new Array(41).fill(0); // 1-indexed to 40
    });

    const monthNum = MES_MAP[mes] || 0;

    (rawData as any[]).forEach(r => {
      if (typeof r.fecha === 'string' && r.fecha.includes('/')) {
        const parts = r.fecha.split('/');
        if (parts.length === 3) {
          const m = parseInt(parts[1], 10);
          const y = parseInt(parts[2], 10);
          if (m !== monthNum || y !== ano) return;
        }
      }

      const sexo = (r.sexo || '').toUpperCase().trim() === 'H' ? 'H' : 'M';
      const t = (r.tipo || 'A').toUpperCase().trim();
      const e = parseInt(r.edad, 10) || 0;

      let ageIdx = 0;
      if (t === 'D' || t === 'M' || (t === 'A' && e < 1)) {
        ageIdx = 1;
      } else if (t === 'A') {
        if (e >= 1 && e <= 4) ageIdx = 2;
        else if (e >= 5 && e <= 9) ageIdx = 3;
        else if (e >= 10 && e <= 14) ageIdx = 4;
        else if (e >= 15 && e <= 19) ageIdx = 5;
        else if (e >= 20 && e <= 24) ageIdx = 6;
        else if (e >= 25 && e <= 39) ageIdx = 7;
        else if (e >= 40 && e <= 59) ageIdx = 8;
        else if (e >= 60) ageIdx = 9;
      }

      if (ageIdx === 0) return;

      for (let i = 1; i <= 7; i++) {
        const rawDiag = r[`diagnostico_${i}`];
        if (!rawDiag) continue;

        let finalCod = '';
        const normDiag = cleanText(rawDiag);

        if (textLookup[normDiag]) {
          finalCod = textLookup[normDiag];
        } else {
          for (const [term, code] of Object.entries(textLookup)) {
            if (term.length > 4 && normDiag.includes(term)) {
              finalCod = code;
              break;
            }
          }
        }

        if (!finalCod) continue;

        // Restriction on under-5
        const p = cleanText(r.prof);
        const isSpecialist = ['PSIQUIATRA', 'PSICOLOGIA', 'PSICOLOGO', 'PSIQUIATRIA'].some(s => p.includes(s));
        const exemptCodes = ['151', '152', '422', '423', '424', '425', '426', '427', '428', '429', '430', '431', '432', '433', '434'];

        if ((ageIdx === 1 || ageIdx === 2) && !isSpecialist && !exemptCodes.includes(finalCod)) {
          continue;
        }

        let cond = (r[`cond_${i}`] || '').toUpperCase().trim();
        if (!cond) cond = (r.cond || '').toUpperCase().trim();

        const isN = cond === 'N';
        const isS = cond === 'S';
        if (!isN && !isS) continue;

        const subCol = sexo === 'H' ? (isN ? 1 : 3) : (isN ? 2 : 4);
        const targetCol = (ageIdx - 1) * 4 + subCol;

        if (resultsByCode[finalCod]) {
          resultsByCode[finalCod][targetCol]++;
        }
      }
    });

    // Compute row totals and total general
    const totalGeneral = new Array(41).fill(0);

    Object.entries(resultsByCode).forEach(([code, counts]) => {
      for (let i = 1; i <= 36; i++) {
        if (counts[i] === 0) continue;
        const subOffset = (i - 1) % 4; // 0=N-H, 1=N-M, 2=S-H, 3=S-M
        const targetTotalCol = 36 + (subOffset + 1);
        counts[targetTotalCol] += counts[i];
        totalGeneral[i] += counts[i];
        totalGeneral[targetTotalCol] += counts[i];
      }
    });

    const finalData = diagCatalog.map(row => ({
      id: row.id,
      code: row.code,
      label: row.label,
      cols: resultsByCode[row.id] || new Array(41).fill(0),
      seccion: (row as any).seccion || '',
    }));

    return NextResponse.json({
      anos,
      ano,
      meses,
      mes,
      jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'FIN DE SEMANA'],
      jornada,
      lado,
      finalData,
      totalGeneral,
    });
  } catch (error: any) {
    console.error('Error in SM3-07 API:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
