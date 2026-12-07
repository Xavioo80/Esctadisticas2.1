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

  if (t === 'D' || t === 'M' || (t === 'A' && e < 1)) {
    return 'less_1';
  } else if (t === 'A') {
    if (e >= 1 && e <= 4) return '1_4';
    if (e >= 5 && e <= 14) return '5_14';
    if (e >= 15) return '15_plus';
  }
  return null;
}

function getDatesFromWeek(year: number, week: number) {
  // Simple ISO week start / end calculator
  const simple = new Date(year, 0, 1 + (week - 1) * 7);
  const dow = simple.getDay();
  const ISOweekStart = simple;
  if (dow <= 4) ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
  else ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());

  const ISOweekEnd = new Date(ISOweekStart);
  ISOweekEnd.setDate(ISOweekStart.getDate() + 6);

  const fmt = (d: Date) => {
    const day = String(d.getDate()).padStart(2, '0');
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${day}/${m}/${d.getFullYear()}`;
  };

  return {
    start: fmt(ISOweekStart),
    end: fmt(ISOweekEnd),
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    let ano = (searchParams.get('ano') || '').trim();
    let mes = (searchParams.get('mes') || '').trim().toUpperCase();
    let seStr = searchParams.get('se') || '';

    const cachedPeriodos = await getCachedPeriodos();
    const anos = cachedPeriodos.anos;
    if ((!ano || (anos.length > 0 && !anos.includes(ano))) && anos.length > 0) ano = anos[0];

    const meses = cachedPeriodos.mesesPorAno[ano] || ['ENERO'];
    if ((!mes || (meses.length > 0 && !meses.includes(mes))) && meses.length > 0) mes = meses[meses.length - 1];

    // Get available semanas for this ano and mes
    const whereSeConditions = ['ano = ?'];
    const paramsSe: any[] = [ano];
    if (mes) {
      whereSeConditions.push('mes = ?');
      paramsSe.push(mes);
    }
    whereSeConditions.push('se IS NOT NULL');

    const semanasRows = await queryDatabase<{ se: number }>(
      `SELECT DISTINCT se FROM informes WHERE ${whereSeConditions.join(' AND ')} ORDER BY se DESC`,
      paramsSe
    );
    const semanas = semanasRows.map(r => Number(r.se));

    let se = parseInt(seStr, 10);
    if (!se || !semanas.includes(se)) {
      se = semanas.length > 0 ? semanas[0] : 1;
    }

    const rowsDef = [
      { label: 'DIARREA SIN SANGRE', diag: ['DIARREA SIN SANGRE', 'DIARREAS', 'DIARREAS CON DESHIDRATACION'] },
      { label: 'DISENTERIA', diag: ['DISENTERIA', 'DISENTERIA BACILAR', 'DISENTERIA AMEBIANA'] },
      { label: '*COLERA', diag: 'COLERA' },
      { label: '*PARALISIS FLACIDA', diag: 'PARALISIS FLACIDA' },
      { label: '*SOSPECHOSO SARAMPION', diag: 'SARAMPION' },
      { label: '*SOSPECHOSO TOSFERINA', diag: 'TOSFERINA' },
      { label: '*DIFTERIA', diag: 'DIFTERIA' },
      { label: 'TETANO NEONATAL', diag: 'TETANO NEONATAL' },
      { label: 'PAROTIDITIS', diag: 'PAROTIDITIS' },
      { label: '*SOSPECHOSO DE RUBEOLA', diag: 'RUBEOLA' },
      { label: '*SINDORME CONGENITO DE RUBEOLA', diag: 'SINDROME CONGENITO DE RUBEOLA' },
      { label: '*VARICELA', diag: 'VARICELA' },
      { label: '*MENINGITIS', diag: 'MENINGITIS' },
      { label: '*DENGUE SIN SIGNOS DE ALARMA', diag: ['SOSP. DENGUE SIN SIGNOS DE ALARMA', 'DENGUE SIN SIGNOS DE ALARMA', 'DSSA', 'D.S.S.A', 'SOSPECHA DENGUE SIN SIGNOS DE ALARMA', 'DENGUE S.S.A'] },
      { label: '*DENGUE CON SIGNOS DE ALARMA', diag: ['SOSP. DENGUE CON SIGNOS DE ALARMA', 'DENGUE CON SIGNOS DE ALARMA', 'DCSA', 'D.C.S.A', 'SOSPECHA DENGUE CON SIGNOS DE ALARMA', 'DENGUE C.S.A'] },
      { label: '*SOSPECHOSO DENGUE GRAVE', diag: 'DENGUE GRAVE' },
      { label: '*SOSPECHOSO CHICUNGUNYA', diag: 'CHIKUNGUNYA' },
      { label: '* SOSP. ZIKA', diag: 'ZIKA' },
      { label: '* MUJERES EMBARAZADAS SOSP. POR ZIKA', diag: 'MUJERES EMBARAZADAS SOSP. POR ZIKA' },
      { label: '*SOSP. GUILLIAN BARRE > 15 AÑOS', diag: 'SINDROME DE GUILLAIN BARRE' },
      { label: '*RABIA HUMANA', diag: 'RABIA HUMANA' },
      { label: 'HEPATITIS', diag: ['HEPATITIS', 'HEPATITIS INFECCIOSA', 'HEPATITIS B'] },
      { label: 'NEUMONIA/BRONCONEUMONIA', diag: ['NEUMONIA', 'BRONCONEUMONIA', 'NEUMONIAS', 'BRONCONEUMONIAS'] },
      { label: '*PESTE', diag: 'PESTE' },
      { label: '*FIEBRE AMARILLA', diag: 'FIEBRE AMARILLA' },
      { label: '*LEPTOSPIROSIS', diag: 'LEPTOSPIROSIS' },
      { label: '*INTOXICACION POR PLAGUICIDAS', diag: 'INTOXICACION POR PLAGUICIDAS' },
      { label: 'MORDEDURAS DE ANIMALES, TRANSMISORES DE LA RABIA', diag: 'MORDEDURAS ANIMALES TRASM DE RABIA' },
      { label: 'MORDEDURAS DE SERPIENTE', diag: 'MORDEDURA DE SERPIENTE' },
      { label: 'MORTALIDAD INFANTIL (MENOR DE 1 AÑO)', diag: 'MUERTE INFANTIL' },
      { label: 'MORTALIDAD INFANTIL (1 - 4 AÑOS)', diag: 'MUERTE INFANTIL 1-4' },
      { label: 'MORTALIDAD MATERNA', diag: 'MUERTE MATERNA' },
      { label: 'NÚMERO DE SINDROME FEBRIL', diag: 'SINDROME FEBRIL' },
      { label: 'CONJUNTIVITIS', diag: 'CONJUNTIVITIS' },
      { label: 'SOSPECHOSO DE COVID-19', diag: ['COVID-19', 'ATENCION CLINICA POR COVID-19'] },
      { label: 'CASOS DE E.T.I.', diag: ['RESFRIADO COMUN', 'RESFRIO COMUN', 'FARINGOAMIGDALITIS VIRAL', 'FARINGITIS AGUDA', 'FARINGITIS', 'FARINGOAMIGDALITIS', 'AMIGDALITIS'] },
      { label: 'CADENA RED DE FRIO', is_cold_chain: true },
    ];

    // Query data for this ano & se with cond_diagnostico = 'N'
    const rawData = await queryDatabase<any>(
      `SELECT diagnostico, sexo, edad, tipo, cond_diagnostico
       FROM informes
       WHERE ano = ? AND se = ? AND cond_diagnostico = 'N'`,
      [ano, se]
    );

    const results: any[] = [];

    for (let idx = 0; idx < rowsDef.length; idx++) {
      const row = rowsDef[idx];
      const entry: any = {
        label: row.label,
        less_1: 0,
        '1_4': 0,
        '5_14': 0,
        '15_plus': 0,
        total: 0,
        is_cold_chain: row.is_cold_chain || false,
      };

      if (row.diag) {
        const diags = Array.isArray(row.diag) ? row.diag : [row.diag];
        const cleanDiags = diags.map(d => cleanText(d));

        for (const r of rawData) {
          const rDiag = cleanText(r.diagnostico);
          if (cleanDiags.includes(rDiag)) {
            const ageRange = getAgeRange(r);
            if (ageRange) {
              entry[ageRange]++;
              entry.total++;
            }
          }
        }
      }

      results.push(entry);
    }

    // Read cold chain setting
    let coldChainStatus = 'NORMAL';
    try {
      const settingRows = await queryDatabase<{ value: string }>(
        `SELECT value FROM settings WHERE \`key\` = ? LIMIT 1`,
        [`alerta_red_frio_${ano}_${se}`]
      );
      if (settingRows.length > 0 && settingRows[0].value) {
        coldChainStatus = settingRows[0].value;
      }
    } catch (e) {
      // ignore
    }

    const fechaInfo = getDatesFromWeek(parseInt(ano, 10), se);

    return NextResponse.json({
      success: true,
      anos,
      meses,
      semanas,
      selectedAno: ano,
      selectedMes: mes,
      selectedSe: se,
      results,
      coldChainStatus,
      fechaInfo,
    });
  } catch (error: any) {
    console.error('Error in Alerta Semanal report:', error);
    return NextResponse.json(
      { error: 'Error al generar Alerta Semanal: ' + (error.message || error) },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ano, se, status } = body;
    const settingKey = `alerta_red_frio_${ano}_${se}`;

    await queryDatabase(
      `INSERT INTO settings (\`key\`, value, created_at, updated_at)
       VALUES (?, ?, NOW(), NOW())
       ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = NOW()`,
      [settingKey, status]
    );

    return NextResponse.json({ success: true, status });
  } catch (error: any) {
    console.error('Error saving cold chain status:', error);
    return NextResponse.json(
      { error: 'Error al guardar estado de red de frío: ' + (error.message || error) },
      { status: 500 }
    );
  }
}
