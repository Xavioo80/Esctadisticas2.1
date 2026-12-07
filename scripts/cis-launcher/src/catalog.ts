import fs from 'fs';
import path from 'path';
import os from 'os';

export interface ProjectDefinition {
  id: string;
  name: string;
  description: string;
  path: string;
  found: boolean;
  type: 'nextjs' | 'laravel' | 'node' | 'unknown';
  port: number;
  startCommand: string;
  lastModified: string;
}

const XAMPP_LARAVEL_ROOTS = [
  'C:\\xampp\\htdocs\\laravel\\laravel',
  'C:\\xampp\\htdocs\\laravel',
  'C:\\xampp\\htdocs',
];

function getDirMtime(dirPath: string): number {
  try {
    return fs.statSync(dirPath).mtimeMs;
  } catch {
    return 0;
  }
}

function detectProjectType(dirPath: string): { type: ProjectDefinition['type']; startCommand: string } {
  const pkgPath = path.join(dirPath, 'package.json');
  const artisanPath = path.join(dirPath, 'artisan');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      if (deps.next) {
        return { type: 'nextjs', startCommand: 'npm.cmd run start' };
      }
      if (pkg.scripts?.dev || pkg.scripts?.start) {
        return { type: 'node', startCommand: pkg.scripts?.start ? 'npm.cmd run start' : 'npm.cmd run dev' };
      }
    } catch {}
  }
  if (fs.existsSync(artisanPath)) {
    return { type: 'laravel', startCommand: 'php artisan serve --host=0.0.0.0 --port={PORT}' };
  }
  return { type: 'unknown', startCommand: '' };
}

function findLatestMatchingDir(patterns: RegExp[], fallbackPaths: string[] = []): string | null {
  const candidates: Array<{ dir: string; mtime: number }> = [];

  for (const fp of fallbackPaths) {
    if (fs.existsSync(fp)) {
      candidates.push({ dir: fp, mtime: getDirMtime(fp) });
    }
  }

  for (const root of XAMPP_LARAVEL_ROOTS) {
    if (!fs.existsSync(root)) continue;
    try {
      const entries = fs.readdirSync(root, { withFileTypes: true });
      for (const e of entries) {
        if (!e.isDirectory()) continue;
        const full = path.join(root, e.name);
        if (patterns.some((re) => re.test(e.name))) {
          candidates.push({ dir: full, mtime: getDirMtime(full) });
        }
        // Revisar 1 nivel interno (ej. estadisticas-cis\estadisticas-2.0)
        try {
          const sub = fs.readdirSync(full, { withFileTypes: true });
          for (const s of sub) {
            if (!s.isDirectory()) continue;
            if (patterns.some((re) => re.test(s.name))) {
              const subFull = path.join(full, s.name);
              candidates.push({ dir: subFull, mtime: getDirMtime(subFull) });
            }
          }
        } catch {}
      }
    } catch {}
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.mtime - a.mtime);
  return candidates[0].dir;
}

export function discoverProjects(configPath: string): ProjectDefinition[] {
  let overrides: Record<string, Partial<ProjectDefinition>> = {};
  if (fs.existsSync(configPath)) {
    try {
      overrides = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    } catch {}
  }

  const specs: Array<{
    id: string;
    name: string;
    description: string;
    port: number;
    patterns: RegExp[];
    fallbackPaths: string[];
  }> = [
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
    const detected = ov.path && fs.existsSync(ov.path) ? ov.path : findLatestMatchingDir(spec.patterns, spec.fallbackPaths);
    const found = Boolean(detected && fs.existsSync(detected));
    const info = found && detected ? detectProjectType(detected) : { type: 'unknown' as const, startCommand: '' };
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

export function getLanIp(): string {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}
