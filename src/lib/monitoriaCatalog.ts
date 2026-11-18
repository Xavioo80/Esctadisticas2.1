export type MonitoriaCategoria =
  | 'poblacion'
  | 'mujer'
  | 'menor5'
  | 'its'
  | 'tb'
  | 'cronicos'
  | 'esfam'
  | 'dengue'
  | 'covid'
  | 'malaria';

export interface CatalogMetaSeed {
  categoria: MonitoriaCategoria;
  seccion: string;
  concepto: string;
  meta_anual: number;
  meses: number[];
}

export const MONITORIA_CATALOG_2026: CatalogMetaSeed[] = [
  {
    "categoria": "poblacion",
    "seccion": "POBLACIÓN BASE",
    "concepto": "Población Total",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "poblacion",
    "seccion": "POBLACIÓN BASE",
    "concepto": "Mujeres en Edad Fértil (15 - 49 años)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "poblacion",
    "seccion": "POBLACIÓN BASE",
    "concepto": "Embarazos Esperados",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "poblacion",
    "seccion": "POBLACIÓN BASE",
    "concepto": "Población Menor de 1 Año",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "poblacion",
    "seccion": "POBLACIÓN BASE",
    "concepto": "Población de 1 a 4 Años",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "poblacion",
    "seccion": "POBLACIÓN BASE",
    "concepto": "Población Menor de 5 Años",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "poblacion",
    "seccion": "POBLACIÓN BASE",
    "concepto": "Población Mayor de 15 Años",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención de promoción a la mujer en condición de embarazo",
    "concepto": "Charlas",
    "meta_anual": 312,
    "meses": [
      31,
      15,
      43,
      33,
      161,
      58,
      29,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención de promoción a la mujer en condición de embarazo",
    "concepto": "Jornadas",
    "meta_anual": 6,
    "meses": [
      0,
      0,
      2,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención de promoción a la mujer en condición de embarazo",
    "concepto": "Talleres",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención de prevención a la mujer en condición de embarazo",
    "concepto": "Terceras dosis de vacuna de Toxoide tetánico aplicadas a la mujer en condición de embarazo.",
    "meta_anual": 389,
    "meses": [
      5,
      2,
      6,
      3,
      3,
      4,
      12,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención de prevención a la mujer en condición de embarazo",
    "concepto": "Dosis única de vacuna Toxoide tetánico difteria y tosferina acelular (Tdap) aplicado a la mujer en condición de embarazo entre las 26 a 37 semanas de gestación.",
    "meta_anual": 827,
    "meses": [
      35,
      25,
      32,
      26,
      34,
      34,
      27,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención de prevención a la mujer en condición de embarazo",
    "concepto": "Aplicar flúor a mujeres en condición de embarazo",
    "meta_anual": 11,
    "meses": [
      20,
      21,
      25,
      30,
      44,
      29,
      49,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención de prevención a la mujer en condición de embarazo",
    "concepto": "Realizar profilaxis dental a mujeres en condición de embarazo",
    "meta_anual": 450,
    "meses": [
      15,
      20,
      9,
      19,
      33,
      20,
      23,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Atención método de inserción de DIU",
    "meta_anual": 231,
    "meses": [
      4,
      5,
      5,
      2,
      11,
      4,
      6,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Atención método oral (sumar (Dato 3.1)",
    "meta_anual": 2771,
    "meses": [
      39,
      26,
      17,
      3,
      37,
      28,
      32,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Atención método inyectable.",
    "meta_anual": 4157,
    "meses": [
      78,
      77,
      60,
      47,
      74,
      57,
      67,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Atencion metodo implante Sub Dermico",
    "meta_anual": 139,
    "meses": [
      25,
      19,
      21,
      14,
      18,
      17,
      31,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Atención método Billings",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Atención método quirúrgico voluntario femenino. Aplica solo CIS: Alonso Suazo.",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Atención método quirúrgico voluntario masculino. Aplica solo CIS: Alonso Suazo.",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Atención método de barrera ( Condon).",
    "meta_anual": 832,
    "meses": [
      1813,
      1699,
      1464,
      670,
      6540,
      0,
      90,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "\"Otras Atenciones de planificación familiar (incluye: métodos naturales, consejería, revisión de DIU, revisión de implante subdérmico, extracciones de DIU e Implante subdérmico).\"",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Toma de citologia vaginal",
    "meta_anual": 3164,
    "meses": [
      45,
      91,
      17,
      23,
      25,
      25,
      25,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Numero de citología con resultado positivo",
    "meta_anual": 0,
    "meses": [
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Numero de citologias con resultado positivo localizadas y referidas.",
    "meta_anual": 0,
    "meses": [
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Toma de muestra del VPH por personal de salud",
    "meta_anual": 21289,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Toma de muestra del VPH por mujeres (Auto toma)",
    "meta_anual": 21289,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Numero de pruebas de VPH Positivas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Número de Mujeres tamizadas con la prueba del IVAA",
    "meta_anual": 7241,
    "meses": [
      0,
      1,
      43,
      13,
      12,
      5,
      36,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Numero de mujeres con IVAA positivo.",
    "meta_anual": 0,
    "meses": [
      0,
      1,
      3,
      0,
      0,
      4,
      6,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Numero de crioterapias, VPH positivas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Numero de crioterapias, IVAA positiva.",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Tratamiento realizado con equipo de termocoagulación por VPH positivo",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Tratamiento realizado con equipo de Crioterapia.",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atenciones en planificacion familiar",
    "concepto": "Tratamiento realizado con Conización (asa diatérmica) citologia positiva + IVAA positivo",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de atención prenatal nueva",
    "meta_anual": 450,
    "meses": [
      41,
      32,
      29,
      47,
      53,
      37,
      47,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de atención prenatal subsiguiente",
    "meta_anual": 1800,
    "meses": [
      39,
      163,
      108,
      91,
      122,
      120,
      157,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Captación de embarazadas antes de las 12 semanas.",
    "meta_anual": 450,
    "meses": [
      21,
      21,
      18,
      31,
      30,
      16,
      31,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de embarazadas con Hipertencion arterial",
    "meta_anual": 1800,
    "meses": [
      3,
      3,
      0,
      0,
      5,
      1,
      1,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de embarazadas con Diabetes Mellitus",
    "meta_anual": 1800,
    "meses": [
      29,
      25,
      27,
      19,
      38,
      29,
      49,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de embarazadas con infecciones urinarias",
    "meta_anual": 1800,
    "meses": [
      12,
      9,
      9,
      10,
      26,
      16,
      18,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de embarazadas con anemia",
    "meta_anual": 1800,
    "meses": [
      4,
      1,
      1,
      0,
      3,
      2,
      1,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de embarazadas con 1er RPR",
    "meta_anual": 1800,
    "meses": [
      18,
      19,
      21,
      24,
      0,
      28,
      30,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de embarazadas con 2do RPR",
    "meta_anual": 1800,
    "meses": [
      14,
      15,
      8,
      7,
      0,
      9,
      6,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de Emb DX. De Sifilis en trataminento",
    "meta_anual": 1800,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de embarazadas con VIH positivo",
    "meta_anual": 1800,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de emb que iniciaron TX. en odontologia",
    "meta_anual": 450,
    "meses": [
      30,
      21,
      24,
      27,
      43,
      18,
      28,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de embarazadas tamizadas por chagas",
    "meta_anual": 1800,
    "meses": [
      20,
      24,
      20,
      23,
      38,
      28,
      29,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Numero de embarazadas positivas por chagas",
    "meta_anual": 1800,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención prenatal",
    "concepto": "Atención de parto institucional (LISEM)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención puerperal",
    "concepto": "Numero de controles pueperales",
    "meta_anual": 206,
    "meses": [
      31,
      46,
      31,
      23,
      7,
      26,
      28,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Atención puerperal",
    "concepto": "Atención puerperal en los primeros 10 días",
    "meta_anual": 206,
    "meses": [
      21,
      24,
      25,
      22,
      28,
      26,
      22,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Muertes maternas",
    "concepto": "Número de muertes maternas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "mujer",
    "seccion": "Muertes maternas",
    "concepto": "Número de muertes maternas investigadas y analizadas para el periodo.",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de promoción al menor de 5 años",
    "concepto": "Charlas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de promoción al menor de 5 años",
    "concepto": "Jornadas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de promoción al menor de 5 años",
    "concepto": "Talleres",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura con tercera dosis hexavalente,en el menor de 1 año.",
    "meta_anual": 1103,
    "meses": [
      57,
      44,
      64,
      50,
      36,
      42,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura bVOP tercera dosis en menor de 1 año.",
    "meta_anual": 1103,
    "meses": [
      57,
      44,
      64,
      50,
      36,
      42,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura Rotavirus segunda dosis en menor de 1 año.",
    "meta_anual": 1103,
    "meses": [
      55,
      36,
      55,
      41,
      42,
      44,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura Neumococo tercera dosis en menor de 1 año.",
    "meta_anual": 136,
    "meses": [
      31,
      54,
      24,
      17,
      65,
      45,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura con dosis unica SRP1(12 meses)",
    "meta_anual": 1232,
    "meses": [
      53,
      54,
      53,
      40,
      37,
      49,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura con segundas dosis de Hepatitis A pediatrica (12 meses)",
    "meta_anual": 1232,
    "meses": [
      53,
      54,
      53,
      40,
      37,
      49,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura con SRP2 (18 meses)",
    "meta_anual": 1232,
    "meses": [
      66,
      51,
      63,
      48,
      40,
      73,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura con refuerzo de sabin (18 meses)",
    "meta_anual": 1232,
    "meses": [
      66,
      51,
      63,
      48,
      40,
      73,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura con primer refuerzo de DPT (18 meses).",
    "meta_anual": 1232,
    "meses": [
      66,
      51,
      63,
      48,
      40,
      73,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura con segundo refuerzo de DPT (4 años)",
    "meta_anual": 1232,
    "meses": [
      66,
      51,
      63,
      48,
      40,
      73,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura con Refuerzo de TD en poblacion de 11 años",
    "meta_anual": 1108,
    "meses": [
      73,
      39,
      36,
      201,
      71,
      96,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Numero de Dosis única de vacuna Fiebre Amarilla aplicada a partir de 1 año y más que viajan a zonas endémicas (Alonzo Suazo)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Numero de Dosis aplicadas de Influenza estacional a niños de 6 a 11 meses.",
    "meta_anual": 500,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      5,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Numero de Dosis aplicadas de Influenza estacional a Grupos en riesgo a menores de 12 a 23 meses",
    "meta_anual": 1.232,
    "meses": [
      0,
      0,
      0,
      0,
      12,
      48,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Numero de Dosis aplicadas de Influenza a enfermos crónicos de 24 a 35 meses.",
    "meta_anual": 1.232,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      57,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Numero de Dosis aplicadas de Influenza a enfermos crónicos de 36 a 59 meses con 29 días.",
    "meta_anual": 65,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      116,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Numero de Dosis única de vacuna de Varicela aplicada a niños y niñas de 15 a 23 meses, 29 dias.",
    "meta_anual": 1.232,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      81,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Porcentaje de cobertura dosis unica de VPH en niñas de 11 años a 15 años",
    "meta_anual": 1108,
    "meses": [
      46,
      49,
      52,
      39,
      38,
      45,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Numero de fluor aplicado a menores de cinco años",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Numero de fluor sistemico aplicado a menores de cinco años",
    "meta_anual": 1000,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      5,
      18,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Numero de fluor topico aplicado a menores de cinco años",
    "meta_anual": 1.232,
    "meses": [
      0,
      0,
      0,
      0,
      12,
      48,
      46,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Atención al menor de cinco años",
    "meta_anual": 35,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      57,
      30,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Total de niños/as menores de 5 años atendidos (casilla # 44 AT2R)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      116,
      69,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "N° de niños/as menores de 5 años con crecimiento adecuado (casilla # 45 AT2R)",
    "meta_anual": 1.232,
    "meses": [
      46,
      49,
      52,
      39,
      38,
      45,
      44,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "N° de niños/as menores de 5 años con crecimiento inadecuado (casilla # 46 AT2R)",
    "meta_anual": 851,
    "meses": [
      60,
      27,
      23,
      139,
      50,
      71,
      28,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Atención por diarrea al menor de cinco años nueva",
    "meta_anual": 1800,
    "meses": [
      0,
      57,
      60,
      93,
      161,
      127,
      127,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Atención por diarrea al menor de cinco años subsiguiente",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Atención por neumonía y bronconeumonía al menor de cinco años nueva",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Atención por neumonía y bronconeumonía al menor de cinco años subsiguientes",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Atención por morbilidad general al menor de cinco años Nuevas",
    "meta_anual": 0,
    "meses": [
      456,
      738,
      549,
      444,
      539,
      470,
      482,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Atención por morbilidad general al menor de cinco años y Subsiguientes",
    "meta_anual": 0,
    "meses": [
      453,
      736,
      547,
      425,
      527,
      467,
      473,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Mortalidad en menor de 5 años",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      1,
      5,
      1,
      3,
      1,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Número de muertes en menor de 1 años",
    "meta_anual": 0,
    "meses": [
      42,
      64,
      64,
      51,
      48,
      29,
      46,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Número de muertes de 1 -4 años",
    "meta_anual": 0,
    "meses": [
      6,
      11,
      10,
      6,
      5,
      13,
      46,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "menor5",
    "seccion": "Atención de prevención al menor de 5 años",
    "concepto": "Número de muertes en el menor de 5 años investigadas y analizadas para el periodo.",
    "meta_anual": 0,
    "meses": [
      3,
      1,
      1,
      0,
      7,
      1,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de promoción ITS/VIH",
    "concepto": "Charlas",
    "meta_anual": 288,
    "meses": [
      22,
      25,
      24,
      21,
      24,
      23,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de promoción ITS/VIH",
    "concepto": "Jornadas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de promoción ITS/VIH",
    "concepto": "Talleres",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de promoción ITS/VIH",
    "concepto": "Gonorrea",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de promoción ITS/VIH",
    "concepto": "Nueva",
    "meta_anual": 36,
    "meses": [
      1,
      0,
      1,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de promoción ITS/VIH",
    "concepto": "Subsiguientes",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de promoción ITS/VIH",
    "concepto": "Cervicitis",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de promoción ITS/VIH",
    "concepto": "Nuevas",
    "meta_anual": 3,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de promoción ITS/VIH",
    "concepto": "Subsiguientes",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de Sifilis",
    "concepto": "Numero de pruebas RPR de 1era Vez (Primera Visita) realizadas a la embarazadas",
    "meta_anual": 216,
    "meses": [
      32,
      34,
      29,
      32,
      33,
      37,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de Sifilis",
    "concepto": "Numero de pruebas RPR de 1era Vez (Primera Visita) realizadas a la embarazadas con resultado positivo.",
    "meta_anual": 1,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de Sifilis",
    "concepto": "Numero de embarazadas que recibieron Tx.(sifilis)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de Sifilis",
    "concepto": "Numero de contactos (de la Embarazada positiva por sifilis) que recibieron tratamiento.",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de Sifilis",
    "concepto": "Numero de niños con resultado positivo(sifilis)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de Sifilis",
    "concepto": "Numero de niños que recibieron Tx.(sifilis)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de VIH",
    "concepto": "Primera prueba VIH realizada a las embarazadas nuevas",
    "meta_anual": 204,
    "meses": [
      26,
      23,
      22,
      24,
      33,
      27,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de VIH",
    "concepto": "Numero de embarazadas nuevas con resultado positivo de VIH",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de VIH",
    "concepto": "Numero embarazadas nuevas positivas por VIH que reciben Tx. En SAI",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de VIH",
    "concepto": "Numero de pruebas de VIH realizadas a la población general",
    "meta_anual": 192,
    "meses": [
      27,
      14,
      15,
      8,
      34,
      17,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de VIH",
    "concepto": "Numero de pruebas positivas por VIH en población general.",
    "meta_anual": 1,
    "meses": [
      0,
      0,
      0,
      2,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "its",
    "seccion": "Atención de Prevención de VIH",
    "concepto": "Numero de pacientes positivos por VIH en poblacion general que reciben Tx. En SAI",
    "meta_anual": 1,
    "meses": [
      0,
      0,
      0,
      2,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención de promoción de tuberculosis",
    "concepto": "Charlas",
    "meta_anual": 121,
    "meses": [
      25,
      22,
      23,
      20,
      21,
      25,
      26,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención de promoción de tuberculosis",
    "concepto": "Jornadas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención de promoción de tuberculosis",
    "concepto": "Talleres",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención de prevención de tuberculosis",
    "concepto": "Total de atenciones a mayores de 15 años",
    "meta_anual": 0,
    "meses": [
      3394,
      5262,
      3169,
      2263,
      3756,
      3206,
      4478,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención de prevención de tuberculosis",
    "concepto": "Detección de casos (presuntivo de TB) G-XPERT",
    "meta_anual": 0,
    "meses": [
      20,
      31,
      25,
      16,
      24,
      6,
      33,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Atencion Clinica por Tuberculosis nuevo",
    "meta_anual": 280,
    "meses": [
      1,
      1,
      0,
      1,
      1,
      0,
      3,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Atencion Clinica por Tuberculosis subsiguientes",
    "meta_anual": 21,
    "meses": [
      1,
      0,
      0,
      3,
      1,
      0,
      3,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Numero de deteccion de casos todas las formas",
    "meta_anual": 0,
    "meses": [
      1,
      1,
      0,
      1,
      1,
      0,
      3,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Numero de contactos registrados",
    "meta_anual": 0,
    "meses": [
      4,
      8,
      0,
      3,
      6,
      0,
      14,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Numero de contactos examinados",
    "meta_anual": 0,
    "meses": [
      4,
      8,
      0,
      3,
      6,
      0,
      14,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Numero de casos TB Curados mas TX. terminados",
    "meta_anual": 0,
    "meses": [
      1,
      0,
      0,
      1,
      2,
      2,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Numero casos TB perdidos en el seguimiento",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Número de casos TB / VIH (Coinfectados)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Número de casos TB / MDR",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Total muertes por Tuberculosis",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Numero de pacientes TB Tamizados por Diabetes Mellitus",
    "meta_anual": 0,
    "meses": [
      1,
      1,
      0,
      2,
      1,
      0,
      3,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Numero de pacientes con Diabetes Mellitus tamizados para TB",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      1,
      1,
      0,
      0,
      3,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "tb",
    "seccion": "Atención por tuberculosis",
    "concepto": "Numero de pacientes con Diabetes Mellitus tamizados para TB",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      1,
      1,
      0,
      0,
      3,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "HIPERTENSION ARTERIAL - Atención de promoción",
    "concepto": "Charlas",
    "meta_anual": 228,
    "meses": [
      21,
      7,
      16,
      11,
      33,
      26,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "HIPERTENSION ARTERIAL - Atención de promoción",
    "concepto": "Jornadas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "HIPERTENSION ARTERIAL - Atención de promoción",
    "concepto": "Talleres",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "Atención de prevención ",
    "concepto": "Tamizaje de toma de presión arterial a la población en general en la comunidad",
    "meta_anual": 1685,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "Atención Clínica",
    "concepto": "Atención clínica nueva",
    "meta_anual": 500,
    "meses": [
      58,
      93,
      77,
      63,
      101,
      108,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "Atención Clínica",
    "concepto": "Atención clínica subsiguiente",
    "meta_anual": 5062,
    "meses": [
      742,
      1077,
      748,
      680,
      938,
      876,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "DIABETES MELLITUS - Atención de promoción",
    "concepto": "Charlas",
    "meta_anual": 228,
    "meses": [
      16,
      6,
      17,
      12,
      36,
      26,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "DIABETES MELLITUS - Atención de promoción",
    "concepto": "Jornadas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "DIABETES MELLITUS - Atención de promoción",
    "concepto": "Talleres",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "Atención de prevención ",
    "concepto": "Tamizaje con exámenes de glicemia a la población en general en la comunidad",
    "meta_anual": 4213,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "Atención Clínica",
    "concepto": "Atención clínica nueva",
    "meta_anual": 167,
    "meses": [
      29,
      25,
      27,
      19,
      38,
      29,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "Atención Clínica",
    "concepto": "Atención clínica subsiguiente",
    "meta_anual": 1648,
    "meses": [
      274,
      359,
      254,
      209,
      299,
      253,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "ENFERMEDADES ONCOLOGICAS - Atención de promoción",
    "concepto": "Charlas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "ENFERMEDADES ONCOLOGICAS - Atención de promoción",
    "concepto": "Jornadas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "ENFERMEDADES ONCOLOGICAS - Atención de promoción",
    "concepto": "Talleres",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "Atención de prevención ",
    "concepto": "Toma de citología vaginal intra y extra muros",
    "meta_anual": 3164,
    "meses": [
      52,
      102,
      17,
      23,
      44,
      25,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "Atención Clínica",
    "concepto": "Atención clínica nueva",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "cronicos",
    "seccion": "Atención Clínica",
    "concepto": "Atención clínica subsiguiente",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Equipo de salud familiar",
    "concepto": "Numero de Equipos de salud familiar capacitados",
    "meta_anual": 3,
    "meses": [
      3,
      3,
      3,
      3,
      3,
      3,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Equipo de salud familiar",
    "concepto": "Numero de personal del CIS capacitados en Lineamientos y guia tecnica para el funcionamiento de los Equipos de Salud Familiar.",
    "meta_anual": 144,
    "meses": [
      12,
      12,
      12,
      12,
      12,
      12,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Equipo de salud familiar",
    "concepto": "Numero de ESFAM, capacitados en manejo domiciliario de pacientes",
    "meta_anual": 3,
    "meses": [
      3,
      3,
      3,
      3,
      3,
      3,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Sectorizacion",
    "concepto": "Socializacion de la etapa de Sectorizacion con los lideres comunitarios una vez al año",
    "meta_anual": 3,
    "meses": [
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Insercion Comunitaria",
    "concepto": "Numero de reuniones con lideres comunitarios :Patronatos ,juntas de agua,sociedad de padres de familia,iglesias,escuelas y otras,según lineamiento.",
    "meta_anual": 18,
    "meses": [
      2,
      2,
      3,
      3,
      3,
      4,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Insercion Comunitaria",
    "concepto": "Numero de presentaciones del Modelo Nacional de Salud y el trabajo a desarrollar en la comunidad con todos los participantes establecidos en la Guia tecnica para Funcionamiento de los equipos de Salud Familiar",
    "meta_anual": 9,
    "meses": [
      3,
      3,
      3,
      3,
      3,
      3,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Mapeo",
    "concepto": "Numero de Mapas elaborados y/o modificados del sector que se esta interviniendo",
    "meta_anual": 3,
    "meses": [
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Diagnostico Comunitario Preliminar",
    "concepto": "Numero de programaciones semanales realizadas para la ejecucion del Diagnostico Comunitario preliminar",
    "meta_anual": 48,
    "meses": [
      4,
      4,
      4,
      4,
      4,
      4,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Diagnostico Comunitario Preliminar",
    "concepto": "Numero de solicitudes de informacion para realizar el diagnostico comunitario preliminar a instituciones comunitarias, actores sociales, etc",
    "meta_anual": 9,
    "meses": [
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Diagnostico Familiar de salud",
    "concepto": "Numero de programaciones semanales realizadas para la ejecucion del Diagnostico Familiar de salud",
    "meta_anual": 48,
    "meses": [
      4,
      4,
      4,
      4,
      4,
      4,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Diagnostico Familiar de salud",
    "concepto": "Numero de fichas familiares de salud llenas con la informacion correcta y completa",
    "meta_anual": 700,
    "meses": [
      75,
      75,
      75,
      75,
      75,
      75,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Ficha de seguimiento Individual de riesgo",
    "concepto": "Numero de programaciones semanales realizadas para la ejecucion de la etapa de seguimiento individual de riesgo.",
    "meta_anual": 48,
    "meses": [
      4,
      4,
      2,
      2,
      4,
      4,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Ficha de seguimiento Individual de riesgo",
    "concepto": "Numero de listado de personas y familias a visitar o citar según grupo de riesgo",
    "meta_anual": 240,
    "meses": [
      20,
      20,
      8,
      8,
      20,
      20,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Ficha de seguimiento Individual de riesgo",
    "concepto": "Numero de Fichas llenas de seguimiento individual de riesgo",
    "meta_anual": 3500,
    "meses": [
      375,
      375,
      375,
      375,
      375,
      375,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Ficha de seguimiento Individual de riesgo",
    "concepto": "Numero de planes de intervencion individual, familiar",
    "meta_anual": 48,
    "meses": [
      4,
      4,
      4,
      4,
      4,
      4,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de Promocion",
    "concepto": "Numero de actividades de la salud para prevenir problemas relacionados con riesgo higienico sanitario",
    "meta_anual": 240,
    "meses": [
      20,
      20,
      20,
      10,
      20,
      20,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de Promocion",
    "concepto": "Numero de actividades generales realizadas en el hogar",
    "meta_anual": 216,
    "meses": [
      18,
      18,
      18,
      18,
      10,
      18,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de Promocion",
    "concepto": "Numero de actividades realizadas a nivel comunitario",
    "meta_anual": 216,
    "meses": [
      18,
      18,
      18,
      18,
      10,
      18,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de Promocion",
    "concepto": "Numero de actividades realizadas a nivel de ambiente escolar",
    "meta_anual": 36,
    "meses": [
      0,
      0,
      3,
      0,
      3,
      3,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de Promocion",
    "concepto": "Numero de actividades realizadas anivel de ambiente laboral",
    "meta_anual": 240,
    "meses": [
      20,
      20,
      20,
      10,
      20,
      20,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de prevencion",
    "concepto": "Numero de actividades de prevencion de la salud realizadas para prevenir problemas con riesgo higienico sanitario",
    "meta_anual": 240,
    "meses": [
      20,
      20,
      20,
      10,
      20,
      20,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de prevencion",
    "concepto": "Numero de actividades realizadas sobre la importancia de la participacion, organización de la red comunitaria y equipos de salud familiar",
    "meta_anual": 240,
    "meses": [
      20,
      20,
      20,
      10,
      20,
      20,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de prevencion",
    "concepto": "Numero de actividades generales realizadas en el hogar",
    "meta_anual": 216,
    "meses": [
      18,
      18,
      18,
      18,
      10,
      18,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de prevencion",
    "concepto": "Numero de actividades realizadas a nivel comunitario",
    "meta_anual": 216,
    "meses": [
      18,
      18,
      18,
      18,
      10,
      18,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de prevencion",
    "concepto": "Numero de actividades realizadas a nivel de ambiente escolar",
    "meta_anual": 36,
    "meses": [
      0,
      0,
      3,
      0,
      3,
      3,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Atencion de prevencion",
    "concepto": "Numero de actividades realizadas a nivel de ambiente laboral",
    "meta_anual": 240,
    "meses": [
      20,
      20,
      20,
      10,
      20,
      20,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Curacion y rehabilitacion",
    "concepto": "Numero de actividades generales realizadas en el hogar para la atencion del daño a la salud fisica del individuo y la familia",
    "meta_anual": 216,
    "meses": [
      18,
      18,
      18,
      18,
      10,
      18,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Curacion y rehabilitacion",
    "concepto": "Numero de actividades generales realizadas en la comunidad para restituir los principios y valores en el desarrollo de una comunidad saludable",
    "meta_anual": 216,
    "meses": [
      18,
      18,
      18,
      18,
      10,
      18,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Curacion y rehabilitacion",
    "concepto": "Numero de actividades generales realizadas en el ambiente escolar",
    "meta_anual": 36,
    "meses": [
      0,
      0,
      3,
      0,
      3,
      3,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Curacion y rehabilitacion",
    "concepto": "Numero de atencion a problemas especiales, ejemplo: cancer, sindrome down, malformaciones congenitas, etc.",
    "meta_anual": 36,
    "meses": [
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Curacion y rehabilitacion",
    "concepto": "Numero de actividades de promocion y prevencion de la salud realizadas en el establecimento de salud",
    "meta_anual": 240,
    "meses": [
      20,
      20,
      20,
      10,
      20,
      20,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Curacion y rehabilitacion",
    "concepto": "Numero de atenciones brindadas en las diferentes etapas del ciclo de vida",
    "meta_anual": 5760,
    "meses": [
      480,
      480,
      480,
      480,
      480,
      480,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "esfam",
    "seccion": "Curacion y rehabilitacion",
    "concepto": "Numero de atenciones brindadas en las diferentes etapas del ciclo de vida",
    "meta_anual": 5760,
    "meses": [
      480,
      480,
      480,
      480,
      480,
      480,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atención de promoción",
    "concepto": "Charlas",
    "meta_anual": 452,
    "meses": [
      96,
      125,
      156,
      181,
      170,
      156,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atención de promoción",
    "concepto": "Jornadas",
    "meta_anual": 2,
    "meses": [
      0,
      0,
      2,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atención de promoción",
    "concepto": "Talleres",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atención de Prevención ",
    "concepto": "Realización de encuestas entomológicas (viviendas encuestadas) Vector Aedes Spp",
    "meta_anual": 2,
    "meses": [
      0,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atención de Prevención ",
    "concepto": "Aplicación de ovitrampas Vector Aedes Spp",
    "meta_anual": 9,
    "meses": [
      9,
      9,
      9,
      9,
      9,
      9,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atención de Prevención ",
    "concepto": "Lectura de ovitrampas (ovitrampas colocadas) Vector Aedes Spp",
    "meta_anual": 432,
    "meses": [
      36,
      36,
      36,
      45,
      36,
      36,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atención de Prevención ",
    "concepto": "Operativos de control físico",
    "meta_anual": 0,
    "meses": [
      13,
      41,
      22,
      11,
      19,
      21,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atención de Prevención ",
    "concepto": "Actividades de control del mosquito en su fase adulta (fumigaciones) Vector Aedes Spp",
    "meta_anual": 6,
    "meses": [
      13,
      41,
      22,
      11,
      19,
      21,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atención de Prevención ",
    "concepto": "Actividades de control del mosquito en la fase larvaria (aplicación de larvicida) Vector Aedes Spp",
    "meta_anual": 6,
    "meses": [
      951,
      2065,
      3149,
      684,
      398,
      1414,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atencion clínica ",
    "concepto": "Atención Clínica por dengue nueva",
    "meta_anual": 44,
    "meses": [
      5,
      10,
      11,
      3,
      2,
      13,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atencion clínica ",
    "concepto": "Atención Clínica por dengue subsiguiente",
    "meta_anual": 57,
    "meses": [
      7,
      8,
      19,
      3,
      1,
      24,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atencion clínica ",
    "concepto": "Numero de casos de Dengue sin signos de alarma",
    "meta_anual": 79,
    "meses": [
      9,
      16,
      17,
      6,
      2,
      29,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atencion clínica ",
    "concepto": "Numero de casos de Dengue con signos de alarma",
    "meta_anual": 9,
    "meses": [
      0,
      1,
      2,
      0,
      1,
      5,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atencion clínica ",
    "concepto": "Numero de casos de Dengue Grave",
    "meta_anual": 1,
    "meses": [
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atencion clínica ",
    "concepto": "Atención Clínica por chikungunya nueva",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atencion clínica ",
    "concepto": "Atención Clínica por chikungunya subsiguiente",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atencion clínica ",
    "concepto": "Atención Clínica por Zika nueva",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atencion clínica ",
    "concepto": "Atención Clínica por Zika subsiguiente",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Atencion clínica ",
    "concepto": "Numero de casos asociados al Zika (Microcefalias)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Mortalidad",
    "concepto": "Número de muertes por Dengue",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Mortalidad",
    "concepto": "Número de muertes por chikungunya",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "dengue",
    "seccion": "Mortalidad",
    "concepto": "Número de muertes por Zika",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "covid",
    "seccion": "Acciones de Promoción sobre COVID-19",
    "concepto": "Charlas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "covid",
    "seccion": "Acciones de Promoción sobre COVID-19",
    "concepto": "Jornadas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "covid",
    "seccion": "Acciones de Promoción sobre COVID-19",
    "concepto": "Talleres",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "covid",
    "seccion": "Atención Clínica por COVID-19",
    "concepto": "Numero de atención clínica nueva",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "covid",
    "seccion": "Atención Clínica por COVID-19",
    "concepto": "Numero de atención clínica subsiguiente",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "covid",
    "seccion": "Numero de Casos",
    "concepto": "Numero de Casos Positivos",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "covid",
    "seccion": "Numero de Casos",
    "concepto": "Numero de Casos Sopechosos",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de promoción",
    "concepto": "Charlas",
    "meta_anual": 452,
    "meses": [
      37,
      31,
      43,
      31,
      39,
      41,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de promoción",
    "concepto": "Jornadas",
    "meta_anual": 2,
    "meses": [
      0,
      0,
      2,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de promoción",
    "concepto": "Talleres",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Actividades de control del mosquito en su fase adulta con Rociado residual (malaria)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Actividades de control del mosquito en su fase adulta con mosquitero impregnado con insecticida de larga duración (malaria)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Realización de encuestas entomológicas (Capturas en Corral) malaria.",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Actividades de control del mosquito en la fase larvaria con aplicación de biolarvicida (malaria)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Actividades de control del mosquito en la fase larvaria con limpieza de criaderos naturales (malaria)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Realización de encuestas entomológicas en viviendas (viviendas encuestadas) Chagas",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Actividades de control triatominos con Rociado residual (Chagas)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Actividades de control físico (vivienda) (Leishmaniasis.)",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Realización de encuestas entomológicas en viviendas (viviendas encuestadas) (Leishmaniasis).",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Instalación de trampas CDC. (Leishmaniasis).",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Número de mordeduras caninas registradas",
    "meta_anual": 101,
    "meses": [
      10,
      15,
      22,
      18,
      18,
      18,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Número de observaciones caninas realizadas a los 10 dias de la mordedura",
    "meta_anual": 43,
    "meses": [
      5,
      5,
      12,
      7,
      8,
      6,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atención de Prevención ",
    "concepto": "Dosis de vacuna antirrábica aplicada a perros y gatos",
    "meta_anual": 6512,
    "meses": [
      466,
      504,
      1699,
      1162,
      623,
      1536,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atencion clínica ",
    "concepto": "Atención Clinica nuevo",
    "meta_anual": 101,
    "meses": [
      10,
      15,
      22,
      18,
      18,
      18,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Atencion clínica ",
    "concepto": "Atención Clinica subsiguiente",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  },
  {
    "categoria": "malaria",
    "seccion": "Mortalidad",
    "concepto": "Número de muertes",
    "meta_anual": 0,
    "meses": [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ]
  }
];
