import type mysql from 'mysql2/promise';
import { getDbPool, queryDatabase } from '@/lib/db';

const SVS_RULES: { enfermedad: string; keywords: string[] }[] = [
  { enfermedad: 'DIARREA SIN SANGRE', keywords: ['DIARREA', 'DIARREAS'] },
  { enfermedad: 'DISENTERIA', keywords: ['DISENTERIA'] },
  { enfermedad: 'COLERA', keywords: ['COLERA'] },
  { enfermedad: 'FIEBRE TIFOIDEA', keywords: ['TIFOIDEA', 'PARATIFOIDEA'] },
  { enfermedad: 'PARALISIS FLACIDA', keywords: ['PARALISIS FLACIDA'] },
  { enfermedad: 'SARAMPION', keywords: ['SARAMPION'] },
  { enfermedad: 'RUBEOLA', keywords: ['RUBEOLA'] },
  { enfermedad: 'TOSFERINA', keywords: ['TOSFERINA', 'TOS FERINA'] },
  { enfermedad: 'DIFTERIA', keywords: ['DIFTERIA'] },
  { enfermedad: 'TETANO NEONATAL', keywords: ['TETANO'] },
  { enfermedad: 'PAROTIDITIS', keywords: ['PAROTIDITIS'] },
  { enfermedad: 'VARICELA', keywords: ['VARICELA'] },
  { enfermedad: 'MENINGITIS', keywords: ['MENINGITIS'] },
  { enfermedad: 'DENGUE GRAVE', keywords: ['DENGUE GRAVE'] },
  { enfermedad: 'DENGUE CON SIGNOS DE ALARMA', keywords: ['DENGUE CON SIGNOS', 'DENGUE C.S.A', 'DCSA', 'D.C.S.A'] },
  { enfermedad: 'DENGUE SIN SIGNOS DE ALARMA', keywords: ['DENGUE SIN SIGNOS', 'DENGUE S.S.A', 'DSSA', 'D.S.S.A', 'DENGUE'] },
  { enfermedad: 'CHIKUNGUNYA', keywords: ['CHIKUNGUNYA', 'CHICUNGUNYA'] },
  { enfermedad: 'ZIKA', keywords: ['ZIKA'] },
  { enfermedad: 'SINDROME DE GUILLAIN BARRE', keywords: ['GUILLAIN', 'GUILLIAN'] },
  { enfermedad: 'RABIA HUMANA', keywords: ['RABIA HUMANA'] },
  { enfermedad: 'MORDEDURA DE ANIMAL TRANSMISOR DE RABIA', keywords: ['MORDEDURA'] },
  { enfermedad: 'HEPATITIS', keywords: ['HEPATITIS'] },
  { enfermedad: 'NEUMONIA / BRONCONEUMONIA', keywords: ['NEUMONIA', 'BRONCONEUMONIA'] },
  { enfermedad: 'TUBERCULOSIS', keywords: ['TUBERCULOSIS'] },
  { enfermedad: 'PESTE', keywords: ['PESTE'] },
  { enfermedad: 'FIEBRE AMARILLA', keywords: ['FIEBRE AMARILLA'] },
  { enfermedad: 'LEPTOSPIROSIS', keywords: ['LEPTOSPIROSIS'] },
  { enfermedad: 'CHAGAS', keywords: ['CHAGAS'] },
  { enfermedad: 'MALARIA / PALUDISMO', keywords: ['MALARIA', 'PALUDISMO'] },
  { enfermedad: 'LEISHMANIASIS', keywords: ['LEISHMANIASIS'] },
  { enfermedad: 'INTOXICACION POR PLAGUICIDAS', keywords: ['PLAGUICIDA'] },
  { enfermedad: 'SINDROME FEBRIL', keywords: ['SINDROME FEBRIL'] },
  { enfermedad: 'CONJUNTIVITIS', keywords: ['CONJUNTIVITIS'] },
  { enfermedad: 'COVID-19', keywords: ['COVID-19', 'COVID 19', 'CORONAVIRUS'] },
  { enfermedad: 'MORTALIDAD INFANTIL', keywords: ['MUERTE INFANTIL'] },
  { enfermedad: 'MORTALIDAD MATERNA', keywords: ['MUERTE MATERNA'] },
];

function normalizeDiagText(text: string | null | undefined): string {
  if (!text) return '';
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectarEnfermedadSvs(diagnostico: string | null | undefined): string | null {
  const norm = normalizeDiagText(diagnostico);
  if (!norm) return null;
  for (const rule of SVS_RULES) {
    if (rule.keywords.some((kw) => norm.includes(kw))) {
      return rule.enfermedad;
    }
  }
  return null;
}

function splitNombreCompleto(fullName: string): { nombres: string; apellidos: string } {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { nombres: '', apellidos: '' };
  if (parts.length === 1) return { nombres: parts[0], apellidos: '' };
  if (parts.length === 2) return { nombres: parts[0], apellidos: parts[1] };
  const mid = Math.ceil(parts.length / 2);
  return {
    nombres: parts.slice(0, mid).join(' '),
    apellidos: parts.slice(mid).join(' '),
  };
}

function toIsoDateStr(val: any): string {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (/^\d{2}\/\d{2}\/\d{4}/.test(s)) {
    const p = s.slice(0, 10).split('/');
    return `${p[2]}-${p[1]}-${p[0]}`;
  }
  return s.slice(0, 30);
}

/**
 * Sincroniza los diagnósticos de notificación obligatoria de un registro de `registros_globales`
 * hacia la tabla separada `notificaciones_svs`, preservando el estado si ya fue notificado.
 */
export async function syncRegistroToNotificacionesSvs(
  registroId: number,
  row: Record<string, any>,
  conn?: mysql.PoolConnection
): Promise<void> {
  if (!registroId) return;
  const executor = conn || getDbPool();

  const diags = [
    { cod: row.cod_1, diag: row.diagnostico_1, cond: row.cond_1 },
    { cod: row.cod_2, diag: row.diagnostico_2, cond: row.cond_2 },
    { cod: row.cod_3, diag: row.diagnostico_3, cond: row.cond_3 },
    { cod: row.cod_4, diag: row.diagnostico_4, cond: row.cond_4 },
    { cod: row.cod_5, diag: row.diagnostico_5, cond: row.cond_5 },
    { cod: row.cod_6, diag: row.diagnostico_6, cond: row.cond_6 },
    { cod: row.cod_7, diag: row.diagnostico_7, cond: row.cond_7 },
  ];

  // Detectar enfermedades SVS únicas en este registro
  const detected = new Map<string, { enfermedad: string; diagnostico: string }>();
  for (const d of diags) {
    const diagClean = String(d.diag || '').trim();
    if (!diagClean) continue;
    const enf = detectarEnfermedadSvs(diagClean);
    if (enf && !detected.has(enf)) {
      detected.set(enf, { enfermedad: enf, diagnostico: diagClean });
    }
  }

  // Consultar notificaciones existentes para este registro_id para conservar estado_notificacion/observaciones
  const [existingRows]: any = await executor.query(
    'SELECT id, enfermedad_svs, estado_notificacion, fecha_inicio_sintomas, observaciones FROM notificaciones_svs WHERE registro_id = ?',
    [registroId]
  );
  const existingMap = new Map<string, any>();
  for (const ex of existingRows || []) {
    existingMap.set(String(ex.enfermedad_svs || ''), ex);
  }

  // Eliminar las que ya no aplican tras una edición
  for (const ex of existingRows || []) {
    if (!detected.has(String(ex.enfermedad_svs || ''))) {
      await executor.query('DELETE FROM notificaciones_svs WHERE id = ?', [ex.id]);
    }
  }

  if (detected.size === 0) return;

  const { nombres, apellidos } = splitNombreCompleto(row.nombre_paciente || '');
  const fechaConsulta = toIsoDateStr(row.fecha);
  const fechaNac = toIsoDateStr(row.fecha_nacimiento);
  const anoNum = Number(row.ano) || (fechaConsulta ? Number(fechaConsulta.slice(0, 4)) : new Date().getFullYear());
  const seNum = Number(row.se) || 1;
  const edadNum = Number(row.edad) || 0;

  for (const item of detected.values()) {
    const prev = existingMap.get(item.enfermedad);
    if (prev) {
      await executor.query(
        `UPDATE notificaciones_svs SET
          ano = ?, mes = ?, se = ?, fecha_consulta = ?, expediente = ?,
          no_documento = ?, nombres = ?, apellidos = ?, fecha_nacimiento = ?,
          edad = ?, tipo_edad = ?, sexo = ?, telefono = ?, colonia = ?,
          medico = ?, diagnostico_consignado = ?, updated_at = NOW()
         WHERE id = ?`,
        [
          anoNum,
          String(row.mes || ''),
          seNum,
          fechaConsulta,
          String(row.exp || ''),
          String(row.identidad || ''),
          nombres,
          apellidos,
          fechaNac,
          edadNum,
          String(row.tipo || 'A'),
          String(row.sexo || ''),
          String(row.telefono || ''),
          String(row.colonia || ''),
          String(row.medico || ''),
          item.diagnostico,
          prev.id,
        ]
      );
    } else {
      await executor.query(
        `INSERT INTO notificaciones_svs (
          registro_id, ano, mes, se, fecha_consulta, fecha_inicio_sintomas,
          expediente, tipo_documento, no_documento, nombres, apellidos,
          fecha_nacimiento, edad, tipo_edad, sexo, telefono,
          departamento, municipio, direccion, colonia, medico,
          diagnostico_consignado, enfermedad_svs, observaciones,
          estado_notificacion, user_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'DNI', ?, ?, ?, ?, ?, ?, ?, ?, 'FRANCISCO MORAZAN', 'DISTRITO CENTRAL', ?, ?, ?, ?, ?, '', 'PENDIENTE', ?, NOW(), NOW())`,
        [
          registroId,
          anoNum,
          String(row.mes || ''),
          seNum,
          fechaConsulta,
          fechaConsulta,
          String(row.exp || ''),
          String(row.identidad || ''),
          nombres,
          apellidos,
          fechaNac,
          edadNum,
          String(row.tipo || 'A'),
          String(row.sexo || ''),
          String(row.telefono || ''),
          String(row.colonia || ''),
          String(row.colonia || ''),
          String(row.medico || ''),
          item.diagnostico,
          item.enfermedad,
          row.user_id || null,
        ]
      );
    }
  }
}

/**
 * Sincroniza un registro de `registros_globales` hacia la tabla `informes` (Informes AT1),
 * generando una fila por cada diagnóstico (cod_1..cod_7) y eliminando filas previas del mismo registro_id.
 * Si se pasa `conn`, se ejecuta dentro de la transacción activa y propaga errores para ROLLBACK atómico.
 */
export async function syncRegistroToInformes(
  registroId: number,
  row: Record<string, any>,
  conn?: mysql.PoolConnection
): Promise<void> {
  if (!registroId) return;
  const executor = conn || getDbPool();
  const run = async () => {
    await executor.query('DELETE FROM informes WHERE registro_id = ?', [registroId]);

    const diags = [
      { index: 1, cod: row.cod_1, diag: row.diagnostico_1, cond: row.cond_1 },
      { index: 2, cod: row.cod_2, diag: row.diagnostico_2, cond: row.cond_2 },
      { index: 3, cod: row.cod_3, diag: row.diagnostico_3, cond: row.cond_3 },
      { index: 4, cod: row.cod_4, diag: row.diagnostico_4, cond: row.cond_4 },
      { index: 5, cod: row.cod_5, diag: row.diagnostico_5, cond: row.cond_5 },
      { index: 6, cod: row.cod_6, diag: row.diagnostico_6, cond: row.cond_6 },
      { index: 7, cod: row.cod_7, diag: row.diagnostico_7, cond: row.cond_7 },
    ];

    for (const d of diags) {
      const codClean = String(d.cod || '').trim();
      const diagClean = String(d.diag || '').trim();
      if (codClean || diagClean) {
        await executor.query(
          `INSERT INTO informes (
            id, registro_id, diag_index, ano, mes, numero, cm, medico, prof, fecha, se,
            exp, identidad, nombre_paciente, telefono, fecha_nacimiento, etnia, sexo,
            edad, tipo, rango, rango_2, rango_3, rango_4, rango_5, cond, cod_col,
            colonia, cod, diagnostico, cond_diagnostico, sg, referido_a, referido_de,
            pg_emb, jornada, sm, sg2, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
          [
            `${registroId}_${d.index}`,
            registroId,
            d.index,
            row.ano || '',
            row.mes || '',
            row.numero || 0,
            row.cm || '',
            row.medico || '',
            row.prof || '',
            row.fecha || null,
            row.se || 0,
            row.exp || '',
            row.identidad || '',
            row.nombre_paciente || '',
            row.telefono || '',
            row.fecha_nacimiento || null,
            row.etnia || '',
            row.sexo || '',
            row.edad || 0,
            row.tipo || '',
            row.rango || '',
            row.rango_2 || '',
            row.rango_3 || '',
            row.rango_4 || '',
            row.rango_5 || '',
            row.cond || '',
            row.cod_col || '',
            row.colonia || '',
            codClean,
            diagClean,
            String(d.cond || '').trim(),
            row.sg || '',
            row.referido_a || '',
            row.referido_de || '',
            row.pg_emb || '',
            row.jornada || '',
            row.sm || '',
            row.sg2 || '',
          ]
        );
      }
    }

    // Sincronizar diagnósticos de notificación obligatoria hacia la tabla separada `notificaciones_svs`
    try {
      await syncRegistroToNotificacionesSvs(registroId, row, conn);
    } catch (svsErr) {
      console.warn('[syncRegistroToNotificacionesSvs Warning]:', svsErr);
    }
  };

  if (conn) {
    await run();
  } else {
    try {
      await run();
    } catch (err) {
      console.warn('[syncRegistroToInformes Warning]:', err);
    }
  }
}

let ensuredCondCol = false;

/**
 * Asegura que la tabla `diagnosticos` tenga la columna `condicion_defecto` ('', 'N', 'S').
 */
export async function ensureCondicionDefectoColumn(): Promise<void> {
  if (ensuredCondCol) return;
  try {
    const cols = await queryDatabase<any>(`SHOW COLUMNS FROM diagnosticos LIKE 'condicion_defecto'`);
    if (cols.length === 0) {
      await queryDatabase(
        `ALTER TABLE diagnosticos ADD COLUMN condicion_defecto VARCHAR(10) NULL DEFAULT '' AFTER es_adulto`
      );
    }
    ensuredCondCol = true;
  } catch {
    // ignore if restricted
  }
}
