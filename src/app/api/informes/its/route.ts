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

    let ano = (searchParams.get('ano') || '').trim();
    let mes = (searchParams.get('mes') || '').trim().toUpperCase();
    const jornada = searchParams.get('jornada') || 'TODAS';

    const cachedPeriodos = await getCachedPeriodos();
    const anos = cachedPeriodos.anos;

    if ((!ano || (anos.length > 0 && !anos.includes(ano))) && anos.length > 0) {
      ano = anos[0];
    }

    const meses = cachedPeriodos.mesesPorAno[ano] || ['ENERO'];

    if ((!mes || (meses.length > 0 && !meses.includes(mes))) && meses.length > 0) {
      mes = meses[meses.length - 1];
    }

    const jornadas = cachedPeriodos.jornadas;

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

    // Identify pregnant patient records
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

    const finalData: any[] = [];
    const totalGeneral = Array(36).fill(0);

    for (const [category, rowsList] of Object.entries(itsDef)) {
      for (const rowDef of rowsList) {
        const matchingInformes = allRecords.filter(i => {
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

        const rowCounts = Array(36).fill(0);
        for (const inf of matchingInformes) {
          const isNew = (inf.cond_diagnostico || '').trim().toUpperCase() === 'N';
          if (isNew) rowCounts[0]++;
          else rowCounts[1]++;

          const isMale = (inf.sexo || '').trim().toUpperCase() === 'H';
          if (isMale) rowCounts[2]++;
          else rowCounts[3]++;

          const ageCol = getAgeColITS(inf);
          if (ageCol !== null && ageCol >= 0 && ageCol < 18) {
            rowCounts[4 + ageCol]++;
          }

          const popCol = getPopColITS(inf, pregnantSet);
          if (popCol !== null && popCol >= 0 && popCol < 14) {
            rowCounts[22 + popCol]++;
          }
        }

        finalData.push({
          category,
          label: rowDef.label,
          cols: rowCounts,
          total: rowCounts[0] + rowCounts[1],
        });

        for (let i = 0; i < 36; i++) {
          totalGeneral[i] += rowCounts[i];
        }
      }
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
    console.error('Error calculating ITS report:', error);
    return NextResponse.json(
      { error: 'Error al generar el informe ITS: ' + (error.message || error) },
      { status: 500 }
    );
  }
}
