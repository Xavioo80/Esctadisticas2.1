import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { OBVERSO_ROWS, REVERSO_ROWS } from '../route';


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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const ano = parseInt(searchParams.get('ano') || '', 10) || new Date().getFullYear();
    const mes = (searchParams.get('mes') || '').toUpperCase();
    const jornada = searchParams.get('jornada') || 'TODAS';
    const lado = searchParams.get('lado') || 'obverso';
    const diagId = searchParams.get('diag_id') || '';
    const col = parseInt(searchParams.get('col') || '1', 10);

    const diagCatalog = lado === 'reverso' ? REVERSO_ROWS : OBVERSO_ROWS;

    let targetRow: any = null;
    if (diagId === 'TOTAL_ROW') {
      targetRow = {
        id: 'TOTAL_ROW',
        code: 'TOTAL',
        label: 'TOTAL GENERAL DE ATENCIONES',
        diag: [],
      };
    } else {
      targetRow = diagCatalog.find(r => r.id === diagId || r.code === diagId);
    }

    if (!targetRow) {
      return NextResponse.json({
        concepto: 'Diagnóstico No Encontrado',
        columna_nombre: `Columna ${col}`,
        total_registros: 0,
        medicos: [],
      });
    }

    const textLookup: Record<string, string> = {};
    if (diagId === 'TOTAL_ROW') {
      diagCatalog.forEach(r => {
        r.diag.forEach(term => {
          const norm = cleanText(term);
          if (norm) textLookup[norm] = r.id;
        });
      });
    } else {
      targetRow.diag.forEach((term: string) => {
        const norm = cleanText(term);
        if (norm) textLookup[norm] = targetRow.id;
      });
    }

    // Col info
    const ageRanges: Record<number, string> = {
      1: 'MENOR 1 AÑO', 2: '1-4 AÑOS', 3: '5-9 AÑOS', 4: '10-14 AÑOS', 5: '15-19 AÑOS',
      6: '20-24 AÑOS', 7: '25-39 AÑOS', 8: '40-59 AÑOS', 9: '60 Y MÁS'
    };

    let colNombre = `Columna ${col}`;
    if (col >= 1 && col <= 36) {
      const ageIdx = Math.ceil(col / 4);
      const subCol = (col - 1) % 4;
      const subNames = ['1RA. VEZ — Hombre (H)', '1RA. VEZ — Mujer (M)', 'SUBSIGUIENTE — Hombre (H)', 'SUBSIGUIENTE — Mujer (M)'];
      colNombre = `${ageRanges[ageIdx]} | ${subNames[subCol]}`;
    } else if (col >= 37 && col <= 40) {
      const subCol = (col - 37) % 4;
      const subNames = ['TOTAL 1RA. VEZ — Hombre (H)', 'TOTAL 1RA. VEZ — Mujer (M)', 'TOTAL SUBSIGUIENTE — Hombre (H)', 'TOTAL SUBSIGUIENTE — Mujer (M)'];
      colNombre = subNames[subCol];
    }

    let whereSql = 'ano = ? AND UPPER(mes) = ?';
    const params: any[] = [ano, mes];
    if (jornada !== 'TODAS') {
      whereSql += ' AND jornada = ?';
      params.push(jornada);
    }

    const rawData = await queryDatabase(
      `SELECT id, fecha, numero, exp, sexo, edad, tipo, cond, prof, medico,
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

    const monthNum = MES_MAP[mes] || 0;
    const matchingAtenciones: any[] = [];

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
      if (t === 'D' || t === 'M' || (t === 'A' && e < 1)) ageIdx = 1;
      else if (t === 'A') {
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

        let matchesCol = targetCol === col;
        if (!matchesCol && col >= 37 && col <= 40) {
          const subOffset = (targetCol - 1) % 4;
          if (36 + (subOffset + 1) === col) {
            matchesCol = true;
          }
        }

        if (matchesCol) {
          matchingAtenciones.push({
            id: r.id,
            medico: (r.medico || 'MÉDICO NO ESPECIFICADO').trim(),
            profesion: r.prof ? r.prof.trim() : 'MEDICO ASISTENCIAL',
            fecha: r.fecha ? new Date(r.fecha).toISOString().slice(0, 10) : '',
            expediente: r.exp || r.numero || 'S/N',
            sexo,
            edad: `${e} ${t === 'D' ? 'días' : t === 'M' ? 'meses' : 'años'}`,
            condicion: isN ? 'Nueva (1ra vez)' : 'Subsiguiente',
            diagnostico: rawDiag,
          });
        }
      }
    });

    // Group by doctor
    const medicosGrouped: Record<string, any> = {};
    matchingAtenciones.forEach(at => {
      const mName = at.medico;
      if (!medicosGrouped[mName]) {
        medicosGrouped[mName] = {
          medico: mName,
          profesion: at.profesion,
          total: 0,
          atenciones: [],
        };
      }
      medicosGrouped[mName].total++;
      medicosGrouped[mName].atenciones.push(at);
    });

    const medicosFormatted = Object.values(medicosGrouped).sort((a: any, b: any) => b.total - a.total);

    return NextResponse.json({
      concepto: `${targetRow.code ? `[${targetRow.code}] ` : ''}${targetRow.label}`,
      columna_nombre: colNombre,
      total_registros: matchingAtenciones.length,
      medicos: medicosFormatted,
    });
  } catch (error: any) {
    console.error('Error in SM3-07 cell-details API:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
