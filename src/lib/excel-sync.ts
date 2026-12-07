import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import { getDbPool } from './db';

export interface ExcelSyncHint {
  ano?: string | number | null;
  mes?: string | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __excelSyncTimer: ReturnType<typeof setTimeout> | undefined;
  // eslint-disable-next-line no-var
  var __excelSyncPendingHints: Map<string, ExcelSyncHint> | undefined;
  // eslint-disable-next-line no-var
  var __excelSyncRunning: boolean | undefined;
}

export function getExcelSyncDir(): string {
  const base = process.env.APP_DATA_DIR?.trim() || path.join(process.cwd(), 'data');
  const dir = path.join(base, 'respaldos-excel');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function sanitizePart(val: string | number | null | undefined, fallback: string): string {
  const clean = String(val ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '_');
  return clean || fallback;
}

export async function syncRegistrosGlobalesExcelNow(hint?: ExcelSyncHint): Promise<{
  filePath: string;
  fileName: string;
  rowCount: number;
  ano: string;
  mes: string;
} | null> {
  const db = getDbPool();
  let targetAno = hint?.ano ? String(hint.ano).trim() : '';
  let targetMes = hint?.mes ? String(hint.mes).trim().toUpperCase() : '';

  if (!targetAno || !targetMes) {
    const [latestRows] = await db.query<any[]>(
      `SELECT ANO, MES FROM registros_globales
       WHERE ANO IS NOT NULL AND ANO <> '' AND MES IS NOT NULL AND MES <> ''
       ORDER BY id DESC LIMIT 1`
    );
    if (!latestRows || latestRows.length === 0) {
      return null;
    }
    targetAno = String(latestRows[0].ANO || '').trim();
    targetMes = String(latestRows[0].MES || '').trim().toUpperCase();
  }

  const [rows] = await db.query<any[]>(
    `SELECT * FROM registros_globales WHERE ANO = ? AND UPPER(MES) = ? ORDER BY id ASC`,
    [targetAno, targetMes]
  );

  const dir = getExcelSyncDir();
  const safeAno = sanitizePart(targetAno, 'SIN_ANO');
  const safeMes = sanitizePart(targetMes, 'SIN_MES');
  const fileName = `Registros_Globales_${safeAno}_${safeMes}.xlsx`;
  const finalPath = path.join(dir, fileName);
  const tmpPath = path.join(dir, `.tmp_${Date.now()}_${fileName}`);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows || []);
  XLSX.utils.book_append_sheet(wb, ws, `${safeMes}_${safeAno}`.slice(0, 31));
  XLSX.writeFile(wb, tmpPath);

  try {
    fs.renameSync(tmpPath, finalPath);
  } catch {
    // Si el archivo destino está abierto en Excel por el usuario, guardar copia con timestamp y no fallar
    const fallbackName = `Registros_Globales_${safeAno}_${safeMes}_actualizado.xlsx`;
    const fallbackPath = path.join(dir, fallbackName);
    try {
      fs.renameSync(tmpPath, fallbackPath);
    } catch {
      fs.rmSync(tmpPath, { force: true });
    }
  }

  const statusPath = path.join(dir, 'sync-status.json');
  try {
    fs.writeFileSync(
      statusPath,
      JSON.stringify(
        {
          lastSyncAt: new Date().toISOString(),
          lastFile: fileName,
          lastPeriod: `${targetMes} ${targetAno}`,
          rowCount: Array.isArray(rows) ? rows.length : 0,
        },
        null,
        2
      ),
      'utf8'
    );
  } catch {}

  return {
    filePath: finalPath,
    fileName,
    rowCount: Array.isArray(rows) ? rows.length : 0,
    ano: targetAno,
    mes: targetMes,
  };
}

export function scheduleExcelSync(hint?: ExcelSyncHint) {
  if (!globalThis.__excelSyncPendingHints) {
    globalThis.__excelSyncPendingHints = new Map();
  }
  const key = hint?.ano && hint?.mes ? `${hint.ano}__${String(hint.mes).toUpperCase()}` : '__LATEST__';
  globalThis.__excelSyncPendingHints.set(key, hint || {});

  if (globalThis.__excelSyncTimer) {
    clearTimeout(globalThis.__excelSyncTimer);
  }

  globalThis.__excelSyncTimer = setTimeout(async () => {
    if (globalThis.__excelSyncRunning) return;
    globalThis.__excelSyncRunning = true;
    try {
      const hints = Array.from(globalThis.__excelSyncPendingHints?.values() || []);
      globalThis.__excelSyncPendingHints?.clear();
      for (const h of hints) {
        await syncRegistrosGlobalesExcelNow(h).catch((err) => {
          console.warn('[ExcelSync Warning]:', err?.message || err);
        });
      }
    } finally {
      globalThis.__excelSyncRunning = false;
    }
  }, 1200);
}

export function listExcelSyncFiles(): Array<{
  name: string;
  sizeBytes: number;
  updatedAt: string;
}> {
  const dir = getExcelSyncDir();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith('.xlsx') && !f.startsWith('.tmp_'))
    .map((name) => {
      const st = fs.statSync(path.join(dir, name));
      return {
        name,
        sizeBytes: st.size,
        updatedAt: st.mtime.toISOString(),
      };
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
