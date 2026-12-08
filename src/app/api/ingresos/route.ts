import { NextResponse } from 'next/server';
import { queryDatabase, getCachedPeriodos, getCachedMedicos, getLocalIsoDate, getLocalSqlTimestamp } from '@/lib/db';
import { requireSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Calcula la semana epidemiológica según el estándar sanitario
 */
function getSemanaEpidemiologica(fechaStr: string): number {
  const d = new Date(fechaStr);
  const target = new Date(d.valueOf());
  const dayNr = (d.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setUTCMonth(0, 1);
  if (target.getUTCDay() !== 4) {
    target.setUTCMonth(0, 1 + ((4 - target.getUTCDay()) + 7) % 7);
  }
  return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
}

const diasSemanaMap = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const mesesNombres = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function getDoctorInitials(name: string): string {
  const clean = name.trim().toUpperCase();
  if (clean.startsWith('DRA.') || clean.startsWith('DR.')) return 'DR';
  if (clean.startsWith('MSS.')) return 'MS';
  if (clean.startsWith('G.O.') || clean.startsWith('GO.')) return 'GO';
  if (clean.startsWith('LIC.') || clean.startsWith('LICENCIADA')) return 'LI';
  if (clean.startsWith('MEDICOS')) return 'ME';
  const parts = clean.split(' ').filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.substring(0, 2).toUpperCase();
}

function getAvatarBg(initials: string): string {
  switch (initials) {
    case 'DR': return 'bg-blue-600 text-white';
    case 'GO': return 'bg-indigo-600 text-white';
    case 'MS': return 'bg-purple-600 text-white';
    case 'LI': return 'bg-slate-700 text-white';
    case 'ME': return 'bg-emerald-700 text-white';
    default: return 'bg-sky-700 text-white';
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const fecha = searchParams.get('fecha');
  const medico = searchParams.get('medico');
  const jornada = searchParams.get('jornada');

  try {
    // 0. Obtener años disponibles, último período y lista de médicos desde caché ultrarrápido
    const [periodos, medicosList] = await Promise.all([
      getCachedPeriodos(),
      getCachedMedicos(),
    ]);

    const { availableYears, latestYear, latestMonth, monthsByYear } = periodos;

    const ano = searchParams.get('ano') || latestYear;
    const mesRaw = searchParams.get('mes') || latestMonth;
    const mes = mesRaw && mesRaw !== 'Todos' ? mesRaw.trim().toUpperCase() : mesRaw;

    // 2. Base where clause (usando índices compuestos registros_globales_ano_mes_index)
    const periodWhereConditions: string[] = ['rg.medico IS NOT NULL AND rg.medico != \'\''];
    const periodParams: any[] = [];

    if (fecha) {
      periodWhereConditions.push('rg.fecha = ?');
      periodParams.push(fecha);
    } else {
      if (ano && ano !== 'Todos') {
        periodWhereConditions.push('rg.ano = ?');
        periodParams.push(ano);
      }
      if (mes && mes !== 'Todos') {
        periodWhereConditions.push('rg.mes = ?');
        periodParams.push(mes);
      }
    }

    const whereConditions: string[] = [...periodWhereConditions];
    const params: any[] = [...periodParams];

    if (medico && medico !== 'Todos los médicos') {
      whereConditions.push('rg.medico = ?');
      params.push(medico);
    }

    if (jornada && jornada !== 'Todas las jornadas' && jornada !== 'TODAS') {
      if (jornada.toUpperCase() === 'MATUTINA') {
        whereConditions.push('(rg.jornada = ? OR rg.jornada IS NULL OR rg.jornada = \'\')');
        params.push('MATUTINA');
      } else {
        whereConditions.push('rg.jornada = ?');
        params.push(jornada);
      }
    }

    const whereSql = whereConditions.join(' AND ');
    const periodWhereSql = periodWhereConditions.join(' AND ');

    // 3. Consultar registros y opciones en cascada (médicos y jornadas disponibles en el período)
    const [rows, periodMedicosRows, periodJornadasRows] = await Promise.all([
      queryDatabase<{
        id: number;
        fecha: string | Date;
        medico: string;
        jornada: string;
        user_id: number | null;
        user_name: string | null;
        numero: number | null;
        edad: number | string | null;
        tipo: string | null;
        created_at: string | Date | null;
        row_diag: number;
      }>(
        `
        SELECT 
          rg.id,
          rg.fecha,
          rg.medico,
          COALESCE(NULLIF(rg.jornada, ''), 'MATUTINA') AS jornada,
          rg.user_id,
          u.name AS user_name,
          rg.numero,
          rg.edad,
          rg.tipo,
          rg.created_at,
          (
            (CASE WHEN NULLIF(rg.cod_1, '') IS NOT NULL THEN 1 ELSE 0 END) +
            (CASE WHEN NULLIF(rg.cod_2, '') IS NOT NULL THEN 1 ELSE 0 END) +
            (CASE WHEN NULLIF(rg.cod_3, '') IS NOT NULL THEN 1 ELSE 0 END) +
            (CASE WHEN NULLIF(rg.cod_4, '') IS NOT NULL THEN 1 ELSE 0 END) +
            (CASE WHEN NULLIF(rg.cod_5, '') IS NOT NULL THEN 1 ELSE 0 END) +
            (CASE WHEN NULLIF(rg.cod_6, '') IS NOT NULL THEN 1 ELSE 0 END) +
            (CASE WHEN NULLIF(rg.cod_7, '') IS NOT NULL THEN 1 ELSE 0 END)
          ) AS row_diag
        FROM registros_globales rg
        LEFT JOIN users u ON rg.user_id = u.id
        WHERE ${whereSql}
        ORDER BY rg.fecha DESC, rg.medico ASC, rg.id ASC
        LIMIT 20000
      `,
        params
      ),
      queryDatabase<{ medico: string }>(
        `SELECT DISTINCT rg.medico FROM registros_globales rg WHERE ${periodWhereSql} ORDER BY rg.medico ASC`,
        periodParams
      ),
      queryDatabase<{ jornada: string }>(
        `SELECT DISTINCT COALESCE(NULLIF(rg.jornada, ''), 'MATUTINA') AS jornada FROM registros_globales rg WHERE ${periodWhereSql} ORDER BY jornada ASC`,
        periodParams
      ),
    ]);

    const medicosCascada = periodMedicosRows.map((r) => r.medico).filter(Boolean);
    const jornadasCascada = periodJornadasRows.map((r) => r.jornada).filter(Boolean);

    const normalizeFechaIso = (raw: string | Date): string => {
      if (!raw) return '';
      if (raw instanceof Date) return raw.toISOString().slice(0, 10);
      const str = String(raw);
      return str.includes('T') ? str.split('T')[0] : str.slice(0, 10);
    };

    const parseBatchTimeMs = (raw: string | Date | null): number | null => {
      if (!raw) return null;
      const d = raw instanceof Date ? raw : new Date(String(raw).replace(' ', 'T'));
      return isNaN(d.getTime()) ? null : d.getTime();
    };

    const formatHora = (raw: string | Date | null): string => {
      if (!raw) return 'S/H';
      const d = raw instanceof Date ? raw : new Date(String(raw).replace(' ', 'T'));
      if (isNaN(d.getTime())) return 'S/H';
      return d.toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit', hour12: true });
    };

    const todayIso = getLocalIsoDate();
    let totalConsultas = 0;
    let registrosHoy = 0;
    const distinctMedicos = new Set<string>();

    // Agrupar filas por fecha -> médico
    const dateDoctorMap = new Map<
      string,
      {
        fechaOriginal: string;
        fechaFormateada: string;
        diaSemana: string;
        medicosMap: Map<string, typeof rows>;
      }
    >();

    for (const r of rows) {
      const f = normalizeFechaIso(r.fecha);
      if (!f) continue;

      totalConsultas += 1;
      if (f === todayIso) registrosHoy += 1;
      distinctMedicos.add(r.medico);

      if (!dateDoctorMap.has(f)) {
        let fFormateada = f;
        let diaSemana = '';
        if (f.includes('-')) {
          const parts = f.split('-');
          if (parts.length === 3) {
            fFormateada = `${parts[2]}-${parts[1]}-${parts[0]}`;
            const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
            diaSemana = diasSemanaMap[d.getDay()] || '';
          }
        }
        dateDoctorMap.set(f, {
          fechaOriginal: f,
          fechaFormateada: fFormateada,
          diaSemana,
          medicosMap: new Map(),
        });
      }

      const dayGroup = dateDoctorMap.get(f)!;
      const docKey = r.medico.trim();
      if (!dayGroup.medicosMap.has(docKey)) {
        dayGroup.medicosMap.set(docKey, []);
      }
      dayGroup.medicosMap.get(docKey)!.push(r);
    }

    // Construir lotes por día y sub_registros por envío dentro de cada médico
    const gruposPorFecha = Array.from(dateDoctorMap.values()).map((dayGroup) => {
      const medicosListForDay: any[] = [];
      let totalAtencionesDia = 0;

      for (const [medNombre, medRows] of dayGroup.medicosMap.entries()) {
        // Segmentar envíos independientes del mismo médico en la misma fecha
        interface SubBatch {
          ids: number[];
          userId: number | null;
          usuario: string;
          jornada: string;
          hora: string;
          lastTimeMs: number | null;
          lastNumero: number;
          atenciones: number;
          diagnosticos: number;
          menores5: number;
        }

        const batches: SubBatch[] = [];
        for (const row of medRows) {
          const rowUserId = row.user_id ?? null;
          const rowUsuario = row.user_name || 'S/U';
          const rowJornada = row.jornada || 'MATUTINA';
          const rowNum = Number(row.numero) || 0;
          const rowTimeMs = parseBatchTimeMs(row.created_at);
          const rowEdad = Number(row.edad);
          const rowTipo = String(row.tipo || 'A').trim().toUpperCase();
          const isMenor5 =
            !isNaN(rowEdad) && row.edad !== null && String(row.edad).trim() !== ''
              ? (rowTipo === 'D' || rowTipo === 'M' || (rowTipo === 'A' && rowEdad < 5) ? 1 : 0)
              : 0;

          const current = batches[batches.length - 1];
          const sameUser = current && current.userId === rowUserId;
          const sameJornada = current && current.jornada === rowJornada;
          const timeClose =
            current &&
            (rowTimeMs === null || current.lastTimeMs === null
              ? true
              : Math.abs(rowTimeMs - current.lastTimeMs) <= 10000);
          const numeroReset =
            current && rowNum > 0 && current.lastNumero > 0 && rowNum <= current.lastNumero;

          if (current && sameUser && sameJornada && timeClose && !numeroReset) {
            current.ids.push(row.id);
            current.atenciones += 1;
            current.diagnosticos += Number(row.row_diag || 0);
            current.menores5 += isMenor5;
            if (rowNum > 0) current.lastNumero = rowNum;
            if (rowTimeMs !== null) current.lastTimeMs = rowTimeMs;
          } else {
            batches.push({
              ids: [row.id],
              userId: rowUserId,
              usuario: rowUsuario,
              jornada: rowJornada,
              hora: formatHora(row.created_at),
              lastTimeMs: rowTimeMs,
              lastNumero: rowNum,
              atenciones: 1,
              diagnosticos: Number(row.row_diag || 0),
              menores5: isMenor5,
            });
          }
        }

        const totalAtencionesMed = medRows.length;
        const totalDiagMed = batches.reduce((acc, b) => acc + b.diagnosticos, 0);
        const totalMenor5Med = batches.reduce((acc, b) => acc + b.menores5, 0);
        totalAtencionesDia += totalAtencionesMed;

        const uniqueUsers = Array.from(new Set(batches.map((b) => b.usuario)));
        const uniqueJornadas = Array.from(new Set(batches.map((b) => b.jornada)));
        const inits = getDoctorInitials(medNombre);

        medicosListForDay.push({
          id: `${dayGroup.fechaOriginal}_${medNombre}`,
          medico: medNombre,
          initials: inits,
          avatarBg: getAvatarBg(inits),
          badgeExtra: batches.length > 1 ? `${batches.length} envíos` : undefined,
          usuario: uniqueUsers.length > 1 ? 'Varios' : uniqueUsers[0] || 'S/U',
          jornada: uniqueJornadas.length > 1 ? 'VARIAS' : uniqueJornadas[0] || 'MATUTINA',
          atenciones: totalAtencionesMed,
          diagnosticos: totalDiagMed,
          menores5: totalMenor5Med,
          sub_registros: batches.map((b, idx) => ({
            id: `${dayGroup.fechaOriginal}_${medNombre}_envio_${idx + 1}`,
            envioNum: idx + 1,
            hora: b.hora,
            usuario: b.usuario,
            jornada: b.jornada,
            atenciones: b.atenciones,
            diagnosticos: b.diagnosticos,
            menores5: b.menores5,
            ids: b.ids,
          })),
        });
      }

      medicosListForDay.sort((a, b) => b.atenciones - a.atenciones);

      return {
        fechaOriginal: dayGroup.fechaOriginal,
        fechaFormateada: dayGroup.fechaFormateada,
        diaSemana: dayGroup.diaSemana,
        totalAtenciones: totalAtencionesDia,
        medicos: medicosListForDay,
      };
    });

    return NextResponse.json({
      success: true,
      availableYears,
      monthsByYear,
      latestYear,
      latestMonth,
      kpis: {
        totalRegistros: totalConsultas,
        medicosActivos: distinctMedicos.size,
        registrosHoy,
      },
      medicosList: medicosCascada.length > 0 ? medicosCascada : medicosList,
      jornadasList: jornadasCascada,
      gruposPorFecha,
    });
  } catch (error) {
    console.error('[Ingresos GET Error]:', error);
    return NextResponse.json(
      { success: false, message: 'Error al consultar ingresos clínicos' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;
    const session = auth.session;
    const body = await request.json();

    // Soporta guardado individual o masivo (storeMassive)
    const items = Array.isArray(body) ? body : [body];
    if (items.length === 0) {
      return NextResponse.json({ success: false, message: 'No hay registros para guardar' }, { status: 400 });
    }

    const batchCreatedAt = getLocalSqlTimestamp();

    const insertedIds: number[] = [];

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      const fecha = item.fecha || getLocalIsoDate();
      const d = new Date(fecha.includes('T') ? fecha : `${fecha}T12:00:00`);
      const ano = String(d.getFullYear());
      const mes = (mesesNombres[d.getMonth()] || 'ENERO').toUpperCase();
      const se = getSemanaEpidemiologica(fecha);

      const sql = `
        INSERT INTO registros_globales (
          ano, mes, numero, fecha, se, cm, medico, prof, exp, identidad,
          nombre_paciente, telefono, fecha_nacimiento, sexo, edad, tipo,
          colonia, cod_1, diagnostico_1, cond_1, cod_2, diagnostico_2, cond_2,
          cod_3, diagnostico_3, cond_3, referido_a, jornada, user_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const params = [
        ano,
        mes,
        Number(item.numero) || idx + 1,
        fecha,
        se,
        item.cm || '',
        item.medico || '',
        item.prof || 'MÉDICO GENERAL',
        item.exp || '',
        item.identidad || '',
        item.nombre_paciente || '',
        item.telefono || '',
        item.fecha_nacimiento || null,
        item.sexo || 'M',
        Number(item.edad) || 0,
        item.tipo || 'Primera Vez',
        item.colonia || '',
        item.cod_1 || '',
        item.diagnostico_1 || '',
        item.cond_1 || '',
        item.cod_2 || '',
        item.diagnostico_2 || '',
        item.cond_2 || '',
        item.cod_3 || '',
        item.diagnostico_3 || '',
        item.cond_3 || '',
        item.referido_a || 'Ninguna',
        item.jornada || 'MATUTINA',
        session?.id || null,
        batchCreatedAt,
      ];

      const res: any = await queryDatabase(sql, params);
      if (res?.insertId) {
        insertedIds.push(res.insertId);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Se registraron exitosamente ${items.length} consultas ambulatorias.`,
      insertedCount: items.length,
      ids: insertedIds,
    });
  } catch (error) {
    console.error('[Ingresos POST Error]:', error);
    return NextResponse.json(
      { success: false, message: 'Error al procesar el guardado de consultas' },
      { status: 500 }
    );
  }
}
