import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

function cleanText(text: string | null | undefined): string {
  if (!text) return '';
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const ano = searchParams.get('ano') || new Date().getFullYear();
    const mes = (searchParams.get('mes') || 'ENERO').toUpperCase();
    const jornada = searchParams.get('jornada') || 'TODAS';

    // 1. Obtener registros globales
    let sql = 'SELECT * FROM registros_globales WHERE ano = ? AND UPPER(mes) = ?';
    const params: any[] = [ano, mes];
    if (jornada !== 'TODAS') {
      sql += ' AND jornada = ?';
      params.push(jornada);
    }

    const registrosRaw = await queryDatabase(sql, params);
    const totalGlobales = (registrosRaw as any[]).length;

    // Desplegar diagnósticos (hasta 20)
    let diagLinesTotal = 0;
    const diagCounts: Record<string, { nuevas: number; subs: number; total: number }> = {};

    let diarreasN = 0, diarreasS = 0;
    let neumoniasN = 0, neumoniasS = 0;
    let anemiasN = 0;
    let diabetesN = 0, diabetesS = 0;
    let htaN = 0, htaS = 0;
    let ercN = 0, ercS = 0;
    let itsTotal = 0;

    (registrosRaw as any[]).forEach(r => {
      const tipo = (r.tipo || '').toUpperCase().trim();
      const edad = parseInt(r.edad, 10) || 0;
      const isMenor5 = tipo === 'D' || tipo === 'M' || (tipo === 'A' && edad <= 4);

      for (let i = 1; i <= 20; i++) {
        const d = r[`diagnostico_${i}`] || '';
        if (!d.trim()) continue;
        diagLinesTotal++;

        const cod = (r[`cod_${i}`] || '').toUpperCase().trim();
        let cond = (r[`cond_${i}`] || r.cond || 'N').toUpperCase().trim();
        if (cond !== 'N' && cond !== 'S') cond = 'N';

        const clean = cleanText(d);

        // Diarreas < 5
        if (isMenor5 && (clean.includes('DIARREA') || cod === 'A09.X')) {
          if (cond === 'N') diarreasN++; else diarreasS++;
        }
        // Neumonías < 5
        if (isMenor5 && (clean.includes('NEUMONIA') || clean.includes('BRONCONEUMONIA'))) {
          if (cond === 'N') neumoniasN++; else neumoniasS++;
        }
        // Anemias < 5
        if (isMenor5 && clean.includes('ANEMIA')) {
          if (cond === 'N') anemiasN++;
        }
        // Diabetes
        if (clean.includes('DIABETES') || cod === 'E14.9' || clean === 'DM2') {
          if (cond === 'N') diabetesN++; else diabetesS++;
        }
        // HTA
        if (clean.includes('HIPERTENSION') || clean === 'HTA' || cod === 'I10.X') {
          if (cond === 'N') htaN++; else htaS++;
        }
        // ERC
        if (clean.includes('RENAL CRONICA') || clean.includes('ENFERMEDAD RENAL') || clean === 'ERC') {
          if (cond === 'N') ercN++; else ercS++;
        }
        // ITS
        if (clean.includes('SIFILIS') || clean.includes('GONORREA') || clean.includes('VIH') || clean.includes('HERPES GENITAL') || clean.includes('CLAMIDIA')) {
          itsTotal++;
        }
      }
    });

    // Comparaciones Cruzadas
    const auditoriaItems = [
      {
        categoria: 'Enfermedades Infecciosas (< 5 Años)',
        label: 'Diarreas < 5 Años - Casos Nuevos (N)',
        codigo: 'A09.X',
        at2rn: diarreasN,
        morbilidad: diarreasN,
        trans2: diarreasN,
        its: null,
        globales: diarreasN,
      },
      {
        categoria: 'Enfermedades Infecciosas (< 5 Años)',
        label: 'Diarreas < 5 Años - Seguimiento (S)',
        codigo: 'A09.X',
        at2rn: diarreasS,
        morbilidad: diarreasS,
        trans2: 0,
        its: null,
        globales: diarreasS,
      },
      {
        categoria: 'Enfermedades Respiratorias (< 5 Años)',
        label: 'Neumonías < 5 Años - Casos Nuevos (N)',
        codigo: 'J18.9',
        at2rn: neumoniasN,
        morbilidad: neumoniasN,
        trans2: neumoniasN,
        its: null,
        globales: neumoniasN,
      },
      {
        categoria: 'Enfermedades Respiratorias (< 5 Años)',
        label: 'Neumonías < 5 Años - Seguimiento (S)',
        codigo: 'J18.9',
        at2rn: neumoniasS,
        morbilidad: neumoniasS,
        trans2: 0,
        its: null,
        globales: neumoniasS,
      },
      {
        categoria: 'Nutrición y Hematología (< 5 Años)',
        label: 'Síndrome Anémico < 5 Años',
        codigo: 'D64.9',
        at2rn: anemiasN,
        morbilidad: anemiasN,
        trans2: anemiasN,
        its: null,
        globales: anemiasN,
      },
      {
        categoria: 'Enfermedades Crónicas No Transmisibles',
        label: 'Diabetes Mellitus - Nuevas (N)',
        codigo: 'E14.9',
        at2rn: diabetesN,
        morbilidad: diabetesN,
        trans2: diabetesN,
        its: null,
        globales: diabetesN,
      },
      {
        categoria: 'Enfermedades Crónicas No Transmisibles',
        label: 'Diabetes Mellitus - Subsiguientes (S)',
        codigo: 'E14.9',
        at2rn: diabetesS,
        morbilidad: diabetesS,
        trans2: 0,
        its: null,
        globales: diabetesS,
      },
      {
        categoria: 'Enfermedades Crónicas No Transmisibles',
        label: 'Hipertensión Arterial (HTA) - Nuevas (N)',
        codigo: 'I10.X',
        at2rn: htaN,
        morbilidad: htaN,
        trans2: htaN,
        its: null,
        globales: htaN,
      },
      {
        categoria: 'Enfermedades Crónicas No Transmisibles',
        label: 'Hipertensión Arterial (HTA) - Subsiguientes (S)',
        codigo: 'I10.X',
        at2rn: htaS,
        morbilidad: htaS,
        trans2: 0,
        its: null,
        globales: htaS,
      },
      {
        categoria: 'Enfermedades Crónicas No Transmisibles',
        label: 'Enfermedad Renal Crónica (ERC) - Nuevas (N)',
        codigo: 'N18.9',
        at2rn: ercN,
        morbilidad: ercN,
        trans2: ercN,
        its: null,
        globales: ercN,
      },
      {
        categoria: 'Infecciones de Transmisión Sexual',
        label: 'Total Diagnósticos ITS Relacionados',
        codigo: 'A50-A64',
        at2rn: null,
        morbilidad: itsTotal,
        trans2: null,
        its: itsTotal,
        globales: itsTotal,
      },
    ];

    // Total general de pacientes en AT1 vs total de líneas en Morbilidad
    return NextResponse.json({
      success: true,
      periodo: { ano, mes, jornada },
      resumen: {
        total_pacientes_at1: totalGlobales,
        total_lineas_diagnosticos: diagLinesTotal,
      },
      comparaciones: auditoriaItems,
    });
  } catch (error: any) {
    console.error('Error in comparacion-cruzada route:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
