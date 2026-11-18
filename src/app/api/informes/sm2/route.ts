import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';


const MES_MAP: Record<string, number> = {
  ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4, MAYO: 5, JUNIO: 6,
  JULIO: 7, AGOSTO: 8, SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12
};

const actividadesDef = [
  { n: 1, label: 'PSICOTERAPIA INDIVIDUAL', codigos: ['134'] },
  { n: 2, label: 'PSICOTERAPIA GRUPAL / FAM', codigos: ['135', '137'] },
  { n: 3, label: 'INTERVENCION EN CRISIS (P.A.P)', codigos: ['132'] },
  { n: 4, label: 'PRUEBAS PSICOLOGICAS', codigos: ['141'] },
  { n: 5, label: 'CAPACITACIONES REALIZADAS', codigos: ['144'] },
  { n: 6, label: 'CONSEJERIAS VIH/FAM.', codigos: ['150'] },
  { n: 7, label: 'ORGANIZACIÓN Y FORTALECIMIENTO DE GRUPO', codigos: ['149'] },
  { n: 8, label: 'FORMACIÓN Y ASISTENCIA A REDES COMUNITARIAS', codigos: ['142'] },
  { n: 9, label: 'ASESORAMIENTO A LAS VICTIMAS', codigos: [] },
  { n: 10, label: 'ACOMPAÑAMIENTOS A LAS VICTIMAS', codigos: [] },
  { n: 11, label: 'VISITAS DOMICILIARIAS', codigos: ['336'] },
  { n: 12, label: 'GRUPOS COESCUCHA Y AUTOAYUDA', codigos: ['139'] },
  { n: 13, label: 'OTRAS', codigos: ['000000000'] },
  { n: 14, label: 'NUMERO DE PARTICIPANTES', codigos: ['136', '138', '140', '143', '145', '148'] },
];

const profMap: Record<string, string> = {
  PSICOLOGIA: 'psicologo',
  PSICOLOGO: 'psicologo',
  'MEDICO GENERAL': 'medico_general',
  PEDIATRA: 'otros',
  GINECOLOGIA: 'otros',
  MEDICO: 'medico_general',
  PSIQUIATRA: 'psiquiatra',
  'TRABAJADOR SOCIAL': 'trabajador_social',
  ABOGADO: 'abogado',
  'ENFERMERAS AUXILIARES': 'auxiliar_enfermeria',
  'ENFERMERA AUXILIAR': 'auxiliar_enfermeria',
  'LICENCIADAS EN ENFERMERIA': 'licenciada_enfermeria',
  'LICENCIADA EN ENFERMERIA': 'licenciada_enfermeria',
  CONSEJERIA: 'otros',
  OTROS: 'otros',
};

const profKeys = [
  'psicologo',
  'medico_general',
  'psiquiatra',
  'trabajador_social',
  'abogado',
  'auxiliar_enfermeria',
  'licenciada_enfermeria',
  'otros',
];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const cachedPeriodos = await getCachedPeriodos();
    const anos = cachedPeriodos.anos.map(Number).filter(Boolean);
    if (!anos.length) anos.push(new Date().getFullYear());

    const ano = parseInt(searchParams.get('ano') || '', 10) || anos[0];

    const meses = cachedPeriodos.mesesPorAno[String(ano)] || ['ENERO'];

    const mes = (searchParams.get('mes') || '').toUpperCase() || meses[meses.length - 1];
    const jornada = searchParams.get('jornada') || 'TODAS';

    // Fetch doctors specialties
    const medicosDb = await queryDatabase('SELECT COD_MED, ESPECIALIDAD FROM medicos');
    const medicosEspecialidad: Record<string, string> = {};
    (medicosDb as any[]).forEach(m => {
      if (m.COD_MED) medicosEspecialidad[m.COD_MED] = (m.ESPECIALIDAD || '').toUpperCase().trim();
    });

    let whereSql = 'ano = ? AND mes = ?';
    const params: any[] = [ano, mes];
    if (jornada !== 'TODAS') {
      whereSql += ' AND jornada = ?';
      params.push(jornada);
    }

    const rawData = await queryDatabase(
      `SELECT cm, cond, sg,
              cod_1, cond_1, cod_2, cond_2, cod_3, cond_3,
              cod_4, cond_4, cod_5, cond_5, cod_6, cond_6, cod_7, cond_7
       FROM registros_globales
       WHERE ${whereSql}`,
      params
    );

    const results: Record<number, Record<string, { n: number; s: number }>> = {};

    (rawData as any[]).forEach(r => {
      const profInternal = medicosEspecialidad[r.cm] || 'OTROS';
      const profKey = profMap[profInternal] || 'otros';
      let sgSumadoParaActividad14 = false;

      for (let i = 1; i <= 7; i++) {
        const rawCod = String(r[`cod_${i}`] || '').trim();
        if (!rawCod) continue;

        actividadesDef.forEach((def, idx) => {
          if (def.codigos.includes(rawCod)) {
            let cond = String(r[`cond_${i}`] || '').toUpperCase().trim();
            if (!cond) cond = String(r.cond || '').toUpperCase().trim();
            const isN = cond !== 'S';

            if (!results[idx]) results[idx] = {};
            if (!results[idx][profKey]) results[idx][profKey] = { n: 0, s: 0 };

            if (def.n === 14) {
              if (!sgSumadoParaActividad14) {
                const valSG = parseInt(r.sg, 10) || 0;
                if (isN) results[idx][profKey].n += valSG;
                else results[idx][profKey].s += valSG;
                sgSumadoParaActividad14 = true;
              }
            } else {
              if (isN) results[idx][profKey].n++;
              else results[idx][profKey].s++;
            }
          }
        });
      }
    });

    // Totals preparation
    const totals: Record<string, { n: number; s: number }> = {};
    profKeys.forEach(pk => {
      totals[pk] = { n: 0, s: 0 };
    });
    const totalGeneral = { n: 0, s: 0 };

    const reportData = actividadesDef.map((def, idx) => {
      const row: any = {
        n: def.n,
        label: def.label,
        values: {},
        row_total: { n: 0, s: 0 },
      };

      profKeys.forEach(pk => {
        const n = results[idx]?.[pk]?.n || 0;
        const s = results[idx]?.[pk]?.s || 0;
        row.values[pk] = { n, s };

        row.row_total.n += n;
        row.row_total.s += s;

        totals[pk].n += n;
        totals[pk].s += s;
      });

      totalGeneral.n += row.row_total.n;
      totalGeneral.s += row.row_total.s;

      return row;
    });

    return NextResponse.json({
      anos,
      ano,
      meses,
      mes,
      jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'FIN DE SEMANA'],
      jornada,
      profKeys,
      reportData,
      totals,
      totalGeneral,
    });
  } catch (error: any) {
    console.error('Error in SM2 API:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
