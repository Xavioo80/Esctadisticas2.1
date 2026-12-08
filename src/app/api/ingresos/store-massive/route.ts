import { NextResponse } from 'next/server';
import { withTransaction, getLocalIsoDate, getLocalSqlTimestamp } from '@/lib/db';
import { requireSession } from '@/lib/auth';
import { syncRegistroToInformes } from '@/lib/sync-informes';
import { finalizeDateMask } from '@/app/ingresos/create/utils';

const mesesNombres = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
];

function getEpidemWeek(dateStr: string): number {
  try {
    const d = new Date(dateStr + 'T12:00:00');
    if (isNaN(d.getTime())) return 1;
    const y = d.getFullYear();
    const jan1 = new Date(y, 0, 1, 12, 0, 0);
    const dayOfJan1 = jan1.getDay();
    const firstSun = (dayOfJan1 === 0) ? jan1 : new Date(y, 0, 1 + (7 - dayOfJan1), 12, 0, 0);
    if (d < firstSun) return 53;
    return Math.floor(((d.getTime() - firstSun.getTime()) / 86400000) / 7) + 1;
  } catch {
    return 1;
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireSession();
    if (!auth.ok) return auth.response;
    const session = auth.session;
    const body = await request.json();
    const rows = body.rows || (Array.isArray(body) ? body : []);

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'No se recibieron datos de filas para guardar' },
        { status: 400 }
      );
    }

    const batchCreatedAt = getLocalSqlTimestamp();

    let lastSavedPeriod: { ano: string; mes: string; fecha: string } | null = null;

    const savedCount = await withTransaction(async (conn) => {
      // Cache de códigos de médico para resolver `cm` -> `NOM_MED` si `medico` viene vacío
      const medicoByCode = new Map<string, string>();
      const missingMedCodes = Array.from(
        new Set(
          rows
            .filter((r: any) => (!r?.medico || !String(r.medico).trim()) && r?.cm && String(r.cm).trim())
            .map((r: any) => String(r.cm).trim().toUpperCase())
        )
      );
      if (missingMedCodes.length > 0) {
        try {
          const [medRows]: any = await conn.query(
            `SELECT UPPER(TRIM(COD_MED)) AS cod, TRIM(NOM_MED) AS nom FROM medicos WHERE UPPER(TRIM(COD_MED)) IN (?)`,
            [missingMedCodes]
          );
          for (const mr of medRows || []) {
            if (mr.cod && mr.nom) medicoByCode.set(mr.cod, mr.nom);
          }
        } catch {
          // ignore lookup failure
        }
      }

      let count = 0;
      for (let index = 0; index < rows.length; index++) {
        const row = rows[index];
        const hasBasicData = !!(row.fecha || row.medico || row.cm || row.nombre_paciente || row.identidad);
        if (!hasBasicData) continue;

        let fechaFormatted = row.fecha ? finalizeDateMask(String(row.fecha), { isBirthDate: false }) : getLocalIsoDate();
        if (typeof fechaFormatted === 'string' && fechaFormatted.includes('/')) {
          const parts = fechaFormatted.split('/');
          if (parts.length === 3) {
            fechaFormatted = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
          }
        }

        let fechaNacFormatted: string | null = row.fecha_nacimiento
          ? finalizeDateMask(String(row.fecha_nacimiento), { isBirthDate: true })
          : null;
        if (typeof fechaNacFormatted === 'string' && fechaNacFormatted.includes('/')) {
          const parts = fechaNacFormatted.split('/');
          if (parts.length === 3) {
            fechaNacFormatted = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
          }
        }

        const d = new Date(fechaFormatted + 'T12:00:00');
        const ano = !isNaN(d.getFullYear()) ? d.getFullYear() : (row.ano || 2026);
        const mes = !isNaN(d.getMonth()) ? mesesNombres[d.getMonth()] : (row.mes || 'OCTUBRE');
        const se = row.se || getEpidemWeek(fechaFormatted);

        const rawMedico = String(row.medico || '').trim();
        const rawCm = String(row.cm || '').trim();
        const resolvedMedico = rawMedico || (rawCm ? medicoByCode.get(rawCm.toUpperCase()) || '' : '') || 'SIN MÉDICO';

        if (!lastSavedPeriod || fechaFormatted >= lastSavedPeriod.fecha) {
          lastSavedPeriod = {
            ano: String(ano),
            mes: String(mes).toUpperCase(),
            fecha: fechaFormatted,
          };
        }

        const sql = `
          INSERT INTO registros_globales (
            ano, mes, numero, cm, medico, prof, fecha, se, exp, identidad,
            nombre_paciente, telefono, fecha_nacimiento, etnia, sexo, edad, tipo,
            rango, rango_2, rango_3, rango_4, rango_5, cond, cod_col, colonia,
            cod_1, diagnostico_1, cond_1,
            cod_2, diagnostico_2, cond_2,
            cod_3, diagnostico_3, cond_3,
            cod_4, diagnostico_4, cond_4,
            cod_5, diagnostico_5, cond_5,
            cod_6, diagnostico_6, cond_6,
            cod_7, diagnostico_7, cond_7,
            sg, sg2, referido_a, referido_de, pg_emb, jornada, sm, user_id, created_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?, ?, ?
          )
        `;

        const params = [
          ano, mes, row.numero || (index + 1), rawCm, resolvedMedico,
          row.prof || 'MÉDICO GENERAL', fechaFormatted, se, row.exp || '', row.identidad || '',
          row.nombre_paciente || '', row.telefono || '', fechaNacFormatted, row.etnia || 'MESTIZO',
          row.sexo || 'M', Number(row.edad) || 0, row.tipo || 'A',
          row.rango || '', row.rango_2 || '', row.rango_3 || '', row.rango_4 || '', row.rango_5 || '',
          row.cond || '', row.cod_col || '', row.colonia || '',
          row.cod_1 || '', row.diagnostico_1 || '', row.cond_1 || '',
          row.cod_2 || '', row.diagnostico_2 || '', row.cond_2 || '',
          row.cod_3 || '', row.diagnostico_3 || '', row.cond_3 || '',
          row.cod_4 || '', row.diagnostico_4 || '', row.cond_4 || '',
          row.cod_5 || '', row.diagnostico_5 || '', row.cond_5 || '',
          row.cod_6 || '', row.diagnostico_6 || '', row.cond_6 || '',
          row.cod_7 || '', row.diagnostico_7 || '', row.cond_7 || '',
          row.sg || '', row.sg2 || '', row.referido_a || '', row.referido_de || '',
          row.pg_emb || 'POBLACIONGENERAL', row.jornada || 'MATUTINA', row.sm || '',
          session?.id || null, batchCreatedAt
        ];

        const [insertRes]: any = await conn.query(sql, params);
        const insertId = Number(insertRes?.insertId || 0);
        count++;

        if (insertId > 0) {
          await syncRegistroToInformes(
            insertId,
            {
              ano, mes, numero: row.numero || (index + 1), cm: rawCm, medico: resolvedMedico,
              prof: row.prof || 'MÉDICO GENERAL', fecha: fechaFormatted, se, exp: row.exp || '',
              identidad: row.identidad || '', nombre_paciente: row.nombre_paciente || '',
              telefono: row.telefono || '', fecha_nacimiento: fechaNacFormatted,
              etnia: row.etnia || 'MESTIZO', sexo: row.sexo || 'M', edad: Number(row.edad) || 0,
              tipo: row.tipo || 'A', rango: row.rango || '', rango_2: row.rango_2 || '',
              rango_3: row.rango_3 || '', rango_4: row.rango_4 || '', rango_5: row.rango_5 || '',
              cond: row.cond || '', cod_col: row.cod_col || '', colonia: row.colonia || '',
              cod_1: row.cod_1 || '', diagnostico_1: row.diagnostico_1 || '', cond_1: row.cond_1 || '',
              cod_2: row.cod_2 || '', diagnostico_2: row.diagnostico_2 || '', cond_2: row.cond_2 || '',
              cod_3: row.cod_3 || '', diagnostico_3: row.diagnostico_3 || '', cond_3: row.cond_3 || '',
              cod_4: row.cod_4 || '', diagnostico_4: row.diagnostico_4 || '', cond_4: row.cond_4 || '',
              cod_5: row.cod_5 || '', diagnostico_5: row.diagnostico_5 || '', cond_5: row.cond_5 || '',
              cod_6: row.cod_6 || '', diagnostico_6: row.diagnostico_6 || '', cond_6: row.cond_6 || '',
              cod_7: row.cod_7 || '', diagnostico_7: row.diagnostico_7 || '', cond_7: row.cond_7 || '',
              sg: row.sg || '', sg2: row.sg2 || '', referido_a: row.referido_a || '',
              referido_de: row.referido_de || '', pg_emb: row.pg_emb || 'POBLACIONGENERAL',
              jornada: row.jornada || 'MATUTINA', sm: row.sm || '',
            },
            conn
          );
        }

        if (row.identidad) {
          const cleanDni = String(row.identidad).replace(/\D/g, '');
          const upperNom = String(row.nombre_paciente || '').toUpperCase().trim();
          if (cleanDni.length >= 5 && upperNom && !upperNom.startsWith('PACIENTE DE') && !upperNom.includes('SIN REGISTRO EN BASE DE DATOS') && !upperNom.includes('PACIENTE NO ENCONTRADO')) {
            const formattedDni = cleanDni.length === 13
              ? `${cleanDni.substring(0, 4)}-${cleanDni.substring(4, 8)}-${cleanDni.substring(8)}`
              : row.identidad;
            await conn.query(
              `INSERT INTO pacientes (nombre_completo, dni, dni_limpio, expediente, fecha_nacimiento, colonia, telefono, edad, sexo, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
               ON DUPLICATE KEY UPDATE
                 nombre_completo = COALESCE(NULLIF(VALUES(nombre_completo), ''), nombre_completo),
                 dni = COALESCE(NULLIF(VALUES(dni), ''), dni),
                 expediente = COALESCE(NULLIF(VALUES(expediente), ''), expediente),
                 fecha_nacimiento = COALESCE(VALUES(fecha_nacimiento), fecha_nacimiento),
                 colonia = COALESCE(NULLIF(VALUES(colonia), ''), colonia),
                 telefono = COALESCE(NULLIF(VALUES(telefono), ''), telefono),
                 edad = COALESCE(VALUES(edad), edad),
                 sexo = COALESCE(NULLIF(VALUES(sexo), ''), sexo),
                 updated_at = NOW()`,
              [
                upperNom,
                formattedDni,
                cleanDni,
                String(row.exp || '').trim().toUpperCase() || null,
                fechaNacFormatted,
                String(row.colonia || '').trim().toUpperCase() || null,
                String(row.telefono || '').trim() || null,
                Number(row.edad) > 0 ? Number(row.edad) : null,
                String(row.sexo || '').trim().toUpperCase() || null,
              ]
            );
          }
        }
      }
      return count;
    });

    return NextResponse.json({
      success: true,
      message: `Se guardaron ${savedCount} registros correctamente`,
      count: savedCount,
      savedPeriod: lastSavedPeriod,
    });
  } catch (error: any) {
    console.error('[StoreMassive Error]:', error);
    return NextResponse.json(
      { success: false, message: error?.message || 'Error guardando registros' },
      { status: 500 }
    );
  }
}
