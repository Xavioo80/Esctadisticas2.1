<?php

namespace App\Services\AiV2\Memory;

/**
 * DICCIONARIO DE DATOS Y ESQUEMA CLÍNICO — ESTADÍSTICAS CIS SAN MIGUEL
 *
 * Mapeo semántico exhaustivo de la tabla registros_globales y tablas satélites.
 * Transforma el lenguaje natural del usuario en campos, valores y reglas exactas
 * de base de datos para los modelos de Inteligencia Artificial.
 */
class DataDictionary
{
    /**
     * Devuelve el bloque de texto del Diccionario de Datos
     * inyectado en el System Prompt de los agentes.
     */
    public function getDictionaryPrompt(): string
    {
        return <<<DICT

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📚 DICCIONARIO DE DATOS Y ESTRUCTURA DE TABLAS (CIS SAN MIGUEL)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

TABLA PRINCIPAL: `registros_globales` (Historial de atenciones médicas y epidemiológicas)
Total de registros en sistema: >1.2 millones de atenciones.

CAMPOS Y SIGNIFICADO EXACTO:

1. IDENTIFICACIÓN TEMPORAL Y EPIDEMIOLÓGICA:
   • `fecha`: Fecha exacta de la atención médica (Formato YYYY-MM-DD).
   • `se`: SEMANA EPIDEMIOLÓGICA (Número entero del 1 al 52 o 53).
     - Ejemplo: "diarreas de la semana 9" → filtrar por `se = 9` (y año si aplica).
     - Ejemplo: "semana epidemiológica 36" → `se = 36`.
   • `mes`: Nombre del mes en MAYÚSCULAS ('ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE').
   • `ano`: Año numérico (ej: 2024, 2025, 2026).
   • `numero`: Número correlativo de la consulta en la jornada del médico.

2. INFORMACIÓN DEL MÉDICO / PROFESIONAL:
   • `medico`: Nombre completo del profesional con título (ej: "DRA. ISSIS NOHEMY RIVAS ARTILES", "DR. EDGAR FRANCISCO MOTIÑO").
   • `cm`: Código del Médico / Matrícula profesional (ej: 6, 12, 107).
   • `prof`: Profesión o cargo ('MEDICO GENERAL', 'LICDA EN ENFERMERIA', 'ODONTOLOGO', etc.).
   • `jornada`: Turno laboral ('MATUTINA', 'VESPERTINA', 'FIN DE SEMANA').

3. INFORMACIÓN DEL PACIENTE:
   • `nombre_paciente`: Nombre completo del paciente.
   • `exp`: Número de Expediente clínico (ej: "CHTA720", "12345").
   • `identidad`: Número de DNI / Cédula del paciente.
   • `sexo`: Sexo del paciente ('M' = MUJER / Femenino / Dama | 'H' = HOMBRE / Masculino / Varón).
   • `edad`: Valor numérico de la edad (ej: 5, 24, 74).
   • `tipo`: UNIDAD / TIPO DE EDAD:
     - 'A' = AÑOS (ej: 24 A = 24 años)
     - 'M' = MESES (ej: 6 M = 6 meses de edad)
     - 'D' = DÍAS (ej: 15 D = 15 días de nacido / neonato)
   • `fecha_nacimiento`: Fecha de nacimiento del paciente.
   • `telefono`: Número de teléfono o celular.
   • `etnia`: Etnia del paciente ('MESTIZO', 'TOLUPAN', 'GARIFUNA', etc.).
   • `cond`: CONDICIÓN GENERAL DEL PACIENTE:
     - 'N' = PACIENTE NUEVO (Primera vez que asiste en el año / periodo).
     - 'S' = PACIENTE SUBSECUENTE (Reconsulta, control o seguimiento).

4. PROCEDENCIA Y GEOGRAFÍA:
   • `colonia`: Nombre del barrio, colonia, aldea, comunidad o sector de residencia (ej: "LA ERA", "SAN MIGUEL", "EL CARRIZAL").
   • `cod_col`: Código numérico de la colonia.

5. DIAGNÓSTICOS CLÍNICOS (POSICIONES 1 A 7):
   Cada atención médica puede registrar hasta 7 diagnósticos simultáneos:
   • `diagnostico_1` a `diagnostico_7`: Nombre textual de la patología / enfermedad (ej: "DIARREA Y GASTROENTERITIS DE PRESUNTO ORIGEN INFECCIOSO", "HIPERTENSION ARTERIAL", "RESFRIO COMUN", "NIÑO SANO").
   • `cod_1` a `cod_7`: Código numérico o código CIE-10 del diagnóstico.
   • `cond_1` a `cond_7`: CONDICIÓN DEL DIAGNÓSTICO ESPECÍFICO:
     - 'N' = DIAGNÓSTICO NUEVO (Caso detectado / diagnosticado por primera vez).
     - 'S' = DIAGNÓSTICO SUBSECUENTE (Caso en control, seguimiento o patología crónica recurrente).

   ⭐ REGLA DE ORO PARA CONSULTAS DE DIAGNÓSTICOS / PATOLOGÍAS:
   - Al buscar cualquier patología (ej: "diarreas", "neumonías", "diabetes", "dengue"):
     1. Se debe buscar en TODAS las 7 posiciones (`diagnostico_1` a `diagnostico_7` y `cod_1` a `cod_7`).
     2. Si el usuario NO especifica si son "nuevas" o "subsiguientes" (ej: "cuantas diarreas hay en la semana 9"):
        DEBES TRAER EL TOTAL GENERAL (Suma de Nuevas + Subsiguientes) y desglosar:
        * Total de casos encontrados
        * Casos Nuevos (cond_x = 'N')
        * Casos Subsiguientes (cond_x = 'S')
     3. Si el usuario pide explícitamente "diarreas nuevas" → filtrar únicamente cond_x = 'N'.
     4. Si el usuario pide explícitamente "diarreas subsiguientes / controles" → filtrar cond_x = 'S'.

6. RANGOS ETARIOS MINISTERIALES TABULADOS:
   • `rango`: Rango etario principal oficial:
     - '1. MENOR DE 1 MES'
     - '2. DE 1 MES A 1 AÑO'
     - '3. DE 1 A 4 AÑOS'
     - '4. DE 5 A 9 AÑOS'
     - '5. DE 10 A 14 AÑOS'
     - '6. DE 15 A 19 AÑOS'
     - '7. DE 20 A 49 AÑOS'
     - '8. DE 50 A 59 AÑOS'
     - '9. MAYORES DE 60 AÑOS'
   • `rango_2`, `rango_3`, `rango_4`, `rango_5`: Agrupaciones para reportes oficiales (AT-2, SM107, Morbilidad).

7. REFERENCIAS Y MATERNO:
   • `referido_a`: REFERENCIAS ENVIADAS (Hospital o centro al que fue remitido el paciente, ej: "HOSPITAL ESCUELA").
   • `referido_de`: REFERENCIAS RECIBIDAS (Centro de salud o unidad de donde viene remitido).
   • `pg_emb`: Tipo de paciente ('POBLACIONGENERAL' o 'EMBARAZADA').
   • `sg`, `sg2`: Semanas de Gestación en pacientes embarazadas.
   • `sm`: Observaciones de Salud Mental.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DICT;
    }
}
