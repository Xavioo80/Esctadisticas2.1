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

function getAgeColITS(inf: any): number | null {
  const tipo = (inf.tipo || '').trim().toUpperCase();
  const edad = parseInt(inf.edad, 10) || 0;
  const isMale = (inf.sexo || '').trim().toUpperCase() === 'H';
  const sexOffset = isMale ? 0 : 1;
  let rangeIdx = -1;

  if (tipo === 'D' || tipo === 'M' || (tipo === 'A' && edad < 1)) {
    rangeIdx = 0;
  } else if (tipo === 'A') {
    if (edad >= 1 && edad <= 4) rangeIdx = 1;
    else if (edad >= 5 && edad <= 9) rangeIdx = 2;
    else if (edad >= 10 && edad <= 14) rangeIdx = 3;
    else if (edad >= 15 && edad <= 19) rangeIdx = 4;
    else if (edad >= 20 && edad <= 24) rangeIdx = 5;
    else if (edad >= 25 && edad <= 29) rangeIdx = 6;
    else if (edad >= 30 && edad <= 49) rangeIdx = 7;
    else if (edad >= 50) rangeIdx = 8;
  }

  if (rangeIdx === -1) return null;
  return rangeIdx * 2 + sexOffset;
}

function getPopColITS(inf: any, pregnantSet: Set<number>): number | null {
  const isNew = (inf.cond_diagnostico || '').trim().toUpperCase() === 'N';
  const stat = isNew ? 0 : 1;
  const isMale = (inf.sexo || '').trim().toUpperCase() === 'H';
  const pemb = cleanText(inf.pg_emb);
  const referidoA = cleanText(inf.referido_a);
  const referidoDe = cleanText(inf.referido_de);
  const diag = cleanText(inf.diagnostico);
  const cod = cleanText(inf.cod);

  const isPregnantFromDiag =
    ['104', '105', '106'].includes(cod) ||
    diag.includes('ATENCION PRENATAL') ||
    diag.includes('PRENATAL') ||
    diag.includes('EMBARAZADA');

  const isPregnant =
    pregnantSet.has(inf.registro_id) ||
    pemb === 'EMBARAZADA' ||
    pemb === 'EMB' ||
    isPregnantFromDiag;

  const isTS = pemb.includes('TS') || referidoA.includes('TS') || referidoDe.includes('TS');

  if (referidoDe.includes('CONTAC') || referidoA.includes('CONTAC')) {
    return isMale ? 12 : 13;
  }
  if (isTS) {
    if (isPregnant) return 10 + stat;
    return (isMale ? 6 : 8) + stat;
  } else if (isPregnant) {
    return 4 + stat;
  } else {
    return (isMale ? 0 : 2) + stat;
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const ano = searchParams.get('ano') || '';
    const mes = searchParams.get('mes') || '';
    const jornada = searchParams.get('jornada') || 'TODAS';
    const label = searchParams.get('label') || '';
    const colIdxStr = searchParams.get('col');
    const colIdx = colIdxStr !== null ? parseInt(colIdxStr, 10) : null;

    const whereConditions: string[] = ['ano = ?', 'mes = ?'];
    const queryParams: any[] = [ano, mes];

    if (jornada !== 'TODAS') {
      whereConditions.push('jornada = ?');
      queryParams.push(jornada);
    }

    const whereSql = whereConditions.join(' AND ');

    const allRecords = await queryDatabase<any>(
      `SELECT id, registro_id, fecha, prof, medico, edad, tipo, cond_diagnostico, sexo, cod, diagnostico,
              pg_emb, referido_a, referido_de
       FROM informes
       WHERE ${whereSql}`,
      queryParams
    );

    const pregnantRows = await queryDatabase<{ registro_id: number }>(
      `SELECT DISTINCT registro_id FROM informes
       WHERE ano = ? AND mes = ? AND (
         cod IN ('104', '105', '106') OR
         UPPER(diagnostico) LIKE '%PRENATAL%' OR
         UPPER(diagnostico) LIKE '%EMBARAZADA%'
       )`,
      [ano, mes]
    );
    const pregnantSet = new Set<number>(pregnantRows.map(r => r.registro_id));

    const itsDef: Record<string, any[]> = {
      'SINDRÓMICO': [
        { label: 'SECRECION URETRAL', diag: 'SECRECION URETRAL', code: '190' },
        { label: 'CERVICITIS', diag: 'CERVICITIS' },
        { label: 'VAGINITIS', diag: 'VAGINITIS', code: '192' },
        { label: 'ULCERA GENITAL', diag: 'ULCERA GENITAL', code: '193' },
        { label: 'EPI', diag: 'EPI', code: '194' },
        { label: 'BUBON INGUINAL', diag: 'BUBON INGUINAL' },
      ],
      'CLÍNICO': [
        { label: 'MOLLUSCO CONTAGIOSO', diag: 'MOLUSCO CONTAGIOSO' },
        { label: 'GRANULOMA INGUINAL', diag: 'GRANULOMA INGUINAL' },
        { label: 'CONDILOMA ACUMINADO', diag: 'CONDILOMA ACUMINADO' },
      ],
      'C/E': [
        { label: 'VAGINOSIS BACTERIANA', diag: 'VAGINOSIS BACTERIANA' },
      ],
      'ETIOLÓGICO': [
        { label: 'SIFILIS CONGENITA', diag: 'SIFILIS CONGENITA', code: '200' },
        { label: 'SIFILIS', diag: 'SIFILIS' },
        { label: 'CLAMYDIA TRACHOMATIS', diag: 'CLAMYDIA TRACHOMATIS' },
        { label: 'TRICHOMONAS', diag: 'TRICHOMONAS' },
        { label: 'CANDIDA ALBICANS', diag: 'CANDIDA ALBICANS' },
        { label: 'GONORREA', diag: ['GONORREA', 'FICHA DE VIGILANCIA EPIDEMIOLOGICA.'] },
        { label: 'HERPES GENITAL', diag: 'HERPES GENITAL', code: '206' },
        { label: 'HEPATITIS B', diag: 'HEPATITIS B' },
      ],
    };

    let rowDef: any = null;
    for (const rowsList of Object.values(itsDef)) {
      for (const r of rowsList) {
        if (cleanText(r.label) === cleanText(label)) {
          rowDef = r;
          break;
        }
      }
      if (rowDef) break;
    }

    if (!rowDef) {
      return NextResponse.json({ success: false, message: 'Patología no encontrada' }, { status: 404 });
    }

    const matching = allRecords.filter(i => {
      if (rowDef.code) {
        const codes = Array.isArray(rowDef.code) ? rowDef.code : [rowDef.code];
        if (codes.includes(String(i.cod || '').trim())) return true;
      }
      if (rowDef.diag) {
        const diags = Array.isArray(rowDef.diag) ? rowDef.diag : [rowDef.diag];
        const rDiag = cleanText(i.diagnostico);
        for (const d of diags) {
          const target = cleanText(d);
          if (rDiag.includes(target)) return true;
        }
      }
      return false;
    });

    const columnTitles: Record<number, string> = {
      0: 'Diagnóstico: Nuevo (N)',
      1: 'Diagnóstico: Subsecuente (S)',
      2: 'Sexo: Hombre (H)',
      3: 'Sexo: Mujer (M)',
      4: 'Grupo de Edad: < 1 Año (H)',
      5: 'Grupo de Edad: < 1 Año (M)',
      6: 'Grupo de Edad: 1-4 Años (H)',
      7: 'Grupo de Edad: 1-4 Años (M)',
      8: 'Grupo de Edad: 5-9 Años (H)',
      9: 'Grupo de Edad: 5-9 Años (M)',
      10: 'Grupo de Edad: 10-14 Años (H)',
      11: 'Grupo de Edad: 10-14 Años (M)',
      12: 'Grupo de Edad: 15-19 Años (H)',
      13: 'Grupo de Edad: 15-19 Años (M)',
      14: 'Grupo de Edad: 20-24 Años (H)',
      15: 'Grupo de Edad: 20-24 Años (M)',
      16: 'Grupo de Edad: 25-29 Años (H)',
      17: 'Grupo de Edad: 25-29 Años (M)',
      18: 'Grupo de Edad: 30-49 Años (H)',
      19: 'Grupo de Edad: 30-49 Años (M)',
      20: 'Grupo de Edad: 50+ Años (H)',
      21: 'Grupo de Edad: 50+ Años (M)',
      22: 'Población: PG HOM (N)',
      23: 'Población: PG HOM (S)',
      24: 'Población: PG MUJ (N)',
      25: 'Población: PG MUJ (S)',
      26: 'Población: PG EMB (N)',
      27: 'Población: PG EMB (S)',
      28: 'Población: TS HOM (N)',
      29: 'Población: TS HOM (S)',
      30: 'Población: TS MUJ (N)',
      31: 'Población: TS MUJ (S)',
      32: 'Población: TS EMB (N)',
      33: 'Población: TS EMB (S)',
      34: 'Población: Contacto (H)',
      35: 'Población: Contacto (M)',
    };

    const colName = colIdx !== null && columnTitles[colIdx] ? columnTitles[colIdx] : 'Todos los Registros';

    const filtered = matching.filter(inf => {
      if (colIdx === null) return true;
      if (colIdx === 0) return (inf.cond_diagnostico || '').trim().toUpperCase() === 'N';
      if (colIdx === 1) return (inf.cond_diagnostico || '').trim().toUpperCase() !== 'N';
      if (colIdx === 2) return (inf.sexo || '').trim().toUpperCase() === 'H';
      if (colIdx === 3) return (inf.sexo || '').trim().toUpperCase() !== 'H';
      if (colIdx >= 4 && colIdx <= 21) {
        return getAgeColITS(inf) === colIdx - 4;
      }
      if (colIdx >= 22 && colIdx <= 35) {
        return getPopColITS(inf, pregnantSet) === colIdx - 22;
      }
      return true;
    });

    const recordsFormatted = filtered.map(i => {
      const tipo = (i.tipo || '').trim().toUpperCase();
      const tipoStr = tipo === 'A' ? 'Años' : tipo === 'M' ? 'Meses' : tipo === 'D' ? 'Días' : tipo;
      const fechaFormatted = i.fecha ? new Date(i.fecha).toISOString().slice(0, 10).split('-').reverse().join('/') : '-';

      return {
        id: i.id,
        fecha: fechaFormatted,
        medico: i.medico || 'No consignado',
        prof: i.prof || '',
        edad: `${i.edad || 0} ${tipoStr}`,
        sexo: (i.sexo || '').trim().toUpperCase() === 'H' ? 'Hombre (H)' : 'Mujer (M)',
        cond: (i.cond_diagnostico || '').trim().toUpperCase() === 'N' ? 'Nueva (N)' : 'Subsecuente (S)',
        diagnostico: i.diagnostico || '-',
        cod: i.cod || '-',
      };
    });

    return NextResponse.json({
      success: true,
      label: rowDef.label,
      columna: colName,
      total: recordsFormatted.length,
      records: recordsFormatted,
    });
  } catch (error: any) {
    console.error('Error fetching ITS details:', error);
    return NextResponse.json(
      { error: 'Error al obtener detalles de ITS: ' + (error.message || error) },
      { status: 500 }
    );
  }
}
