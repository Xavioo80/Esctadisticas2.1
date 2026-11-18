/**
 * Modelos e Interfaces Tipadas del Sistema
 * Extraídos directamente de los modelos Eloquent de Laravel (app/Models)
 */

export interface User {
  id: number;
  name: string;
  email: string;
  password?: string;
  password_plain?: string | null;
  must_change_password?: number | boolean;
  mustChangePassword?: boolean;
  role: 'administrador' | 'analista' | 'medico' | 'estadistico' | 'usuario' | string;
  entorno?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Paciente {
  id: number;
  nombre_completo: string;
  dni: string;
  dni_limpio: string;
  expediente: string;
  fecha_nacimiento: string;
  colonia: string;
  telefono: string;
  edad: number;
  sexo: 'M' | 'F';
  departamento?: string;
  municipio?: string;
  cod_municipio?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Medico {
  id: number;
  COD_MED: string;
  NOM_MED: string;
  JORNADA: 'MATUTINA' | 'VESPERTINA' | 'FIN DE SEMANA';
  NOMINA?: string;
  ESPECIALIDAD?: string;
  MODALIDAD?: string;
  FECHA_INGRESO?: string;
  CORREO?: string;
  TELEFONO?: string;
  HORAS_CONTRATADAS?: number;
  CONSULTAS?: number;
  consultas_por_hora?: number;
  consultas_dia?: number;
  estado: 'activo' | 'inactivo';
  observaciones?: string;
  es_ong?: boolean;
  es_director?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Diagnostico {
  id: number;
  codigo: string;
  patologia: string;
  auxiliar?: string;
  secundario?: string;
  categoria?: string;
  edad_minima?: number;
  edad_maxima?: number;
  tipo_edad?: 'anios' | 'meses' | 'dias';
  sexo_permitido?: 'M' | 'F' | 'AMBOS';
  requiere_embarazo?: boolean;
  es_pediatrico?: boolean;
  es_adulto?: boolean;
  notas_validacion?: string;
  validaciones_actualizadas_en?: string;
  validaciones_actualizadas_por?: number;
}

export interface CondicionamientoDiagnostico {
  id: number;
  codigo_diagnostico: string;
  nombre_diagnostico: string;
  embarazo: boolean;
  pediatrico: boolean;
  adulto: boolean;
  edad_min?: number;
  edad_max?: number;
  sg_min?: number;
  sg_max?: number;
  notas_validacion?: string;
}

export interface RegistroGlobal {
  id: number;
  ano: number;
  mes: string;
  numero?: number;
  cm?: string;
  medico?: string;
  user_id?: number;
  prof?: string;
  fecha: string;
  se: number;
  exp?: string;
  identidad?: string;
  nombre_paciente: string;
  telefono?: string;
  fecha_nacimiento?: string;
  etnia?: string;
  sexo: 'M' | 'F';
  edad: number;
  tipo: 'Primera Vez' | 'Subsecuente';
  rango?: string;
  rango_2?: string;
  rango_3?: string;
  rango_4?: string;
  rango_5?: string;
  cond?: string;
  cod_col?: string;
  colonia?: string;
  cod_1: string;
  diagnostico_1: string;
  cond_1?: string;
  sg?: number;
  cod_2?: string;
  diagnostico_2?: string;
  cond_2?: string;
  cod_3?: string;
  diagnostico_3?: string;
  cond_3?: string;
  referido_a?: string;
  referido_de?: string;
  pg_emb?: string;
  jornada?: string;
  sm?: string;
  sg2?: string;
}

export interface Colonia {
  id: number;
  codigo: string;
  nombre: string;
  sector?: string;
}

export interface Referencia {
  id: number;
  codigo: string;
  institucion: string;
  nivel: string;
}

export interface Adolescente {
  id: number;
  no_expediente: string;
  identidad: string;
  nombre_completo: string;
  fecha_nacimiento: string;
  edad: number;
  sexo: 'M' | 'F';
  colonia?: string;
  anios_cursados?: number;
  medico_id?: number;
  created_at?: string;
  updated_at?: string;
}

export interface DatoAdultoMayor {
  id: number;
  expediente: string;
  identidad: string;
  nombre_completo: string;
  edad: number;
  sexo: 'M' | 'F';
  colonia?: string;
  autovalente?: boolean;
  fragil?: boolean;
  dependiente?: boolean;
  comorbilidades?: string;
}

export interface Nota {
  id: number;
  user_id: number;
  titulo: string;
  contenido: string;
  color?: string;
  es_checklist?: boolean;
  items_json?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Tarea {
  id: number;
  user_id: number;
  descripcion: string;
  completada: boolean;
  fecha_limite?: string;
  prioridad?: 'baja' | 'media' | 'alta';
}
