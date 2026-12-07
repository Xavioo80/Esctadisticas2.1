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

function getAgeRange(r: any): 'less_1' | '1_4' | '5_14' | '15_plus' | null {
  const t = (r.tipo || '').trim().toUpperCase();
  const e = parseInt(r.edad, 10) || 0;

  if (t === 'D' || t === 'M' || (t === 'A' && e < 1)) return 'less_1';
  if (t === 'A') {
    if (e >= 1 && e <= 4) return '1_4';
    if (e >= 5 && e <= 14) return '5_14';
    if (e >= 15) return '15_plus';
  }
  return null;
}

const sectionsDef = [
  {
    title: 'ENFERMEDADES INMUNOPREVENIBLES',
    side: 'obverso',
    rows: [
      { id: 'polio', code: 'A.80.9', label: 'POLIOMIELITIS', diag: 'POLIOMIELITIS' },
      { id: 'sarampion', code: 'B.05.9', label: 'SARAMPION', diag: 'SARAMPION' },
      { id: 'tosferina', code: 'A.37.9', label: 'TOSFERINA', diag: 'TOSFERINA' },
      { id: 'difteria', code: 'A.36.9', label: 'DIFTERIA', diag: 'DIFTERIA' },
      { id: 'tetanos_neo', code: 'A.33.X', label: 'TETANOS NEONATORUM', diag: 'TETANOS NEONATORUM' },
      { id: 'tetanos_exc', code: 'A.35.X', label: 'TETANOS (Excepto Neonatorum)', diag: 'TETANOS' },
      { id: 'parotiditis', code: 'K.11.2', label: 'PAROTIDITIS', diag: 'PAROTIDITIS' },
      { id: 'rubeola', code: 'B.06.9', label: 'RUBEOLA', diag: 'RUBEOLA' },
      { id: 'rubeola_cong', code: 'P.35.0', label: 'SINDROME DE RUBEOLA CONGENITA', diag: 'RUBEOLA CONGENITA' },
      { id: 'varicela', code: 'B.01.9', label: 'VARICELA', diag: 'VARICELA' },
    ],
  },
  {
    title: 'OTRAS ENFERMEDADES PREVENIBLES',
    side: 'obverso',
    rows: [
      { id: 'hepatitis_a', code: 'B.15.9', label: 'HEPATITIS "A"', diag: 'HEPATITIS A' },
      { id: 'hepatitis_b', code: 'B.16.9', label: 'HEPATITIS "B"', diag: 'HEPATITIS B' },
      { id: 'hepatitis_c', code: '', label: 'HEPATITIS "C"', diag: 'HEPATITIS C' },
      { id: 'hepatitis_d', code: '', label: 'HEPATITIS "D"', diag: 'HEPATITIS D' },
    ],
  },
  {
    title: 'ENFERMEDADES INTESTINALES',
    side: 'obverso',
    rows: [
      { id: 'diarrea', code: 'A.09.X', label: 'DIARREA', diag: ['DIARREA', 'DIARREA SIN SANGRE', 'DIARREAS'] },
      { id: 'disenteria', code: 'A.09.X', label: 'DISENTERIA', diag: 'DISENTERIA' },
      { id: 'colera', code: 'A.00.9', label: 'COLERA', diag: 'COLERA' },
      { id: 'tifoidea', code: 'A.01.0', label: 'FIEBRE TIFOIDEA Y PARATIFOIDEA', diag: ['FIEBRE TIFOIDEA', 'PARATIFOIDEA'] },
    ],
  },
  {
    title: 'ENFERMEDADES RESPIRATORIAS',
    side: 'obverso',
    rows: [
      { id: 'bronquitis', code: 'J40.9-J21.9', label: 'BRONQUITIS', diag: 'BRONQUITIS' },
      { id: 'asma', code: '', label: 'ASMA', diag: 'ASMA' },
      { id: 'neumonia', code: 'J18.9-J10.0', label: 'NEUMONÍA / BRONCONEUMONÍA', diag: ['NEUMONIA', 'BRONCONEUMONIA'] },
      { id: 'faringo', code: 'J02.0-J03.0', label: 'FARINGO AMIGDALITIS', diag: ['FARINGOAMIGDALITIS', 'FARINGITIS', 'FARINGOAMIGDALITIS ESTREPTOCOCICA', 'FARINGITIS ESTREPTOCOCICA', 'AMIGDALITIS AGUDA', 'AMIGDALITIS'] },
      { id: 'tuberculosis', code: 'A.16.4', label: 'TUBERCULOSIS RESPIRATORIA', diag: 'TUBERCULOSIS' },
      { id: 'covid', code: 'U07.2', label: 'INFECCIÓN POR COVID 19', diag: ['COVID-19', 'CORONAVIRUS'] },
    ],
  },
  {
    title: 'INFECCIONES MENINGEAS',
    side: 'obverso',
    rows: [
      { id: 'meningitis_tub', code: 'A.17.0', label: 'MENINGITIS TUBERCULOSA', diag: 'MENINGITIS TUBERCULOSA' },
      { id: 'meningitis_men', code: 'A.39.0', label: 'MENINGITIS MENINGOCOCICA', diag: 'MENINGITIS MENINGOCOCICA' },
      { id: 'otras_men', code: 'G03.0-G03.9', label: 'OTRAS MENINGITIS', diag: 'OTRAS MENINGITIS' },
    ],
  },
  {
    title: 'ENFERMEDADES VECTORIALES',
    side: 'reverso',
    rows: [
      { id: 'malaria', code: 'B.54.X', label: 'MALARIA CASOS CONFIRMADOS', diag: 'MALARIA' },
      { id: 'dengue_ss', code: 'A.90.X', label: 'DENGUE SIN SIGNOS DE ALARMA', diag: 'DENGUE SIN SIGNOS DE ALARMA' },
      { id: 'dengue_cs', code: '', label: 'DENGUE CON SIGNOS DE ALARMA', diag: 'DENGUE CON SIGNOS DE ALARMA' },
      { id: 'dengue_grave', code: 'A.91.X', label: 'DENGUE GRAVE', diag: 'DENGUE GRAVE' },
      { id: 'chikungunya', code: 'A.92.0', label: 'CHIKUNGUNYA', diag: 'CHIKUNGUNYA' },
      { id: 'zika', code: '', label: 'ZIKA, NO ESPECIFICADO (EXCEPTO EMB.)', diag: 'ZIKA' },
      { id: 'zika_emb', code: '', label: 'ZIKA EMBARAZADAS', diag: 'ZIKA EMBARAZADAS' },
      { id: 'leishmaniasis_v', code: 'B.55.0', label: 'LEISHMANIASIS VICERAL', diag: 'LEISHMANIASIS VISCERAL' },
      { id: 'leishmaniasis_c', code: 'B.55.1', label: 'LEISHMANIASIS CUTANEA', diag: 'LEISHMANIASIS CUTANEA' },
      { id: 'chagas_a', code: 'B.57.1', label: 'CHAGAS AGUDO', diag: 'CHAGAS AGUDO' },
      { id: 'chagas_c', code: 'B.57.2', label: 'CHAGAS CRONICO', diag: 'CHAGAS CRONICO' },
    ],
  },
  {
    title: 'INFECCIONES DE TRANSMISIÓN SEXUAL',
    side: 'reverso',
    rows: [
      { id: 'sifilis', code: 'A.53.9', label: 'SIFILIS', diag: 'SIFILIS' },
      { id: 'gonorrea', code: 'A.54.9', label: 'GONORREA', diag: 'GONORREA' },
      { id: 'sida', code: 'B.24.9', label: 'SIDA', diag: 'SIDA' },
      { id: 'herpes', code: 'A.60.0', label: 'HERPES GENITAL', diag: 'HERPES GENITAL' },
    ],
  },
  {
    title: 'ENFERMEDADES ZOONOTICAS',
    side: 'reverso',
    rows: [
      { id: 'rabia', code: 'A.82.0', label: 'RABIA HUMANA', diag: 'RABIA HUMANA' },
      { id: 'leptospirosis', code: 'A.27.0-A.27.9', label: 'LEPTOSPIROSIS', diag: 'LEPTOSPIROSIS' },
      { id: 'peste', code: 'A.20.9', label: 'PESTE', diag: 'PESTE' },
      { id: 'fiebre_ama', code: 'A.95.9', label: 'FIEBRE AMARILLA', diag: 'FIEBRE AMARILLA' },
    ],
  },
  {
    title: 'ENF. CRÓNICO DEGENERATIVAS',
    side: 'reverso',
    rows: [
      { id: 'hipertension', code: 'I.10.X', label: 'HIPERTENSIÓN ARTERIAL', diag: 'HIPERTENSION' },
      { id: 'diabetes', code: 'E.14.9', label: 'DIABETES MELLITUS', diag: 'DIABETES' },
      { id: 'renal', code: '', label: 'ENFERMEDAD RENAL CRONICA', diag: 'INSUFICIENCIA RENAL' },
    ],
  },
  {
    title: 'INTOXICACIONES',
    side: 'reverso',
    rows: [
      { id: 'plaguicidas', code: 'I.65.9', label: 'INTOXICACIONES AGUDAS PLAGUICIDAS', diag: 'INTOXICACION POR PLAGUICIDAS' },
      { id: 'animales_tox', code: '', label: 'INTOX. POR MORDEDURAS DE ANIMALES TOXICOS', diag: 'MORDEDURA DE ANIMAL' },
    ],
  },
];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    let ano = (searchParams.get('ano') || '').trim();
    let mes = (searchParams.get('mes') || '').trim().toUpperCase();

    const cachedPeriodos = await getCachedPeriodos();
    const anos = cachedPeriodos.anos;
    if (!ano && anos.length > 0) ano = anos[0];

    const meses = cachedPeriodos.mesesPorAno[ano] || ['ENERO'];

    if (!mes && meses.length > 0) mes = meses[meses.length - 1];

    // Get all weeks in this month
    const semanasRows = await queryDatabase<{ se: number }>(
      `SELECT DISTINCT se FROM informes WHERE ano = ? AND mes = ? AND se IS NOT NULL ORDER BY se ASC`,
      [ano, mes]
    );
    const semanasMes = semanasRows.map(r => Number(r.se));

    // Query data for this month & weeks with cond_diagnostico = 'N'
    let rawData: any[] = [];
    if (semanasMes.length > 0) {
      const placeholders = semanasMes.map(() => '?').join(',');
      rawData = await queryDatabase<any>(
        `SELECT diagnostico, sexo, edad, tipo, se
         FROM informes
         WHERE ano = ? AND se IN (${placeholders}) AND cond_diagnostico = 'N'`,
        [ano, ...semanasMes]
      );
    }

    const results: Record<string, Record<string | number, any>> = {};

    for (const section of sectionsDef) {
      for (const row of section.rows) {
        const rowId = row.id;
        results[rowId] = {};

        for (const se of semanasMes) {
          results[rowId][se] = { less_1: 0, '1_4': 0, '5_14': 0, '15_plus': 0, total: 0 };
        }
        results[rowId]['month_total'] = { less_1: 0, '1_4': 0, '5_14': 0, '15_plus': 0, total: 0 };

        if (row.diag) {
          const diags = Array.isArray(row.diag) ? row.diag : [row.diag];
          const cleanDiags = diags.map(d => cleanText(d));

          for (const r of rawData) {
            const rDiag = cleanText(r.diagnostico);
            if (cleanDiags.some(cd => rDiag.includes(cd))) {
              const ageRange = getAgeRange(r);
              if (ageRange && results[rowId][r.se]) {
                results[rowId][r.se][ageRange]++;
                results[rowId][r.se].total++;

                results[rowId]['month_total'][ageRange]++;
                results[rowId]['month_total'].total++;
              }
            }
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      anos,
      meses,
      semanasMes,
      selectedAno: ano,
      selectedMes: mes,
      sections: sectionsDef,
      results,
    });
  } catch (error: any) {
    console.error('Error calculating TRANS-2 report:', error);
    return NextResponse.json(
      { error: 'Error al generar informe TRANS-2: ' + (error.message || error) },
      { status: 500 }
    );
  }
}
