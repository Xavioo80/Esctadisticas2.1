const __modules = {};
(function(exports) {
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.discoverProjects = discoverProjects;
exports.getLanIp = getLanIp;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const os_1 = __importDefault(require("os"));
const XAMPP_LARAVEL_ROOTS = [
    'C:\\xampp\\htdocs\\laravel\\laravel',
    'C:\\xampp\\htdocs\\laravel',
    'C:\\xampp\\htdocs',
];
function getDirMtime(dirPath) {
    try {
        return fs_1.default.statSync(dirPath).mtimeMs;
    }
    catch {
        return 0;
    }
}
function detectProjectType(dirPath) {
    const pkgPath = path_1.default.join(dirPath, 'package.json');
    const artisanPath = path_1.default.join(dirPath, 'artisan');
    if (fs_1.default.existsSync(pkgPath)) {
        try {
            const pkg = JSON.parse(fs_1.default.readFileSync(pkgPath, 'utf8'));
            const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
            if (deps.next) {
                return { type: 'nextjs', startCommand: 'npm.cmd run start' };
            }
            if (pkg.scripts?.dev || pkg.scripts?.start) {
                return { type: 'node', startCommand: pkg.scripts?.start ? 'npm.cmd run start' : 'npm.cmd run dev' };
            }
        }
        catch { }
    }
    if (fs_1.default.existsSync(artisanPath)) {
        return { type: 'laravel', startCommand: 'php artisan serve --host=0.0.0.0 --port={PORT}' };
    }
    return { type: 'unknown', startCommand: '' };
}
function findLatestMatchingDir(patterns, fallbackPaths = []) {
    const candidates = [];
    for (const fp of fallbackPaths) {
        if (fs_1.default.existsSync(fp)) {
            candidates.push({ dir: fp, mtime: getDirMtime(fp) });
        }
    }
    for (const root of XAMPP_LARAVEL_ROOTS) {
        if (!fs_1.default.existsSync(root))
            continue;
        try {
            const entries = fs_1.default.readdirSync(root, { withFileTypes: true });
            for (const e of entries) {
                if (!e.isDirectory())
                    continue;
                const full = path_1.default.join(root, e.name);
                if (patterns.some((re) => re.test(e.name))) {
                    candidates.push({ dir: full, mtime: getDirMtime(full) });
                }
                // Revisar 1 nivel interno (ej. estadisticas-cis\estadisticas-2.0)
                try {
                    const sub = fs_1.default.readdirSync(full, { withFileTypes: true });
                    for (const s of sub) {
                        if (!s.isDirectory())
                            continue;
                        if (patterns.some((re) => re.test(s.name))) {
                            const subFull = path_1.default.join(full, s.name);
                            candidates.push({ dir: subFull, mtime: getDirMtime(subFull) });
                        }
                    }
                }
                catch { }
            }
        }
        catch { }
    }
    if (candidates.length === 0)
        return null;
    candidates.sort((a, b) => b.mtime - a.mtime);
    return candidates[0].dir;
}
function discoverProjects(configPath) {
    let overrides = {};
    if (fs_1.default.existsSync(configPath)) {
        try {
            overrides = JSON.parse(fs_1.default.readFileSync(configPath, 'utf8'));
        }
        catch { }
    }
    const specs = [
        {
            id: 'estadisticas-2.0',
            name: 'Estadísticas 2.0 (Principal)',
            description: 'Plataforma epidemiológica y estadística AT-1 (Next.js + TypeScript)',
            port: 3000,
            patterns: [/^estadisticas-?2\.0$/i],
            fallbackPaths: ['C:\\xampp\\htdocs\\laravel\\laravel\\estadisticas-cis\\estadisticas-2.0'],
        },
        {
            id: 'club-diabetico',
            name: 'Club del Diabético',
            description: 'Gestión de pacientes del Club del Diabético',
            port: 8001,
            patterns: [/club.*dm|club.*diabet/i],
            fallbackPaths: ['C:\\xampp\\htdocs\\laravel\\laravel\\clubdm1.6'],
        },
        {
            id: 'esfam',
            name: 'ESFAM',
            description: 'Sistema ESFAM (Salud Familiar)',
            port: 8002,
            patterns: [/esfam/i],
            fallbackPaths: [],
        },
        {
            id: 'vacunacion',
            name: 'Vacunación',
            description: 'Control y registro de esquema de vacunación PAI',
            port: 8003,
            patterns: [/vacuna|pai/i],
            fallbackPaths: [],
        },
        {
            id: 'uta',
            name: 'UTA (Vigilancia)',
            description: 'Unidad Técnica de Arbovirosis y Vigilancia',
            port: 8004,
            patterns: [/^uta($|[-_\s0-9])/i],
            fallbackPaths: [],
        },
    ];
    return specs.map((spec) => {
        const ov = overrides[spec.id] || {};
        const detected = ov.path && fs_1.default.existsSync(ov.path) ? ov.path : findLatestMatchingDir(spec.patterns, spec.fallbackPaths);
        const found = Boolean(detected && fs_1.default.existsSync(detected));
        const info = found && detected ? detectProjectType(detected) : { type: 'unknown', startCommand: '' };
        const port = ov.port || spec.port;
        const rawCmd = ov.startCommand || info.startCommand;
        const startCommand = rawCmd.replace('{PORT}', String(port));
        return {
            id: spec.id,
            name: ov.name || spec.name,
            description: spec.description,
            path: detected || '',
            found,
            type: info.type,
            port,
            startCommand,
            lastModified: found && detected ? new Date(getDirMtime(detected)).toISOString() : '',
        };
    });
}
function getLanIp() {
    const nets = os_1.default.networkInterfaces();
    for (const name of Object.keys(nets)) {
        for (const net of nets[name] || []) {
            if (net.family === 'IPv4' && !net.internal) {
                return net.address;
            }
        }
    }
    return '127.0.0.1';
}

})(__modules['./catalog'] = {});
const __origRequire = require;
function __customRequire(name) {
  if (name === './catalog') return __modules['./catalog'];
  return __origRequire(name);
}
(function(require, exports) {
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const net_1 = __importDefault(require("net"));
const child_process_1 = require("child_process");
const catalog_1 = require("./catalog");
const LAUNCHER_PORT = Number(process.env.CIS_LAUNCHER_PORT || 4000);
const LAUNCHER_PIN = String(process.env.CIS_LAUNCHER_PIN || '2026').trim();
const BASE_DIR = process.cwd();
const LOGS_DIR = path_1.default.join(BASE_DIR, 'logs');
const CONFIG_PATH = path_1.default.join(BASE_DIR, 'projects.config.json');
// Whitelist estricta de comandos de diagnóstico permitidos (cierra RCE arbitrario)
const SAFE_COMMANDS = {
    'git-status': { label: 'Git Status', cmd: 'git status -sb' },
    'npm-build': { label: 'Next.js Build (Producción)', cmd: 'npm.cmd run build' },
    'artisan-clear': { label: 'Laravel Optimize Clear', cmd: 'php artisan optimize:clear' },
    'node-version': { label: 'Versión Node / npm', cmd: 'node -v && npm.cmd -v' },
};
function sanitizeProjectId(raw) {
    const clean = String(raw || '').trim();
    if (clean === 'system')
        return 'system';
    if (projects.some((p) => p.id === clean))
        return clean;
    return 'system';
}
function isAuthorized(req) {
    const pin = String(req.headers['x-cis-pin'] || '').trim();
    return pin === LAUNCHER_PIN;
}
if (!fs_1.default.existsSync(LOGS_DIR)) {
    fs_1.default.mkdirSync(LOGS_DIR, { recursive: true });
}
let projects = (0, catalog_1.discoverProjects)(CONFIG_PATH);
const runtimes = new Map();
const logsByProject = new Map();
const sseClients = new Set();
logsByProject.set('system', []);
for (const p of projects) {
    runtimes.set(p.id, { status: 'stopped', pid: null, startedAt: null, errorCount: 0, proc: null });
    logsByProject.set(p.id, []);
}
function classifyLevel(line, isStderr) {
    const lower = line.toLowerCase();
    if (lower.includes('error') || lower.includes('exception') || lower.includes('fatal') || lower.includes('eaddrinuse') || lower.includes('failed')) {
        return 'ERROR';
    }
    if (isStderr || lower.includes('warn') || lower.includes('deprecated')) {
        return 'WARN';
    }
    return 'INFO';
}
function appendLog(projectId, level, message) {
    const safeId = sanitizeProjectId(projectId);
    const clean = message.replace(/\r/g, '').trimEnd();
    if (!clean)
        return;
    const entry = {
        ts: new Date().toLocaleTimeString('es-HN', { hour12: false }),
        projectId: safeId,
        level,
        message: clean,
    };
    const list = logsByProject.get(safeId) || [];
    list.push(entry);
    if (list.length > 500)
        list.shift();
    logsByProject.set(safeId, list);
    if (level === 'ERROR') {
        const rt = runtimes.get(safeId);
        if (rt)
            rt.errorCount += 1;
    }
    try {
        fs_1.default.appendFileSync(path_1.default.join(LOGS_DIR, `${safeId}.log`), `[${entry.ts}] [${level}] ${clean}\n`);
    }
    catch { }
    broadcastSse({ type: 'log', entry });
}
function broadcastSse(payload) {
    const data = `data: ${JSON.stringify(payload)}\n\n`;
    for (const res of sseClients) {
        try {
            res.write(data);
        }
        catch {
            sseClients.delete(res);
        }
    }
}
function checkTcpPort(host, port) {
    return new Promise((resolve) => {
        const socket = new net_1.default.Socket();
        socket.setTimeout(500);
        socket.once('connect', () => {
            socket.destroy();
            resolve(true);
        });
        socket.once('timeout', () => {
            socket.destroy();
            resolve(false);
        });
        socket.once('error', () => {
            socket.destroy();
            resolve(false);
        });
        socket.connect(port, host);
    });
}
function execAsync(cmd) {
    return new Promise((resolve) => {
        (0, child_process_1.exec)(cmd, { windowsHide: true }, (_err, stdout, stderr) => {
            resolve((stdout || '') + (stderr || ''));
        });
    });
}
async function getListeningPidsMap(ports) {
    const portSet = new Set(ports);
    const out = await execAsync('netstat -ano -p TCP');
    const map = {};
    for (const line of out.split(/\r?\n/)) {
        if (!line.includes('LISTENING'))
            continue;
        const parts = line.trim().split(/\s+/);
        if (parts.length < 5)
            continue;
        const localAddr = parts[1] || '';
        const pid = parseInt(parts[4], 10);
        const portStr = localAddr.slice(localAddr.lastIndexOf(':') + 1);
        const port = parseInt(portStr, 10);
        if (portSet.has(port) && !isNaN(pid) && pid > 0 && !map[port]) {
            map[port] = pid;
        }
    }
    return map;
}
async function getPidByPort(port) {
    const map = await getListeningPidsMap([port]);
    return map[port] || null;
}
async function killPortProcess(port, label) {
    const pid = await getPidByPort(port);
    if (pid && pid !== process.pid) {
        appendLog('system', 'WARN', `Cerrando proceso colgado en puerto ${port} (${label}, PID ${pid})...`);
        await execAsync(`taskkill /PID ${pid} /T /F`);
    }
}
async function controlXampp(service, action) {
    if (service === 'mysql' || service === 'all') {
        if (action === 'start') {
            const active = await checkTcpPort('127.0.0.1', 3306);
            if (active) {
                appendLog('system', 'INFO', 'MySQL (3306) ya está activo.');
            }
            else {
                appendLog('system', 'INFO', 'Iniciando MySQL de XAMPP...');
                if (fs_1.default.existsSync('C:\\xampp\\mysql\\bin\\mysqld.exe')) {
                    const child = (0, child_process_1.spawn)('C:\\xampp\\mysql\\bin\\mysqld.exe', ['--defaults-file=C:\\xampp\\mysql\\bin\\my.ini', '--standalone'], {
                        cwd: 'C:\\xampp\\mysql\\bin',
                        detached: true,
                        stdio: 'ignore',
                        windowsHide: true,
                    });
                    child.unref();
                }
                else {
                    await execAsync('net start mysql');
                }
            }
        }
        else {
            appendLog('system', 'WARN', 'Deteniendo MySQL de XAMPP...');
            await execAsync('taskkill /IM mysqld.exe /F');
        }
    }
    if (service === 'apache' || service === 'all') {
        if (action === 'start') {
            const active = await checkTcpPort('127.0.0.1', 80);
            if (active) {
                appendLog('system', 'INFO', 'Apache (80) ya está activo.');
            }
            else {
                appendLog('system', 'INFO', 'Iniciando Apache de XAMPP...');
                if (fs_1.default.existsSync('C:\\xampp\\apache\\bin\\httpd.exe')) {
                    const child = (0, child_process_1.spawn)('C:\\xampp\\apache\\bin\\httpd.exe', [], {
                        cwd: 'C:\\xampp\\apache\\bin',
                        detached: true,
                        stdio: 'ignore',
                        windowsHide: true,
                    });
                    child.unref();
                }
                else {
                    await execAsync('net start apache2.4');
                }
            }
        }
        else {
            appendLog('system', 'WARN', 'Deteniendo Apache de XAMPP...');
            await execAsync('taskkill /IM httpd.exe /F');
        }
    }
    setTimeout(() => broadcastSse({ type: 'state' }), 1200);
}
async function cleanAndResetAll() {
    appendLog('system', 'WARN', '=== INICIANDO LIMPIEZA PROFUNDA Y CONEXIÓN LIMPIA ===');
    // 1. Detener todos los procesos administrados
    for (const p of projects) {
        stopProject(p.id);
    }
    // 2. Matar procesos huérfanos/colgados en los puertos de los proyectos
    const portsToClean = Array.from(new Set([3000, 8000, ...projects.map((p) => p.port)]));
    for (const port of portsToClean) {
        await killPortProcess(port, `puerto ${port}`);
    }
    // 3. Limpiar locks temporales de Next.js si existen
    const est = projects.find((p) => p.id === 'estadisticas-2.0');
    if (est?.found) {
        const devLock = path_1.default.join(est.path, '.next', 'dev', 'lock');
        if (fs_1.default.existsSync(devLock)) {
            try {
                fs_1.default.unlinkSync(devLock);
                appendLog('system', 'INFO', 'Eliminado archivo de bloqueo .next/dev/lock.');
            }
            catch { }
        }
    }
    // 4. Asegurar MySQL y Apache activos
    await controlXampp('all', 'start');
    // Esperar 1.5s a que MySQL abra puerto 3306
    await new Promise((r) => setTimeout(r, 1500));
    // 5. Reiniciar Estadísticas 2.0 limpiamente
    if (est?.found) {
        appendLog('system', 'INFO', 'Levantando Estadísticas 2.0 con conexión limpia...');
        startProject(est.id);
    }
    appendLog('system', 'INFO', '=== LIMPIEZA COMPLETADA ===');
    broadcastSse({ type: 'state' });
}
async function startProject(projectId) {
    const proj = projects.find((p) => p.id === projectId);
    if (!proj || !proj.found || !proj.startCommand) {
        appendLog(projectId, 'ERROR', 'No se encontró la carpeta o comando de inicio para este proyecto.');
        return false;
    }
    // Asegurar MySQL activo automáticamente aunque el usuario no haya abierto el Panel de XAMPP
    const mysqlUp = await checkTcpPort('127.0.0.1', 3306);
    if (!mysqlUp) {
        appendLog(projectId, 'INFO', 'MySQL (3306) estaba apagado. Iniciándolo automáticamente desde XAMPP...');
        await controlXampp('mysql', 'start');
        await new Promise((r) => setTimeout(r, 1500));
    }
    const rt = runtimes.get(projectId);
    if (rt.proc) {
        appendLog(projectId, 'WARN', 'El proyecto ya está en ejecución.');
        return true;
    }
    rt.status = 'starting';
    rt.startedAt = new Date().toISOString();
    appendLog(projectId, 'INFO', `Iniciando "${proj.name}" en ${proj.path} -> ${proj.startCommand}`);
    const child = (0, child_process_1.spawn)('cmd.exe', ['/c', proj.startCommand], {
        cwd: proj.path,
        env: { ...process.env, PORT: String(proj.port) },
        windowsHide: true,
    });
    rt.proc = child;
    rt.pid = child.pid || null;
    rt.status = 'running';
    broadcastSse({ type: 'state' });
    child.stdout?.on('data', (chunk) => {
        chunk.toString('utf8').split('\n').forEach((line) => {
            if (line.trim())
                appendLog(projectId, classifyLevel(line, false), line);
        });
    });
    child.stderr?.on('data', (chunk) => {
        chunk.toString('utf8').split('\n').forEach((line) => {
            if (line.trim())
                appendLog(projectId, classifyLevel(line, true), line);
        });
    });
    child.on('exit', (code) => {
        rt.proc = null;
        rt.pid = null;
        rt.status = code === 0 || code === null ? 'stopped' : 'error';
        appendLog(projectId, code === 0 || code === null ? 'INFO' : 'ERROR', `Proceso finalizado con código ${code ?? 0}`);
        broadcastSse({ type: 'state' });
    });
    return true;
}
function stopProject(projectId) {
    const proj = projects.find((p) => p.id === projectId);
    const rt = runtimes.get(projectId);
    if (rt?.proc && rt.pid) {
        appendLog(projectId, 'WARN', `Deteniendo proceso PID ${rt.pid}...`);
        (0, child_process_1.exec)(`taskkill /PID ${rt.pid} /T /F`, () => {
            rt.proc = null;
            rt.pid = null;
            rt.status = 'stopped';
            appendLog(projectId, 'INFO', 'Servicio detenido.');
            broadcastSse({ type: 'state' });
        });
    }
    else if (proj) {
        killPortProcess(proj.port, proj.name).then(() => {
            if (rt)
                rt.status = 'stopped';
            broadcastSse({ type: 'state' });
        });
    }
}
function runSafeAction(projectId, actionKey) {
    const safeId = sanitizeProjectId(projectId);
    const spec = SAFE_COMMANDS[actionKey];
    if (!spec) {
        appendLog(safeId, 'ERROR', `Acción no permitida: "${actionKey}".`);
        return;
    }
    const proj = projects.find((p) => p.id === safeId);
    const cwd = proj?.found ? proj.path : BASE_DIR;
    appendLog(safeId, 'INFO', `$ [${spec.label}] ${spec.cmd}`);
    const child = (0, child_process_1.spawn)('cmd.exe', ['/c', spec.cmd], { cwd, windowsHide: true });
    child.stdout?.on('data', (chunk) => {
        chunk.toString('utf8').split('\n').forEach((line) => {
            if (line.trim())
                appendLog(safeId, 'INFO', line);
        });
    });
    child.stderr?.on('data', (chunk) => {
        chunk.toString('utf8').split('\n').forEach((line) => {
            if (line.trim())
                appendLog(safeId, classifyLevel(line, true), line);
        });
    });
    child.on('exit', (code) => {
        appendLog(safeId, code === 0 ? 'INFO' : 'ERROR', `[exit ${code ?? 0}]`);
    });
}
async function getFullStatus() {
    const lanIp = (0, catalog_1.getLanIp)();
    const allPorts = [3306, 80, ...projects.map((p) => p.port)];
    const pidsMap = await getListeningPidsMap(allPorts);
    const mysqlPid = pidsMap[3306] || null;
    const apachePid = pidsMap[80] || null;
    const items = projects.map((p) => {
        const rt = runtimes.get(p.id) || { status: 'stopped', pid: null, startedAt: null, errorCount: 0, proc: null };
        const portPid = pidsMap[p.port] || null;
        const portListening = Boolean(portPid);
        return {
            ...p,
            status: portListening ? 'running' : rt.status,
            pid: portPid || rt.pid,
            startedAt: rt.startedAt,
            errorCount: rt.errorCount,
            portListening,
            localUrl: `http://localhost:${p.port}`,
            lanUrl: `http://${lanIp}:${p.port}`,
        };
    });
    return {
        lanIp,
        launcherPort: LAUNCHER_PORT,
        xampp: {
            mysql: { online: Boolean(mysqlPid), port: 3306, pid: mysqlPid },
            apache: { online: Boolean(apachePid), port: 80, pid: apachePid },
        },
        projects: items,
    };
}
function readJsonBody(req) {
    return new Promise((resolve) => {
        let raw = '';
        const MAX_BYTES = 64 * 1024;
        req.on('data', (c) => {
            if (raw.length < MAX_BYTES)
                raw += c.toString();
        });
        req.on('end', () => {
            try {
                resolve(raw ? JSON.parse(raw) : {});
            }
            catch {
                resolve({});
            }
        });
    });
}
const HTML_UI = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CIS Launcher — Control XAMPP y Proyectos Locales</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', system-ui, sans-serif; }
    body { margin: 0; background: #0b1120; color: #e2e8f0; display: flex; flex-direction: column; height: 100vh; }
    header { padding: 12px 18px; background: #111827; border-bottom: 1px solid #1f2937; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .title { font-size: 17px; font-weight: 700; display: flex; align-items: center; gap: 10px; }
    .pill { padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #1e293b; border: 1px solid #334155; }
    .pill.ok { background: rgba(16,185,129,0.15); color: #34d399; border-color: rgba(16,185,129,0.35); }
    .pill.err { background: rgba(239,68,68,0.15); color: #f87171; border-color: rgba(239,68,68,0.35); }
    main { flex: 1; display: grid; grid-template-columns: minmax(340px, 410px) 1fr; gap: 14px; padding: 14px; overflow: hidden; width: 100%; }
    @media (max-width: 960px) { main { grid-template-columns: 1fr; overflow: auto; } }
    .left-col { overflow-y: auto; overflow-x: hidden; display: flex; flex-direction: column; gap: 10px; padding: 2px 6px 8px 2px; min-width: 0; }
    .section-label { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #64748b; margin-top: 4px; }
    .card { background: #111827; border: 1px solid #1f2937; border-radius: 10px; padding: 12px; cursor: pointer; transition: border-color .15s; }
    .card.active { border-color: #3b82f6; box-shadow: 0 0 0 1px rgba(59,130,246,0.4); }
    .card-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .card h3 { margin: 0; font-size: 14px; }
    .meta { font-size: 11px; color: #94a3b8; margin-top: 4px; word-break: break-all; }
    .actions { display: flex; gap: 6px; margin-top: 9px; flex-wrap: wrap; }
    button { border: none; border-radius: 6px; padding: 6px 10px; font-size: 12px; font-weight: 600; cursor: pointer; color: #fff; background: #2563eb; }
    button.stop { background: #dc2626; }
    button.warn { background: #d97706; }
    button.sec { background: #334155; }
    button.ok { background: #059669; }
    button:disabled { opacity: .45; cursor: not-allowed; }
    .console-panel { background: #0f172a; border: 1px solid #1f2937; border-radius: 10px; display: flex; flex-direction: column; overflow: hidden; }
    .console-head { padding: 10px 14px; background: #111827; border-bottom: 1px solid #1f2937; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .logs { flex: 1; overflow-y: auto; padding: 12px; font-family: 'Cascadia Code', Consolas, monospace; font-size: 12px; line-height: 1.5; }
    .log-INFO { color: #cbd5e1; }
    .log-WARN { color: #fbbf24; }
    .log-ERROR { color: #f87171; font-weight: 600; }
    .cmd-bar { display: flex; gap: 8px; padding: 10px; background: #111827; border-top: 1px solid #1f2937; }
    .cmd-bar input { flex: 1; background: #0b1120; border: 1px solid #334155; color: #f8fafc; padding: 7px 10px; border-radius: 6px; font-family: Consolas, monospace; font-size: 12px; }
    a { color: #60a5fa; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <header>
    <div class="title">🚀 CIS Launcher — Servidor Local &amp; XAMPP</div>
    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
      <span id="lanBadge" class="pill">IP Red: ...</span>
      <button class="warn" onclick="cleanReset()">🧹 Limpiar Colgados y Conexión Limpia</button>
      <button class="ok" onclick="actionAll('start-all')">Iniciar Todos</button>
      <button class="stop" onclick="actionAll('stop-all')">Detener Todos</button>
      <button class="sec" onclick="rescan()">Re-escanear</button>
    </div>
  </header>
  <main>
    <div class="left-col">
      <div class="section-label">Servicios XAMPP</div>
      <div id="xamppCards" style="display:flex;flex-direction:column;gap:8px;"></div>
      <div class="section-label">Proyectos Locales</div>
      <div id="cards" style="display:flex;flex-direction:column;gap:8px;"></div>
    </div>
    <div class="console-panel">
      <div class="console-head">
        <strong id="consoleTitle">Consola y Logs</strong>
        <div style="display:flex; gap:6px; align-items:center;">
          <button class="sec" onclick="selectProject('system')">Logs Sistema/XAMPP</button>
          <select id="levelFilter" onchange="renderLogs()" style="background:#1e293b;color:#fff;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:12px;">
            <option value="ALL">Todos</option>
            <option value="ERROR">Solo Errores</option>
            <option value="WARN">Solo Warnings</option>
          </select>
          <button class="sec" onclick="clearLogs()">Limpiar</button>
        </div>
      </div>
      <div class="logs" id="logs"></div>
      <form class="cmd-bar" onsubmit="sendCmd(event)">
        <select id="cmdSelect" style="flex:1;background:#0b1120;border:1px solid #334155;color:#f8fafc;padding:7px 10px;border-radius:6px;font-size:12px;">
          <option value="git-status">Git Status (ver cambios)</option>
          <option value="npm-build">Next.js Build (compilar producción)</option>
          <option value="artisan-clear">Laravel Optimize Clear</option>
          <option value="node-version">Verificar versión Node / npm</option>
        </select>
        <input id="pinInput" type="password" placeholder="PIN Admin (2026)" style="width:140px;flex:none;" />
        <button type="submit">Ejecutar</button>
      </form>
    </div>
  </main>
  <script>
    let state = { projects: [], xampp: { mysql: { online: false }, apache: { online: false } } };
    let selectedId = 'estadisticas-2.0';
    const logsMap = {};

    async function loadState() {
      const r = await fetch('/api/status');
      state = await r.json();
      document.getElementById('lanBadge').textContent = 'IP Red LAN: ' + state.lanIp;
      renderXampp();
      renderCards();
    }

    function renderXampp() {
      const m = state.xampp.mysql;
      const a = state.xampp.apache;
      document.getElementById('xamppCards').innerHTML =
        '<div class="card ' + (selectedId === 'system' ? 'active' : '') + '" onclick="selectProject(\\'system\\')">' +
          '<div class="card-top"><h3>🗄️ MySQL (XAMPP)</h3><span class="pill ' + (m.online ? 'ok' : 'err') + '">' + (m.online ? 'ACTIVO :3306 (PID ' + (m.pid || '-') + ')' : 'APAGADO') + '</span></div>' +
          '<div class="actions" onclick="event.stopPropagation()">' +
            '<button class="ok" ' + (m.online ? 'disabled' : '') + ' onclick="xamppAction(\\'mysql\\', \\'start\\')">Iniciar MySQL</button>' +
            '<button class="stop" ' + (!m.online ? 'disabled' : '') + ' onclick="xamppAction(\\'mysql\\', \\'stop\\')">Detener MySQL</button>' +
          '</div>' +
        '</div>' +
        '<div class="card ' + (selectedId === 'system' ? 'active' : '') + '" onclick="selectProject(\\'system\\')">' +
          '<div class="card-top"><h3>🌐 Apache (XAMPP)</h3><span class="pill ' + (a.online ? 'ok' : 'err') + '">' + (a.online ? 'ACTIVO :80 (PID ' + (a.pid || '-') + ')' : 'APAGADO') + '</span></div>' +
          '<div class="actions" onclick="event.stopPropagation()">' +
            '<button class="ok" ' + (a.online ? 'disabled' : '') + ' onclick="xamppAction(\\'apache\\', \\'start\\')">Iniciar Apache</button>' +
            '<button class="stop" ' + (!a.online ? 'disabled' : '') + ' onclick="xamppAction(\\'apache\\', \\'stop\\')">Detener Apache</button>' +
          '</div>' +
        '</div>';
    }

    function renderCards() {
      const el = document.getElementById('cards');
      el.innerHTML = state.projects.map(p => {
        const badge = p.portListening
          ? '<span class="pill ok">ONLINE :' + p.port + (p.pid ? ' (PID ' + p.pid + ')' : '') + '</span>'
          : (p.found ? '<span class="pill">DETENIDO</span>' : '<span class="pill err">NO ENCONTRADO</span>');
        const errPill = p.errorCount > 0 ? '<span class="pill err">' + p.errorCount + ' err</span>' : '';
        return '<div class="card ' + (p.id === selectedId ? 'active' : '') + '" onclick="selectProject(\\'' + p.id + '\\')">' +
          '<div class="card-top"><h3>' + p.name + '</h3><div style="display:flex;gap:4px;">' + errPill + badge + '</div></div>' +
          '<div class="meta">' + (p.found ? p.path : 'Ruta no detectada (editar projects.config.json)') + '</div>' +
          (p.portListening ? '<div class="meta">Local: <a href="' + p.localUrl + '" target="_blank">' + p.localUrl + '</a> | Red: <a href="' + p.lanUrl + '" target="_blank">' + p.lanUrl + '</a></div>' : '') +
          '<div class="actions" onclick="event.stopPropagation()">' +
            '<button class="ok" ' + (!p.found || p.portListening ? 'disabled' : '') + ' onclick="projAction(\\'' + p.id + '\\', \\'start\\')">Iniciar</button>' +
            '<button class="stop" ' + (!p.portListening ? 'disabled' : '') + ' onclick="projAction(\\'' + p.id + '\\', \\'stop\\')">Detener</button>' +
            '<button class="sec" ' + (!p.found ? 'disabled' : '') + ' onclick="projAction(\\'' + p.id + '\\', \\'restart\\')">Reiniciar</button>' +
          '</div></div>';
      }).join('');
      const sel = state.projects.find(x => x.id === selectedId);
      document.getElementById('consoleTitle').textContent = selectedId === 'system'
        ? 'Consola & Logs — Sistema / XAMPP'
        : 'Consola & Logs — ' + (sel ? sel.name : selectedId);
    }

    async function selectProject(id) {
      selectedId = id;
      renderXampp();
      renderCards();
      const r = await fetch('/api/logs?id=' + encodeURIComponent(id));
      const j = await r.json();
      logsMap[id] = j.logs || [];
      renderLogs();
    }

    function getPin() {
      const inp = document.getElementById('pinInput');
      let pin = (inp && inp.value.trim()) || localStorage.getItem('cis_launcher_pin') || '';
      if (!pin) {
        pin = prompt('Ingresa el PIN de Administrador de CIS Launcher (por defecto: 2026):') || '';
      }
      if (pin) {
        localStorage.setItem('cis_launcher_pin', pin);
        if (inp) inp.value = pin;
      }
      return pin;
    }

    async function postSecured(url, payload) {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CIS-Pin': getPin() },
        body: JSON.stringify(payload || {})
      });
      if (r.status === 401) {
        localStorage.removeItem('cis_launcher_pin');
        alert('PIN incorrecto. Intenta de nuevo.');
      }
      return r;
    }

    function esc(s) {
      return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    function renderLogs() {
      const filter = document.getElementById('levelFilter').value;
      const list = (logsMap[selectedId] || []).filter(l => filter === 'ALL' || l.level === filter);
      const box = document.getElementById('logs');
      box.innerHTML = list.map(l => '<div class="log-' + esc(l.level) + '">[' + esc(l.ts) + '] [' + esc(l.level) + '] ' + esc(l.message) + '</div>').join('');
      box.scrollTop = box.scrollHeight;
    }

    async function xamppAction(service, action) {
      selectProject('system');
      await postSecured('/api/xampp', { service, action });
      setTimeout(loadState, 1200);
    }
    async function cleanReset() {
      if (!confirm('¿Cerrar procesos colgados en puertos locales, iniciar XAMPP y levantar Estadísticas 2.0 con conexión limpia?')) return;
      selectProject('system');
      await postSecured('/api/clean-reset', {});
      setTimeout(loadState, 2000);
    }
    async function projAction(id, action) {
      await postSecured('/api/project', { id, action });
      setTimeout(loadState, 800);
    }
    async function actionAll(action) {
      await postSecured('/api/project', { action });
      setTimeout(loadState, 900);
    }
    async function rescan() {
      await postSecured('/api/rescan', {});
      loadState();
    }
    async function clearLogs() {
      logsMap[selectedId] = [];
      renderLogs();
    }
    async function sendCmd(e) {
      e.preventDefault();
      const sel = document.getElementById('cmdSelect');
      const actionKey = sel ? sel.value : '';
      if (!actionKey) return;
      await postSecured('/api/exec', { id: selectedId, actionKey });
    }

    const ev = new EventSource('/api/events');
    ev.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.type === 'log') {
        const id = msg.entry.projectId;
        logsMap[id] = logsMap[id] || [];
        logsMap[id].push(msg.entry);
        if (id === selectedId) renderLogs();
      } else if (msg.type === 'state') {
        loadState();
      }
    };

    loadState().then(() => selectProject(selectedId));
    setInterval(loadState, 5000);
  </script>
</body>
</html>`;
const server = http_1.default.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', `http://localhost:${LAUNCHER_PORT}`);
    const pathname = urlObj.pathname;
    if (pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(HTML_UI);
        return;
    }
    if (pathname === '/api/status') {
        const status = await getFullStatus();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(status));
        return;
    }
    if (pathname === '/api/logs') {
        const id = urlObj.searchParams.get('id') || 'estadisticas-2.0';
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ logs: logsByProject.get(id) || [] }));
        return;
    }
    if (pathname === '/api/events') {
        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
        });
        res.write('\n');
        sseClients.add(res);
        req.on('close', () => sseClients.delete(res));
        return;
    }
    if (req.method === 'POST' && !isAuthorized(req)) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, message: 'PIN de administrador requerido o incorrecto' }));
        return;
    }
    if (pathname === '/api/xampp' && req.method === 'POST') {
        const body = await readJsonBody(req);
        await controlXampp(body.service || 'all', body.action || 'start');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        return;
    }
    if (pathname === '/api/clean-reset' && req.method === 'POST') {
        cleanAndResetAll();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        return;
    }
    if (pathname === '/api/project' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (body.action === 'start-all') {
            projects.filter((p) => p.found).forEach((p) => startProject(p.id));
        }
        else if (body.action === 'stop-all') {
            projects.forEach((p) => stopProject(p.id));
        }
        else if (body.action === 'start' && body.id) {
            startProject(body.id);
        }
        else if (body.action === 'stop' && body.id) {
            stopProject(body.id);
        }
        else if (body.action === 'restart' && body.id) {
            stopProject(body.id);
            setTimeout(() => startProject(body.id), 1200);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        return;
    }
    if (pathname === '/api/exec' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (body.id && body.actionKey) {
            runSafeAction(String(body.id), String(body.actionKey));
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        return;
    }
    if (pathname === '/api/rescan' && req.method === 'POST') {
        projects = (0, catalog_1.discoverProjects)(CONFIG_PATH);
        for (const p of projects) {
            if (!runtimes.has(p.id)) {
                runtimes.set(p.id, { status: 'stopped', pid: null, startedAt: null, errorCount: 0, proc: null });
            }
            if (!logsByProject.has(p.id))
                logsByProject.set(p.id, []);
        }
        broadcastSse({ type: 'state' });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, projects }));
        return;
    }
    res.writeHead(404);
    res.end('Not found');
});
function launchDesktopWindow(url) {
    const userDataDir = path_1.default.join(process.env.LOCALAPPDATA || BASE_DIR, 'CISLauncherWindow');
    const candidates = [
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
        path_1.default.join(process.env.LOCALAPPDATA || '', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe'),
    ];
    const exe = candidates.find((p) => p && fs_1.default.existsSync(p));
    if (exe) {
        const winProc = (0, child_process_1.spawn)(exe, [
            `--app=${url}`,
            `--user-data-dir=${userDataDir}`,
            '--window-size=1260,780',
            '--disable-extensions',
            '--no-first-run',
        ], { detached: true, stdio: 'ignore', windowsHide: false });
        winProc.unref();
    }
    else {
        (0, child_process_1.exec)(`start "" "${url}"`);
    }
}
server.listen(LAUNCHER_PORT, '0.0.0.0', () => {
    const lanIp = (0, catalog_1.getLanIp)();
    console.log(`\n====================================================`);
    console.log(`  CIS Launcher iniciado (App de Escritorio):`);
    console.log(`  Local : http://localhost:${LAUNCHER_PORT}`);
    console.log(`  Red   : http://${lanIp}:${LAUNCHER_PORT}`);
    console.log(`  PIN   : ${LAUNCHER_PIN}`);
    console.log(`====================================================\n`);
    launchDesktopWindow(`http://localhost:${LAUNCHER_PORT}`);
});

})(__customRequire, {});