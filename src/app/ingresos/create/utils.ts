import { RowData, MedicoItem, ColoniaItem, DiagnosticoItem, ValidacionDiagnostico } from './types';

export const MESES_NOMBRES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
];

export const COLUMNS: string[] = [
  'ano', 'mes', 'numero', 'cm', 'medico', 'prof', 'fecha', 'se', 'exp',
  'identidad', 'nombre_paciente', 'telefono', 'fecha_nacimiento', 'etnia',
  'sexo', 'edad', 'tipo',
  'rango', 'rango_2', 'rango_3', 'rango_4', 'rango_5', 'cond', 'cod_col', 'colonia',
  'cod_1', 'diagnostico_1', 'cond_1', 'sg',
  'cod_2', 'diagnostico_2', 'cond_2',
  'cod_3', 'diagnostico_3', 'cond_3',
  'cod_4', 'diagnostico_4', 'cond_4',
  'cod_5', 'diagnostico_5', 'cond_5',
  'cod_6', 'diagnostico_6', 'cond_6',
  'cod_7', 'diagnostico_7', 'cond_7',
  'referido_a', 'referido_de', 'pg_emb', 'jornada', 'sm'
];

export function getEpidemiologicalWeek(date: Date): number {
  const d = new Date(date.getTime());
  d.setHours(12, 0, 0, 0);
  const y = d.getFullYear();
  const jan1 = new Date(y, 0, 1, 12, 0, 0);
  const dayOfJan1 = jan1.getDay();
  const firstSun = (dayOfJan1 === 0) ? jan1 : new Date(y, 0, 1 + (7 - dayOfJan1), 12, 0, 0);
  if (d < firstSun) return 53;
  return Math.floor(((d.getTime() - firstSun.getTime()) / 86400000) / 7) + 1;
}

export function parseDateString(dateStr: string): { ano: number; mes: string; se: number; formatted: string } | null {
  if (!dateStr) return null;
  const str = dateStr.trim();
  let day = 0, month = 0, year = 0;

  if (str.includes('/')) {
    const parts = str.split('/');
    if (parts.length === 3) {
      day = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      year = parseInt(parts[2], 10);
    }
  } else if (str.includes('-')) {
    const parts = str.split('-');
    if (parts.length === 3) {
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      day = parseInt(parts[2], 10);
    }
  }

  if (year < 100) year += 2000;
  if (!day || month < 0 || month > 11 || !year) return null;

  const dateObj = new Date(year, month, day, 12, 0, 0);
  const se = getEpidemiologicalWeek(dateObj);
  const formatted = `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`;

  return {
    ano: year,
    mes: MESES_NOMBRES[month],
    se,
    formatted
  };
}

// Lógica de conversión de edad en cascada (D->M->A)
export function calcularConversionEdad(row: { edad: string | number; tipo: string }) {
  if (!row.edad || !row.tipo) return;
  let edad = parseInt(String(row.edad), 10);
  let tipo = (row.tipo || '').toUpperCase();

  if (isNaN(edad)) return;

  let changed = true;
  while (changed) {
    changed = false;
    if (tipo === 'D' && edad > 30) {
      edad = Math.floor(edad / 30);
      tipo = 'M';
      changed = true;
    } else if (tipo === 'M' && edad > 11) {
      edad = Math.floor(edad / 12);
      tipo = 'A';
      changed = true;
    }
  }
  row.edad = edad.toString();
  row.tipo = tipo;
}

// Rangos de edad AT-1 oficiales
const rango1Categorias = ['1. MENOR DE 1 MES', '2. DE 1 MES A 1 AÑO', '3. DE 1 A 4 AÑOS', '4. DE 5 A 9 AÑOS', '5. DE 10 A 14 AÑOS', '6. DE 15 A 19 AÑOS', '7. DE 20 A 49 AÑOS', '8. DE 50 A 59 AÑOS', '9. MAYORES DE 60 AÑOS'];
const rango2Categorias = ['MENOR DE 1 MES', 'DE 1 A 2 MESES', 'DE 2 MES A 1 AÑO', 'DE 1 A 4 AÑOS', 'DE 5 A 9 AÑOS', 'DE 10 A 14 AÑOS', 'DE 15 A 19 AÑOS', 'DE 20 A 49 AÑOS', 'DE 50 A 59 AÑOS', 'MAYORES DE 60 AÑOS'];
const rango3Categorias = ['MENOR 1 AÑO', '1 - 4 AÑOS', '5 A 9 AÑOS', '10 A 14 AÑOS', '15 A 19 AÑOS', '20 A 24 AÑOS', '25 A 39 AÑOS', '40 A 59 AÑOS', '60 Y MAS'];
const rango4Categorias = ['MENOR 1 AÑO', '1 - 4 AÑOS', '5 A 9 AÑOS', '10 A 14 AÑOS', '15 A 19 AÑOS', '20 A 24 AÑOS', '25 A 29 AÑOS', '30 A 49 AÑOS', '50 Y +'];
const rango5Categorias = ['MENORES DE 5 AÑOS', 'DE 5 A 14 AÑOS', 'MAYORES DE 15 AÑOS'];

function getCategoriaRango1(e: number) { if (e < .08) return 0; if (e < 1) return 1; if (e < 5) return 2; if (e < 10) return 3; if (e < 15) return 4; if (e < 20) return 5; if (e < 50) return 6; if (e < 60) return 7; return 8; }
function getCategoriaRango2(e: number) { if (e < .08) return 0; if (e < .16) return 1; if (e < 1) return 2; if (e < 5) return 3; if (e < 10) return 4; if (e < 15) return 5; if (e < 20) return 6; if (e < 50) return 7; if (e < 60) return 8; return 9; }
function getCategoriaRango3(e: number) { if (e < 1) return 0; if (e < 5) return 1; if (e < 10) return 2; if (e < 15) return 3; if (e < 20) return 4; if (e < 25) return 5; if (e < 40) return 6; if (e < 60) return 7; return 8; }
function getCategoriaRango4(e: number) { if (e < 1) return 0; if (e < 5) return 1; if (e < 10) return 2; if (e < 15) return 3; if (e < 20) return 4; if (e < 25) return 5; if (e < 30) return 6; if (e < 50) return 7; return 8; }
function getCategoriaRango5(e: number) { if (e < 5) return 0; if (e < 15) return 1; return 2; }

/**
 * Máscara flexible de fecha en vivo:
 * - Acepta separadores '-' o '/' y permite 1 dígito en día o mes sin cero a la izquierda (ej. "5-" -> "05/", "05/3-" -> "05/03/").
 * - Acepta escritura continua de dígitos (ej. "050326" -> "05/03/26" o "05032026" -> "05/03/2026").
 * - Permite año de 2 o 4 dígitos (normalizado a 4 dígitos al salir del campo con finalizeDateMask).
 */
export function formatDateMaskLive(raw: string, prevValue = ''): string {
  const input = String(raw || '');
  if (!input.trim()) return '';
  const isDeleting = input.length < prevValue.length;

  // Si ya viene en formato ISO YYYY-MM-DD completo (ej. pegado o desde input date)
  const isoMatch = input.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }

  // Si el usuario está usando separadores '-' o '/'
  if (/[-/]/.test(input)) {
    const cleaned = input.replace(/-/g, '/').replace(/[^\d/]/g, '').replace(/\/{2,}/g, '/');
    const parts = cleaned.split('/');
    let day = (parts[0] || '').slice(0, 2);
    let month = (parts[1] || '').slice(0, 2);
    const year = (parts[2] || '').slice(0, 4);

    if (parts.length === 2) {
      // Ej: "5/" -> "05/" (cuando escribe separador después de 1 dígito)
      if (!isDeleting && day.length === 1 && month === '') {
        day = day.padStart(2, '0');
      }
      if (!isDeleting && month.length === 2) {
        return `${day}/${month}/`;
      }
      return `${day}/${month}`;
    }

    if (parts.length >= 3) {
      if (!isDeleting && day.length === 1) day = day.padStart(2, '0');
      if (!isDeleting && month.length === 1 && year === '') month = month.padStart(2, '0');
      else if (month.length === 1 && year.length > 0) month = month.padStart(2, '0');
      return `${day}/${month}/${year}`;
    }

    return day;
  }

  // Escritura continua solo dígitos
  const digits = input.replace(/\D/g, '').slice(0, 8);
  if (digits.length === 0) return '';
  if (digits.length < 2) return digits;
  if (digits.length === 2) return isDeleting ? digits : `${digits}/`;
  if (digits.length < 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  if (digits.length === 4) {
    return isDeleting
      ? `${digits.slice(0, 2)}/${digits.slice(2)}`
      : `${digits.slice(0, 2)}/${digits.slice(2, 4)}/`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

/**
 * Normaliza una fecha escrita manualmente al salir del campo (onBlur / Enter / guardar).
 * Soporta: "5-3-26", "5/3/2026", "050326", "05032026", "2026-03-05".
 * Convierte años de 2 dígitos a 4 dígitos (respetando siglo para fecha de nacimiento vs consulta).
 */
export function finalizeDateMask(raw: string, options?: { isBirthDate?: boolean }): string {
  const input = String(raw || '').trim();
  if (!input) return '';

  let d = 0;
  let m = 0;
  let y = 0;

  // ISO YYYY-MM-DD
  const iso = input.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    y = parseInt(iso[1], 10);
    m = parseInt(iso[2], 10);
    d = parseInt(iso[3], 10);
  } else if (/[-/]/.test(input)) {
    const parts = input.replace(/-/g, '/').split('/').map((p) => p.replace(/\D/g, ''));
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return input;
    d = parseInt(parts[0], 10);
    m = parseInt(parts[1], 10);
    const yStr = parts[2];
    if (yStr.length === 2) {
      const yy = parseInt(yStr, 10);
      const currentYear = new Date().getFullYear();
      if (options?.isBirthDate) {
        y = 2000 + yy <= currentYear ? 2000 + yy : 1900 + yy;
      } else {
        y = yy <= 50 ? 2000 + yy : 1900 + yy;
      }
    } else if (yStr.length === 4) {
      y = parseInt(yStr, 10);
    } else {
      return input;
    }
  } else {
    const digits = input.replace(/\D/g, '');
    if (digits.length === 6) {
      d = parseInt(digits.slice(0, 2), 10);
      m = parseInt(digits.slice(2, 4), 10);
      const yy = parseInt(digits.slice(4, 6), 10);
      const currentYear = new Date().getFullYear();
      if (options?.isBirthDate) {
        y = 2000 + yy <= currentYear ? 2000 + yy : 1900 + yy;
      } else {
        y = yy <= 50 ? 2000 + yy : 1900 + yy;
      }
    } else if (digits.length === 8) {
      d = parseInt(digits.slice(0, 2), 10);
      m = parseInt(digits.slice(2, 4), 10);
      y = parseInt(digits.slice(4, 8), 10);
    } else {
      return input;
    }
  }

  if (isNaN(d) || isNaN(m) || isNaN(y) || d < 1 || d > 31 || m < 1 || m > 12 || y < 1900 || y > 2100) {
    return input;
  }

  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${String(y).padStart(4, '0')}`;
}

export function calcularRangos(row: { edad: string | number; tipo: string; rango?: string; rango_2?: string; rango_3?: string; rango_4?: string; rango_5?: string }) {
  const edad = parseFloat(String(row.edad ?? ''));
  const tipo = (row.tipo || '').toUpperCase();
  if (!row.edad || !tipo || isNaN(edad) || edad <= 0) {
    row.rango = '';
    row.rango_2 = '';
    row.rango_3 = '';
    row.rango_4 = '';
    row.rango_5 = '';
    return;
  }

  let edadEnAnios = edad;
  if (tipo === 'M') edadEnAnios = edad / 12;
  else if (tipo === 'D') edadEnAnios = edad / 365;

  row.rango = rango1Categorias[getCategoriaRango1(edadEnAnios)];
  row.rango_2 = rango2Categorias[getCategoriaRango2(edadEnAnios)];
  row.rango_3 = rango3Categorias[getCategoriaRango3(edadEnAnios)];
  row.rango_4 = rango4Categorias[getCategoriaRango4(edadEnAnios)];
  row.rango_5 = rango5Categorias[getCategoriaRango5(edadEnAnios)];
}

// Catálogo / Reglas de Salud Mental (CIE-10 agrupado y códigos especiales)
export function resolverDiagnosticoSaludMental(codigoRaw: string): string | null {
  if (!codigoRaw) return null;
  const raw = codigoRaw.toString().trim().toUpperCase();
  if (!raw) return null;

  const code = raw.replace(/\s+/g, ' ');
  const codeNorm = code.replace(/FO/gi, 'F0').replace(/F0O/gi, 'F00').replace(/F09/gi, 'F09').replace(/FO9/gi, 'F09');

  const matchF = codeNorm.match(/^F(\d+)(\.(\d+))?/i);
  const numF = matchF ? parseInt(matchF[1], 10) : null;
  const rawNumStr = matchF ? matchF[1] : '';

  if (/^(F00-F09|FO0-FO9|FOO-FO9|F0-F9|FO-FO9|F0|FO)$/i.test(codeNorm) || (matchF && (rawNumStr.startsWith('0') || rawNumStr === '0') && numF !== null && numF >= 0 && numF <= 9)) {
    return 'TRAST. MENTALES ORGÁNICOS INCLUIDOS LOS TRASTORNOS SINTOMÁTICOS (DEMENCIAS)';
  }
  if (/^(F10-F19|F1-F9|F1)$/i.test(codeNorm) || (matchF && numF !== null && ((numF >= 10 && numF <= 19) || rawNumStr === '1'))) {
    return 'TRASTORNOS MENTALES Y DEL COMPORTAMIENTO DEBIDOS AL CONSUMO DE SUSTANCIAS PSICOTROPAS';
  }
  if (/^(F20-F29|F2-F9|F2)$/i.test(codeNorm) || (matchF && numF !== null && ((numF >= 20 && numF <= 29) || rawNumStr === '2'))) {
    return 'ESQUIZOFRENIA, TRASTORNO ESQUIZOTIPICO Y TRASTORNO DE IDEAS DELIRANTES';
  }
  if (/^(F30-F30\.9|F30)$/i.test(codeNorm) || (matchF && numF === 30)) {
    return 'TRANSTORNOS DEL HUMOR (EPISODIO MANIACO)';
  }
  if (/^(F31-F31\.9|F31)$/i.test(codeNorm) || (matchF && numF === 31)) {
    return 'TASTORNOS DEL HUMOR AFECTIVO (BIPOLAR)';
  }
  if (/^F32(\.[0-9]+)?$/i.test(codeNorm) || (matchF && numF === 32)) {
    return 'TRASTORNOS DEL HUMOR, EPISODIO DEPRESIVO';
  }
  if (/^(F33-F39|F3)$/i.test(codeNorm) || (matchF && numF !== null && ((numF >= 33 && numF <= 39) || rawNumStr === '3'))) {
    return 'TRASTORNO DEPRESIVO RECURRENTE, TRASTORNO SEL HUMOR (AFECTIVOS RECURREBTES),OTROS TRASTORNOS DE HUMOR AFECTIVOS O ESPECIFICADOS.';
  }
  if (/^(F40-F48|F4)$/i.test(codeNorm) || (matchF && numF !== null && ((numF >= 40 && numF <= 48) || rawNumStr === '4'))) {
    return 'TRASTORNOS NEURÓTICOS, TRASTORNOS RELACIONADOS CON EL ESTRÉS Y TRASTORNOS SOMATOMORFOS';
  }
  if (/^(F50-F59|F5)$/i.test(codeNorm) || (matchF && numF !== null && ((numF >= 50 && numF <= 59) || rawNumStr === '5'))) {
    return 'SINDROME DEL COMPORTAMIENTO ASOCIADOS CON ALTERACIONES FISIOLOGICAS Y FACTORES FISICOS';
  }
  if (/^(F60-F69|F6)$/i.test(codeNorm) || (matchF && numF !== null && ((numF >= 60 && numF <= 69) || rawNumStr === '6'))) {
    return 'TRASTORNOS DE LA PERSONALIDAD Y DEL COMPORTAMIENTO DEL ADULTO';
  }
  if (/^(F70-F79|F7)$/i.test(codeNorm) || (matchF && numF !== null && ((numF >= 70 && numF <= 79) || rawNumStr === '7'))) {
    return 'RETRASO MENTAL';
  }
  if (/^(F80-F89|F8)$/i.test(codeNorm) || (matchF && numF !== null && ((numF >= 80 && numF <= 89) || rawNumStr === '8'))) {
    return 'TRASTORNOS DEL DESARROLLO PSICOLÓGICO';
  }
  if (/^(F90-F98|F9)$/i.test(codeNorm) || (matchF && numF !== null && ((numF >= 90 && numF <= 98) || rawNumStr === '9'))) {
    return 'TRASTORNO EMOCIONALES Y DEL COMPORTAMIENTO QUE APARECEN HABITUALMENTE EN LA NIÑEZ Y LA ADOLESCENCIA.';
  }
  if (/^F99(\.[0-9]+)?$/i.test(codeNorm) || (matchF && numF === 99)) {
    return 'TRASTORNO MENTAL SIN ESPECIFICACIÓN';
  }
  if (/^(G40-G40\.9|G40)$/i.test(codeNorm) || /^G40(\.[0-9]+)?$/i.test(codeNorm)) {
    return 'EPILEPSIA';
  }
  if (/^(G41-G41\.9|G41|G4)$/i.test(codeNorm) || /^G41(\.[0-9]+)?$/i.test(codeNorm)) {
    return 'ESTADO DE MAL EPILÉPTICO (STATUS) GRAN MAL, Y PEQUEÑO MAL, PARCIAL, COMPLEJO, OTROS, DE TIPO NO ESPECIFICADO, Y SE AGREGA ENTRE PARENTESIS ESTATUS.';
  }
  if (/^(R45\.8|R458|R45)$/i.test(codeNorm) || /^R45(\.[0-9]+)?$/i.test(codeNorm)) {
    return 'OTROS SINTOMAS QUE INVOLUCRAN EL ESTADO EMOCIONAL IDEACION SUICIDA/TENDENCIA.ENVENENAMIENTO ACCIDENTAL POR, Y EXPOSICIÓN A SUSTANCIAS NOCIVAS (X40–X49)';
  }
  if (/^(X40-X49|X4)$/i.test(codeNorm) || /^X4[0-9](\.[0-9]+)?$/i.test(codeNorm)) {
    return 'ENVENENAMIENTO O LESIÓN INTENSIONAL-ENVENENAMIENTO ACCIDENTAL POR, Y EXPOSICIÓN A SUSTANCIAS NOCIVAS.';
  }
  if (/^(X70-X84|X7)$/i.test(codeNorm) || (/^X[78][0-9](\.[0-9]+)?$/i.test(codeNorm) && parseInt(codeNorm.replace(/\D/g, '').substring(0, 2), 10) <= 84)) {
    return 'INTENTO DE SUICIDIO Y SUICIDIO Y LESIÓN INTENCIONALMENTE AUTO INFRINGIDA POR DIFERENTES MEDIOS.';
  }
  if (/^(X60-X84|X60-X69|X6)$/i.test(codeNorm) || /^X6[0-9](\.[0-9]+)?$/i.test(codeNorm)) {
    return 'LESIONES AUTOINFLIGIDAS INTENCIONALMENTE';
  }
  if (/^(X85-Y09)$/i.test(codeNorm) || /^X(8[5-9]|9[0-9])(\.[0-9]+)?$/i.test(codeNorm) || (/^Y0[0-689](\.[0-9]+)?$/i.test(codeNorm)) || codeNorm === 'Y0') {
    return 'INCLUYE: HOMICIDIO LESIONES OCASIONADAS POR OTRA PERSONA CON INTENTO DE LESIONAR O MATAR, POR CUALQUIER MEDIO (AGRESION POR GOLPE, PUÑETAZO O MORDEDURA, AGRESIÓN POR EMPUJÓN DESDE UN LUGAR ELEVADO, AGRESIÓN POR EMPUJÓN O COLOCACIÓN DELANTE DE UN OBJETO EN MOVIMIENTO, AGRESIÓN POR COLISIÓN DE UN VEHÍCULO DE MOTOR)';
  }
  if (/^Y07(\.[0-9]+)?$/i.test(codeNorm) || codeNorm === 'Y070') {
    return 'SINDROME DE MALTRATO POR ESPOSO O PAREJA (QUIEN EJERCE ABUSO FISICO, SEXUAL, CRUELDAD MENTAL Y TORTURA)';
  }
  if (/^T74[\.\s]?0$/i.test(codeNorm)) return 'NEGLIGENCIA O ABANDONO (NIÑOS Y NIÑAS)';
  if (/^T74[\.\s]?1$/i.test(codeNorm)) return 'ABUSO FÍSICO';
  if (/^T74[\.\s]?2$/i.test(codeNorm)) return 'ABUSO SEXUAL';
  if (/^T74[\.\s]?3$/i.test(codeNorm) || /^T74$/i.test(codeNorm)) return 'ABUSO PSICOLÓGICO';
  if (/^(AA[\s\-\.]?207|207)$/i.test(codeNorm)) return 'VIOLENCIA FÍSICA';
  if (/^(AA[\s\-\.]?208|208)$/i.test(codeNorm)) return 'VIOLENCIA SEXUAL';
  if (/^(AA[\s\-\.]?175|175)$/i.test(codeNorm)) return 'VIOLENCIA PSICOLÓGICA';
  if (/^(AA[\s\-\.]?210|210)$/i.test(codeNorm)) return 'VIOLENCIA PATRIMONIAL / ECONOMICA.';
  if (/^(Z20|Z20-Z20\.9|Z2)$/i.test(codeNorm) || /^Z20(\.[0-9]+)?$/i.test(codeNorm)) {
    return 'CONTACTO CON Y EXPOSICION A ENFERMEDADES TRANSMISIBLES (RELACIONADO A VIH, TB Y OTRAS TRANSMISIBLES )';
  }
  if (/^(Z63|Z63-Z63\.9|Z63\.0-Z63\.9)$/i.test(codeNorm) || /^Z63(\.[0-9]+)?$/i.test(codeNorm)) {
    return 'OTROS PROBLEMAS RELACIONADOS CON EL GRUPO PRIMARIO DE APOYO (EXCLUYE PROBLEMAS RELACIONADO CON LA CRIANZA DEL NIÑO, HECHOS NEGATIVOS EN LA INFANCIA Y SINDROME DEL MALTRATO)';
  }
  if (/^(Z70|Z70-Z70\.9|Z70\.0-Z70\.9)$/i.test(codeNorm) || /^Z70(\.[0-9]+)?$/i.test(codeNorm)) {
    return 'CONSULTA RELACIONADA CON ACTITUD, CONDUCTA U ORIENTACION SEXUAL';
  }
  if (/^(Z55-Z65|Z5)$/i.test(codeNorm) || /^Z(5[5-9]|6[0-245])(\.[0-9]+)?$/i.test(codeNorm)) {
    return 'PERSONAS CON RIESGO POTENCIALES PARA SU SALUD RELACIONADO CON CIRCUNSTANCIAS SOCIOECONOMICAS Y PSICOSOCIALES';
  }

  return null;
}

export function resolverTextoDiagnostico(codigoRaw: string, diagnosticosList: DiagnosticoItem[]): string | null {
  if (!codigoRaw) return null;
  const codigo = codigoRaw.toString().trim();
  if (!codigo) return null;

  const diagSM = resolverDiagnosticoSaludMental(codigo);
  if (diagSM) return diagSM;

  const codeUpper = codigo.toUpperCase();
  const diagEncontrado = diagnosticosList.find(d => d.codigo && d.codigo.toString().trim().toUpperCase() === codeUpper);
  if (diagEncontrado && diagEncontrado.patologia) return diagEncontrado.patologia;

  return null;
}

export function calcularPgEmbYSm(row: any, diagnosticosList: DiagnosticoItem[]) {
  let tieneEmbarazo = false;
  let categoriaSM = '';
  const palabrasEmbarazo = ['PRENATAL', 'GESTACION', 'GESTACIONAL', 'EMBARAZO'];

  for (let i = 1; i <= 20; i++) {
    const codigo = row[`cod_${i}`];
    const textodiag = (row[`diagnostico_${i}`] || '').toUpperCase();

    if (codigo) {
      if (resolverDiagnosticoSaludMental(codigo)) {
        categoriaSM = 'SM1';
      }

      const diag = diagnosticosList.find(d => d.codigo == codigo);
      if (diag) {
        if (diag.requiere_embarazo) tieneEmbarazo = true;
        const categoria = (diag.categoria || '').toString().trim().toUpperCase();
        if (categoria.includes('SM')) categoriaSM = 'SM1';

        const patologia = (diag.patologia || '').toUpperCase();
        for (const pe of palabrasEmbarazo) {
          if (patologia.includes(pe)) {
            tieneEmbarazo = true;
            break;
          }
        }
      }
    }

    if (textodiag) {
      for (const pe of palabrasEmbarazo) {
        if (textodiag.includes(pe)) {
          tieneEmbarazo = true;
          break;
        }
      }
    }
  }

  row.pg_emb = tieneEmbarazo ? 'EMBARAZADA' : 'POBLACIONGENERAL';
  row.sm = categoriaSM;
}

export function normalizarClaveMedico(texto: string): string {
  if (!texto) return '';
  return texto.toString().toUpperCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/^(DR\.|DRA\.|MSS\.|G\.O\.\s*DRA\.|LIC\.|LICDA\.)\s*/i, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const aliasMedicosMap: Record<string, string> = {
  'ANDREA MEJIA': 'MSS. ANDREA MICHELLE MEJIA MORAZAN',
  'DRA. MAGALY COELLO': 'DRA. MAGALY ROCIO COELLO GARCIA',
  'MAGALY COELLO': 'DRA. MAGALY ROCIO COELLO GARCIA',
  'ISSIS NOHEMY RIVAS ARTILES': 'DRA. ISSIS NOHEMY RIVAS ARTILES',
  'DRA. ISSIS RIVAS': 'DRA. ISSIS NOHEMY RIVAS ARTILES',
  'DRA.ISSIS RIVAS': 'DRA. ISSIS NOHEMY RIVAS ARTILES',
  'KATHERINE ATENA FERNANDEZ PEREZ': 'MSS.KATHERINE ATENA FERNANDEZ PEREZ',
  'MARCELA DE JESÚS CRUZ COLINDRES': 'MSS. MARCELA DE JESUS CRUZ COLINDRES',
  'MARCELA DE JESUS CRUZ COLINDRES': 'MSS. MARCELA DE JESUS CRUZ COLINDRES',
  'DRA. YUSEN NUÑEZ': 'DRA. YUSEN NIESVANOVA NUÑEZ',
  'DR. EDWIN JOSUE ESPINAL MARTINEZ': 'DR. EDWIN JOSE ESPINAL MARTINEZ'
};

export function buscarMedicoPorTexto(input: string, list: MedicoItem[]): MedicoItem | null {
  if (!input) return null;
  const raw = input.toString().trim().toUpperCase();
  if (!raw) return null;

  // 1. Por COD_MED
  const porCodigo = list.find(m => m.COD_MED && m.COD_MED.toString().trim() === raw);
  if (porCodigo) return porCodigo;

  // 2. Exacto
  const porNombreExacto = list.find(m => m.NOM_MED && m.NOM_MED.trim().toUpperCase() === raw);
  if (porNombreExacto) return porNombreExacto;

  // 3. Alias
  if (aliasMedicosMap[raw]) {
    const target = aliasMedicosMap[raw];
    const porAlias = list.find(m => m.NOM_MED && m.NOM_MED.trim().toUpperCase() === target);
    if (porAlias) return porAlias;
  }

  // 4. Limpio normalizado
  const clean = normalizarClaveMedico(raw);
  if (!clean) return null;
  const porLimpio = list.find(m => normalizarClaveMedico(m.NOM_MED) === clean);
  if (porLimpio) return porLimpio;

  // 5. Palabras
  const palabras = clean.split(' ').filter(p => p.length > 2);
  if (palabras.length > 0) {
    const candidatos = list.filter(m => {
      const cleanM = normalizarClaveMedico(m.NOM_MED);
      return palabras.every(p => cleanM.includes(p));
    });
    if (candidatos.length === 1) return candidatos[0];
  }

  // 6. Substring
  const porSubstring = list.find(m => {
    const cleanM = normalizarClaveMedico(m.NOM_MED);
    return cleanM.includes(clean) || clean.includes(cleanM);
  });
  if (porSubstring) return porSubstring;

  return null;
}

export function isRowNotEmpty(row: any): boolean {
  if (!row) return false;
  for (const col of COLUMNS) {
    const val = row[col];
    if (val !== undefined && val !== null && val.toString().trim() !== '') return true;
  }
  return false;
}

export function createEmptyRow(numero: number = 1): RowData {
  const row: any = {};
  for (const col of COLUMNS) {
    row[col] = '';
  }
  row.numero = numero;
  row.etnia = 'MESTIZO';
  row.pg_emb = 'POBLACION GENERAL';
  return row as RowData;
}

export function detectarEmbarazo(row: any, diagnosticosList: DiagnosticoItem[] = []): string {
  const palabrasEmbarazo = ['PRENATAL', 'GESTACION', 'GESTACIONAL', 'EMBARAZO', 'PUERPERIO'];
  for (let i = 1; i <= 7; i++) {
    const cod = row[`cod_${i}`];
    const diag = (row[`diagnostico_${i}`] || '').toUpperCase();
    if (cod) {
      const found = diagnosticosList.find(d => d.codigo.toUpperCase() === String(cod).trim().toUpperCase());
      if (found && (found.requiere_embarazo || palabrasEmbarazo.some(p => found.patologia.toUpperCase().includes(p)))) {
        return 'EMBARAZADA';
      }
    }
    if (diag && palabrasEmbarazo.some(p => diag.includes(p))) {
      return 'EMBARAZADA';
    }
  }
  return 'POBLACION GENERAL';
}

/**
 * Calcula edad (A/M/D) y rangos AT-1 a partir de fecha_nacimiento (dd/mm/aaaa o ddmmaaaa).
 */
export function applyFechaNacimientoToRow(row: any, rawFechaNac: string) {
  if (!rawFechaNac) return;
  const normalized = finalizeDateMask(rawFechaNac, { isBirthDate: true });
  const clean = normalized.replace(/\D/g, '');
  if (clean.length !== 8) return;

  const d = parseInt(clean.substring(0, 2), 10);
  const m = parseInt(clean.substring(2, 4), 10) - 1;
  const y = parseInt(clean.substring(4, 8), 10);
  if (y <= 1900 || m < 0 || m > 11 || d < 1 || d > 31) return;

  row.fecha_nacimiento = `${String(d).padStart(2, '0')}/${String(m + 1).padStart(2, '0')}/${y}`;

  const birthDate = new Date(y, m, d, 12, 0, 0);
  // Usar fecha de consulta si existe, de lo contrario hoy
  let refDate = new Date();
  if (row.fecha) {
    const str = String(row.fecha).trim();
    if (str.includes('/')) {
      const p = str.split('/');
      if (p.length === 3) {
        const rd = new Date(parseInt(p[2], 10), parseInt(p[1], 10) - 1, parseInt(p[0], 10), 12, 0, 0);
        if (!isNaN(rd.getTime())) refDate = rd;
      }
    } else if (str.includes('-')) {
      const p = str.split('-');
      if (p.length === 3) {
        const rd = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10), 12, 0, 0);
        if (!isNaN(rd.getTime())) refDate = rd;
      }
    }
  }

  let years = refDate.getFullYear() - birthDate.getFullYear();
  const mDiff = refDate.getMonth() - birthDate.getMonth();
  if (mDiff < 0 || (mDiff === 0 && refDate.getDate() < birthDate.getDate())) {
    years--;
  }

  if (years >= 1 && years <= 120) {
    row.edad = String(years);
    row.tipo = 'A';
  } else if (years === 0) {
    let months =
      (refDate.getFullYear() - birthDate.getFullYear()) * 12 +
      (refDate.getMonth() - birthDate.getMonth());
    if (refDate.getDate() < birthDate.getDate()) months--;
    if (months >= 1) {
      row.edad = String(months);
      row.tipo = 'M';
    } else {
      const diffDays = Math.max(0, Math.floor((refDate.getTime() - birthDate.getTime()) / 86400000));
      row.edad = String(diffDays);
      row.tipo = 'D';
    }
  } else {
    return;
  }

  calcularConversionEdad(row);
  calcularRangos(row);
}

/**
 * Motor unificado de mutación de celdas idéntico a Ingresos Create.
 */
export function applyIngresoCellMutation(
  prevRow: any,
  field: string,
  value: string,
  deps: {
    medicosList: MedicoItem[];
    coloniasList: ColoniaItem[];
    diagnosticosList: DiagnosticoItem[];
    validacionesList?: ValidacionDiagnostico[];
  }
): {
  row: any;
  reject?: boolean;
  lookupDni?: string;
  clearPatient?: boolean;
  warning?: string;
} {
  const prevVal = String((prevRow as any)?.[field] ?? '');
  const effectiveValue =
    field === 'fecha' || field === 'fecha_nacimiento'
      ? formatDateMaskLive(value, prevVal)
      : value;
  const row = { ...prevRow, [field]: effectiveValue };
  let lookupDni: string | undefined;
  let clearPatient = false;
  let warning: string | undefined;

  if (field === 'fecha') {
    const digits = effectiveValue.replace(/\D/g, '');
    if (digits.length === 8) {
      const parsed = parseDateString(effectiveValue);
      if (parsed) {
        row.fecha = parsed.formatted;
        row.ano = parsed.ano;
        row.mes = parsed.mes;
        row.se = parsed.se;
      }
      if (row.fecha_nacimiento) {
        applyFechaNacimientoToRow(row, String(row.fecha_nacimiento));
      }
    } else if (digits.length === 0) {
      row.ano = '';
      row.mes = '';
      row.se = '';
    }
  }

  if (field === 'fecha_nacimiento' && effectiveValue) {
    if (effectiveValue.replace(/\D/g, '').length === 8) {
      applyFechaNacimientoToRow(row, effectiveValue);
    }
  }

  if (field === 'cm' && value) {
    const found = buscarMedicoPorTexto(value, deps.medicosList);
    if (found) {
      row.cm = found.COD_MED;
      row.medico = found.NOM_MED;
      row.prof = found.ESPECIALIDAD;
      row.jornada = found.JORNADA || row.jornada;
    }
  }

  if (field === 'medico' && value) {
    const found = buscarMedicoPorTexto(value, deps.medicosList);
    if (found) {
      row.cm = found.COD_MED;
      row.medico = found.NOM_MED;
      row.prof = found.ESPECIALIDAD;
      row.jornada = found.JORNADA || row.jornada;
    }
  }

  if (field === 'identidad') {
    const clean = value.replace(/\D/g, '');
    if (!value.trim()) {
      clearPatient = true;
      row.identidad = '';
      row.nombre_paciente = '';
      row.fecha_nacimiento = '';
      row.telefono = '';
      row.etnia = 'MESTIZO';
      row.sexo = '';
      row.edad = '';
      row.tipo = '';
      row.rango = '';
      row.rango_2 = '';
      row.rango_3 = '';
      row.rango_4 = '';
      row.rango_5 = '';
      row.colonia = '';
      row.cod_col = '';
    } else if (clean.length === 13) {
      const formatted = `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 13)}`;
      row.identidad = formatted;
      lookupDni = formatted;
    } else {
      row.identidad = value;
    }
  }

  if (field === 'sexo') {
    const s = value.toUpperCase();
    if (s === 'H' || s === 'M' || s === '') {
      row.sexo = s;
      if (s && deps.validacionesList && deps.validacionesList.length > 0) {
        for (let k = 1; k <= 7; k++) {
          const c = row[`cod_${k}`];
          if (c) {
            const regla = deps.validacionesList.find((v) => v.codigo === c);
            if (regla && regla.sexo_permitido && regla.sexo_permitido !== 'ambos') {
              if (regla.sexo_permitido === 'M' && s === 'H') {
                warning = `Conflicto: Dx ${c} (${regla.patologia || ''}) es exclusivo para MUJERES`;
                break;
              } else if (regla.sexo_permitido === 'H' && s === 'M') {
                warning = `Conflicto: Dx ${c} (${regla.patologia || ''}) es exclusivo para HOMBRES`;
                break;
              }
            }
          }
        }
      }
    } else {
      return { row: prevRow, reject: true };
    }
  }

  if (field === 'tipo') {
    const t = value.toUpperCase();
    if (t === 'A' || t === 'M' || t === 'D' || t === '') {
      row.tipo = t;
    } else {
      return { row: prevRow, reject: true };
    }
  }

  if (field === 'cond' || field.startsWith('cond_')) {
    const c = value.toUpperCase();
    if (c === 'N' || c === 'S' || c === '') {
      row[field] = c;
    } else {
      return { row: prevRow, reject: true };
    }
  }

  if (field === 'se') {
    row.se = value.replace(/\D/g, '');
  }
  if (field === 'edad') {
    row.edad = value.replace(/\D/g, '');
  }

  if (field === 'cod_col' && value) {
    const found = deps.coloniasList.find((c) => c.COD_COL.toString().trim() === value.toString().trim());
    if (found) row.colonia = found.COLONIA;
  }

  if (field === 'colonia' && value) {
    const found = deps.coloniasList.find((c) => c.COLONIA.toUpperCase() === value.toString().trim().toUpperCase());
    if (found) row.cod_col = found.COD_COL;
  }

  if (field.startsWith('cod_') && !field.includes('cod_col')) {
    const num = field.replace('cod_', '');
    const diagKey = `diagnostico_${num}`;
    const condKey = `cond_${num}`;
    if (value) {
      const upper = value.toUpperCase();
      row[field] = upper;
      const pat = resolverTextoDiagnostico(upper, deps.diagnosticosList);
      row[diagKey] = pat || 'DIAGNOSTICO NO EXISTE';

      // Asignar cond_k SOLO si la tabla de condicionamientos define condicion_defecto ('N' o 'S')
      const regla = deps.validacionesList?.find((v) => v.codigo.toUpperCase() === upper);
      const dxItem = deps.diagnosticosList.find((d) => d.codigo.toUpperCase() === upper);
      const condDef = String(regla?.condicion_defecto || dxItem?.condicion_defecto || '').trim().toUpperCase();
      if ((condDef === 'N' || condDef === 'S') && !row[condKey]) {
        row[condKey] = condDef;
      }

      if (regla) {
        const nomDx = regla.patologia || pat || `Dx ${upper}`;
        if (row.sexo && regla.sexo_permitido && regla.sexo_permitido !== 'ambos') {
          if (regla.sexo_permitido === 'M' && row.sexo === 'H') {
            warning = `Inconsistencia: ${nomDx} es exclusivo para PACIENTES MUJERES`;
          } else if (regla.sexo_permitido === 'H' && row.sexo === 'M') {
            warning = `Inconsistencia: ${nomDx} es exclusivo para PACIENTES HOMBRES`;
          }
        }
        if (!warning && regla.requiere_embarazo && row.pg_emb !== 'EMBARAZADA') {
          warning = `${nomDx} requiere condición de EMBARAZADA`;
        }
      }
    } else {
      row[diagKey] = '';
      row[condKey] = '';
    }
  }

  if (field === 'edad' || field === 'tipo') {
    calcularConversionEdad(row);
    calcularRangos(row);
  }

  calcularPgEmbYSm(row, deps.diagnosticosList);

  return { row, lookupDni, clearPatient, warning };
}

export function applyDateBlurToRow(prevRow: any, field: 'fecha' | 'fecha_nacimiento'): any {
  const rawVal = String(prevRow?.[field] || '').trim();
  if (!rawVal) return prevRow;
  const normalized = finalizeDateMask(rawVal, { isBirthDate: field === 'fecha_nacimiento' });
  const row = { ...prevRow, [field]: normalized };
  if (field === 'fecha') {
    const parsed = parseDateString(normalized);
    if (parsed) {
      row.fecha = parsed.formatted;
      row.ano = parsed.ano;
      row.mes = parsed.mes;
      row.se = parsed.se;
    }
    if (row.fecha_nacimiento) {
      applyFechaNacimientoToRow(row, String(row.fecha_nacimiento));
    }
  } else if (field === 'fecha_nacimiento') {
    applyFechaNacimientoToRow(row, normalized);
  }
  return row;
}

export function validateIngresoRows(
  rows: any[],
  validacionesList: ValidacionDiagnostico[]
): Array<{ fila: number; index: number; errores: { msg: string; field: string }[] }> {
  const observaciones: Array<{ fila: number; index: number; errores: { msg: string; field: string }[] }> = [];

  rows.forEach((fila, index) => {
    if (!isRowNotEmpty(fila)) return;
    const errores: { msg: string; field: string }[] = [];

    if (!fila.fecha) errores.push({ msg: 'Falta la <b>FECHA</b> en esta atención', field: 'fecha' });
    if (!fila.medico && !fila.cm) errores.push({ msg: 'Falta asignar el <b>MÉDICO</b> responsable', field: 'medico' });

    const tieneEdad = fila.edad !== undefined && fila.edad !== null && String(fila.edad).trim() !== '';
    const tieneAlgunDiag = Array.from({ length: 20 }, (_, i) => i + 1).some(
      (k) => String(fila[`cod_${k}`] || '').trim() !== '' || String(fila[`diagnostico_${k}`] || '').trim() !== ''
    );

    if (tieneEdad) {
      if (!fila.tipo || !['A', 'M', 'D'].includes(String(fila.tipo).trim().toUpperCase())) {
        errores.push({ msg: 'Si hay <b>EDAD</b>, el campo <b>TIPO</b> (A, M o D) es obligatorio', field: 'tipo' });
      }
      if (!fila.cond || !['N', 'S'].includes(String(fila.cond).trim().toUpperCase())) {
        errores.push({ msg: 'Si hay <b>EDAD</b>, el campo <b>COND</b> (N o S) es obligatorio', field: 'cond' });
      }
      if (!tieneAlgunDiag) {
        errores.push({ msg: 'Si hay <b>EDAD</b>, debe ingresar obligatoriamente al menos un <b>DIAGNÓSTICO (COD_1)</b>', field: 'cod_1' });
      }
    } else if (!fila.cond) {
      errores.push({ msg: 'El campo <b>COND</b> es obligatorio (N o S)', field: 'cond' });
    }

    for (let k = 1; k <= 20; k++) {
      const cod = fila[`cod_${k}`];
      const cond = fila[`cond_${k}`];

      if (cod && !cond) {
        errores.push({ msg: `El Dx <b>${cod}</b> no tiene Condición (COND_${k}) asignada (N o S)`, field: `cond_${k}` });
      }

      if (cod && validacionesList.length > 0) {
        const regla = validacionesList.find((v) => v.codigo.toUpperCase() === String(cod).toUpperCase());
        if (regla) {
          const nomDx = regla.patologia || `Dx ${cod}`;

          if (fila.sexo && regla.sexo_permitido && regla.sexo_permitido !== 'ambos') {
            const reglaSoloHombres = regla.sexo_permitido === 'H';
            const reglaSoloMujeres = regla.sexo_permitido === 'M' || regla.sexo_permitido === 'F';
            if (reglaSoloHombres && fila.sexo !== 'H') {
              errores.push({ msg: `<b>${nomDx}</b> es exclusivo para PACIENTES HOMBRES`, field: `cod_${k}` });
            }
            if (reglaSoloMujeres && fila.sexo !== 'M') {
              errores.push({ msg: `<b>${nomDx}</b> es exclusivo para PACIENTES MUJERES`, field: `cod_${k}` });
            }
          }

          if (regla.requiere_embarazo && fila.pg_emb !== 'EMBARAZADA') {
            errores.push({ msg: `<b>${nomDx}</b> requiere la condición de EMBARAZADA (PG_EMB)`, field: `cod_${k}` });
          }

          if (tieneEdad) {
            const edadNum = parseFloat(String(fila.edad || '0'));
            const tipoEdad = (fila.tipo || 'A').toUpperCase();
            const edadAnios = tipoEdad === 'A' ? edadNum : (tipoEdad === 'M' ? edadNum / 12 : edadNum / 365);

            const reglaTipo = (regla.tipo_edad || 'A').toUpperCase();
            const toYears = (val: number) => (reglaTipo === 'M' ? val / 12 : reglaTipo === 'D' ? val / 365 : val);
            const unidadLabel = reglaTipo === 'M' ? 'meses' : reglaTipo === 'D' ? 'días' : 'años';

            if (regla.es_pediatrico && edadAnios >= 15) {
              errores.push({ msg: `<b>${nomDx}</b> es exclusivo para PEDIÁTRICOS (menores de 15 años). Paciente tiene ${fila.edad} ${tipoEdad}`, field: `cod_${k}` });
            }
            if (regla.es_adulto && edadAnios < 15) {
              errores.push({ msg: `<b>${nomDx}</b> es exclusivo para ADULTOS (15 años o más). Paciente tiene ${fila.edad} ${tipoEdad}`, field: `cod_${k}` });
            }
            if (regla.edad_minima && regla.edad_minima > 0 && edadAnios < toYears(regla.edad_minima)) {
              errores.push({ msg: `<b>${nomDx}</b> requiere edad mínima de ${regla.edad_minima} ${unidadLabel}`, field: `cod_${k}` });
            }
            if (regla.edad_maxima && regla.edad_maxima < 150 && edadAnios > toYears(regla.edad_maxima)) {
              errores.push({ msg: `<b>${nomDx}</b> excede la edad máxima de ${regla.edad_maxima} ${unidadLabel}`, field: `cod_${k}` });
            }
          }
        }
      }
    }

    if (errores.length > 0) {
      observaciones.push({ fila: fila.numero || index + 1, index, errores });
    }
  });

  return observaciones;
}

export function handleSpreadsheetCellFocus(e: { target: EventTarget | null }) {
  const target = e.target as HTMLElement | null;
  if (!target) return;
  if (target instanceof HTMLInputElement && !target.readOnly && !target.disabled) {
    target.dataset.justSelected = 'true';
    try {
      target.select();
    } catch {}
    requestAnimationFrame(() => {
      if (document.activeElement === target) {
        try {
          target.select();
        } catch {}
      }
    });
  }
}

function findEditableControl(cell: Element | null): HTMLInputElement | HTMLSelectElement | null {
  if (!cell) return null;
  return cell.querySelector<HTMLInputElement | HTMLSelectElement>(
    'input:not([disabled]):not([readonly]), select:not([disabled])'
  );
}

function focusAndSelectControl(ctrl: HTMLInputElement | HTMLSelectElement) {
  ctrl.focus();
  ctrl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (ctrl instanceof HTMLInputElement) {
    ctrl.dataset.justSelected = 'true';
    try {
      ctrl.select();
      ctrl.setSelectionRange(0, ctrl.value.length);
    } catch {}
    requestAnimationFrame(() => {
      if (document.activeElement === ctrl) {
        try {
          ctrl.select();
          ctrl.setSelectionRange(0, ctrl.value.length);
        } catch {}
      }
    });
  }
}

export function handleSpreadsheetGridKeyDown(
  e: {
    target: EventTarget | null;
    key: string;
    ctrlKey: boolean;
    metaKey: boolean;
    altKey: boolean;
    preventDefault: () => void;
  },
  onRowFocus?: (rowIndex: number) => void
) {
  const target = e.target as HTMLElement | null;
  if (!target) return;
  const isInput = target instanceof HTMLInputElement;
  const isSelect = target instanceof HTMLSelectElement;
  if (!isInput && !isSelect) return;

  const key = e.key;
  const td = target.closest('td');
  const tr = target.closest('tr');
  const tbody = target.closest('tbody');
  if (!td || !tr || !tbody) return;

  const allRows = Array.from(tbody.querySelectorAll('tr'));
  const rowIndex = allRows.indexOf(tr);
  const cellIndex = td.cellIndex;

  if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'Enter') {
    e.preventDefault();
    if (isInput) target.dataset.justSelected = '';
    const nextRowIdx = key === 'ArrowUp' ? rowIndex - 1 : rowIndex + 1;
    if (nextRowIdx >= 0 && nextRowIdx < allRows.length) {
      const targetRow = allRows[nextRowIdx];
      const targetCell = targetRow.cells[cellIndex] || null;
      const ctrl = findEditableControl(targetCell);
      if (ctrl) {
        focusAndSelectControl(ctrl);
        onRowFocus?.(nextRowIdx);
      }
    }
    return;
  }

  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    let shouldMove = isSelect || e.ctrlKey;
    if (isInput) {
      const valLen = target.value.length;
      const isJustSelected = target.dataset.justSelected === 'true';
      const isAllSelected = target.selectionStart === 0 && target.selectionEnd === valLen;
      const isAtStart = target.selectionStart === 0 && target.selectionEnd === 0;
      const isAtEnd = target.selectionStart === valLen && target.selectionEnd === valLen;
      if (
        isJustSelected ||
        isAllSelected ||
        valLen === 0 ||
        (key === 'ArrowLeft' && isAtStart) ||
        (key === 'ArrowRight' && isAtEnd)
      ) {
        shouldMove = true;
      }
    }

    if (!shouldMove) return;

    e.preventDefault();
    if (isInput) target.dataset.justSelected = '';
    const dir = key === 'ArrowRight' ? 1 : -1;

    let rIdx = rowIndex;
    let cIdx = cellIndex + dir;
    while (rIdx >= 0 && rIdx < allRows.length) {
      const cells = allRows[rIdx].cells;
      while (cIdx >= 0 && cIdx < cells.length) {
        const ctrl = findEditableControl(cells[cIdx]);
        if (ctrl) {
          focusAndSelectControl(ctrl);
          onRowFocus?.(rIdx);
          return;
        }
        cIdx += dir;
      }
      rIdx += dir;
      if (rIdx >= 0 && rIdx < allRows.length) {
        cIdx = dir > 0 ? 0 : allRows[rIdx].cells.length - 1;
      }
    }
    return;
  }

  if (isInput && key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    target.dataset.justSelected = '';
  }
}
