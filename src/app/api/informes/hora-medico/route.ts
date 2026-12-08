import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos } from '@/lib/db';

const MES_MAP: Record<string, number> = {
  ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4, MAYO: 5, JUNIO: 6,
  JULIO: 7, AGOSTO: 8, SEPTIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12
};

function calculateWorkingDays(year: number, monthNum: number) {
  const totalDays = new Date(year, monthNum, 0).getDate();
  let diasLaborables = 0;
  let diasFinSemana = 0;

  for (let d = 1; d <= totalDays; d++) {
    const dayOfWeek = new Date(year, monthNum - 1, d).getDay(); // 0 = Sun, 6 = Sat
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      diasLaborables++;
    } else {
      diasFinSemana++;
    }
  }

  return { totalDays, diasLaborables, diasFinSemana };
}

function cleanDoctorName(name: string): string {
  let cleaned = (name || '').trim();
  const prefixes = ['DR. ', 'DRA. ', 'DR ', 'DRA ', 'G.O. ', 'G.O ', 'GO. ', 'GO '];
  let changed = true;
  while (changed) {
    changed = false;
    for (const pref of prefixes) {
      if (cleaned.toUpperCase().startsWith(pref)) {
        cleaned = cleaned.substring(pref.length).trim();
        changed = true;
        break;
      }
    }
  }
  return cleaned;
}

function getDoctorPriority(medico: any, monthlyDirectorId: number | null): number {
  if ((monthlyDirectorId && Number(medico.id) === Number(monthlyDirectorId)) || medico.es_director) {
    return 1;
  }

  const nomina = (medico.NOMINA || '').toUpperCase();
  const modalidad = (medico.MODALIDAD || '').toUpperCase();
  const especialidad = (medico.ESPECIALIDAD || '').toUpperCase().trim();
  const nombre = (medico.NOM_MED || '').toUpperCase();
  const obs = (medico.observaciones || '').toUpperCase();

  const isONG =
    medico.es_ong ||
    modalidad.includes('ONG') ||
    nomina.includes('ONG') ||
    modalidad.includes('TEMPORAL') ||
    nombre.includes('MEDICOS SIN FRONTERAS') ||
    nombre.includes('UNITEC') ||
    nombre.includes('TEMPORAL') ||
    nombre.includes('ONG') ||
    obs.includes('MEDICOS SIN FRONTERAS') ||
    obs.includes('UNITEC') ||
    obs.includes('TEMPORAL');

  if (isONG) return 99;

  const isSS =
    nomina.includes('SOCIAL') ||
    modalidad.includes('SOCIAL') ||
    especialidad.includes('SOCIAL') ||
    nombre.startsWith('MSS.');

  if (isSS) return 10;

  const isEspecialista =
    especialidad !== '' &&
    especialidad !== 'MEDICO GENERAL' &&
    especialidad !== 'MÉDICO GENERAL';

  if (isEspecialista) return 2;

  const isAcuerdo =
    nomina.includes('ACUERDO') ||
    modalidad.includes('ACUERDO') ||
    nomina.includes('PERMANENTE') ||
    modalidad.includes('PERMANENTE');

  if (isAcuerdo) return 3;

  const isContrato =
    nomina.includes('CONTRATO') ||
    modalidad.includes('CONTRATO');

  if (isContrato) return 4;

  return 5;
}

let cachedAnosData: { timestamp: number; data: number[] } | null = null;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const cachedPeriodos = await getCachedPeriodos();
    let anos = cachedPeriodos.anos.map(Number).filter(Boolean);
    if (!anos.length) anos = [new Date().getFullYear()];

    const reqAno = parseInt(searchParams.get('ano') || '', 10);
    const ano = (reqAno && anos.includes(reqAno)) ? reqAno : anos[0];
    const anoStr = String(ano);

    let meses = cachedPeriodos.mesesPorAno[anoStr] || Object.keys(MES_MAP);
    if (!meses.length) meses = Object.keys(MES_MAP);

    const reqMes = (searchParams.get('mes') || '').trim().toUpperCase();
    const mes = (reqMes && meses.includes(reqMes)) ? reqMes : (meses[meses.length - 1] || 'ENERO');
    const mesStr = mes;
    let jornada = (searchParams.get('jornada') || 'MATUTINA').toUpperCase();
    if (jornada === 'TODAS') jornada = 'TOTAL JORNADAS';
    if (jornada === 'TODAS LAS JORNADAS') jornada = 'TOTAL JORNADAS';

    const tab = (searchParams.get('tab') || 'generales').toLowerCase();
    const onlySS = tab === 'sociales' || jornada === 'SERVICIO SOCIAL';

    const monthNum = MES_MAP[mes] || 1;
    const { totalDays: totalDias, diasLaborables, diasFinSemana } = calculateWorkingDays(ano, monthNum);

    // Settings
    const settingsDb = await queryDatabase('SELECT `key`, `value` FROM settings');
    const settings: Record<string, string> = {};
    (settingsDb as any[]).forEach(s => {
      settings[s.key] = s.value;
    });

    const dirKey = `director_medico_id_${ano}_${mes}`;
    const monthlyDirectorId = settings[dirKey] ? parseInt(settings[dirKey], 10) : (settings['director_medico_id'] ? parseInt(settings['director_medico_id'], 10) : null);

    // Fetch doctors with atenciones and their counts in a SINGLE indexed query (uses ano_mes index)
    const atencionesRows = (await queryDatabase(
      'SELECT medico, COUNT(*) as total FROM registros_globales WHERE ano = ? AND UPPER(TRIM(mes)) = ? GROUP BY medico',
      [anoStr, mesStr]
    )) as any[];

    const atencionesByMedico: Record<string, number> = {};
    const atencionesByCleanName: Record<string, number> = {};
    const medicosConRegistros: string[] = [];
    atencionesRows.forEach(a => {
      if (a.medico) {
        const cleanM = (a.medico || '').toUpperCase().trim();
        const strippedM = cleanDoctorName(cleanM).toUpperCase().trim();
        atencionesByMedico[cleanM] = (atencionesByMedico[cleanM] || 0) + Number(a.total || 0);
        if (strippedM) {
          atencionesByCleanName[strippedM] = (atencionesByCleanName[strippedM] || 0) + Number(a.total || 0);
        }
        medicosConRegistros.push(cleanM);
      }
    });

    // HSC rows (indexed by ano and mes)
    const hscRows = (await queryDatabase(
      'SELECT * FROM hora_sin_consultas WHERE ano = ? AND mes = ?',
      [anoStr, mesStr]
    )) as any[];
    const medicosConHSC: number[] = [];
    const hscByMedico: Record<number, any> = {};
    hscRows.forEach(h => {
      medicosConHSC.push(h.medico_id);
      hscByMedico[h.medico_id] = h;
    });

    // All active doctors for modal pickers (with COALESCE so NULL NOMINA/ESPECIALIDAD are never excluded)
    const allDoctorsDb = await queryDatabase(
      `SELECT id, COD_MED, NOM_MED, ESPECIALIDAD, JORNADA, HORAS_CONTRATADAS, NOMINA, MODALIDAD, consultas_por_hora, observaciones, estado
       FROM medicos
       WHERE (estado = 'activo' OR estado IS NULL OR estado = '')
         AND COALESCE(ESPECIALIDAD, '') NOT LIKE '%NUTRI%'
         AND COALESCE(ESPECIALIDAD, '') NOT LIKE '%PSICOL%'
         AND COALESCE(ESPECIALIDAD, '') NOT LIKE '%ENFERM%'
         AND COALESCE(ESPECIALIDAD, '') NOT LIKE '%AUXILIAR%'
         AND COALESCE(ESPECIALIDAD, '') NOT LIKE '%CONSEJ%'
         AND COALESCE(NOMINA, '') NOT LIKE '%NUTRI%'
         AND COALESCE(NOMINA, '') NOT LIKE '%PSICOL%'
         AND COALESCE(NOMINA, '') NOT LIKE '%ENFERM%'
         AND COALESCE(NOMINA, '') NOT LIKE '%AUXILIAR%'
         AND COALESCE(NOMINA, '') NOT LIKE '%CONSEJ%'
         AND COALESCE(NOM_MED, '') NOT LIKE '%NUTRI%'
         AND COALESCE(NOM_MED, '') NOT LIKE '%PSICOL%'
         AND COALESCE(NOM_MED, '') NOT LIKE '%ENFERM%'
         AND COALESCE(NOM_MED, '') NOT LIKE '%AUXILIAR%'
         AND COALESCE(NOM_MED, '') NOT LIKE '%CONSEJ%'
       ORDER BY NOM_MED`
    );

    // Function to calculate and sort a list of doctors for a specific jornada
    const processJornada = async (jName: string) => {
      // Filter candidates for this jornada & tab
      const candidateDocs = (allDoctorsDb as any[]).filter(m => {
        const nom = (m.NOMINA || '').toUpperCase();
        const mod = (m.MODALIDAD || '').toUpperCase();
        const esp = (m.ESPECIALIDAD || '').toUpperCase();
        const nomMed = (m.NOM_MED || '').toUpperCase();
        const docJornada = (m.JORNADA || 'MATUTINA').toUpperCase();

        // Check if doctor matches jornada (or if checking total / all)
        if (jName !== 'TOTAL JORNADAS' && jName !== 'SERVICIO SOCIAL') {
          if (docJornada !== jName) return false;
        }

        // Check SS vs General
        const isSS =
          nom.includes('SOCIAL') ||
          mod.includes('SOCIAL') ||
          esp.includes('SOCIAL') ||
          nomMed.startsWith('MSS.');

        if (onlySS && !isSS) return false;
        if (!onlySS && isSS) return false;

        // Must have consultations or HSC in this month
        const strippedDoc = cleanDoctorName(m.NOM_MED || '').toUpperCase().trim();
        const hasConsultations =
          (atencionesByMedico[(m.NOM_MED || '').toUpperCase().trim()] || 0) > 0 ||
          (strippedDoc !== '' && (atencionesByCleanName[strippedDoc] || 0) > 0);
        const hasHSC = medicosConHSC.includes(m.id);

        return hasConsultations || hasHSC;
      });

      // Calculate row fields for each doctor
      const rows = candidateDocs.map(m => {
        const hsc = hscByMedico[m.id] || null;
        const mName = (m.NOM_MED || '').toUpperCase().trim();
        const strippedDoc = cleanDoctorName(mName).toUpperCase().trim();
        const atenciones = atencionesByMedico[mName] || (strippedDoc ? (atencionesByCleanName[strippedDoc] || 0) : 0);

        const nomina = (m.NOMINA || '').toUpperCase();
        const modalidad = (m.MODALIDAD || '').toUpperCase();
        const especialidad = (m.ESPECIALIDAD || '').toUpperCase().trim();
        const obs = (m.observaciones || '').toUpperCase();

        const isONG =
          m.es_ong ||
          modalidad.includes('ONG') ||
          nomina.includes('ONG') ||
          modalidad.includes('TEMPORAL') ||
          mName.includes('MEDICOS SIN FRONTERAS') ||
          mName.includes('UNITEC') ||
          mName.includes('TEMPORAL') ||
          mName.includes('ONG') ||
          obs.includes('MEDICOS SIN FRONTERAS') ||
          obs.includes('UNITEC') ||
          obs.includes('TEMPORAL');

        const isSS =
          nomina.includes('SOCIAL') ||
          modalidad.includes('SOCIAL') ||
          especialidad.includes('SOCIAL') ||
          mName.startsWith('MSS.');

        const isAcuerdo =
          !isONG &&
          !isSS &&
          (nomina.includes('ACUERDO') ||
            nomina.includes('PERMANENTE') ||
            modalidad.includes('ACUERDO') ||
            modalidad.includes('PERMANENTE'));

        const isContrato =
          !isONG &&
          (isSS ||
            nomina.includes('CONTRATO') ||
            nomina.includes('INTERINATO') ||
            modalidad.includes('CONTRATO') ||
            modalidad.includes('INTERINATO') ||
            (!isAcuerdo && (nomina !== '' || modalidad !== '')));

        const isEspecialista =
          !isONG &&
          especialidad !== '' &&
          especialidad !== 'MEDICO GENERAL' &&
          especialidad !== 'MÉDICO GENERAL' &&
          !isSS;

        const isGeneral = !isONG && !isEspecialista;

        // Horas por día (semanal / 5 si > 12)
        const rawHrs = parseFloat(m.HORAS_CONTRATADAS) || 0;
        const horasPorDia = rawHrs > 12 ? rawHrs / 5 : (rawHrs || (isSS ? 8 : 6));

        let diasContratados = jName === 'FIN DE SEMANA' ? diasFinSemana : diasLaborables;
        if (hsc && hsc.dias_contratados > 0) {
          diasContratados = parseFloat(hsc.dias_contratados);
        }

        const horasContratadasMes = horasPorDia * diasContratados;

        // HSC components
        const hsc_comp = hsc ? Math.round(parseFloat(hsc.compensatorio) || 0) : 0;
        const hsc_esfam = hsc ? Math.round(parseFloat(hsc.esfam) || 0) : 0;
        const hsc_prom = hsc ? Math.round(parseFloat(hsc.promocion) || 0) : 0;
        const hsc_cong = hsc ? Math.round(parseFloat(hsc.congresos_medicos) || 0) : 0;
        const hsc_campo = hsc ? Math.round(parseFloat(hsc.trabajo_campo) || 0) : 0;
        const hsc_asam = hsc ? Math.round(parseFloat(hsc.convocatoria_general) || 0) : 0;
        const hsc_citas = hsc ? Math.round((parseFloat(hsc.incapacidad) || 0) + (parseFloat(hsc.cita_ihss) || 0)) : 0;
        const hsc_ord = hsc ? Math.round(parseFloat(hsc.vacaciones_ordinarias) || 0) : 0;
        const hsc_profil = hsc ? Math.round(parseFloat(hsc.descanso_profilactico) || 0) : 0;
        const hsc_pers = hsc ? Math.round(parseFloat(hsc.permiso_personal) || 0) : 0;

        const totalOfic = hsc_comp + hsc_esfam + hsc_prom + hsc_cong + hsc_campo + hsc_asam + hsc_citas;
        const totalVac = hsc_ord + hsc_profil;
        const totalPers = hsc_pers;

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

        return {
          id: m.id,
          medico: m.NOM_MED,
          nombreLimpio: cleanDoctorName(m.NOM_MED),
          especialidad: m.ESPECIALIDAD || '',
          jornada: m.JORNADA || jName,
          nomina: m.NOMINA || '',
          modalidad: m.MODALIDAD || '',
          consultas_por_hora: pacientesPorHour,
          observacionesEstatica: m.observaciones || '',
          observacionesDinamica: hsc?.observaciones || '',
          isONG,
          isSS,
          isAcuerdo,
          isContrato,
          isGeneral,
          isEspecialista,
          horasPorDia: isONG ? 0 : horasPorDia,
          diasContratados: isONG ? 0 : diasContratados,
          diasCumplidos: isONG ? 0 : diasCumplidos,
          horasContratadasMes: isONG ? 0 : horasContratadasMes,
          horasCumplidas: isONG ? 0 : horasCumplidas,
          prog: isONG ? 0 : prog,
          repr: isONG ? 0 : repr,
          atenciones,
          rendimiento: isONG ? 0 : rendimiento,
          pacientesPorHour: isONG ? 0 : pacientesPorHour,
          totalOfic,
          totalVac,
          totalPers,
          hsc: {
            dias_contratados: diasContratados,
            hsc_comp,
            hsc_esfam,
            hsc_prom,
            hsc_cong,
            hsc_campo,
            hsc_asam,
            hsc_citas,
            hsc_ord,
            hsc_profil,
            hsc_pers,
            totalOfic,
            totalVac,
            totalPers,
            observaciones: hsc?.observaciones || ''
          },
          posicion: 0
        };
      });

      // Historical positioning
      const savedPositions = await queryDatabase(
        'SELECT medico_id, posicion FROM hora_medico_posiciones WHERE ano = ? AND mes = ? AND jornada = ?',
        [anoStr, mesStr, jName]
      );
      const posMap: Record<number, number> = {};
      (savedPositions as any[]).forEach(p => {
        posMap[p.medico_id] = p.posicion;
      });

      if (!Object.keys(posMap).length) {
        // Sort using priority algorithm
        rows.sort((a, b) => {
          const pA = getDoctorPriority(a, monthlyDirectorId);
          const pB = getDoctorPriority(b, monthlyDirectorId);
          if (pA === pB) {
            return a.medico.localeCompare(b.medico);
          }
          return pA - pB;
        });

        // Save snapshot into hora_medico_posiciones in batch
        if (rows.length > 0) {
          const values: any[] = [];
          const placeholders: string[] = [];
          for (let idx = 0; idx < rows.length; idx++) {
            const pos = idx + 1;
            rows[idx].posicion = pos;
            placeholders.push('(?, ?, ?, ?, ?, NOW(), NOW())');
            values.push(anoStr, mesStr, jName, rows[idx].id, pos);
          }
          await queryDatabase(
            `INSERT INTO hora_medico_posiciones (ano, mes, jornada, medico_id, posicion, created_at, updated_at)
             VALUES ${placeholders.join(', ')}
             ON DUPLICATE KEY UPDATE posicion = VALUES(posicion)`,
            values
          );
        }
      } else {
        let maxPos = Math.max(0, ...Object.values(posMap));
        const newPlaceholders: string[] = [];
        const newValues: any[] = [];
        for (const r of rows) {
          if (posMap[r.id]) {
            r.posicion = posMap[r.id];
          } else {
            maxPos++;
            r.posicion = maxPos;
            newPlaceholders.push('(?, ?, ?, ?, ?, NOW(), NOW())');
            newValues.push(anoStr, mesStr, jName, r.id, maxPos);
          }
        }
        if (newPlaceholders.length > 0) {
          await queryDatabase(
            `INSERT INTO hora_medico_posiciones (ano, mes, jornada, medico_id, posicion, created_at, updated_at)
             VALUES ${newPlaceholders.join(', ')}`,
            newValues
          );
        }
        rows.sort((a, b) => a.posicion - b.posicion);
      }

      return rows;
    };

    let dataByJornada: Record<string, any[]> = {};
    let data: any[] = [];

    if (jornada === 'TOTAL JORNADAS') {
      const jList = ['MATUTINA', 'VESPERTINA', 'FIN DE SEMANA'];
      for (const j of jList) {
        dataByJornada[j] = await processJornada(j);
      }
    } else {
      data = await processJornada(jornada);
      dataByJornada[jornada] = data;
    }

    return NextResponse.json({
      success: true,
      anos,
      ano,
      meses,
      mes,
      jornada,
      tab,
      jornadas: ['MATUTINA', 'VESPERTINA', 'FIN DE SEMANA', 'TOTAL JORNADAS'],
      totalDias,
      diasLaborables,
      diasFinSemana,
      directorId: monthlyDirectorId,
      settings,
      todosLosMedicos: (allDoctorsDb as any[]).map(m => ({
        id: m.id,
        nombre: m.NOM_MED,
        especialidad: m.ESPECIALIDAD,
        jornada: m.JORNADA,
        nomina: m.NOMINA,
        modalidad: m.MODALIDAD,
        observaciones: m.observaciones
      })),
      data,
      dataByJornada
    });
  } catch (error: any) {
    console.error('Error in Hora Médico API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      medico_id,
      ano,
      mes,
      dias_contratados,
      compensatorio,
      esfam,
      promocion,
      congresos_medicos,
      trabajo_campo,
      convocatoria_general,
      incapacidad,
      cita_ihss,
      vacaciones_ordinarias,
      descanso_profilactico,
      permiso_personal,
      observaciones
    } = body;

    if (!medico_id || !ano || !mes) {
      return NextResponse.json({ success: false, error: 'Faltan parámetros obligatorios' }, { status: 400 });
    }

    const dCont = parseFloat(dias_contratados) || 0;
    const vOrd = parseFloat(vacaciones_ordinarias) || 0;
    const dProf = parseFloat(descanso_profilactico) || 0;
    const pPers = parseFloat(permiso_personal) || 0;
    const cComp = parseFloat(compensatorio) || 0;
    const cEsfam = parseFloat(esfam) || 0;
    const cProm = parseFloat(promocion) || 0;
    const cCong = parseFloat(congresos_medicos) || 0;
    const cCamp = parseFloat(trabajo_campo) || 0;
    const cAsam = parseFloat(convocatoria_general) || 0;
    const cIncap = parseFloat(incapacidad) || 0;
    const cIhss = parseFloat(cita_ihss) || 0;

    const total_vacaciones = vOrd + dProf;
    const total_horas_personales = pPers;
    const total_horas_oficiales = cComp + cEsfam + cProm + cCong + cCamp + cAsam + cIncap + cIhss;
    const total_horas = total_vacaciones + total_horas_personales + total_horas_oficiales;

    const existing = await queryDatabase(
      'SELECT id FROM hora_sin_consultas WHERE medico_id = ? AND ano = ? AND UPPER(mes) = ?',
      [medico_id, ano, (mes || '').toUpperCase()]
    );

    if ((existing as any[]).length > 0) {
      await queryDatabase(
        `UPDATE hora_sin_consultas SET
          dias_contratados = ?, compensatorio = ?, esfam = ?, promocion = ?,
          congresos_medicos = ?, trabajo_campo = ?, convocatoria_general = ?,
          incapacidad = ?, cita_ihss = ?, vacaciones_ordinarias = ?,
          descanso_profilactico = ?, permiso_personal = ?, total_vacaciones = ?,
          total_horas_personales = ?, total_horas_oficiales = ?, total_horas = ?,
          observaciones = ?, updated_at = NOW()
         WHERE id = ?`,
        [
          dCont, cComp, cEsfam, cProm, cCong, cCamp, cAsam,
          cIncap, cIhss, vOrd, dProf, pPers, total_vacaciones,
          total_horas_personales, total_horas_oficiales, total_horas,
          observaciones || '', (existing as any[])[0].id
        ]
      );
    } else {
      await queryDatabase(
        `INSERT INTO hora_sin_consultas (
          medico_id, ano, mes, dias_contratados, compensatorio, esfam, promocion,
          congresos_medicos, trabajo_campo, convocatoria_general, incapacidad,
          cita_ihss, vacaciones_ordinarias, descanso_profilactico, permiso_personal,
          total_vacaciones, total_horas_personales, total_horas_oficiales, total_horas,
          observaciones, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          medico_id, ano, (mes || '').toUpperCase(),
          dCont, cComp, cEsfam, cProm, cCong, cCamp, cAsam,
          cIncap, cIhss, vOrd, dProf, pPers, total_vacaciones,
          total_horas_personales, total_horas_oficiales, total_horas,
          observaciones || ''
        ]
      );
    }

    return NextResponse.json({ success: true, message: 'HSC guardado exitosamente' });
  } catch (error: any) {
    console.error('Error saving HSC:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
