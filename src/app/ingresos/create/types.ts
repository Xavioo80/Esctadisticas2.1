export interface RowData {
  id?: number;
  ano: number | string;
  mes: string;
  numero: number;
  cm: string;
  medico: string;
  prof: string;
  fecha: string;
  se: number | string;
  exp: string;
  identidad: string;
  nombre_paciente: string;
  telefono: string;
  fecha_nacimiento: string;
  etnia: string;
  sexo: string;
  edad: string | number;
  tipo: string;
  rango: string;
  rango_2?: string;
  rango_3?: string;
  rango_4?: string;
  rango_5?: string;
  cond: string;
  cod_col: string;
  colonia: string;
  cod_1: string;
  diagnostico_1: string;
  cond_1: string;
  sg: string;
  sg2?: string;
  cod_2: string;
  diagnostico_2: string;
  cond_2: string;
  cod_3: string;
  diagnostico_3: string;
  cond_3: string;
  cod_4: string;
  diagnostico_4: string;
  cond_4: string;
  cod_5: string;
  diagnostico_5: string;
  cond_5: string;
  cod_6: string;
  diagnostico_6: string;
  cond_6: string;
  cod_7: string;
  diagnostico_7: string;
  cond_7: string;
  // Slots 8 a 20 para diagnósticos extras
  [key: string]: any;
  referido_a: string;
  referido_de: string;
  pg_emb: string;
  jornada: string;
  sm: string;
}

export interface MedicoItem {
  COD_MED: string;
  NOM_MED: string;
  ESPECIALIDAD: string;
  JORNADA: string;
}

export interface ColoniaItem {
  COD_COL: string;
  COLONIA: string;
}

export interface DiagnosticoItem {
  codigo: string;
  auxiliar: string | null;
  patologia: string;
  categoria: string | null;
  requiere_embarazo: number | boolean | null;
  condicion_defecto?: string | null;
}

export interface ValidacionDiagnostico {
  codigo: string;
  patologia: string;
  edad_minima: number | null;
  edad_maxima: number | null;
  tipo_edad: string | null;
  sexo_permitido: string | null;
  requiere_embarazo: number | boolean | null;
  es_pediatrico: number | boolean | null;
  es_adulto: number | boolean | null;
  condicion_defecto?: string | null;
  notas_validacion: string | null;
}

export interface ModalIngresoState {
  cantidad: number;
  fecha: string;
  cm: string;
  medico: string;
  prof: string;
  identidad: string;
  nombre_paciente: string;
  fecha_nacimiento: string;
  telefono: string;
  etnia: string;
  sexo: string;
  edad: string;
  tipo: string;
  cond: string;
  cod_col: string;
  colonia: string;
  referido_a: string;
  referido_de: string;
  pg_emb: string;
  jornada: string;
  cod_1: string;
  diagnostico_1: string;
  cond_1: string;
  cod_2: string;
  diagnostico_2: string;
  cond_2: string;
  cod_3: string;
  diagnostico_3: string;
  cond_3: string;
  cod_4: string;
  diagnostico_4: string;
  cond_4: string;
  cod_5: string;
  diagnostico_5: string;
  cond_5: string;
  cod_6: string;
  diagnostico_6: string;
  cond_6: string;
  cod_7: string;
  diagnostico_7: string;
  cond_7: string;
}

export interface ExtraSlot {
  num: number;
  cod: string;
  diagnostico: string;
  cond: string;
  visible: boolean;
}
