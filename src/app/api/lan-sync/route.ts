import { NextRequest, NextResponse } from 'next/server';
import { queryDatabase } from '@/lib/db';
import { requireSession } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

export interface LanSyncConfig {
  nodeId: 'PC-1' | 'PC-2';
  nodeName: string;
  autoIncrementOffset: number;
  localIp: string;
  peerUrl: string;
  secret: string;
  autoSyncEnabled: boolean;
  autoSyncMinutes: number;
  lastSyncAt: string | null;
}

const SYNC_TABLES = [
  'pacientes',
  'medicos',
  'colonias',
  'referencias',
  'registros_globales',
  'informes',
  'notificaciones_svs',
  'embarazadas',
  'puerperas',
  'cronicos',
  'uta_vigilancia',
  'menores_5_pacientes',
  'menores_5_seguimientos',
  'adolescentes',
  'datos_adulto_mayor',
  'notas',
  'tareas',
];

function getConfigPath(): string {
  return path.join(/*turbopackIgnore: true*/ process.cwd(), 'lan-sync.config.json');
}

function readConfig(): LanSyncConfig {
  const defaults: LanSyncConfig = {
    nodeId: 'PC-1',
    nodeName: 'PC Principal',
    autoIncrementOffset: 1,
    localIp: '192.168.0.241',
    peerUrl: 'http://192.168.0.242:3000',
    secret: process.env.LAN_SYNC_SECRET || 'CIS-LAN-SYNC-2026',
    autoSyncEnabled: true,
    autoSyncMinutes: 5,
    lastSyncAt: null,
  };
  try {
    const p = getConfigPath();
    if (fs.existsSync(p)) {
      const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
      return { ...defaults, ...raw };
    }
  } catch {
    // fallback to defaults
  }
  return defaults;
}

function writeConfig(cfg: LanSyncConfig) {
  fs.writeFileSync(getConfigPath(), JSON.stringify(cfg, null, 2), 'utf8');
}

async function getTableColumns(table: string): Promise<string[]> {
  try {
    const cols = await queryDatabase<{ Field: string }>(`SHOW COLUMNS FROM \`${table}\``);
    return cols.map((c) => c.Field);
  } catch {
    return [];
  }
}

async function exportChangesSince(since: string | null): Promise<Record<string, any[]>> {
  const payload: Record<string, any[]> = {};
  for (const table of SYNC_TABLES) {
    const cols = await getTableColumns(table);
    if (cols.length === 0) continue;
    const hasUpdated = cols.includes('updated_at');
    const hasCreated = cols.includes('created_at');
    try {
      let rows: any[];
      if (since && (hasUpdated || hasCreated)) {
        const tsCol = hasUpdated ? 'updated_at' : 'created_at';
        rows = await queryDatabase<any>(
          `SELECT * FROM \`${table}\` WHERE \`${tsCol}\` >= ? OR \`${tsCol}\` IS NULL ORDER BY id ASC LIMIT 5000`,
          [since]
        );
      } else {
        rows = await queryDatabase<any>(`SELECT * FROM \`${table}\` ORDER BY id ASC LIMIT 5000`);
      }
      if (rows.length > 0) {
        payload[table] = rows;
      }
    } catch {
      // skip unavailable table
    }
  }
  return payload;
}

function normalizeVal(val: any): any {
  if (val === undefined) return null;
  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().slice(0, 19).replace('T', ' ');
  }
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(val)) {
    return val.slice(0, 19).replace('T', ' ');
  }
  return val;
}

async function importChanges(tablesData: Record<string, any[]>): Promise<{ merged: number; byTable: Record<string, number> }> {
  let merged = 0;
  const byTable: Record<string, number> = {};

  for (const table of SYNC_TABLES) {
    const rows = tablesData?.[table];
    if (!Array.isArray(rows) || rows.length === 0) continue;

    const validCols = await getTableColumns(table);
    if (validCols.length === 0) continue;

    let tableCount = 0;
    for (const row of rows) {
      const cols = Object.keys(row).filter((k) => validCols.includes(k));
      if (cols.length === 0) continue;

      const placeholders = cols.map(() => '?').join(', ');
      const colList = cols.map((c) => `\`${c}\``).join(', ');
      const updateCols = cols.filter((c) => c !== 'id' && c !== 'created_at');
      const updateClause =
        updateCols.length > 0
          ? updateCols.map((c) => `\`${c}\` = VALUES(\`${c}\`)`).join(', ')
          : '`id` = `id`';

      const values = cols.map((c) => normalizeVal(row[c]));
      try {
        await queryDatabase(
          `INSERT INTO \`${table}\` (${colList}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updateClause}`,
          values
        );
        tableCount++;
        merged++;
      } catch {
        // Skip conflicting row without aborting entire sync
      }
    }
    if (tableCount > 0) byTable[table] = tableCount;
  }

  return { merged, byTable };
}

function isSecretValid(request: NextRequest, cfg: LanSyncConfig): boolean {
  const headerSecret = request.headers.get('x-lan-sync-secret') || '';
  return Boolean(cfg.secret && headerSecret && headerSecret === cfg.secret);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action') || 'status';
  const cfg = readConfig();

  // Peer ping (with shared secret)
  if (action === 'ping') {
    if (!isSecretValid(request, cfg)) {
      return NextResponse.json({ success: false, message: 'Clave LAN inválida' }, { status: 401 });
    }
    return NextResponse.json({
      success: true,
      nodeId: cfg.nodeId,
      nodeName: cfg.nodeName,
      time: new Date().toISOString(),
    });
  }

  // Peer export (with shared secret)
  if (action === 'export') {
    if (!isSecretValid(request, cfg)) {
      return NextResponse.json({ success: false, message: 'Clave LAN inválida' }, { status: 401 });
    }
    const since = searchParams.get('since') || null;
    const tables = await exportChangesSince(since);
    return NextResponse.json({
      success: true,
      nodeId: cfg.nodeId,
      exportedAt: new Date().toISOString(),
      tables,
    });
  }

  // Local UI status (requires logged-in user session)
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  let peerOnline = false;
  let peerInfo: any = null;
  if (cfg.peerUrl) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(`${cfg.peerUrl.replace(/\/$/, '')}/api/lan-sync?action=ping`, {
        headers: { 'x-lan-sync-secret': cfg.secret },
        signal: controller.signal,
      });
      clearTimeout(t);
      if (res.ok) {
        peerOnline = true;
        peerInfo = await res.json();
      }
    } catch {
      peerOnline = false;
    }
  }

  return NextResponse.json({
    success: true,
    config: cfg,
    peerOnline,
    peerInfo,
  });
}

export async function POST(request: NextRequest) {
  const cfg = readConfig();
  const body = await request.json();
  const action = body?.action || 'sync_now';

  // Peer pushing its changes to us (with shared secret)
  if (action === 'import') {
    if (!isSecretValid(request, cfg)) {
      return NextResponse.json({ success: false, message: 'Clave LAN inválida' }, { status: 401 });
    }
    const res = await importChanges(body?.tables || {});
    return NextResponse.json({ success: true, ...res });
  }

  // Local UI actions require user session
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  if (action === 'save_config') {
    const nextCfg: LanSyncConfig = {
      nodeId: body.nodeId === 'PC-2' ? 'PC-2' : 'PC-1',
      nodeName: String(body.nodeName || (body.nodeId === 'PC-2' ? 'PC Secundaria' : 'PC Principal')).trim(),
      autoIncrementOffset: body.nodeId === 'PC-2' ? 2 : 1,
      localIp: String(body.localIp || cfg.localIp).trim(),
      peerUrl: String(body.peerUrl || cfg.peerUrl).trim().replace(/\/$/, ''),
      secret: String(body.secret || cfg.secret).trim(),
      autoSyncEnabled: Boolean(body.autoSyncEnabled),
      autoSyncMinutes: Math.max(1, Math.min(60, Number(body.autoSyncMinutes) || 5)),
      lastSyncAt: cfg.lastSyncAt,
    };
    writeConfig(nextCfg);
    return NextResponse.json({ success: true, config: nextCfg, message: 'Configuración LAN guardada en lan-sync.config.json' });
  }

  if (action === 'sync_now') {
    if (!cfg.peerUrl) {
      return NextResponse.json({ success: false, message: 'Configure primero la URL/IP de la otra PC.' }, { status: 400 });
    }

    const peerBase = cfg.peerUrl.replace(/\/$/, '');
    const sinceParam = body?.fullSync ? null : cfg.lastSyncAt;
    const syncStartIso = new Date().toISOString().slice(0, 19).replace('T', ' ');

    try {
      // 1. PULL: Traer cambios de la otra PC
      const pullUrl = `${peerBase}/api/lan-sync?action=export${sinceParam ? `&since=${encodeURIComponent(sinceParam)}` : ''}`;
      const pullRes = await fetch(pullUrl, {
        headers: { 'x-lan-sync-secret': cfg.secret },
      });
      if (!pullRes.ok) {
        const errJson = await pullRes.json().catch(() => ({}));
        return NextResponse.json(
          { success: false, message: errJson.message || `La otra PC respondió HTTP ${pullRes.status}` },
          { status: 502 }
        );
      }
      const pullJson = await pullRes.json();
      const pulled = await importChanges(pullJson.tables || {});

      // 2. PUSH: Enviar nuestros cambios locales a la otra PC
      const localTables = await exportChangesSince(sinceParam);
      const pushRes = await fetch(`${peerBase}/api/lan-sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-lan-sync-secret': cfg.secret,
        },
        body: JSON.stringify({ action: 'import', tables: localTables }),
      });
      const pushJson = pushRes.ok ? await pushRes.json() : { merged: 0, byTable: {} };

      // 3. Guardar marca de última sincronización
      cfg.lastSyncAt = syncStartIso;
      writeConfig(cfg);

      return NextResponse.json({
        success: true,
        message: `Sincronización bidireccional completada: ${pulled.merged} recibidos, ${pushJson.merged || 0} enviados.`,
        pulled,
        pushed: { merged: pushJson.merged || 0, byTable: pushJson.byTable || {} },
        lastSyncAt: cfg.lastSyncAt,
      });
    } catch (err: any) {
      return NextResponse.json(
        {
          success: false,
          message: `No se pudo conectar con ${peerBase} (verifica que la otra PC esté encendida en el router y con el puerto 3000 abierto).`,
          detail: err?.message,
        },
        { status: 503 }
      );
    }
  }

  return NextResponse.json({ success: false, message: 'Acción no válida' }, { status: 400 });
}
