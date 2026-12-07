import mysql from 'mysql2/promise';
import { scheduleExcelSync } from './excel-sync';

const ORDEN_MESES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

export interface CachedPeriodosData {
  availableYears: string[];
  anos: string[];
  latestYear: string;
  latestMonth: string;
  latestMonthTitle: string;
  monthsByYear: Record<string, string[]>;
  mesesPorAno: Record<string, string[]>;
  jornadas: string[];
  profesiones: string[];
  timestamp: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __estadisticasDbPool: mysql.Pool | undefined;
  // eslint-disable-next-line no-var
  var __estadisticasPeriodosCache: CachedPeriodosData | undefined;
  // eslint-disable-next-line no-var
  var __estadisticasMedicosCache: { list: string[]; timestamp: number } | undefined;
  // eslint-disable-next-line no-var
  var __estadisticasStatsCache: {
    totalConsultas: number;
    totalPacientes: number;
    totalMedicos: number;
    totalDiagnosticos: number;
    timestamp: number;
  } | undefined;
}

const CACHE_TTL_MS = 60_000; // 60 seconds in-memory cache for heavy 1.22M-row metadata queries
const REGISTROS_MUTATION_RE = /^\s*(INSERT|UPDATE|DELETE)\b[\s\S]*\bregistros_globales\b/i;

function maybeTriggerExcelSync(sql: string) {
  if (typeof sql === 'string' && REGISTROS_MUTATION_RE.test(sql)) {
    scheduleExcelSync();
  }
}

export function getDbPool(): mysql.Pool {
  if (!globalThis.__estadisticasDbPool) {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USERNAME || process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_DATABASE || process.env.DB_NAME || 'estadisticas',
      waitForConnections: true,
      connectionLimit: 25,
      maxIdle: 15,
      idleTimeout: 60000,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      connectTimeout: 10000,
      multipleStatements: false,
      charset: 'utf8mb4',
    });

    const origQuery = pool.query.bind(pool);
    (pool as any).query = async (sql: any, values?: any) => {
      const res = await origQuery(sql, values);
      const sqlStr = typeof sql === 'string' ? sql : sql?.sql;
      if (sqlStr) maybeTriggerExcelSync(sqlStr);
      return res;
    };

    const origExecute = pool.execute.bind(pool);
    (pool as any).execute = async (sql: any, values?: any) => {
      const res = await origExecute(sql, values);
      const sqlStr = typeof sql === 'string' ? sql : sql?.sql;
      if (sqlStr) maybeTriggerExcelSync(sqlStr);
      return res;
    };

    globalThis.__estadisticasDbPool = pool;
  }
  return globalThis.__estadisticasDbPool;
}

export function getLocalIsoDate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getLocalSqlTimestamp(d: Date = new Date()): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${getLocalIsoDate(d)} ${hh}:${mm}:${ss}`;
}

export function invalidateMetadataCache() {
  globalThis.__estadisticasPeriodosCache = undefined;
  globalThis.__estadisticasMedicosCache = undefined;
  globalThis.__estadisticasStatsCache = undefined;
}

export async function queryDatabase<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  try {
    const db = getDbPool();
    const upperSql = sql.trimStart().slice(0, 12).toUpperCase();
    if (
      upperSql.startsWith('INSERT') ||
      upperSql.startsWith('UPDATE') ||
      upperSql.startsWith('DELETE')
    ) {
      invalidateMetadataCache();
    }
    const [rows] = await db.query(sql, params);
    return rows as T[];
  } catch (error) {
    console.warn('[Database Query Warning]: Using fallback data or DB connection unavailable:', error);
    return [];
  }
}

/**
 * Ejecuta una operación multi-tabla dentro de una transacción MySQL atómica
 * (BEGIN -> COMMIT; ROLLBACK automático ante cualquier error).
 */
export async function withTransaction<T>(fn: (conn: mysql.PoolConnection) => Promise<T>): Promise<T> {
  const pool = getDbPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    invalidateMetadataCache();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {}
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Ultra-fast loose-index-scan & cached periods discovery for 1.22M+ rows in registros_globales
 */
export async function getCachedPeriodos(): Promise<CachedPeriodosData> {
  const now = Date.now();
  if (
    globalThis.__estadisticasPeriodosCache &&
    now - globalThis.__estadisticasPeriodosCache.timestamp < CACHE_TTL_MS &&
    Array.isArray(globalThis.__estadisticasPeriodosCache.anos) &&
    Array.isArray(globalThis.__estadisticasPeriodosCache.availableYears) &&
    globalThis.__estadisticasPeriodosCache.mesesPorAno &&
    globalThis.__estadisticasPeriodosCache.monthsByYear
  ) {
    return globalThis.__estadisticasPeriodosCache;
  }

  // Uses composite index registros_globales_ano_mes_index (ano, mes) via Loose Index Scan (~2ms)
  // and registros_globales_fecha_index (fecha) backwards (~0.5ms)
  const [periodRows, latestRows, jornadaRows, profRows] = await Promise.all([
    queryDatabase<{ ano: string; mes: string }>(`
      SELECT ano, mes
      FROM registros_globales
      WHERE ano IS NOT NULL AND ano != '' AND ano != '0'
        AND mes IS NOT NULL AND mes != ''
      GROUP BY ano, mes
    `),
    queryDatabase<{ ano: string; mes: string; fecha: string }>(`
      SELECT ano, mes, fecha
      FROM registros_globales
      WHERE fecha IS NOT NULL AND fecha > '2000-01-01'
        AND ano IS NOT NULL AND ano != '' AND ano != '0'
      ORDER BY fecha DESC
      LIMIT 1
    `),
    queryDatabase<{ jornada: string }>(`
      SELECT jornada
      FROM registros_globales
      WHERE jornada IS NOT NULL AND jornada != ''
      GROUP BY jornada
      ORDER BY jornada ASC
    `),
    queryDatabase<{ prof: string }>(`
      SELECT prof
      FROM registros_globales
      WHERE prof IS NOT NULL AND prof != ''
      GROUP BY prof
      ORDER BY prof ASC
    `),
  ]);

  const monthsByYear: Record<string, string[]> = {};
  const yearSet = new Set<string>();

  for (const row of periodRows) {
    const y = String(row.ano || '').trim();
    const m = String(row.mes || '').trim().toUpperCase();
    if (!y || y === '0' || isNaN(Number(y))) continue;
    yearSet.add(y);
    if (!monthsByYear[y]) monthsByYear[y] = [];
    if (m && !monthsByYear[y].includes(m)) {
      monthsByYear[y].push(m);
    }
  }

  const availableYears = Array.from(yearSet).sort((a, b) => Number(b) - Number(a));

  for (const y of Object.keys(monthsByYear)) {
    monthsByYear[y].sort((a, b) => {
      const ia = ORDEN_MESES.indexOf(a);
      const ib = ORDEN_MESES.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }

  const fallbackYear = availableYears[0] || '2027';
  const latestYear = latestRows[0]?.ano ? String(latestRows[0].ano).trim() : fallbackYear;
  const rawMonth = latestRows[0]?.mes
    ? String(latestRows[0].mes).trim().toUpperCase()
    : monthsByYear[latestYear]?.[monthsByYear[latestYear].length - 1] || 'ENERO';
  const latestMonth = rawMonth || 'ENERO';
  const latestMonthTitle = latestMonth.charAt(0).toUpperCase() + latestMonth.slice(1).toLowerCase();

  const finalYears = availableYears.length > 0 ? availableYears : ['2027', '2026', '2025', '2024'];
  const jornadas = jornadaRows.map((r) => String(r.jornada).trim()).filter(Boolean);
  const profesiones = profRows.map((r) => String(r.prof).trim()).filter(Boolean);

  const result: CachedPeriodosData = {
    availableYears: finalYears,
    anos: finalYears,
    latestYear,
    latestMonth,
    latestMonthTitle,
    monthsByYear,
    mesesPorAno: monthsByYear,
    jornadas: jornadas.length > 0 ? jornadas : ['MATUTINA', 'VESPERTINA', 'EXTENDIDA'],
    profesiones,
    timestamp: now,
  };

  globalThis.__estadisticasPeriodosCache = result;
  return result;
}

/**
 * Fast cached distinct doctors list using the indexed `medico` column
 */
export async function getCachedMedicos(): Promise<string[]> {
  const now = Date.now();
  if (
    globalThis.__estadisticasMedicosCache &&
    now - globalThis.__estadisticasMedicosCache.timestamp < CACHE_TTL_MS
  ) {
    return globalThis.__estadisticasMedicosCache.list;
  }

  const rows = await queryDatabase<{ medico: string }>(`
    SELECT medico
    FROM registros_globales
    WHERE medico IS NOT NULL AND medico != ''
    GROUP BY medico
    ORDER BY medico ASC
  `);

  const list = rows.map((r) => String(r.medico).trim()).filter(Boolean);
  globalThis.__estadisticasMedicosCache = { list, timestamp: now };
  return list;
}
