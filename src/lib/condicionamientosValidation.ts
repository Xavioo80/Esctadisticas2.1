import { ValidacionDiagnostico } from '@/app/ingresos/create/types';

export interface CondicionamientoWarning {
  cod: string;
  patologia: string;
  diagIndex?: number;
  message: string;
  notas?: string | null;
}

function toDays(edadVal: number | string | undefined | null, tipoVal: string | undefined | null): number | null {
  if (edadVal === undefined || edadVal === null || String(edadVal).trim() === '') return null;
  const n = parseFloat(String(edadVal));
  if (isNaN(n)) return null;
  const t = (tipoVal || 'A').toUpperCase();
  if (t === 'D') return n;
  if (t === 'M') return n * 30;
  return n * 365;
}

export function validateDiagnosticoAgainstCondicionamientos(params: {
  codigo: string;
  diagIndex?: number;
  sexo?: string;
  edad?: number | string;
  tipo?: string;
  pg_emb?: string;
  validaciones: ValidacionDiagnostico[];
}): CondicionamientoWarning[] {
  const { codigo, diagIndex, sexo, edad, tipo, pg_emb, validaciones } = params;
  const code = (codigo || '').trim().toUpperCase();
  if (!code || !validaciones || validaciones.length === 0) return [];

  const regla = validaciones.find((v) => (v.codigo || '').trim().toUpperCase() === code);
  if (!regla) return [];

  const warnings: CondicionamientoWarning[] = [];
  const nomDx = regla.patologia || `Dx ${code}`;
  const sexUpper = (sexo || '').trim().toUpperCase();

  // 1. Sexo permitido
  if (sexUpper && regla.sexo_permitido && regla.sexo_permitido.toLowerCase() !== 'ambos') {
    const allowed = regla.sexo_permitido.trim().toUpperCase();
    if (allowed === 'M' && sexUpper === 'H') {
      warnings.push({
        cod: code,
        patologia: nomDx,
        diagIndex,
        message: `${nomDx} (${code}) es exclusivo para pacientes MUJERES.`,
        notas: regla.notas_validacion,
      });
    } else if (allowed === 'H' && sexUpper === 'M') {
      warnings.push({
        cod: code,
        patologia: nomDx,
        diagIndex,
        message: `${nomDx} (${code}) es exclusivo para pacientes HOMBRES.`,
        notas: regla.notas_validacion,
      });
    }
  }

  // 2. Requiere embarazo
  if (regla.requiere_embarazo && (pg_emb || '').trim().toUpperCase() !== 'EMBARAZADA') {
    warnings.push({
      cod: code,
      patologia: nomDx,
      diagIndex,
      message: `${nomDx} (${code}) requiere condición de EMBARAZADA.`,
      notas: regla.notas_validacion,
    });
  }

  // 3. Rango de edad (edad_minima / edad_maxima / tipo_edad) y pediátrico / adulto
  const patientDays = toDays(edad, tipo);
  if (patientDays !== null) {
    const ruleTipo = (regla.tipo_edad || 'A').toUpperCase();
    if (regla.edad_minima !== null && regla.edad_minima !== undefined) {
      const minDays = toDays(regla.edad_minima, ruleTipo);
      if (minDays !== null && patientDays < minDays) {
        warnings.push({
          cod: code,
          patologia: nomDx,
          diagIndex,
          message: `${nomDx} (${code}) requiere edad mínima de ${regla.edad_minima} ${ruleTipo}.`,
          notas: regla.notas_validacion,
        });
      }
    }
    if (regla.edad_maxima !== null && regla.edad_maxima !== undefined) {
      const maxDays = toDays(regla.edad_maxima, ruleTipo);
      if (maxDays !== null && patientDays > maxDays) {
        warnings.push({
          cod: code,
          patologia: nomDx,
          diagIndex,
          message: `${nomDx} (${code}) permite edad máxima de ${regla.edad_maxima} ${ruleTipo}.`,
          notas: regla.notas_validacion,
        });
      }
    }

    const patientYears = patientDays / 365;
    if (regla.es_pediatrico && patientYears >= 18) {
      warnings.push({
        cod: code,
        patologia: nomDx,
        diagIndex,
        message: `${nomDx} (${code}) está marcado como diagnóstico PEDIÁTRICO (< 18 años).`,
        notas: regla.notas_validacion,
      });
    }
    if (regla.es_adulto && patientYears < 18) {
      warnings.push({
        cod: code,
        patologia: nomDx,
        diagIndex,
        message: `${nomDx} (${code}) está marcado como diagnóstico de ADULTO (>= 18 años).`,
        notas: regla.notas_validacion,
      });
    }
  }

  return warnings;
}

