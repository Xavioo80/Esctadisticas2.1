import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';


function normalizeForMatch(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    let ano = (searchParams.get('ano') || '').trim();
    let mes = (searchParams.get('mes') || '').trim().toUpperCase();
    const jornada = (searchParams.get('jornada') || 'TODAS').trim().toUpperCase();

    // Obtener periodos cacheados en memoria (Loose Index Scan en ~2ms)
    const cachedPeriodos = await getCachedPeriodos();
    const anos = cachedPeriodos.anos;

    if ((!ano || (anos.length > 0 && !anos.includes(ano))) && anos.length > 0) {
      ano = anos[0];
    } else if (!ano) {
      ano = '2026';
    }

    const meses = cachedPeriodos.mesesPorAno[ano] || [
      'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
      'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
    ];

    if ((!mes || (meses.length > 0 && !meses.includes(mes))) && meses.length > 0) {
      mes = meses[meses.length - 1] || 'ENERO';
    } else if (!mes) {
      mes = 'ENERO';
    }

    const jornadas = cachedPeriodos.jornadas;

    const whereConditions: string[] = ['ano = ?', 'mes = ?'];
    const queryParams: any[] = [ano, mes];

    if (jornada !== 'TODAS') {
      whereConditions.push('jornada = ?');
      queryParams.push(jornada);
    }

    const whereSql = whereConditions.join(' AND ');

    let rawData = await queryDatabase<any>(
      `SELECT cod, diagnostico, cond_diagnostico, sexo, edad, tipo
       FROM informes
       WHERE ${whereSql}`,
      queryParams
    );

    if (rawData.length === 0) {
      // Fallback a registros_globales desplegando los campos diagnostico_1..7
      const rgConditions = ['ano = ?', 'mes = ?'];
      const rgParams: any[] = [ano, mes];
      if (jornada !== 'TODAS') {
        rgConditions.push('jornada = ?');
        rgParams.push(jornada);
      }

      const rgRows = await queryDatabase<any>(
        `SELECT id, sexo, edad, tipo, cond,
                diagnostico_1, cod_1, cond_1,
                diagnostico_2, cod_2, cond_2,
                diagnostico_3, cod_3, cond_3,
                diagnostico_4, cod_4, cond_4,
                diagnostico_5, cod_5, cond_5,
                diagnostico_6, cod_6, cond_6,
                diagnostico_7, cod_7, cond_7
         FROM registros_globales
         WHERE ${rgConditions.join(' AND ')}`,
        rgParams
      );

      const unrolled: any[] = [];
      for (const rg of rgRows) {
        for (let i = 1; i <= 7; i++) {
          const d = (rg[`diagnostico_${i}`] || '').trim();
          if (!d) continue;
          const c = (rg[`cond_${i}`] || rg.cond || 'N').trim().toUpperCase();
          unrolled.push({
            cod: (rg[`cod_${i}`] || '').trim(),
            diagnostico: d,
            cond_diagnostico: c === 'S' ? 'S' : 'N',
            sexo: rg.sexo,
            edad: rg.edad,
            tipo: rg.tipo,
          });
        }
      }
      rawData = unrolled;
    }

    const rowsDef: any[] = [
      { label: 'FIEBRE TIFOIDEA Y PARATIFOIDEA', code: 'A.01.0', diag: 'FIEBRE TIFOIDEA Y PARATIFOIDEA' },
      { label: 'FIEBRE DE ORIGEN DESCONOCIDO', diag: 'FIEBRE DE ORIGEN DESCONOCIDO' },
      { label: 'DISENTERIA', diag: ['DISENTERIA', 'DISENTERIA BACILAR', 'DISENTERIA AMEBIANA'] },
      { label: 'DIARREAS', code: 'A09.X', diag: ['DIARREAS', 'DIARREAS CON DESHIDRATACION', 'DIARREAS SIN DESHIDRATACION'] },
      { label: 'TUBERCULOSIS', code: 'J16.4', diag: 'TUBERCULOSIS' },
      { label: 'HEPATITIS INFECCIOSA', code: 'B15.9', diag: 'HEPATITIS INFECCIOSA' },
      { label: 'DIFTERIA', code: 'A36.9', diag: 'DIFTERIA' },
      { label: 'TOSFERINA', code: 'A37.9', diag: 'TOSFERINA' },
      { label: 'INFECCION MENINGOCOCICA', diag: 'INFECCION MENINGOCOCICA' },
      { label: 'TETANO NEONATORUM', code: 'A33.X', diag: 'TETANO NEONATORUM' },
      { label: 'POLIOMIELITIS AGUDA', code: 'A80.9', diag: 'POLIOMIELITIS AGUDA' },
      { label: 'SARAMPION', code: 'B05.9', diag: 'SARAMPION' },
      { label: 'RUBEOLA', code: 'B06.9', diag: 'RUBEOLA' },
      { label: 'SOSP. DENGUE SIN SIGNOS DE ALARMA', code: 'A90.X', diag: ['SOSP. DENGUE SIN SIGNOS DE ALARMA', 'DENGUE SIN SIGNOS DE ALARMA', 'DSSA', 'D.S.S.A', 'SOSPECHA DENGUE SIN SIGNOS DE ALARMA', 'DENGUE S.S.A'] },
      { label: 'SOSP. DENGUE CON SIGNOS DE ALARMA', diag: ['SOSP. DENGUE CON SIGNOS DE ALARMA', 'DENGUE CON SIGNOS DE ALARMA', 'DCSA', 'D.C.S.A', 'SOSPECHA DENGUE CON SIGNOS DE ALARMA', 'DENGUE C.S.A'] },
      { label: 'DENGUE GRAVE', diag: 'DENGUE GRAVE' },
      { label: 'ZIKA', diag: 'ZIKA' },
      { label: 'CHIKUNGUNYA', diag: 'CHIKUNGUNYA' },
      { label: 'LUMBALGIA', diag: 'LUMBALGIA' },
      { label: 'HEMORROIDES', diag: 'HEMORROIDES' },
      { label: 'MALARIA', code: 'B54.X', diag: 'MALARIA' },
      { label: 'LEISHMANIASIS CUTANEA', code: 'B55.1', diag: 'LEISHMANIASIS CUTANEA' },
      { label: 'SIFILIS', code: 'A53.9', diag: 'SIFILIS' },
      { label: 'GONORREA', code: 'A54.9', diag: 'GONORREA' },
      { label: 'MICOSIS', diag: 'MICOSIS' },
      { label: 'VIH', diag: ['VIH', 'VIH-SIDA', 'VIH POSITIVO'] },
      { label: 'PARASITOSIS INTESTINAL', diag: 'PARASITOSIS INTESTINAL' },
      { label: 'TUMORES MALIGNOS', diag: 'TUMORES MALIGNOS' },
      { label: 'TUMORES BENIGNOS', diag: 'TUMORES BENIGNOS' },
      { label: 'CANCER IN SITU', diag: 'CANCER IN SITU' },
      { label: 'BOCIO', diag: 'BOCIO' },
      { label: 'DIABETES', code: 'E14.9', diag: 'DIABETES' },
      { label: 'ANEMIAS', diag: 'ANEMIAS' },
      { label: 'VIOLENCIA DOMESTICA EN TODAS SUS FORMAS', code: 'AA', diag: 'VIOLENCIA DOMESTICA EN TODAS SUS FORMAS' },
      { label: 'ANSIEDAD Y ESTRÉS', code: 'F40-F49', diag: 'TRASTORNOS NEUROTICOS, TRASTORNOS RELACIONADOS CON EL ESTRES Y TRASTORNOS SOMATOMORFOS' },
      { label: 'TRASTORNOS MENTALES Y DEL COMPORTAMIENTO DEBIDO AL ALCOHOL', code: 'F10', diag: ['TRASTORNOS MENTALES Y DEL COMPORTAMIENTO DEBIDO AL ALCOHOL', 'SINDROME DEPENDENCIA DEL ALCOHOL', 'PROBLEMAS RELACIONADOS CON EL USO DEL ALCOHOL'] },
      { label: 'TRASTORNO DEBIDO A CONSUMO DE OTRAS DROGAS', code: 'F11-F19', diag: ['TRASTORNO DEBIDO A CONSUMO DE OTRAS DROGAS', 'TRASTORNOS MENTALES Y DEL COMPORTAMIENTO DEBIDOS AL CONSUMO DE SUSTANCIAS PSICOTROPAS', 'CONSUMO DE SUSTANCIAS', 'DROGAS', 'ALCOHOLISMO', 'TABAQUISMO', 'PSICOACTIVAS'] },
      { label: '', space: true },
      { label: 'MALTRATO INFANTIL', diag: ['MALTRATO INFANTIL', 'NEGLIGENCIA O ABANDONO (NINOS Y NINAS)', 'ABUSO SEXUAL', 'ABUSO PSICOLOGICO'] },
      { label: 'TRAST. DEL HUMOR EPISODIO DEPRESIVO', diag: ['TRASTORNOS DEL HUMOR EPISODIO DEPRESIVO', 'DEPRESION', 'EPISODIO DEPRESIVO'] },
      { label: 'SINDROME HIPERCINETICO DE LA NIÑEZ (HIPERACTIVIDAD, TDAH)', diag: ['SINDROME HIPERCINETICO DE LA NINEZ', 'TRASTORNO EMOCIONALES Y DEL COMPORTAMIENTO QUE APARECEN HABITUALMENTE EN LA NINEZ Y LA ADOLESCENCIA.', 'TDAH'] },
      { label: 'EPILEPSIA', diag: 'EPILEPSIA' },
      { label: 'FARINGOAMIGDALITIS VIRAL', diag: 'FARINGOAMIGDALITIS VIRAL' },
      { label: 'RESFRIO COMUN', diag: ['RESFRIO COMUN', 'RESFRIADO COMUN'] },
      { label: 'FARINGITIS', diag: 'FARINGITIS' },
      { label: 'OTRAS IRAS (LARINGITIS, CRUP )', diag: ['OTRAS IRAS', 'LARINGITIS', 'CRUP', 'SINOSITIS', 'SBO', 'SINDROME BRONQUIAL OBSTRUCTIVO', 'RINITIS ALERGICA', 'CRUP (LARINGOTRAQUEOBRONQUITIS AGUDA)', 'LARINGITIS AGUDA', 'LARINGOTRAQUEITIS AGUDA'] },
      { label: 'FARING.AMIG. ESTREPTOCOCICAS', diag: 'FARINGOAMIGDALITIS ESTREPTOCOCICAS' },
      { label: 'NEUMONIAS/BRONCONEUMONIAS', diag: ['NEUMONIA', 'NEUMONIAS', 'BRONCONEUMONIA', 'BRONCONEUMONIAS', 'NEUMONIAS/BRONCONEUMONIAS', 'NEUMONIAS/BORNCONEUMONIAS'] },
      { label: 'COVID-19', diag: ['ATENCION CLINICA POR COVID-19', 'COVID-19'] },
      { label: 'ASMA BRONQUIAL/BRONQUITIS', diag: ['ASMA BRONQUIAL', 'BRONQUITIS', 'ASMA BRONQUIAL Y BRONQUITIS', 'ASMA BRONQUIAL/BRONQUITIS'] },
      { label: 'INFECCION TRACTO URINARIO (ITU)', diag: ['ITU', 'ENF. APARATO GENITOURINARIO', 'INFECCION EN TRACTO URINARIO', 'INFECCION TRACTO URINARIO'] },
      { label: 'ENF. DE VIAS URINARIAS (PIELONEFRITIS,CISTITIS)', diag: ['ENF. DE VIAS URINARIAS', 'PIELONEFRITIS', 'CISTITIS', 'URETRITIS', 'PROSTATITIS', 'ENF. DE VIAS URINARIAS (PIELONEFRITIS,CISTITIS)'] },
      { label: 'FIEBRE REUMATICA', diag: 'FIEBRE REUMATICA' },
      { label: 'HIPERTENSION ARTERIAL', diag: 'HIPERTENSION ARTERIAL' },
      { label: 'CARDIOPATIAS', diag: ['CARDIOPATIAS', 'CARDIOPATIA'] },
      { label: 'ENFERMEDAD CEREBRO VASCULAR', diag: 'ENFERMEDAD CEREBRO VASCULAR' },
      { label: 'HERNIAS', diag: 'HERNIAS' },
      { label: 'DISLIPIDEMIA:[elevación anormal de concentrac. de grasas en la sangre (colest., triglicér., colesterol HDL y LDL).', diag: 'DISLIPIDEMIA' },
      { label: 'CERVICITIS', diag: 'CERVICITIS' },
      { label: 'PROLAPSO GENITAL', diag: 'PROLAPSO GENITAL' },
      { label: 'COMPLICACIONES DEL EMBARAZO', diag: 'COMPLICACIONES DEL EMBARAZO' },
      { label: 'DERMATITIS', diag: 'DERMATITIS' },
      { label: 'FRACTURAS Y CONTUSIONES', diag: 'FRACTURAS Y CONTUSIONES' },
      { label: 'ALERGIAS', diag: 'ALERGIAS' },
      { label: 'MORDEDURAS ANIMALES TRANSM. DE RABIA', diag: 'MORDEDURAS ANIMALES TRASM DE RABIA' },
      { label: 'DESNUTRICION', diag: ['DESNUTRICION', 'DESNUTRICION SEVERA'] },
      { label: 'OBESIDAD', diag: ['OBESIDAD', 'SOBREPESO', 'OBESIDAD Y SOBREPESO', 'OBESIDAD O SOBREPESO '] },
      { label: 'CONJUNTIVITIS', diag: 'CONJUNTIVITIS' },
      { label: 'OTITIS MEDIA', diag: 'OTITIS MEDIA' },
      { label: 'VARICELA', diag: 'VARICELA' },
      { label: 'GASTRITIS', diag: 'GASTRITIS' },
      { label: 'HERIDAS Y TRAUMATISMOS', diag: ['HERIDAS Y TRAUMATISMOS', 'HERIDAS', 'TRAUMATISMO'] },
      { label: 'CHAGAS', diag: 'CHAGAS' },
      { label: 'OTRAS PATOLOGIAS', diag: 'OTRAS PATOLOGIAS' },
      { label: 'ATENCIÓN PRENATAL ANTES DE LAS 12 SEMANAS DE GESTIÓN', diag: 'ATENCION PRENATAL ANTES DE LAS 12 SG' },
      { label: 'ATENCIÓN PRENATAL DESPUÉS DE LAS 12 SEMANAS DE GESTACIÓN', diag: 'ATENCION PRENATAL DESPUES DE LAS 12 SG' },
    ];

    const getCol = (r: any): number | null => {
      const cond = (r.cond_diagnostico || '').trim().toUpperCase();
      const isN = cond === 'N';
      const isS = cond === 'S';
      if (!isN && !isS) return null;

      const t = (r.tipo || '').trim().toUpperCase();
      const e = parseInt(r.edad, 10) || 0;
      let ageIdx = 0;

      if (t === 'D' || t === 'M' || (t === 'A' && e === 0)) {
        ageIdx = 1;
      } else if (t === 'A') {
        if (e >= 1 && e <= 4) ageIdx = 2;
        else if (e >= 5 && e <= 14) ageIdx = 3;
        else if (e >= 15 && e <= 19) ageIdx = 4;
        else if (e >= 20 && e <= 49) ageIdx = 5;
        else if (e >= 50 && e <= 59) ageIdx = 6;
        else if (e >= 60) ageIdx = 7;
      }

      if (ageIdx === 0) return null;

      const sexo = (r.sexo || '').trim().toUpperCase() === 'H' ? 'H' : 'M';
      let subCol = 0;
      if (sexo === 'H') {
        subCol = isN ? 1 : 2;
      } else {
        subCol = isN ? 3 : 4;
      }

      return (ageIdx - 1) * 4 + subCol;
    };

    const resultsByCode: Record<string, Record<number, number>> = {};
    const resultsByDiag: Record<string, Record<number, number>> = {};
    const totalGeneral: Record<number, number> = {};
    for (let c = 1; c <= 32; c++) totalGeneral[c] = 0;

    for (const r of rawData) {
      const cod = (r.cod || '').trim();
      const diagNorm = normalizeForMatch(r.diagnostico);
      const col = getCol(r);

      if (col) {
        if (!resultsByCode[cod]) {
          resultsByCode[cod] = {};
          for (let c = 1; c <= 32; c++) resultsByCode[cod][c] = 0;
        }
        resultsByCode[cod][col] = (resultsByCode[cod][col] || 0) + 1;
        const targetTotalCol = 28 + (((col - 1) % 4) + 1);
        resultsByCode[cod][targetTotalCol] = (resultsByCode[cod][targetTotalCol] || 0) + 1;

        if (diagNorm) {
          if (!resultsByDiag[diagNorm]) {
            resultsByDiag[diagNorm] = {};
            for (let c = 1; c <= 32; c++) resultsByDiag[diagNorm][c] = 0;
          }
          resultsByDiag[diagNorm][col] = (resultsByDiag[diagNorm][col] || 0) + 1;
          resultsByDiag[diagNorm][targetTotalCol] = (resultsByDiag[diagNorm][targetTotalCol] || 0) + 1;
        }

        totalGeneral[col] = (totalGeneral[col] || 0) + 1;
        totalGeneral[targetTotalCol] = (totalGeneral[targetTotalCol] || 0) + 1;
      }
    }

    const finalData: any[] = [];
    for (const row of rowsDef) {
      if (row.space) {
        finalData.push({
          label: row.label,
          is_extra: true,
          cols: {},
          total: 0,
        });
        continue;
      }

      const rowCounts: Record<number, number> = {};
      for (let c = 1; c <= 32; c++) rowCounts[c] = 0;

      if (row.diag) {
        const diags = Array.isArray(row.diag) ? row.diag : [row.diag];
        for (const d of diags) {
          const dNorm = normalizeForMatch(d);
          if (resultsByDiag[dNorm]) {
            for (let col = 1; col <= 32; col++) {
              rowCounts[col] += resultsByDiag[dNorm][col] || 0;
            }
          }
        }
      }

      if (row.code) {
        const codes = Array.isArray(row.code) ? row.code : [row.code];
        for (const c of codes) {
          if (resultsByCode[c]) {
            for (let col = 1; col <= 32; col++) {
              rowCounts[col] += resultsByCode[c][col] || 0;
            }
          }
        }
      }

      let rowSum = 0;
      for (let c = 1; c <= 28; c++) rowSum += rowCounts[c];

      finalData.push({
        label: row.label,
        cols: rowCounts,
        total: rowSum,
        color: row.color || '',
      });
    }

    return NextResponse.json({
      success: true,
      anos,
      meses,
      jornadas,
      selectedAno: ano,
      selectedMes: mes,
      selectedJornada: jornada,
      finalData,
      totalGeneral,
    });
  } catch (error: any) {
    console.error('Error calculating Morbilidad report:', error);
    return NextResponse.json(
      { error: 'Error al generar el informe de Morbilidad: ' + (error.message || error) },
      { status: 500 }
    );
  }
}
