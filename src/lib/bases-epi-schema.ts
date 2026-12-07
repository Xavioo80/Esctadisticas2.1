import { queryDatabase } from '@/lib/db';

let schemaReady = false;

export async function ensureEpiBasesSchema(): Promise<void> {
  if (schemaReady) return;

  await queryDatabase(`
    CREATE TABLE IF NOT EXISTS puerperas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      expediente VARCHAR(60) NULL,
      identidad VARCHAR(40) NULL,
      nombre_completo VARCHAR(200) NOT NULL,
      fecha_nacimiento DATE NULL,
      edad INT NULL,
      telefono VARCHAR(40) NULL,
      colonia VARCHAR(150) NULL,
      fecha_parto DATE NULL,
      tipo_parto VARCHAR(60) NULL,
      lugar_parto VARCHAR(150) NULL,
      fecha_control DATE NULL,
      ano INT NULL,
      mes VARCHAR(20) NULL,
      complicaciones TEXT NULL,
      planificacion_familiar VARCHAR(120) NULL,
      medico VARCHAR(150) NULL,
      observaciones TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_puerperas_periodo (ano, mes),
      INDEX idx_puerperas_dni (identidad)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await queryDatabase(`
    CREATE TABLE IF NOT EXISTS embarazadas (
      id INT AUTO_INCREMENT PRIMARY KEY,
      expediente VARCHAR(60) NULL,
      identidad VARCHAR(40) NULL,
      nombre_completo VARCHAR(200) NOT NULL,
      fecha_nacimiento DATE NULL,
      edad INT NULL,
      telefono VARCHAR(40) NULL,
      colonia VARCHAR(150) NULL,
      fum DATE NULL,
      fpp DATE NULL,
      semanas_gestacion INT NULL,
      riesgo_obstetrico VARCHAR(60) DEFAULT 'BAJO',
      numero_control INT DEFAULT 1,
      fecha_control DATE NULL,
      ano INT NULL,
      mes VARCHAR(20) NULL,
      diagnostico VARCHAR(255) NULL,
      medico VARCHAR(150) NULL,
      observaciones TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_embarazadas_periodo (ano, mes),
      INDEX idx_embarazadas_dni (identidad)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await queryDatabase(`
    CREATE TABLE IF NOT EXISTS uta_vigilancia (
      id INT AUTO_INCREMENT PRIMARY KEY,
      categoria VARCHAR(40) NOT NULL,
      subtipo VARCHAR(120) NOT NULL,
      expediente VARCHAR(60) NULL,
      identidad VARCHAR(40) NULL,
      nombre_completo VARCHAR(200) NOT NULL,
      fecha_nacimiento DATE NULL,
      edad INT NULL,
      tipo_edad VARCHAR(5) DEFAULT 'A',
      sexo VARCHAR(5) NULL,
      telefono VARCHAR(40) NULL,
      colonia VARCHAR(150) NULL,
      fecha_notificacion DATE NULL,
      semana_epi INT NULL,
      ano INT NULL,
      mes VARCHAR(20) NULL,
      cod_cie VARCHAR(20) NULL,
      diagnostico VARCHAR(255) NULL,
      clasificacion VARCHAR(80) DEFAULT 'SOSPECHOSO',
      estado_caso VARCHAR(80) DEFAULT 'EN SEGUIMIENTO',
      medico VARCHAR(150) NULL,
      observaciones TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_uta_cat_periodo (categoria, ano, mes),
      INDEX idx_uta_subtipo (subtipo),
      INDEX idx_uta_dni (identidad)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await queryDatabase(`
    CREATE TABLE IF NOT EXISTS cronicos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      expediente VARCHAR(60) NULL,
      identidad VARCHAR(40) NULL,
      nombre_completo VARCHAR(200) NOT NULL,
      fecha_nacimiento DATE NULL,
      edad INT NULL,
      sexo VARCHAR(5) NULL,
      telefono VARCHAR(40) NULL,
      colonia VARCHAR(150) NULL,
      patologia_cronica VARCHAR(150) NOT NULL,
      cod_cie VARCHAR(20) NULL,
      fecha_ingreso DATE NULL,
      fecha_ultimo_control DATE NULL,
      ano INT NULL,
      mes VARCHAR(20) NULL,
      tratamiento TEXT NULL,
      estado_control VARCHAR(60) DEFAULT 'CONTROLADO',
      medico VARCHAR(150) NULL,
      observaciones TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_cronicos_periodo (ano, mes),
      INDEX idx_cronicos_patologia (patologia_cronica),
      INDEX idx_cronicos_dni (identidad)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await queryDatabase(`
    CREATE TABLE IF NOT EXISTS menores_5_pacientes (
      numero_expediente VARCHAR(60) PRIMARY KEY,
      identidad VARCHAR(40) NULL,
      nombre_completo VARCHAR(200) NOT NULL,
      fecha_nacimiento DATE NULL,
      sexo VARCHAR(5) NULL,
      edad INT NULL,
      tipo_edad VARCHAR(5) DEFAULT 'A',
      nombre_madre_tutor VARCHAR(200) NULL,
      telefono VARCHAR(40) NULL,
      colonia VARCHAR(150) NULL,
      cod_cie VARCHAR(20) NULL,
      patologia VARCHAR(200) NULL,
      diagnostico VARCHAR(255) NULL,
      fecha_registro DATE NULL,
      ano INT NULL,
      mes VARCHAR(20) NULL,
      observaciones TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_m5_periodo (ano, mes),
      INDEX idx_m5_patologia (patologia),
      INDEX idx_m5_dni (identidad)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await queryDatabase(`
    CREATE TABLE IF NOT EXISTS menores_5_seguimientos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      numero_expediente VARCHAR(60) NOT NULL,
      fecha_consulta DATE NOT NULL,
      ano INT NULL,
      mes VARCHAR(20) NULL,
      edad_consulta VARCHAR(30) NULL,
      peso VARCHAR(20) NULL,
      talla VARCHAR(20) NULL,
      cod_cie VARCHAR(20) NULL,
      patologia VARCHAR(200) NOT NULL,
      diagnostico TEXT NULL,
      tratamiento TEXT NULL,
      medico VARCHAR(150) NULL,
      observaciones TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_m5_seg_exp (numero_expediente),
      INDEX idx_m5_seg_periodo (ano, mes),
      INDEX idx_m5_seg_pat (patologia)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  schemaReady = true;
}

export const MESES_ES_UPPER = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

export function normalizeSqlDate(raw: any): string | null {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (m) {
    const d = m[1].padStart(2, '0');
    const mo = m[2].padStart(2, '0');
    let y = m[3];
    if (y.length === 2) {
      const yy = parseInt(y, 10);
      y = String(yy <= 50 ? 2000 + yy : 1900 + yy);
    }
    return `${y}-${mo}-${d}`;
  }
  return null;
}

export function extractPeriodo(isoDate: string | null): { ano: number; mes: string } {
  if (isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const [y, m] = isoDate.split('-');
    const idx = parseInt(m, 10) - 1;
    return {
      ano: parseInt(y, 10) || new Date().getFullYear(),
      mes: MESES_ES_UPPER[idx] || MESES_ES_UPPER[new Date().getMonth()],
    };
  }
  const now = new Date();
  return { ano: now.getFullYear(), mes: MESES_ES_UPPER[now.getMonth()] };
}
