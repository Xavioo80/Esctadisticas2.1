import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import * as XLSX from 'xlsx';

const MES_MAP: Record<string, number> = {
  ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4, MAYO: 5, JUNIO: 6,
  JULIO: 7, AGOSTO: 8, SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12
};
const MES_REVERSE: Record<number, string> = {
  1: 'ENERO', 2: 'FEBRERO', 3: 'MARZO', 4: 'ABRIL', 5: 'MAYO', 6: 'JUNIO',
  7: 'JULIO', 8: 'AGOSTO', 9: 'SEPTIEMBRE', 10: 'OCTUBRE', 11: 'NOVIEMBRE', 12: 'DICIEMBRE'
};

function calculateWorkingDays(year: number, monthNum: number) {
  const totalDays = new Date(year, monthNum, 0).getDate();
  let diasLaborables = 0;
  let diasFinSemana = 0;

  for (let d = 1; d <= totalDays; d++) {
    const dayOfWeek = new Date(year, monthNum - 1, d).getDay();
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      diasLaborables++;
    } else {
      diasFinSemana++;
    }
  }

  return { totalDays, diasLaborables, diasFinSemana };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const anoInicio = parseInt(searchParams.get('ano_inicio') || '', 10) || new Date().getFullYear();
    const mesInicio = (searchParams.get('mes_inicio') || 'ENERO').toUpperCase();
    const anoFin = parseInt(searchParams.get('ano_fin') || '', 10) || anoInicio;
    const mesFin = (searchParams.get('mes_fin') || 'DICIEMBRE').toUpperCase();

    const jornadasParam = searchParams.getAll('jornadas') || searchParams.getAll('jornadas[]');
    const selectedJornadas = jornadasParam.length > 0 ? jornadasParam : ['MATUTINA', 'VESPERTINA', 'FIN DE SEMANA'];

    const medicosParam = searchParams.getAll('medicos') || searchParams.getAll('medicos[]');
    const selectedMedicos = medicosParam.map(Number).filter(Boolean);

    // Compute month range
    const startM = MES_MAP[mesInicio] || 1;
    const endM = MES_MAP[mesFin] || 12;

    const allRows: any[] = [];

    // All active doctors
    const medicosDb = await queryDatabase(
      `SELECT id, COD_MED, NOM_MED, ESPECIALIDAD, JORNADA, HORAS_CONTRATADAS, NOMINA, MODALIDAD, consultas_por_hora, observaciones
       FROM medicos
       WHERE estado = 'activo'
         AND ESPECIALIDAD NOT LIKE '%NUTRI%'
         AND ESPECIALIDAD NOT LIKE '%PSICOL%'
         AND ESPECIALIDAD NOT LIKE '%ENFERM%'
         AND ESPECIALIDAD NOT LIKE '%AUXILIAR%'
         AND ESPECIALIDAD NOT LIKE '%CONSEJ%'
         AND NOMINA NOT LIKE '%NUTRI%'
         AND NOMINA NOT LIKE '%PSICOL%'
         AND NOMINA NOT LIKE '%ENFERM%'
         AND NOMINA NOT LIKE '%AUXILIAR%'
         AND NOMINA NOT LIKE '%CONSEJ%'
       ORDER BY NOM_MED`
    );

    for (let cAno = anoInicio; cAno <= anoFin; cAno++) {
      const minM = cAno === anoInicio ? startM : 1;
      const maxM = cAno === anoFin ? endM : 12;

      for (let cMonth = minM; cMonth <= maxM; cMonth++) {
        const cMesNombre = MES_REVERSE[cMonth];
        const { diasLaborables, diasFinSemana } = calculateWorkingDays(cAno, cMonth);

        // Fetch atenciones
        const atencionesRows = await queryDatabase(
          'SELECT TRIM(medico) as medico, COUNT(*) as total FROM registros_globales WHERE ano = ? AND UPPER(mes) = ? GROUP BY TRIM(medico)',
          [cAno, cMesNombre]
        );
        const atencionesMap: Record<string, number> = {};
        (atencionesRows as any[]).forEach(a => {
          if (a.medico) atencionesMap[a.medico.toUpperCase().trim()] = a.total;
        });

        // Fetch HSC
        const hscRows = await queryDatabase(
          'SELECT * FROM hora_sin_consultas WHERE ano = ? AND UPPER(mes) = ?',
          [cAno, cMesNombre]
        );
        const hscMap: Record<number, any> = {};
        (hscRows as any[]).forEach(h => {
          hscMap[h.medico_id] = h;
        });

        for (const jName of selectedJornadas) {
          for (const m of (medicosDb as any[])) {
            if (selectedMedicos.length > 0 && !selectedMedicos.includes(m.id)) {
              continue;
            }

            const docJornada = (m.JORNADA || 'MATUTINA').toUpperCase();
            if (docJornada !== jName) continue;

            const hsc = hscMap[m.id] || null;
            const mName = (m.NOM_MED || '').toUpperCase().trim();
            const atenciones = atencionesMap[mName] || 0;

            const rawHrs = parseFloat(m.HORAS_CONTRATADAS) || 0;
            const horasPorDia = rawHrs > 12 ? rawHrs / 5 : (rawHrs || 6);

            let diasContratados = jName === 'FIN DE SEMANA' ? diasFinSemana : diasLaborables;
            if (hsc && hsc.dias_contratados > 0) diasContratados = parseFloat(hsc.dias_contratados);

            const horasContratadasMes = horasPorDia * diasContratados;

            const cComp = hsc ? parseFloat(hsc.compensatorio) || 0 : 0;
            const cEsfam = hsc ? parseFloat(hsc.esfam) || 0 : 0;
            const cProm = hsc ? parseFloat(hsc.promocion) || 0 : 0;
            const cCong = hsc ? parseFloat(hsc.congresos_medicos) || 0 : 0;
            const cCamp = hsc ? parseFloat(hsc.trabajo_campo) || 0 : 0;
            const cAsam = hsc ? parseFloat(hsc.convocatoria_general) || 0 : 0;
            const cIncap = hsc ? (parseFloat(hsc.incapacidad) || 0) + (parseFloat(hsc.cita_ihss) || 0) : 0;
            const vOrd = hsc ? parseFloat(hsc.vacaciones_ordinarias) || 0 : 0;
            const dProf = hsc ? parseFloat(hsc.descanso_profilactico) || 0 : 0;
            const pPers = hsc ? parseFloat(hsc.permiso_personal) || 0 : 0;

            const totalOfic = cComp + cEsfam + cProm + cCong + cCamp + cAsam + cIncap;
            const totalVac = vOrd + dProf;
            const totalPers = pPers;

            const esp = (m.ESPECIALIDAD || '').toUpperCase().trim();
            const nom = (m.NOMINA || '').toUpperCase();
            const mod = (m.MODALIDAD || '').toUpperCase();
            const isSS = nom.includes('SOCIAL') || mod.includes('SOCIAL') || esp.includes('SOCIAL');
            const isEspecialista = esp !== '' && esp !== 'MEDICO GENERAL' && esp !== 'MÉDICO GENERAL' && !isSS;

            let pacientesPorHour = parseFloat(m.consultas_por_hora) || 0;
            if (pacientesPorHour <= 0) {
              pacientesPorHour = isSS ? 3 : (isEspecialista ? 4 : 6);
            }

            const prog = diasContratados * (horasPorDia * pacientesPorHour);
            const horasDescontadasMeta = totalOfic + totalVac;
            const horasCumplidas = horasContratadasMes - horasDescontadasMeta;
            const diasCumplidos = horasPorDia > 0 ? (horasCumplidas / horasPorDia) : 0;
            const repr = prog - (horasDescontadasMeta * pacientesPorHour);

            let rendimiento = 0;
            if (repr <= 0) {
              rendimiento = (horasContratadasMes > 0 && horasDescontadasMeta >= horasContratadasMes) ? 100 : 0;
            } else {
              rendimiento = (atenciones / repr) * 100;
            }

            const obsEstatica = (m.observaciones || '').trim();
            const obsDinamica = (hsc?.observaciones || '').trim();
            let obsCompleta = obsEstatica;
            if (obsDinamica) {
              obsCompleta = obsCompleta ? `${obsCompleta}, ${obsDinamica}` : obsDinamica;
            }

            allRows.push({
              AÑO: cAno,
              MES: cMesNombre,
              JORNADA: jName,
              CÓDIGO: m.COD_MED || '',
              'NOMBRE MÉDICO': m.NOM_MED,
              ESPECIALIDAD: m.ESPECIALIDAD || '',
              ATENCIONES: atenciones,
              'HRS DIARIAS': horasPorDia,
              'DÍAS CUMP.': Math.round(diasCumplidos),
              'HRS CUMP.': Math.round(horasCumplidas),
              'PROG.': Math.round(prog),
              'REPR.': Math.round(repr),
              'RENDIMIENTO %': `${Math.round(rendimiento)}%`,
              OFICIALES: Math.round(totalOfic),
              VACACIONES: Math.round(totalVac),
              PERSONALES: Math.round(totalPers),
              OBSERVACIONES: obsCompleta
            });
          }
        }
      }
    }

    const worksheet = XLSX.utils.json_to_sheet(allRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Hora Médico');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="Reporte_HoraMedico_${anoInicio}_${anoFin}.xlsx"`,
      },
    });
  } catch (error: any) {
    console.error('Error generating Excel for Hora Médico:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
