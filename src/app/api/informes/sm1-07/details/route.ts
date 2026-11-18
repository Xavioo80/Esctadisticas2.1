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

const actDefs = [
  { pattern: 'ENTREVISTA V.D', session: 19 },
  { pattern: 'ENTREVISTA PSICOLÓGICA', session: 20 },
  { pattern: 'INTERVENSIÓN EN CRISIS', session: 21 },
  { pattern: 'FICHA DE VIGILANCIA EPIDEMIOLÓGICA.', session: 22 },
  { pattern: 'PSICOTERAPIA INDIVIDUAL', session: 23 },
  { pattern: 'PSICOTERAPIA EN GRUPO', session: 24, participants: 25 },
  { pattern: 'PSICOTERAPIA DE FAMILIA', session: 26, participants: 27 },
  { pattern: 'REUNIÓN COORDINACIÓN GRUPOS DE APOYO', session: 28, participants: 29 },
  { pattern: 'PRUEBAS PSICOLÓGICAS APLICADAS', session: 30 },
  { pattern: 'REUNIÓN DE TRABAJO COMUNITARIO', session: 31, participants: 32 },
  { pattern: 'CAPACITACIONES BRINDADAS', session: 33, participants: 34 },
  { pattern: 'CAPACITACIONES RECIBIDAS', session: 35 },
  { pattern: 'CHARLAS BRINDADAS', session: 36, participants: 37 },
  { pattern: 'ORGANIZACIÓN Y FORTALECIMIENTO DE GRUPO', session: 38 },
  { pattern: 'CONSEJERIA VIH/SIDA', session: 39 },
  { pattern: 'REFERENCIAS RECIBIDAS', session: 40 },
  { pattern: 'REFERENCIAS ENVIADAS', session: 41 },
  { pattern: 'TAMIZAJE (+)', session: 42 },
  { pattern: 'TAMIZAJE (-)', session: 43 },
];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const ano = searchParams.get('ano');
    const mes = searchParams.get('mes');
    const jornada = searchParams.get('jornada') || 'TODAS';
    const view = searchParams.get('view') || 'anversa';
    const rowId = searchParams.get('rowId');
    const fecha = searchParams.get('fecha'); // e.g. "04/03/2026" or null for row total

    // Fetch SM search strings from diagnosticos
    const smDiagsDb = await queryDatabase(
      "SELECT DISTINCT patologia FROM diagnosticos WHERE categoria LIKE '%SM%'"
    );
    const smSearchStrings = (smDiagsDb as any[])
      .map(r => cleanText(r.patologia))
      .filter(Boolean);

    if (!smSearchStrings.includes('CONSEJERIA VIH/SIDA')) smSearchStrings.push('CONSEJERIA VIH/SIDA');
    if (!smSearchStrings.includes('TAMIZAJE (+)')) smSearchStrings.push('TAMIZAJE (+)');
    if (!smSearchStrings.includes('TAMIZAJE (-)')) smSearchStrings.push('TAMIZAJE (-)');
    if (!smSearchStrings.includes('DESCARTAR DIAGNOSTICO')) smSearchStrings.push('DESCARTAR DIAGNOSTICO');

    let whereSql = 'ano = ? AND UPPER(mes) = ?';
    const params: any[] = [ano, (mes || '').toUpperCase()];

    if (jornada !== 'TODAS') {
      whereSql += ' AND jornada = ?';
      params.push(jornada);
    }

    if (fecha) {
      // Check if fecha is DD/MM/YYYY
      const parts = fecha.split('/');
      if (parts.length === 3) {
        const isoDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
        whereSql += ' AND (fecha = ? OR fecha = ?)';
        params.push(isoDate, fecha);
      }
    }

    const rows = await queryDatabase(
      `SELECT id, fecha, exp, sexo, edad, tipo, cond, prof, medico,
              diagnostico_1, diagnostico_2, diagnostico_3, diagnostico_4, diagnostico_5, diagnostico_6, diagnostico_7
       FROM registros_globales
       WHERE ${whereSql}
       ORDER BY fecha, id`,
      params
    );

    let filtered = (rows as any[]).filter(r => {
      const prof = cleanText(r.prof);
      const isSMProf = prof.includes('PSICOLOGIA') || prof.includes('PSIQUIATRA') || prof.includes('PSIQUIATRIA');

      for (let i = 1; i <= 7; i++) {
        const diag = cleanText(r[`diagnostico_${i}`]);
        if (!diag || diag.length < 3) continue;

        if (
          view === 'anversa' &&
          (diag.includes('REFERENCIAS RECIBIDAS') ||
            diag.includes('REFERENCIAS ENVIADAS') ||
            diag.includes('REFERIDA') ||
            diag.includes('REFERIDO'))
        ) {
          continue;
        }

        if (diag.includes('DESCARTAR DIAGNOSTICO')) {
          if (isSMProf) return true;
          continue;
        }

        const found = smSearchStrings.some(sm => diag.includes(sm) || sm.includes(diag));
        if (found) return true;
      }
      return false;
    });

    // Anversa row filtering
    if (view === 'anversa' && rowId && rowId !== 'all') {
      const rNum = parseInt(rowId, 10);
      const isNew = rNum % 2 !== 0;

      filtered = filtered.filter(r => {
        const cond = (r.cond || '').toUpperCase().trim();
        if (cond !== (isNew ? 'N' : 'S')) return false;

        const age = parseInt(r.edad, 10) || 0;
        const tipo = (r.tipo || '').toUpperCase().trim();

        if (rNum <= 2) return tipo === 'D' || tipo === 'M' || (tipo === 'A' && age < 1);
        if (rNum <= 4) return tipo === 'A' && age >= 1 && age <= 4;
        if (rNum <= 6) return tipo === 'A' && age >= 5 && age <= 9;
        if (rNum <= 8) return tipo === 'A' && age >= 10 && age <= 14;
        if (rNum <= 10) return tipo === 'A' && age >= 15 && age <= 19;
        if (rNum <= 12) return tipo === 'A' && age >= 20 && age <= 24;
        if (rNum <= 14) return tipo === 'A' && age >= 25 && age <= 39;
        if (rNum <= 16) return tipo === 'A' && age >= 40 && age <= 59;
        if (rNum <= 18) return tipo === 'A' && age >= 60;
        return false;
      });
    }

    // Reversa activity filtering
    if (view === 'reversa' && rowId && rowId !== 'all') {
      if (rowId.startsWith('diag:')) {
        const diagKey = cleanText(rowId.substring(5));
        filtered = filtered.filter(r => {
          for (let i = 1; i <= 7; i++) {
            const diag = cleanText(r[`diagnostico_${i}`]);
            if (diag && diagKey.includes(diag)) return true;
          }
          return false;
        });
      } else {
        const actCode = parseInt(rowId, 10);
        const act = actDefs.find(a => a.session === actCode || a.participants === actCode);
        if (act) {
          const pat = cleanText(act.pattern);
          filtered = filtered.filter(r => {
            for (let i = 1; i <= 7; i++) {
              const diag = cleanText(r[`diagnostico_${i}`]);
              if (diag && diag === pat) return true;
            }
            return false;
          });
        }
      }
    }

    const records = filtered.map(r => {
      const diags: string[] = [];
      for (let i = 1; i <= 7; i++) {
        if (r[`diagnostico_${i}`]) diags.push(r[`diagnostico_${i}`]);
      }
      return {
        id: r.id,
        fecha: r.fecha ? new Date(r.fecha).toISOString().slice(0, 10) : '',
        exp: r.exp || '',
        sexo: r.sexo || '',
        edad: `${r.edad || 0} ${r.tipo || ''}`.trim(),
        cond: r.cond || '',
        prof: r.prof || '',
        medico: r.medico || '',
        diagnosticos: diags.join(' | '),
      };
    });

    return NextResponse.json({
      count: records.length,
      records,
    });
  } catch (error: any) {
    console.error('Error in SM1-07 details API:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
