import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';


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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const ano = searchParams.get('ano') || '';
    const se = parseInt(searchParams.get('se') || '1', 10);
    const idx = parseInt(searchParams.get('idx') || '0', 10);
    const range = searchParams.get('range') || 'total';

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

    const row = rowsDef[idx];
    if (!row || !row.diag) {
      return NextResponse.json({ error: 'Definición no encontrada' }, { status: 404 });
    }

    const diags = Array.isArray(row.diag) ? row.diag : [row.diag];
    const cleanDiags = diags.map(d => cleanText(d));

    const rawData = await queryDatabase<any>(
      `SELECT fecha, exp, sexo, edad, tipo, diagnostico, medico
       FROM informes
       WHERE ano = ? AND se = ? AND cond_diagnostico = 'N'`,
      [ano, se]
    );

    const matching = rawData.filter(r => cleanDiags.includes(cleanText(r.diagnostico)));

    const filtered = matching.filter(r => {
      if (range === 'total') return true;
      return getAgeRange(r) === range;
    });

    const details = filtered.map(r => {
      const fechaFormatted = r.fecha ? new Date(r.fecha).toISOString().slice(0, 10).split('-').reverse().join('/') : '-';
      return {
        fecha: fechaFormatted,
        exp: r.exp || '-',
        sexo: (r.sexo || '').trim().toUpperCase() === 'H' ? 'Hombre' : 'Mujer',
        edad: `${r.edad || 0} ${r.tipo === 'A' ? 'Años' : r.tipo === 'M' ? 'Meses' : 'Días'}`,
        diagnostico: r.diagnostico,
        medico: r.medico || 'No consignado',
      };
    });

    // Summary by day
    const summaryByDay: Record<string, number> = {};
    for (const d of details) {
      summaryByDay[d.fecha] = (summaryByDay[d.fecha] || 0) + 1;
    }

    const rangeLabels: Record<string, string> = {
      less_1: '< 1 AÑO',
      '1_4': '1 - 4 AÑOS',
      '5_14': '5 - 14 AÑOS',
      '15_plus': '15 Y + AÑOS',
      total: 'TOTAL',
    };

    return NextResponse.json({
      success: true,
      label: row.label,
      range_label: rangeLabels[range] || range,
      count: details.length,
      details,
      summaryByDay,
    });
  } catch (error: any) {
    console.error('Error fetching Alerta Semanal details:', error);
    return NextResponse.json(
      { error: 'Error al obtener detalles: ' + (error.message || error) },
      { status: 500 }
    );
  }
}
