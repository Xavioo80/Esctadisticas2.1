import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

const DAEMON_URL = 'http://127.0.0.1:9099';
let lastSpawnTime = 0;

export async function pingSnvsDaemon(timeoutMs = 1000): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${DAEMON_URL}/ping`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export function ensureSnvsDaemonStarted(): boolean {
  const now = Date.now();
  if (now - lastSpawnTime < 8000) return true; // avoid duplicate spawns

  const scriptPath = path.join(/*turbopackIgnore: true*/ process.cwd(), 'scripts', 'snvs', 'sesal_daemon.cjs');
  if (!fs.existsSync(scriptPath)) return false;

  const nodeBin = process.execPath;

  try {
    const child = spawn(nodeBin, [scriptPath], {
      cwd: process.cwd(),
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      env: process.env,
    });
    child.unref();
    lastSpawnTime = now;
    return true;
  } catch (err) {
    console.warn('[SNVS Daemon Spawn Error]:', err);
    return false;
  }
}

export async function querySnvsDaemon(identidad: string): Promise<{
  online: boolean;
  data: any | null;
}> {
  let online = await pingSnvsDaemon(900);
  if (!online) {
    const spawned = ensureSnvsDaemonStarted();
    if (spawned) {
      // Give the daemon up to 2.5s to start listening
      for (let i = 0; i < 5; i++) {
        await new Promise((r) => setTimeout(r, 500));
        online = await pingSnvsDaemon(800);
        if (online) break;
      }
    }
  }

  if (!online) {
    return { online: false, data: null };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    const res = await fetch(
      `${DAEMON_URL}/buscar?identidad=${encodeURIComponent(identidad)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      return { online: true, data: json?.data || json };
    }
    return { online: true, data: null };
  } catch {
    return { online: true, data: null };
  }
}
