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
