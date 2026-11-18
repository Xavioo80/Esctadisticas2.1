import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';

function cleanDiag(d: string | null | undefined): string {
  if (!d) return '';
  return d
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

const MATCHERS: Record<string, { label: string; is_menor5: boolean; cond: string; has_trans2: boolean }> = {
  diarreas_nuevas: {
    label: 'Número de menores de 5 años con Diarrea',
    is_menor5: true,
    cond: 'N',
    has_trans2: true,
  },
  diarreas_subs: {
    label: 'Número de menores de 5 años con Diarrea que acuden a la cita de SEGUIMIENTO',
    is_menor5: true,
    cond: 'S',
    has_trans2: false,
  },
  neumonias_nuevas: {
    label: 'Número de menores de 5 años con Casos de Neumonía nuevos',
    is_menor5: true,
    cond: 'N',
    has_trans2: true,
  },
  neumonias_subs: {
    label: 'Número de menores de 5 años con Casos de Neumonía en SEGUIMIENTO',
    is_menor5: true,
    cond: 'S',
    has_trans2: false,
  },
  anemias_nuevas: {
    label: 'Número de menores de 5 años con Síndrome Anémico Diagnosticado por Laboratorio',
    is_menor5: true,
    cond: 'N',
    has_trans2: true,
  },
  diabetes_nuevas: {
    label: 'Número de de atenciones brindadas Nuevas de Diabetes Mellitus',
    is_menor5: false,
    cond: 'N',
    has_trans2: true,
  },
  diabetes_subs: {
    label: 'Número de de atenciones brindadas Subsiguientes de Diabetes Mellitus',
    is_menor5: false,
    cond: 'S',
    has_trans2: false,
  },
  hta_nuevas: {
    label: 'Número de de atenciones brindadas Nuevas de HTA',
    is_menor5: false,
    cond: 'N',
    has_trans2: true,
  },
  hta_subs: {
    label: 'Número de de atenciones brindadas Subsiguientes de HTA',
    is_menor5: false,
    cond: 'S',
    has_trans2: false,
  },
  erc_nuevas: {
    label: 'Número de de atenciones brindadas Nuevas de Enfermedad Renal Crónica',
    is_menor5: false,
    cond: 'N',
    has_trans2: true,
  },
  erc_subs: {
    label: 'Número de de atenciones brindadas Subsiguientes de Enfermedad Renal Crónica',
    is_menor5: false,
    cond: 'S',
    has_trans2: false,
  },
};

function matchesConcept(conceptKey: string, diagRaw: string, condRaw: string, codRaw: string, isMenor5: boolean): boolean {
  const d = cleanDiag(diagRaw);
  const cod = (codRaw || '').toUpperCase().trim();
  const c = (condRaw || '').toUpperCase().trim();

  switch (conceptKey) {
    case 'diarreas_nuevas':
      return isMenor5 && (d.includes('DIARREA') || cod === 'A09.X') && c === 'N';
    case 'diarreas_subs':
      return isMenor5 && (d.includes('DIARREA') || cod === 'A09.X') && c === 'S';
    case 'neumonias_nuevas':
      return isMenor5 && (d.includes('NEUMONIA') || d.includes('BRONCONEUMONIA')) && c === 'N';
    case 'neumonias_subs':
      return isMenor5 && (d.includes('NEUMONIA') || d.includes('BRONCONEUMONIA')) && c === 'S';
    case 'anemias_nuevas':
      return isMenor5 && d.includes('ANEMIA') && c === 'N';
    case 'diabetes_nuevas':
      return (d.includes('DIABETES') || cod === 'E14.9' || d === 'DM2') && c === 'N';
    case 'diabetes_subs':
      return (d.includes('DIABETES') || cod === 'E14.9' || d === 'DM2') && c === 'S';
    case 'hta_nuevas':
      return (d.includes('HIPERTENSION') || d === 'HTA' || cod === 'I10.X') && c === 'N';
    case 'hta_subs':
      return (d.includes('HIPERTENSION') || d === 'HTA' || cod === 'I10.X') && c === 'S';
    case 'erc_nuevas':
      return (d.includes('RENAL CRONICA') || d.includes('ENFERMEDAD RENAL') || d === 'ERC') && c === 'N';
    case 'erc_subs':
      return (d.includes('RENAL CRONICA') || d.includes('ENFERMEDAD RENAL') || d === 'ERC') && c === 'S';
    default:
      return false;
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const conceptKey = searchParams.get('concept_key') || '';
    const ano = searchParams.get('ano') || new Date().getFullYear();
    const mes = (searchParams.get('mes') || '').toUpperCase();
    const jornada = searchParams.get('jornada') || 'TODAS';
    const fechaInicio = searchParams.get('fecha_inicio');
    const fechaFin = searchParams.get('fecha_fin');

    const matcher = MATCHERS[conceptKey];
    if (!matcher) {
      return NextResponse.json({ error: 'Concepto no configurado para auditoría de morbilidad.' }, { status: 404 });
    }

    let sql = 'SELECT * FROM registros_globales WHERE 1=1';
    const params: any[] = [];

    if (fechaInicio && fechaFin) {
      sql += ' AND fecha BETWEEN ? AND ?';
      params.push(fechaInicio, fechaFin);
    } else if (fechaInicio) {
      sql += ' AND fecha >= ?';
      params.push(fechaInicio);
    } else if (fechaFin) {
      sql += ' AND fecha <= ?';
      params.push(fechaFin);
    } else {
      if (ano) {
        sql += ' AND ano = ?';
        params.push(ano);
      }
      if (mes && mes !== 'TODOS' && mes !== 'ANUAL') {
        sql += ' AND UPPER(mes) = ?';
        params.push(mes);
      }
    }

    if (jornada !== 'TODAS') {
      sql += ' AND jornada = ?';
      params.push(jornada);
    }

    const rows = await queryDatabase(sql, params);

    let at2Total = 0;
    let morbTotal = 0;
    let trans2Total = 0;

    const duplicadosAtencion: any[] = [];
    const lineasMorb: any[] = [];
    const faltantesMorb: any[] = [];
    const huerfanos: any[] = [];

    (rows as any[]).forEach(r => {
      const tipo = (r.tipo || '').toUpperCase().trim();
      const edad = parseInt(r.edad, 10) || 0;
      const isMenor5 = tipo === 'D' || tipo === 'M' || (tipo === 'A' && edad <= 4);

      if (matcher.is_menor5 && !isMenor5) return;

      const matchedDiags: { index: number; diag: string; cod: string; cond: string }[] = [];

      for (let i = 1; i <= 20; i++) {
        const d = r[`diagnostico_${i}`] || '';
        if (!d.trim()) continue;
        const cod = r[`cod_${i}`] || '';
        let cond = (r[`cond_${i}`] || r.cond || 'N').toUpperCase().trim();
        if (cond !== 'N' && cond !== 'S') cond = 'N';

        if (matchesConcept(conceptKey, d, cond, cod, isMenor5)) {
          matchedDiags.push({ index: i, diag: d, cod, cond });
        }
      }

      if (matchedDiags.length > 0) {
        at2Total += 1;
        morbTotal += matchedDiags.length;
        if (matcher.has_trans2) {
          trans2Total += matchedDiags.length;
        }

        if (matchedDiags.length > 1) {
          duplicadosAtencion.push({
            registro_id: r.id,
            nombre_paciente: r.nombre_paciente || 'SIN NOMBRE',
            identidad: r.identidad || r.no_expediente || '-',
            fecha: r.fecha || '-',
            medico: r.medico || '-',
            casillas: matchedDiags.map(m => `Casilla ${m.index}: ${m.diag} (${m.cond})`).join(' | '),
            repeticiones: matchedDiags.length,
          });
        }

        matchedDiags.forEach(m => {
          lineasMorb.push({
            registro_id: r.id,
            casilla: m.index,
            nombre_paciente: r.nombre_paciente || 'SIN NOMBRE',
            identidad: r.identidad || r.no_expediente || '-',
            fecha: r.fecha || '-',
            medico: r.medico || '-',
            diagnostico: m.diag,
            codigo: m.cod,
            condicion: m.cond,
          });
        });
      }
    });

    const dif = at2Total - morbTotal;

    return NextResponse.json({
      success: true,
      concept_key: conceptKey,
      concept_label: matcher.label,
      at2_total: at2Total,
      morb_total: morbTotal,
      rg_total: at2Total,
      trans2_total: trans2Total,
      has_trans2: matcher.has_trans2,
      diferencia: dif,
      cuadre_exacto: dif === 0 && duplicadosAtencion.length === 0,
      duplicados_atencion: duplicadosAtencion,
      lineas_morb: lineasMorb.slice(0, 500),
      faltantes_morb: faltantesMorb,
      huerfanos: huerfanos,
    });
  } catch (error: any) {
    console.error('Error in morbilidadAudit route:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
