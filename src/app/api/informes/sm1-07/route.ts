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

const actDefs = [
  { pattern: 'ENTREVISTA V.D', session: 19, code: '336', label: 'ENTREVISTA V.D' },
  { pattern: 'ENTREVISTA PSICOLÓGICA', session: 20, code: '131', label: 'ENTREVISTA PSICOLÓGICA' },
  { pattern: 'INTERVENSIÓN EN CRISIS', session: 21, code: '132', label: 'INTERVENSIÓN EN CRISIS' },
  { pattern: 'FICHA DE VIGILANCIA EPIDEMIOLÓGICA.', session: 22, code: '133', label: 'FICHA DE VIGILANCIA EPIDEMIOLÓGICA.' },
  { pattern: 'PSICOTERAPIA INDIVIDUAL', session: 23, code: '134', label: 'PSICOTERAPIA INDIVIDUAL' },
  { pattern: 'PSICOTERAPIA EN GRUPO', session: 24, participants: 25, code: '135', label: 'PSICOTERAPIA EN GRUPO' },
  { pattern: '', session: 25, isParticipants: true, label: 'NÚMERO DE PARTICIPANTES' },
  { pattern: 'PSICOTERAPIA DE FAMILIA', session: 26, participants: 27, code: '137', label: 'PSICOTERAPIA DE FAMILIA' },
  { pattern: '', session: 27, isParticipants: true, label: 'NÚMERO DE PARTICIPANTES' },
  { pattern: 'REUNIÓN COORDINACIÓN GRUPOS DE APOYO', session: 28, participants: 29, code: '139', label: 'REUNIÓN COORDINACIÓN GRUPOS DE APOYO' },
  { pattern: '', session: 29, isParticipants: true, label: 'NÚMERO DE PARTICIPANTES' },
  { pattern: 'PRUEBAS PSICOLÓGICAS APLICADAS', session: 30, code: '141', label: 'PRUEBAS PSICOLÓGICAS APLICADAS' },
  { pattern: 'REUNIÓN DE TRABAJO COMUNITARIO', session: 31, participants: 32, code: '142', label: 'REUNIÓN DE TRABAJO COMUNITARIO' },
  { pattern: '', session: 32, isParticipants: true, label: 'NÚMERO DE PARTICIPANTES' },
  { pattern: 'CAPACITACIONES BRINDADAS', session: 33, participants: 34, code: '144', label: 'CAPACITACIONES BRINDADAS' },
  { pattern: '', session: 34, isParticipants: true, label: 'NÚMERO DE PARTICIPANTES' },
  { pattern: 'CAPACITACIONES RECIBIDAS', session: 35, code: '146', label: 'CAPACITACIONES RECIBIDAS' },
  { pattern: 'CHARLAS BRINDADAS', session: 36, participants: 37, code: '147', label: 'CHARLAS BRINDADAS' },
  { pattern: '', session: 37, isParticipants: true, label: 'NÚMERO DE PARTICIPANTES' },
  { pattern: 'ORGANIZACIÓN Y FORTALECIMIENTO DE GRUPO', session: 38, code: '149', label: 'ORGANIZACIÓN Y FORTALECIMIENTO DE GRUPO' },
  { pattern: 'CONSEJERIA VIH/SIDA', session: 39, code: '150', label: 'CONSEJERIA VIH/SIDA' },
  { pattern: 'REFERENCIAS RECIBIDAS', session: 40, code: '151', label: 'REFERENCIAS RECIBIDAS' },
  { pattern: 'REFERENCIAS ENVIADAS', session: 41, code: '152', label: 'REFERENCIAS ENVIADAS' },
  { pattern: 'TAMIZAJE (+)', session: 42, code: '153', label: 'TAMIZAJE (+)' },
  { pattern: 'TAMIZAJE (-)', session: 43, code: '154', label: 'TAMIZAJE (-)' },
];

const MES_MAP: Record<string, number> = {
  ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4, MAYO: 5, JUNIO: 6,
  JULIO: 7, AGOSTO: 8, SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // List of years & months from in-memory loose-index-scan cache (~2ms)
    const cachedPeriodos = await getCachedPeriodos();
    const anos = cachedPeriodos.anos.map(Number).filter(Boolean);
    if (!anos.length) anos.push(new Date().getFullYear());

    const anoParam = parseInt(searchParams.get('ano') || '', 10) || anos[0];

    const meses = cachedPeriodos.mesesPorAno[String(anoParam)] || ['ENERO'];

    const mesParam = (searchParams.get('mes') || '').toUpperCase() || meses[meses.length - 1];
    const jornadaParam = searchParams.get('jornada') || 'TODAS';
    const viewType = searchParams.get('view') || 'anversa';

    const monthNum = MES_MAP[mesParam] || 1;
    const totalDays = new Date(anoParam, monthNum, 0).getDate();

    const dayHeaders: string[] = [];
    const fechasDetalle: Array<{ formatted: string; day: number; initial: string }> = [];
    const daysOfWeek = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

    for (let d = 1; d <= totalDays; d++) {
      const dStr = String(d).padStart(2, '0');
      const mStr = String(monthNum).padStart(2, '0');
      const formatted = `${dStr}/${mStr}/${anoParam}`;
      dayHeaders.push(formatted);

      const dateObj = new Date(anoParam, monthNum - 1, d);
      fechasDetalle.push({
        formatted,
        day: d,
        initial: daysOfWeek[dateObj.getDay()],
      });
    }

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

    // Build base query
    let whereSql = 'ano = ? AND mes = ?';
    const params: any[] = [anoParam, mesParam];

    if (jornadaParam !== 'TODAS') {
      whereSql += ' AND jornada = ?';
      params.push(jornadaParam);
    }

    const records = await queryDatabase(
      `SELECT id, fecha, exp, sexo, edad, tipo, cond, prof, medico, jornada, sg, numero,
              diagnostico_1, diagnostico_2, diagnostico_3, diagnostico_4, diagnostico_5, diagnostico_6, diagnostico_7
       FROM registros_globales
       WHERE ${whereSql}`,
      params
    );

    // Initialise anversa structure
    const anversaData: Record<number, Record<string, number>> = {};
    for (let rIdx = 1; rIdx <= 18; rIdx++) {
      anversaData[rIdx] = {};
      dayHeaders.forEach(dh => { anversaData[rIdx][dh] = 0; });
    }

    // Initialise reversa activities structure
    const reversaActivities: Record<number, Record<string, number>> = {};
    for (let a = 19; a <= 43; a++) {
      reversaActivities[a] = {};
      dayHeaders.forEach(dh => { reversaActivities[a][dh] = 0; });
    }

    const lastDayInHeader = dayHeaders[dayHeaders.length - 1];
    let nullDatesCount = 0;

    const parseDay = (fechaStr: any): string => {
      if (!fechaStr) return lastDayInHeader;
      try {
        if (typeof fechaStr === 'string' && fechaStr.includes('/')) {
          const parts = fechaStr.split('/');
          const d = parseInt(parts[0], 10);
          const dStr = String(d).padStart(2, '0');
          const mStr = String(monthNum).padStart(2, '0');
          return `${dStr}/${mStr}/${anoParam}`;
        }
        const dObj = new Date(fechaStr);
        if (!isNaN(dObj.getTime())) {
          const dStr = String(dObj.getUTCDate()).padStart(2, '0');
          const mStr = String(monthNum).padStart(2, '0');
          return `${dStr}/${mStr}/${anoParam}`;
        }
      } catch (e) {
        // ignore
      }
      return lastDayInHeader;
    };

    // Process Anversa Data
    (records as any[]).forEach(r => {
      const prof = cleanText(r.prof);
      const isSMProf = prof.includes('PSICOLOGIA') || prof.includes('PSIQUIATRA') || prof.includes('PSIQUIATRIA');

      let matchesSM = false;
      for (let i = 1; i <= 7; i++) {
        const diag = cleanText(r[`diagnostico_${i}`]);
        if (!diag || diag.length < 3) continue;

        if (
          diag.includes('REFERENCIAS RECIBIDAS') ||
          diag.includes('REFERENCIAS ENVIADAS') ||
          diag.includes('REFERIDA') ||
          diag.includes('REFERIDO')
        ) {
          continue;
        }

        if (diag.includes('DESCARTAR DIAGNOSTICO')) {
          if (isSMProf) {
            matchesSM = true;
            break;
          }
          continue;
        }

        const found = smSearchStrings.some(sm => diag.includes(sm) || sm.includes(diag));
        if (found) {
          matchesSM = true;
          break;
        }
      }

      if (!matchesSM) return;

      const day = parseDay(r.fecha);
      if (!r.fecha) nullDatesCount++;

      const age = parseInt(r.edad, 10) || 0;
      const tipo = (r.tipo || '').toUpperCase().trim();
      const isNew = (r.cond || '').toUpperCase().trim() === 'N';

      let rowIdx = 0;
      if (tipo === 'D' || tipo === 'M' || (tipo === 'A' && age < 1)) rowIdx = 1;
      else if (age >= 1 && age <= 4) rowIdx = 3;
      else if (age >= 5 && age <= 9) rowIdx = 5;
      else if (age >= 10 && age <= 14) rowIdx = 7;
      else if (age >= 15 && age <= 19) rowIdx = 9;
      else if (age >= 20 && age <= 24) rowIdx = 11;
      else if (age >= 25 && age <= 39) rowIdx = 13;
      else if (age >= 40 && age <= 59) rowIdx = 15;
      else if (age >= 60) rowIdx = 17;

      if (rowIdx > 0) {
        if (!isNew) rowIdx++; // subsiguiente
        if (anversaData[rowIdx] && anversaData[rowIdx][day] !== undefined) {
          anversaData[rowIdx][day]++;
        }
      }
    });

    // Process Reversa Activities
    (records as any[]).forEach(r => {
      const day = parseDay(r.fecha);
      const processedInRow: number[] = [];

      actDefs.forEach(act => {
        if (act.isParticipants || !act.pattern) return;
        if (processedInRow.includes(act.session)) return;

        let found = false;
        const patClean = cleanText(act.pattern);

        for (let i = 1; i <= 7; i++) {
          const diag = cleanText(r[`diagnostico_${i}`]);
          if (diag && diag === patClean) {
            found = true;
            break;
          }
        }

        if (found) {
          if (reversaActivities[act.session] && reversaActivities[act.session][day] !== undefined) {
            reversaActivities[act.session][day]++;
          }
          processedInRow.push(act.session);

          if (act.participants) {
            const targetRow = act.participants;
            const sgVal = parseInt(r.sg, 10) || 0;
            let pCount = 1;
            if (sgVal > 0 && sgVal !== act.session && (sgVal > 43 || sgVal < 19)) {
              pCount = sgVal;
            } else {
              pCount = parseInt(r.numero, 10) || 1;
            }

            if (reversaActivities[targetRow] && reversaActivities[targetRow][day] !== undefined) {
              reversaActivities[targetRow][day] += pCount;
            }
          }
        }
      });
    });

    // Reversa Diagnoses from informes table
    const reversaDiagnoses: Record<string, Record<string, number>> = {};
    const actPatternsClean = actDefs.map(a => cleanText(a.pattern)).filter(Boolean);

    let whereInf = 'ano = ? AND mes = ?';
    const paramsInf: any[] = [anoParam, mesParam];
    if (jornadaParam !== 'TODAS') {
      whereInf += ' AND jornada = ?';
      paramsInf.push(jornadaParam);
    }

    const informesRows = await queryDatabase(
      `SELECT fecha, cod, diagnostico, prof 
       FROM informes 
       WHERE ${whereInf}`,
      paramsInf
    );

    (informesRows as any[]).forEach(ir => {
      const diagClean = cleanText(ir.diagnostico);
      if (!diagClean || diagClean.length < 3) return;

      // Exclude if already an activity
      if (actPatternsClean.some(p => diagClean === p || diagClean.includes(p))) {
        return;
      }

      const prof = cleanText(ir.prof);
      const isSMProf = prof.includes('PSICOLOGIA') || prof.includes('PSIQUIATRA') || prof.includes('PSIQUIATRIA');

      if (diagClean.includes('DESCARTAR DIAGNOSTICO') && !isSMProf) {
        return;
      }

      const matchesSM = smSearchStrings.some(sm => diagClean.includes(sm) || sm.includes(diagClean));
      if (!matchesSM) return;

      const day = parseDay(ir.fecha);
      const key = `${ir.cod || 'S/C'} - ${ir.diagnostico || ''}`.trim();

      if (!reversaDiagnoses[key]) {
        reversaDiagnoses[key] = {};
        dayHeaders.forEach(dh => { reversaDiagnoses[key][dh] = 0; });
      }

      if (reversaDiagnoses[key][day] !== undefined) {
        reversaDiagnoses[key][day]++;
      }
    });

    return NextResponse.json({
      anos,
      ano: anoParam,
      meses,
      mes: mesParam,
      jornadas: ['TODAS', 'MATUTINA', 'VESPERTINA', 'FIN DE SEMANA'],
      jornada: jornadaParam,
      viewType,
      dayHeaders,
      fechasDetalle,
      nullDatesCount,
      anversaData,
      reversaActivities,
      reversaDiagnoses,
      actDefs,
    });
  } catch (error: any) {
    console.error('Error in SM1-07 API:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
