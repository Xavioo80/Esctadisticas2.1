import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { buildAt2rnProfSql } from '@/lib/at1SqlFilters';


function cleanText(text: string | null | undefined): string {
  if (!text) return '';
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
}

function getCondRecord(r: any): string {
  let c = (r.cond || '').trim().toUpperCase();
  if (!c) c = (r.cond_1 || '').trim().toUpperCase();
  return c;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const ano = searchParams.get('ano') || '';
    const mes = searchParams.get('mes') || '';
    const jornada = searchParams.get('jornada') || 'TODAS';
    const profFilter = searchParams.get('prof') || 'TODAS';
    const medicoFilter = searchParams.get('medico') || 'TODOS';
    const sexoFilter = searchParams.get('sexo') || 'AMBOS';

    const whereConditions: string[] = ['ano = ?', 'mes = ?'];
    const queryParams: any[] = [ano, mes];

    if (jornada !== 'TODAS') {
      whereConditions.push('jornada = ?');
      queryParams.push(jornada);
    }
    buildAt2rnProfSql(profFilter, whereConditions, queryParams);
    if (medicoFilter !== 'TODOS') {
      whereConditions.push('medico = ?');
      queryParams.push(medicoFilter);
    }
    if (sexoFilter !== 'AMBOS') {
      whereConditions.push('sexo = ?');
      queryParams.push(sexoFilter);
    }

    const whereSql = whereConditions.join(' AND ');

    const registrosRaw = await queryDatabase<any>(
      `SELECT id, fecha, prof, medico, edad, tipo, cond, sexo, jornada, diagnostico_1, cond_1
       FROM registros_globales
       WHERE ${whereSql}`,
      queryParams
    );

    const ageBreakdownDef: ((r: any) => boolean)[] = [
      (r) => r.tipo === 'D' && getCondRecord(r) === 'N',
      (r) => r.tipo === 'D' && getCondRecord(r) === 'S',
      (r) => r.tipo === 'M' && getCondRecord(r) === 'N',
      (r) => r.tipo === 'M' && getCondRecord(r) === 'S',
      (r) => r.tipo === 'A' && Number(r.edad) >= 1 && Number(r.edad) <= 4 && getCondRecord(r) === 'N',
      (r) => r.tipo === 'A' && Number(r.edad) >= 1 && Number(r.edad) <= 4 && getCondRecord(r) === 'S',
      (r) => r.tipo === 'A' && Number(r.edad) >= 5 && Number(r.edad) <= 9 && getCondRecord(r) === 'N',
      (r) => r.tipo === 'A' && Number(r.edad) >= 5 && Number(r.edad) <= 9 && getCondRecord(r) === 'S',
      (r) => r.tipo === 'A' && Number(r.edad) >= 10 && Number(r.edad) <= 14 && getCondRecord(r) === 'N',
      (r) => r.tipo === 'A' && Number(r.edad) >= 10 && Number(r.edad) <= 14 && getCondRecord(r) === 'S',
      (r) => r.tipo === 'A' && Number(r.edad) >= 15 && Number(r.edad) <= 19 && getCondRecord(r) === 'N',
      (r) => r.tipo === 'A' && Number(r.edad) >= 15 && Number(r.edad) <= 19 && getCondRecord(r) === 'S',
      (r) => r.tipo === 'A' && Number(r.edad) >= 20 && Number(r.edad) <= 49 && getCondRecord(r) === 'N',
      (r) => r.tipo === 'A' && Number(r.edad) >= 20 && Number(r.edad) <= 49 && getCondRecord(r) === 'S',
      (r) => r.tipo === 'A' && Number(r.edad) >= 50 && Number(r.edad) <= 59 && getCondRecord(r) === 'N',
      (r) => r.tipo === 'A' && Number(r.edad) >= 50 && Number(r.edad) <= 59 && getCondRecord(r) === 'S',
      (r) => r.tipo === 'A' && Number(r.edad) >= 60 && getCondRecord(r) === 'N',
      (r) => r.tipo === 'A' && Number(r.edad) >= 60 && getCondRecord(r) === 'S',
    ];

    const omitir = ['TRABAJO SOCIAL', 'ODONTOLOGIA'];
    const discrepancias: any[] = [];

    for (const r of registrosRaw) {
      const prof = cleanText(r.prof);
      const isOmitted = omitir.includes(prof);

      let matchedAge = false;
      for (const matcher of ageBreakdownDef) {
        if (matcher(r)) {
          matchedAge = true;
          break;
        }
      }

      const missingData: string[] = [];
      const cond = getCondRecord(r);
      if (!cond || !['N', 'S'].includes(cond)) {
        missingData.push('Condición (N/S) faltante o inválida');
      }
      const sexo = (r.sexo || '').trim().toUpperCase();
      if (!sexo || !['H', 'M'].includes(sexo)) {
        missingData.push('Sexo (H/M) faltante');
      }
      if (!r.jornada || String(r.jornada).trim() === '') {
        missingData.push('Jornada faltante');
      }

      if (isOmitted || !matchedAge || missingData.length > 0) {
        let razon = '';
        if (isOmitted) razon += 'Profesión excluida del AT2r-N. ';
        if (!matchedAge && missingData.length === 0) razon += 'Edad/Tipo no coinciden con categorías del informe. ';
        if (missingData.length > 0) razon += missingData.join(', ') + '. ';

        const fechaStr = r.fecha ? new Date(r.fecha).toISOString().slice(0, 10).split('-').reverse().join('/') : 'SIN FECHA';

        discrepancias.push({
          id: r.id,
          fecha: fechaStr,
          fechaOriginal: r.fecha ? new Date(r.fecha).toISOString().slice(0, 10) : '',
          prof: r.prof,
          medico: r.medico,
          edad: r.edad,
          tipo: r.tipo,
          sexo: r.sexo,
          cond: r.cond,
          diag: r.diagnostico_1,
          razon: razon.trim(),
        });
      }
    }

    return NextResponse.json({
      ano,
      mes,
      jornada,
      prof: profFilter,
      medico: medicoFilter,
      sexo: sexoFilter,
      discrepancias,
    });
  } catch (error: any) {
    console.error('Error in AT2-r N audit:', error);
    return NextResponse.json(
      { error: 'Error al auditar discrepancias: ' + (error.message || error) },
      { status: 500 }
    );
  }
}
