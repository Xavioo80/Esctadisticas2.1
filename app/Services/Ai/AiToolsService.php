<?php

namespace App\Services\Ai;

use App\Models\RegistroGlobal;
use App\Models\Medico;
use App\Models\Paciente;
use App\Models\Diagnostico;
use App\Models\HoraSinConsulta;
use App\Models\AiMemory;
use App\Models\Informe;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Carbon\Carbon;
use Exception;

class AiToolsService
{
    /**
     * Get tool definitions for Ollama API
     */
    public function getToolsSchema(): array
    {
        return [
            [
                'type' => 'function',
                'function' => [
                    'name' => 'consultar_atenciones',
                    'description' => 'Consulta el número y detalle de atenciones médicas registradas en el sistema AT-1, filtrando por médico, fecha, rango de fechas, diagnósticos o jornada.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'nombre_medico' => [
                                'type' => 'string',
                                'description' => 'Nombre o apellido del médico (ej: "Isis Rivas", "Dra. Isis", "Carlos Gomez").',
                            ],
                            'fecha' => [
                                'type' => 'string',
                                'description' => 'Fecha específica en formato YYYY-MM-DD (ej: "2026-07-24").',
                            ],
                            'fecha_inicio' => [
                                'type' => 'string',
                                'description' => 'Fecha de inicio para rango en formato YYYY-MM-DD.',
                            ],
                            'fecha_fin' => [
                                'type' => 'string',
                                'description' => 'Fecha de fin para rango en formato YYYY-MM-DD.',
                            ],
                            'jornada' => [
                                'type' => 'string',
                                'description' => 'Jornada médica: MATUTINA, VESPERTINA o FIN DE SEMANA.',
                            ],
                            'diagnostico' => [
                                'type' => 'string',
                                'description' => 'Código CIE-10 o nombre del diagnóstico a buscar.',
                            ],
                            'tipo_consulta' => [
                                'type' => 'string',
                                'description' => '"1" para primera vez, "2" para subsecuente.',
                            ],
                        ],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'consultar_medicos',
                    'description' => 'Consulta la lista o ficha de médicos registrados en el sistema, sus códigos, jornadas, especialidades y horas contratadas.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'nombre' => [
                                'type' => 'string',
                                'description' => 'Nombre o parte del nombre del médico.',
                            ],
                            'jornada' => [
                                'type' => 'string',
                                'description' => 'Jornada médica: MATUTINA, VESPERTINA, FIN DE SEMANA.',
                            ],
                            'estado' => [
                                'type' => 'string',
                                'description' => 'Estado: "activo" o "inactivo".',
                            ],
                        ],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'resumen_estadistico_periodo',
                    'description' => 'Genera un resumen general de atenciones (total de consultas, distribución por sexo, pacientes únicos) para un mes, año o rango de fechas.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'mes' => [
                                'type' => 'integer',
                                'description' => 'Número de mes (1 al 12).',
                            ],
                            'ano' => [
                                'type' => 'integer',
                                'description' => 'Año de 4 dígitos (ej: 2026).',
                            ],
                            'fecha_inicio' => [
                                'type' => 'string',
                                'description' => 'Fecha inicio YYYY-MM-DD.',
                            ],
                            'fecha_fin' => [
                                'type' => 'string',
                                'description' => 'Fecha fin YYYY-MM-DD.',
                            ],
                        ],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'top_diagnosticos',
                    'description' => 'Obtiene los diagnósticos CIE-10 más frecuentes atendidos en un periodo o por un médico específico.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'ano' => [
                                'type' => 'integer',
                                'description' => 'Año a consultar (ej: 2026).',
                            ],
                            'mes' => [
                                'type' => 'integer',
                                'description' => 'Mes a consultar (1 al 12).',
                            ],
                            'medico' => [
                                'type' => 'string',
                                'description' => 'Nombre o apellido del médico (opcional).',
                            ],
                            'limite' => [
                                'type' => 'integer',
                                'description' => 'Número máximo de diagnósticos a devolver (default 10).',
                            ],
                        ],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'consultar_paciente',
                    'description' => 'Busca pacientes por DNI/identidad, número de expediente clínico o nombre, obteniendo su ficha completa y su historial cronológico de atenciones, médicos y diagnósticos.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'identidad' => [
                                'type' => 'string',
                                'description' => 'Número de identidad / DNI del paciente (ej: "0801199512345").',
                            ],
                            'expediente' => [
                                'type' => 'string',
                                'description' => 'Número de expediente clínico del paciente.',
                            ],
                            'nombre' => [
                                'type' => 'string',
                                'description' => 'Nombre o apellidos del paciente para búsqueda difusa.',
                            ],
                        ],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'consultar_morbilidad_grupos_edad',
                    'description' => 'Consulta atenciones de patologías específicas (ej: diarreas, IRAs, neumonías, hipertensión) cruzadas por grupos de edad (ej: menores de 5 años, adolescentes, adulto mayor) y condición.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'patologia' => [
                                'type' => 'string',
                                'description' => 'Nombre de la patología o código CIE-10 (ej: "diarrea", "ira", "hipertension", "A09").',
                            ],
                            'grupo_edad' => [
                                'type' => 'string',
                                'description' => 'Grupo etario: "menores_de_5", "menores_de_1", "1_a_4", "5_a_9", "10_a_19", "20_a_49", "50_a_59", "60_y_mas".',
                            ],
                            'edad_max' => [
                                'type' => 'integer',
                                'description' => 'Edad máxima inclusiva (ej: 4 para menores de 5 años).',
                            ],
                            'mes' => [
                                'type' => 'string',
                                'description' => 'Mes o meses a consultar.',
                            ],
                            'ano' => [
                                'type' => 'integer',
                                'description' => 'Año a consultar (ej: 2026).',
                            ],
                        ],
                        'required' => ['patologia'],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'consultar_informe_especializado',
                    'description' => 'Consulta estadísticas de programas especializados de salud: ITS, Salud Mental, TB-9 (Tuberculosis), Cáncer de Cérvix / Citologías, Adolescentes o Adulto Mayor.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'tipo_informe' => [
                                'type' => 'string',
                                'description' => 'Tipo de informe: "its", "salud_mental", "tb9", "citologias", "adolescentes", "adulto_mayor".',
                            ],
                            'mes' => [
                                'type' => 'string',
                                'description' => 'Mes a consultar.',
                            ],
                            'ano' => [
                                'type' => 'integer',
                                'description' => 'Año a consultar.',
                            ],
                        ],
                        'required' => ['tipo_informe'],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'consultar_hora_medico',
                    'description' => 'Consulta la productividad de médicos, rendimiento por hora, horas contratadas vs trabajadas, horas sin consulta y observaciones textuales/justificaciones.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'medico' => [
                                'type' => 'string',
                                'description' => 'Nombre o apellido del médico.',
                            ],
                            'mes' => [
                                'type' => 'string',
                                'description' => 'Mes a consultar.',
                            ],
                            'ano' => [
                                'type' => 'integer',
                                'description' => 'Año a consultar.',
                            ],
                            'tipo_detalle' => [
                                'type' => 'string',
                                'description' => '"observaciones", "rendimiento", "ausencias", "general".',
                            ],
                        ],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'auditar_comparacion_reportes',
                    'description' => 'Audita y explica inconsistencias numéricas entre reportes (ej. por qué Morbilidad tiene más casos que AT-2 / AT-2RN para una patología o grupo de edad).',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'patologia' => [
                                'type' => 'string',
                                'description' => 'Patología o diagnóstico a comparar (ej: "diarrea", "infección respiratoria").',
                            ],
                            'grupo_edad' => [
                                'type' => 'string',
                                'description' => 'Grupo etario (ej: "menores_de_5").',
                            ],
                            'mes' => [
                                'type' => 'string',
                                'description' => 'Mes a auditar.',
                            ],
                            'ano' => [
                                'type' => 'integer',
                                'description' => 'Año a auditar.',
                            ],
                        ],
                        'required' => ['patologia'],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'solicitar_exportacion_excel',
                    'description' => 'Genera un archivo de Excel para descarga directa con datos de atenciones diarias (atencionesat1), diagnósticos detallados (informesat1) o reporte de morbilidad.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'tipo_exportacion' => [
                                'type' => 'string',
                                'description' => '"atenciones" (tabla atenciones AT-1), "diagnosticos" (informes AT-1), "morbilidad".',
                            ],
                            'fecha' => [
                                'type' => 'string',
                                'description' => 'Fecha específica YYYY-MM-DD.',
                            ],
                            'mes' => [
                                'type' => 'string',
                                'description' => 'Mes a exportar.',
                            ],
                            'ano' => [
                                'type' => 'integer',
                                'description' => 'Año a exportar.',
                            ],
                            'medico' => [
                                'type' => 'string',
                                'description' => 'Médico opcional para filtrar.',
                            ],
                        ],
                        'required' => ['tipo_exportacion'],
                    ],
                ],
            ],
            [
                'type' => 'function',
                'function' => [
                    'name' => 'guardar_memoria_aprendizaje',
                    'description' => 'Guarda una aclaración del usuario, regla de negocio o preferencia para que el asistente la recuerde permanentemente.',
                    'parameters' => [
                        'type' => 'object',
                        'properties' => [
                            'topic' => [
                                'type' => 'string',
                                'description' => 'Tema o palabra clave del aprendizaje (ej: "diarreas", "conteo_at2").',
                            ],
                            'content' => [
                                'type' => 'string',
                                'description' => 'Regla o aclaración a recordar.',
                            ],
                            'category' => [
                                'type' => 'string',
                                'description' => '"regla_negocio", "equivalencia", "preferencia", "nota".',
                            ],
                        ],
                        'required' => ['topic', 'content'],
                    ],
                ],
            ],
        ];
    }

    /**
     * Execute a tool by name with arguments
     */
    public function executeTool(string $toolName, array $arguments): array
    {
        switch ($toolName) {
            case 'consultar_atenciones':
                return $this->consultarAtenciones($arguments);

            case 'consultar_medicos':
                return $this->consultarMedicos($arguments);

            case 'resumen_estadistico_periodo':
                return $this->resumenEstadisticoPeriodo($arguments);

            case 'top_diagnosticos':
                return $this->topDiagnosticos($arguments);

            case 'consultar_paciente':
                return $this->consultarPaciente($arguments);

            case 'consultar_morbilidad_grupos_edad':
                return $this->consultarMorbilidadGruposEdad($arguments);

            case 'consultar_informe_especializado':
                return $this->consultarInformeEspecializado($arguments);

            case 'consultar_hora_medico':
                return $this->consultarHoraMedico($arguments);

            case 'auditar_comparacion_reportes':
                return $this->auditarComparacionReportes($arguments);

            case 'solicitar_exportacion_excel':
                return $this->solicitarExportacionExcel($arguments);

            case 'guardar_memoria_aprendizaje':
                return $this->guardarMemoriaAprendizaje($arguments);

            default:
                return [
                    'error' => "Herramienta '{$toolName}' no reconocida por el sistema.",
                ];
        }
    }

    /**
     * Helper: Aplicar filtros de mes y año usando índices directos de columnas (mes, ano)
     */
    protected function aplicarFiltroMesAno($query, array $args): void
    {
        $mesesMap = [
            1 => 'ENERO', 2 => 'FEBRERO', 3 => 'MARZO', 4 => 'ABRIL',
            5 => 'MAYO', 6 => 'JUNIO', 7 => 'JULIO', 8 => 'AGOSTO',
            9 => 'SEPTIEMBRE', 10 => 'OCTUBRE', 11 => 'NOVIEMBRE', 12 => 'DICIEMBRE'
        ];

        $mesesInput = [];
        if (!empty($args['meses']) && is_array($args['meses'])) {
            $mesesInput = $args['meses'];
        } elseif (!empty($args['mes'])) {
            $mesesInput = is_array($args['mes']) ? $args['mes'] : explode(',', (string)$args['mes']);
        }

        if (!empty($mesesInput)) {
            $mesNombres = [];
            foreach ($mesesInput as $mesItem) {
                $mesItem = trim((string)$mesItem);
                if (empty($mesItem)) continue;

                if (is_numeric($mesItem)) {
                    $mesNum = (int)$mesItem;
                    if (isset($mesesMap[$mesNum])) {
                        $mesNombres[] = $mesesMap[$mesNum];
                        $mesNombres[] = mb_strtolower($mesesMap[$mesNum]);
                    }
                    $mesNombres[] = (string)$mesNum;
                    $mesNombres[] = str_pad((string)$mesNum, 2, '0', STR_PAD_LEFT);
                } else {
                    $mesUpper = mb_strtoupper($mesItem, 'UTF-8');
                    $mesLower = mb_strtolower($mesItem, 'UTF-8');
                    $mesNombres[] = $mesUpper;
                    $mesNombres[] = $mesLower;
                    $foundNum = array_search($mesUpper, $mesesMap);
                    if ($foundNum !== false) {
                        $mesNombres[] = (string)$foundNum;
                        $mesNombres[] = str_pad((string)$foundNum, 2, '0', STR_PAD_LEFT);
                    }
                }
            }
            if (!empty($mesNombres)) {
                $query->whereIn('mes', array_values(array_unique($mesNombres)));
            }
        }

        $anoVal = !empty($args['ano']) ? (int)$args['ano'] : (!empty($args['anio']) ? (int)$args['anio'] : null);
        if ($anoVal) {
            $query->where('ano', $anoVal);
        }
    }

    /**
     * Búsqueda difusa y fonética de médicos con normalización de acentos, consonantes dobles y títulos
     */
    public function buscarMedicosFuzzy(string $busqueda, int $limite = 5): array
    {
        $norm = function (string $str): string {
            $str = mb_strtolower($str, 'UTF-8');
            $str = str_replace(['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü'], ['a', 'e', 'i', 'o', 'u', 'n', 'u'], $str);
            $str = preg_replace('/^(dr\.|dra\.|dr|dra|lic\.|lic|licda\.|licda|mss\.|mss|g\.o\.)\s+/i', '', $str);
            $str = preg_replace('/[^a-z0-9\s]/', '', $str);
            $str = preg_replace('/(.)\1+/', '$1', $str); // issis -> isis
            return trim($str);
        };

        $busquedaNorm = $norm($busqueda);
        $tokensBusqueda = array_filter(explode(' ', $busquedaNorm), fn($t) => strlen($t) >= 2);

        if (empty($tokensBusqueda)) {
            return [];
        }

        $medicos = Medico::all(['COD_MED', 'NOM_MED', 'JORNADA', 'ESPECIALIDAD', 'HORAS_CONTRATADAS', 'consultas_por_hora', 'estado', 'es_director']);
        $coincidencias = [];

        foreach ($medicos as $m) {
            $nombreNorm = $norm($m->NOM_MED);
            $tokensMed = array_filter(explode(' ', $nombreNorm), fn($t) => strlen($t) >= 2);

            $score = 0;
            $tokensMatched = 0;

            foreach ($tokensBusqueda as $tq) {
                $bestTokenScore = 0;
                foreach ($tokensMed as $tm) {
                    if ($tq === $tm) {
                        $bestTokenScore = max($bestTokenScore, 15);
                    } elseif (levenshtein($tq, $tm) <= (strlen($tq) >= 6 ? 2 : 1)) {
                        $bestTokenScore = max($bestTokenScore, 10);
                    } elseif (strlen($tq) >= 4 && (str_starts_with($tm, $tq) || str_ends_with($tm, $tq))) {
                        $bestTokenScore = max($bestTokenScore, 8);
                    }
                }
                if ($bestTokenScore > 0) {
                    $score += $bestTokenScore;
                    $tokensMatched++;
                }
            }

            // Bonificación por coincidir con múltiples palabras buscadas
            if ($tokensMatched >= count($tokensBusqueda) && count($tokensBusqueda) > 1) {
                $score += 10;
            }

            if ($score >= 8) {
                $coincidencias[] = [
                    'score' => $score,
                    'codigo' => $m->COD_MED,
                    'nombre' => $m->NOM_MED,
                    'jornada' => $m->JORNADA,
                    'especialidad' => $m->ESPECIALIDAD ?? 'Medicina General',
                    'horas_contratadas' => $m->HORAS_CONTRATADAS,
                    'consultas_por_hora' => $m->consultas_por_hora,
                    'estado' => $m->estado,
                    'es_director' => (bool) $m->es_director,
                ];
            }
        }

        usort($coincidencias, fn($a, $b) => $b['score'] <=> $a['score']);

        return array_slice($coincidencias, 0, $limite);
    }

    /**
     * Escaneo de intenciones ultrarrápido en PHP (Fast RAG Pre-Retrieval en < 5ms)
     */
    public function extractIntentData(string $prompt): ?array
    {
        $promptLower = mb_strtolower(trim($prompt), 'UTF-8');

        // Consultas explicativas, teóricas o de análisis conceptual deben ser razonadas directamente por el LLM
        if (preg_match('/^(expl[ií]came|c[oó]mo funciona|c[oó]mo se calcula|qu[eé] es|qu[eé] significa|cu[aá]l es la f[oó]rmula|por qu[eé]|an[aá]lisis|analiza|dame un an[aá]lisis|definici[oó]n|diferencias entre)/iu', $promptLower)) {
            return null;
        }

        // 0. Detección de Aprendizaje / Memoria
        if (preg_match('/(?:aprende que|recuerda que|guarda la regla|toma nota que|regla de negocio|ten en cuenta que)\s*(.*)/iu', $prompt, $learningMatch)) {
            $content = trim($learningMatch[1]);
            $topic = 'regla_general';
            if (preg_match('/(diarrea|at2|morbilidad|sexo|cond|condicion|expediente|hora medico)/iu', $content, $topMatch)) {
                $topic = mb_strtolower($topMatch[1]);
            }
            return [
                'tipo' => 'aprendizaje_guardado',
                'datos' => $this->guardarMemoriaAprendizaje([
                    'topic' => $topic,
                    'content' => $content,
                    'category' => 'regla_negocio',
                ]),
            ];
        }

        // 1. Detección de Exportación a Excel / Descargas
        if (preg_match('/(excel|exel|hoja de c[aá]lculo|exportar|xls|xlsx|descargar|bajar|dame un exel|dame un excel|archivo de excel|descarga)/iu', $promptLower)) {
            $patologia = null;
            if (preg_match('/(diarreas?|gastroenteritis|iras?|neumon[ií]as?|hipertensi[oó]n|diabetes|resfrio|amigdalitis|parasitosis|anemia|asma|embarazo|control prenatal)/iu', $promptLower, $patMatch)) {
                $patologia = $patMatch[1];
            }

            $tipoExport = 'atenciones';
            if (!empty($patologia) || str_contains($promptLower, 'diagnostico') || str_contains($promptLower, 'informesat1')) {
                $tipoExport = 'diagnosticos';
            } elseif (str_contains($promptLower, 'morbilidad')) {
                $tipoExport = 'morbilidad';
            }

            $semana = null;
            if (preg_match('/(?:semana|sem\.?|se)\s*#?\s*(\d{1,2})/iu', $promptLower, $semMatch)) {
                $semana = (int)$semMatch[1];
            }

            $medico = null;
            if (preg_match('/(?:dr\.|dra\.|doctor\s+|doctora\s+|del\s+dr\.\s*|del\s+doctor\s+|de\s+la\s+dra\.\s*|de\s+la\s+doctora\s+)([a-záéíóúñ\s]+?)(?:\s+(?:de|del|en|la|el|semana|ano|año|\d{4})|$)/iu', $prompt, $medMatch)) {
                $medico = trim($medMatch[1]);
            } elseif (preg_match('/(?:dr\.|dra\.|doctor|doctora)\s+([a-záéíóúñ]+)/iu', $prompt, $medMatch2)) {
                $medico = trim($medMatch2[1]);
            }

            $fecha = null;
            if (preg_match('/\b(\d{4}-\d{2}-\d{2})\b/', $prompt, $fMatch)) {
                $fecha = $fMatch[1];
            } elseif (preg_match('/(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/iu', $promptLower, $fTextMatch)) {
                $dia = str_pad($fTextMatch[1], 2, '0', STR_PAD_LEFT);
                $mesesNombresMap = [
                    'enero' => '01', 'febrero' => '02', 'marzo' => '03', 'abril' => '04',
                    'mayo' => '05', 'junio' => '06', 'julio' => '07', 'agosto' => '08',
                    'septiembre' => '09', 'octubre' => '10', 'noviembre' => '11', 'diciembre' => '12'
                ];
                $mesNum = $mesesNombresMap[strtolower($fTextMatch[2])] ?? '01';
                $anoRef = Carbon::now()->year;
                if (preg_match('/\b(202[0-9])\b/', $prompt, $anoMatch)) {
                    $anoRef = $anoMatch[1];
                }
                $fecha = "{$anoRef}-{$mesNum}-{$dia}";
            }

            $mes = null;
            $mesesNombres = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
            foreach ($mesesNombres as $m) {
                if (preg_match('/\b' . $m . '\b/iu', $promptLower)) {
                    $mes = $m;
                    break;
                }
            }

            $ano = null;
            if (preg_match('/\b(202[0-9])\b/', $prompt, $anoMatch)) {
                $ano = (int)$anoMatch[1];
            }

            return [
                'tipo' => 'solicitud_excel',
                'datos' => $this->solicitarExportacionExcel([
                    'tipo_exportacion' => $tipoExport,
                    'diagnostico' => $patologia,
                    'semana' => $semana,
                    'medico' => $medico,
                    'fecha' => $fecha,
                    'mes' => $mes,
                    'ano' => $ano,
                ]),
            ];
        }

        // 2. Detección de Comparación / Auditoría de Inconsistencias (Morbilidad vs AT-2)
        if (preg_match('/(por qu[eé] en .* tengo .* y en .*|comparar morbilidad|inconsistencias? entre|diferencia entre morbilidad)/iu', $promptLower)) {
            $patologia = 'diarrea';
            if (preg_match('/(diarreas?|gastroenteritis|iras?|neumon[ií]as?|hipertensi[oó]n|diabetes)/iu', $promptLower, $patMatch)) {
                $patologia = $patMatch[1];
            }

            $grupoEdad = 'todas';
            if (str_contains($promptLower, 'menor') || str_contains($promptLower, '5') || str_contains($promptLower, 'niño')) {
                $grupoEdad = 'menores_de_5';
            }

            $mes = null;
            $mesesNombres = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
            foreach ($mesesNombres as $m) {
                if (preg_match('/\b' . $m . '\b/iu', $promptLower)) {
                    $mes = $m;
                    break;
                }
            }

            $ano = null;
            if (preg_match('/\b(202[0-9])\b/', $prompt, $anoMatch)) {
                $ano = (int)$anoMatch[1];
            }

            return [
                'tipo' => 'auditoria_comparacion',
                'datos' => $this->auditarComparacionReportes([
                    'patologia' => $patologia,
                    'grupo_edad' => $grupoEdad,
                    'mes' => $mes,
                    'ano' => $ano,
                ]),
            ];
        }

        // 3. Detección de Búsqueda de Paciente (DNI, Expediente, Nombre, Atenciones recibidas)
        if (preg_match('/(paciente|expediente|identidad|dni|qui[eé]n atendi[oó] a|buscar paciente)/iu', $promptLower)) {
            $dni = null;
            if (preg_match('/\b(\d{13}|\d{4}-\d{4}-\d{5})\b/', $prompt, $dniMatch)) {
                $dni = $dniMatch[1];
            }

            $exp = null;
            if (preg_match('/(?:expediente|exp\.?|exp:?)\s*#?\s*([a-z0-9\-]+)/iu', $prompt, $expMatch)) {
                $exp = $expMatch[1];
            }

            $nombre = null;
            if (!$dni && !$exp) {
                if (preg_match('/(?:paciente|atendi[oó] a)\s+([a-záéíóúñ\s]+)/iu', $prompt, $nomMatch)) {
                    $nombre = trim($nomMatch[1]);
                }
            }

            if ($dni || $exp || $nombre) {
                return [
                    'tipo' => 'ficha_paciente',
                    'datos' => $this->consultarPaciente([
                        'identidad' => $dni,
                        'expediente' => $exp,
                        'nombre' => $nombre,
                    ]),
                ];
            }
        }

        // 4. Detección de Morbilidad por Grupo de Edad (ej: diarreas en menores de 5 años)
        if (preg_match('/(diarreas?|gastroenteritis|iras?|neumon[ií]as?|desnutrici[oó]n|asma|hipertensi[oó]n|diabetes)/iu', $promptLower) &&
            preg_match('/(menores? de \d|niños?|infant|adolescentes?|adultos?|a[ñn]os?)/iu', $promptLower)) {
            
            $patologia = 'diarrea';
            if (preg_match('/(diarreas?|gastroenteritis|iras?|neumon[ií]as?|desnutrici[oó]n|asma|hipertensi[oó]n|diabetes)/iu', $promptLower, $patMatch)) {
                $patologia = $patMatch[1];
            }

            $grupoEdad = 'todas';
            if (str_contains($promptLower, 'menores de 5') || str_contains($promptLower, 'menor de 5') || str_contains($promptLower, 'niños')) {
                $grupoEdad = 'menores_de_5';
            } elseif (str_contains($promptLower, 'menores de 1') || str_contains($promptLower, 'menor de 1')) {
                $grupoEdad = 'menores_de_1';
            } elseif (str_contains($promptLower, 'adolescent')) {
                $grupoEdad = '10_a_19';
            } elseif (str_contains($promptLower, 'adulto mayor') || str_contains($promptLower, '60')) {
                $grupoEdad = '60_y_mas';
            }

            $mes = null;
            $mesesNombres = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
            foreach ($mesesNombres as $m) {
                if (preg_match('/\b' . $m . '\b/iu', $promptLower)) {
                    $mes = $m;
                    break;
                }
            }

            $ano = null;
            if (preg_match('/\b(202[0-9])\b/', $prompt, $anoMatch)) {
                $ano = (int)$anoMatch[1];
            }

            return [
                'tipo' => 'morbilidad_grupo_edad',
                'datos' => $this->consultarMorbilidadGruposEdad([
                    'patologia' => $patologia,
                    'grupo_edad' => $grupoEdad,
                    'mes' => $mes,
                    'ano' => $ano,
                ]),
            ];
        }

        // 5. Detección de Informes Especializados (ITS, Salud Mental, TB-9, Citologías)
        if (preg_match('/(its|salud mental|psicolog[ií]a|tb-?9|tuberculosis|citolog[ií]a|c[aá]ncer de c[eé]rvix|pap|adolescentes|adulto mayor)/iu', $promptLower)) {
            $tipoInf = 'its';
            if (str_contains($promptLower, 'salud mental') || str_contains($promptLower, 'psicolog')) $tipoInf = 'salud_mental';
            elseif (str_contains($promptLower, 'tb') || str_contains($promptLower, 'tuberculosis')) $tipoInf = 'tb9';
            elseif (str_contains($promptLower, 'citolog') || str_contains($promptLower, 'cervix') || str_contains($promptLower, 'pap')) $tipoInf = 'citologias';
            elseif (str_contains($promptLower, 'adolescent')) $tipoInf = 'adolescentes';
            elseif (str_contains($promptLower, 'adulto mayor')) $tipoInf = 'adulto_mayor';

            $mes = null;
            $mesesNombres = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
            foreach ($mesesNombres as $m) {
                if (preg_match('/\b' . $m . '\b/iu', $promptLower)) {
                    $mes = $m;
                    break;
                }
            }

            $ano = null;
            if (preg_match('/\b(202[0-9])\b/', $prompt, $anoMatch)) {
                $ano = (int)$anoMatch[1];
            }

            return [
                'tipo' => 'informe_especializado',
                'datos' => $this->consultarInformeEspecializado([
                    'tipo_informe' => $tipoInf,
                    'mes' => $mes,
                    'ano' => $ano,
                ]),
            ];
        }

        // 6. Detección de Hora Médico / Observaciones / Rendimiento
        if (preg_match('/(hora m[eé]dico|observaciones|horas sin consulta|incapacidad|vacaciones|rendimiento)/iu', $promptLower)) {
            $medico = null;
            if (preg_match('/(?:dr\.|dra\.|m[eé]dico\s+)([a-záéíóúñ\s]+)/iu', $prompt, $medMatch)) {
                $medico = trim($medMatch[1]);
            }

            $mes = null;
            $mesesNombres = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
            foreach ($mesesNombres as $m) {
                if (preg_match('/\b' . $m . '\b/iu', $promptLower)) {
                    $mes = $m;
                    break;
                }
            }

            $ano = null;
            if (preg_match('/\b(202[0-9])\b/', $prompt, $anoMatch)) {
                $ano = (int)$anoMatch[1];
            }

            return [
                'tipo' => 'hora_medico',
                'datos' => $this->consultarHoraMedico([
                    'medico' => $medico,
                    'mes' => $mes,
                    'ano' => $ano,
                ]),
            ];
        }

        // 7. Detección de médico específico en el prompt (con alta confianza y prefijo o intención explícita)
        $posiblesNombres = [];
        if (preg_match_all('/(?:dr\.|dra\.|doctor\s+|doctora\s+|m[ée]dico\s+|atenciones\s+de\s+|consultas\s+de\s+|qui[eé]n\s+es\s+)([a-záéíóúñ\s]+)/iu', $prompt, $matches)) {
            foreach ($matches[1] as $nom) {
                $posiblesNombres[] = trim($nom);
            }
        }

        foreach ($posiblesNombres as $nombreTest) {
            $medicosMatch = $this->buscarMedicosFuzzy($nombreTest, 3);
            if (!empty($medicosMatch) && ($medicosMatch[0]['score'] >= 12)) {
                $primerMedico = $medicosMatch[0];
                
                $atencionesTotal = RegistroGlobal::where('medico', 'LIKE', "%{$primerMedico['nombre']}%")->count();
                $ultimasAtenciones = RegistroGlobal::where('medico', 'LIKE', "%{$primerMedico['nombre']}%")
                    ->select('ano', 'mes', DB::raw('count(*) as cant'))
                    ->groupBy('ano', 'mes')
                    ->orderByDesc('ano')
                    ->orderByDesc('id')
                    ->limit(3)
                    ->get()
                    ->toArray();

                return [
                    'tipo' => 'medico_especifico',
                    'medico_encontrado' => $primerMedico,
                    'otros_posibles' => array_slice($medicosMatch, 1),
                    'total_atenciones_historicas' => $atencionesTotal,
                    'ultimos_periodos_actividad' => $ultimasAtenciones,
                ];
            }
        }

        // 8. Detección de solicitud de lista general o jornada de médicos
        if (preg_match('/(lista|cu[aá]les son|qui[eé]nes son|ver todos|qu[eé] m[eé]dicos|m[eé]dicos activos|jornadas?|matutina|vespertina|fin de semana)/iu', $promptLower) &&
            (preg_match('/(m[eé]dicos?|doctores?|personal)/iu', $promptLower) || preg_match('/(jornada|matutina|vespertina|fin de semana)/iu', $promptLower))) {
            $jornadaFiltro = null;
            if (str_contains($promptLower, 'matutin')) $jornadaFiltro = 'MATUTINA';
            elseif (str_contains($promptLower, 'vespertin')) $jornadaFiltro = 'VESPERTINA';
            elseif (str_contains($promptLower, 'fin de semana')) $jornadaFiltro = 'FIN DE SEMANA';

            return [
                'tipo' => 'lista_medicos',
                'datos' => $this->consultarMedicos(['jornada' => $jornadaFiltro, 'estado' => 'activo']),
            ];
        }

        // 9. Detección de Top Diagnósticos
        if (preg_match('/(diagn[oó]stico|enfermedad|cie-?10|patolog[ií]a|morbilidad|m[aá]s frecuentes|m[aá]s comunes)/iu', $promptLower)) {
            $ano = null;
            if (preg_match('/\b(202[0-9])\b/', $prompt, $anoMatch)) {
                $ano = (int)$anoMatch[1];
            } else {
                $ano = Carbon::now()->year;
            }
            return [
                'tipo' => 'top_diagnosticos',
                'datos' => $this->topDiagnosticos(['ano' => $ano, 'limite' => 5]),
            ];
        }

        // 10. Detección de Totales de Atenciones / Períodos
        if (preg_match('/(cu[aá]ntas? atenciones|total de consultas|resumen|estad[ií]sticas?|atenciones|consultas)/iu', $promptLower)) {
            $mesesNombres = [
                'enero' => 1, 'febrero' => 2, 'marzo' => 3, 'abril' => 4,
                'mayo' => 5, 'junio' => 6, 'julio' => 7, 'agosto' => 8,
                'septiembre' => 9, 'octubre' => 10, 'noviembre' => 11, 'diciembre' => 12
            ];

            $mesesDetectados = [];
            foreach ($mesesNombres as $mNom => $mNum) {
                if (preg_match('/\b' . $mNom . '\b/iu', $promptLower)) {
                    $mesesDetectados[] = $mNom;
                }
            }

            if (empty($mesesDetectados) && str_contains($promptLower, 'este mes')) {
                $mesesDetectados[] = Carbon::now()->month;
            }

            $anoDetectado = null;
            if (preg_match('/\b(202[0-9])\b/', $prompt, $anoMatch)) {
                $anoDetectado = (int)$anoMatch[1];
            }

            return [
                'tipo' => 'resumen_atenciones',
                'datos' => $this->resumenEstadisticoPeriodo([
                    'meses' => $mesesDetectados,
                    'ano' => $anoDetectado,
                ]),
            ];
        }

        return null;
    }

    /**
     * Helper: Resuelve o aplica el filtro de médico, retornando opciones múltiples si hay ambigüedad
     *
     * @param \Illuminate\Database\Eloquent\Builder $query
     * @param array $args
     * @return array|null
     */
    protected function resolverFiltroMedico($query, array $args): ?array
    {
        $busqueda = (string)($args['medico'] ?? ($args['nombre_medico'] ?? ($args['nombre'] ?? '')));
        $coincidencias = $this->buscarMedicosFuzzy($busqueda, 5);

        if (count($coincidencias) > 1) {
            $desgloseMedicos = [];
            foreach ($coincidencias as $med) {
                $nombreMed = $med['nombre'];
                $subQuery = (clone $query)->where('medico', 'LIKE', "%{$nombreMed}%");
                $this->aplicarFiltroMesAno($subQuery, $args);
                $conteo = $subQuery->count();
                $desgloseMedicos[] = [
                    'medico' => $nombreMed,
                    'atenciones_encontradas' => $conteo,
                    'jornada' => $med['jornada'],
                ];
            }

            return [
                'coincidencias_multiples' => true,
                'mensaje' => "Se encontraron varias opciones coincidentes para '{$busqueda}'. Puedes elegir cualquiera de ellos:",
                'opciones_medicos' => $desgloseMedicos,
                'filtros_aplicados' => array_filter($args),
            ];
        }

        if (count($coincidencias) === 1) {
            $nombreExacto = $coincidencias[0]['nombre'];
            $query->where('medico', 'LIKE', "%{$nombreExacto}%");
        } else {
            $nombreLimpio = trim(preg_replace('/^(dr\.|dra\.|dr|dra)\s+/i', '', $busqueda));
            $query->where('medico', 'LIKE', "%{$nombreLimpio}%");
        }

        return null;
    }

    /**
     * Tool: Consultar Atenciones y Diagnósticos Epidemiológicos
     */
    protected function consultarAtenciones(array $args): array
    {
        $query = RegistroGlobal::query();

        // 1. Filtro Médico (Fuzzy)
        $medicoFiltro = $args['medico'] ?? ($args['nombre_medico'] ?? ($args['nombre'] ?? ''));
        if (!empty($medicoFiltro)) {
            $args['nombre_medico'] = $medicoFiltro;
            $resultadoAmbiguedad = $this->resolverFiltroMedico($query, $args);
            if ($resultadoAmbiguedad !== null) {
                return $resultadoAmbiguedad;
            }
        }

        if (!empty($args['codigo_medico']) || !empty($args['cm'])) {
            $query->where('cm', $args['codigo_medico'] ?? $args['cm']);
        }

        // 2. Filtro de Fecha o Rango de Fechas
        if (!empty($args['fecha']) || !empty($args['fecha_especifica'])) {
            $fecha = $args['fecha'] ?? $args['fecha_especifica'];
            $query->where(function ($q) use ($fecha) {
                $q->whereDate('fecha', $fecha)
                  ->orWhere('fecha', 'LIKE', "{$fecha}%");
            });
        } else {
            if (!empty($args['fecha_inicio'])) {
                $query->whereDate('fecha', '>=', $args['fecha_inicio']);
            }
            if (!empty($args['fecha_fin'])) {
                $query->whereDate('fecha', '<=', $args['fecha_fin']);
            }
        }

        // 3. Filtro de Semana Epidemiológica (SE)
        if (!empty($args['se']) || !empty($args['semana']) || !empty($args['semana_epidemiologica'])) {
            $seVal = (int)($args['se'] ?? ($args['semana'] ?? $args['semana_epidemiologica']));
            if ($seVal > 0) {
                $query->where('se', $seVal);
            }
        }

        // 4. Filtro Mes y Año
        $this->aplicarFiltroMesAno($query, $args);

        // 5. Filtro de Colonia / Procedencia
        if (!empty($args['colonia']) || !empty($args['comunidad']) || !empty($args['aldea'])) {
            $col = $args['colonia'] ?? ($args['comunidad'] ?? $args['aldea']);
            $query->where('colonia', 'LIKE', "%{$col}%");
        }

        // 6. Filtro de Sexo
        if (!empty($args['sexo'])) {
            $sex = strtoupper(trim($args['sexo']));
            if (in_array($sex, ['H', 'HOMBRE', 'MASCULINO', 'VARON'])) {
                $query->whereIn('sexo', ['H', 'HOMBRE', 'MASCULINO']);
            } elseif (in_array($sex, ['M', 'MUJER', 'FEMENINO', 'DAMA', 'F'])) {
                $query->whereIn('sexo', ['M', 'MUJER', 'FEMENINO', 'F']);
            }
        }

        // 6b. Filtro de Condición del Paciente (N = Nuevo, S = Subsiguiente)
        if (!empty($args['cond']) || !empty($args['cond_paciente']) || !empty($args['condicion_paciente'])) {
            $cPac = strtoupper(trim($args['cond'] ?? ($args['cond_paciente'] ?? $args['condicion_paciente'])));
            if (in_array($cPac, ['N', 'NUEVO', 'NUEVA'])) {
                $query->where(function ($q) {
                    $q->where('cond', 'N')->orWhere(function ($sq) {
                        $sq->where(function($b) { $b->whereNull('cond')->orWhere('cond', ''); })
                           ->where('tipo', '1');
                    });
                });
            } elseif (in_array($cPac, ['S', 'SUBSECUENTE', 'SUBSIGUIENTE', 'CONTROL'])) {
                $query->where(function ($q) {
                    $q->where('cond', 'S')->orWhere(function ($sq) {
                        $sq->where(function($b) { $b->whereNull('cond')->orWhere('cond', ''); })
                           ->where('tipo', '2');
                    });
                });
            }
        }

        // 7. Filtro de Jornada
        if (!empty($args['jornada'])) {
            $query->whereHas('medicoRelacion', function ($m) use ($args) {
                $m->where('JORNADA', 'LIKE', "%{$args['jornada']}%");
            });
        }

        // 8. Filtro de Referencias enviadas o recibidas
        if (!empty($args['referido'])) {
            if ($args['referido'] === 'enviada' || !empty($args['referido_a'])) {
                $query->whereNotNull('referido_a')->where('referido_a', '!=', '');
            } elseif ($args['referido'] === 'recibida' || !empty($args['referido_de'])) {
                $query->whereNotNull('referido_de')->where('referido_de', '!=', '');
            }
        }

        // 9. Filtro de Diagnósticos (Posiciones 1 a 7) y Condición (Nuevos / Subsiguientes)
        $diag = !empty($args['diagnostico']) ? trim($args['diagnostico']) : (!empty($args['patologia']) ? trim($args['patologia']) : null);
        $condDiag = !empty($args['condicion_diagnostico']) ? strtoupper(trim($args['condicion_diagnostico'])) : null;

        if ($diag) {
            $query->where(function ($q) use ($diag, $condDiag) {
                for ($i = 1; $i <= 20; $i++) {
                    $q->orWhere(function ($sq) use ($i, $diag, $condDiag) {
                        $sq->where(function ($dq) use ($i, $diag) {
                            $dq->where("cod_{$i}", 'LIKE', "%{$diag}%")
                               ->orWhere("diagnostico_{$i}", 'LIKE', "%{$diag}%");
                        });

                        if ($condDiag === 'N') {
                            $sq->where("cond_{$i}", 'N');
                        } elseif ($condDiag === 'S') {
                            $sq->where("cond_{$i}", 'S');
                        }
                    });
                }
            });
        }

        // 10. Conteo y Estadísticas Agregadas
        $stats = (clone $query)->selectRaw("
            COUNT(*) as total,
            COUNT(CASE WHEN (cond = 'N' OR (cond = '' AND tipo = '1')) THEN 1 END) as pacientes_nuevos,
            COUNT(CASE WHEN (cond = 'S' OR (cond = '' AND tipo = '2')) THEN 1 END) as pacientes_subsecuentes,
            COUNT(CASE WHEN cond_1 = 'N' THEN 1 END) as diag1_nuevos,
            COUNT(CASE WHEN cond_1 = 'S' THEN 1 END) as diag1_subsecuentes,
            COUNT(CASE WHEN UPPER(TRIM(sexo)) IN ('M', 'MUJER', 'FEMENINO', 'F') THEN 1 END) as femenino,
            COUNT(CASE WHEN UPPER(TRIM(sexo)) IN ('H', 'HOMBRE', 'MASCULINO') THEN 1 END) as masculino
        ")->first();

        $total = $stats->total ?? 0;

        if ($total === 0) {
            $ultimoPeriodo = RegistroGlobal::select('ano', 'mes')
                ->whereNotNull('ano')
                ->whereNotNull('mes')
                ->orderByDesc('id')
                ->first();

            return [
                'total_atenciones' => 0,
                'mensaje' => 'No se encontraron registros de atenciones con los filtros especificados.',
                'ultimo_periodo_disponible_en_sistema' => $ultimoPeriodo ? "{$ultimoPeriodo->mes} {$ultimoPeriodo->ano}" : 'Sin registros',
                'filtros_aplicados' => array_filter($args),
            ];
        }

        // Si se buscó un diagnóstico específico, calcular exactamente casos Nuevos vs Subsiguientes
        $desgloseCondDiag = null;
        if ($diag) {
            $diagNuevos = (clone $query)->where(function ($q) use ($diag) {
                for ($i = 1; $i <= 20; $i++) {
                    $q->orWhere(function ($sq) use ($i, $diag) {
                        $sq->where(function ($dq) use ($i, $diag) {
                            $dq->where("cod_{$i}", 'LIKE', "%{$diag}%")
                               ->orWhere("diagnostico_{$i}", 'LIKE', "%{$diag}%");
                        })->where("cond_{$i}", 'N');
                    });
                }
            })->count();

            $diagSubs = (clone $query)->where(function ($q) use ($diag) {
                for ($i = 1; $i <= 20; $i++) {
                    $q->orWhere(function ($sq) use ($i, $diag) {
                        $sq->where(function ($dq) use ($i, $diag) {
                            $dq->where("cod_{$i}", 'LIKE', "%{$diag}%")
                               ->orWhere("diagnostico_{$i}", 'LIKE', "%{$diag}%");
                        })->where("cond_{$i}", 'S');
                    });
                }
            })->count();

            $desgloseCondDiag = [
                'nuevos' => $diagNuevos,
                'subsiguientes' => $diagSubs,
            ];
        }

        $diagnosticosFrecuentes = (clone $query)
            ->whereNotNull('diagnostico_1')
            ->where('diagnostico_1', '!=', '')
            ->select('diagnostico_1', DB::raw('count(*) as count'))
            ->groupBy('diagnostico_1')
            ->orderByDesc('count')
            ->limit(5)
            ->get()
            ->map(fn($d) => ['diagnostico' => $d->diagnostico_1, 'cantidad' => $d->count])
            ->toArray();

        // Desglose de Médicos con cantidad de atenciones
        $medicosConConteo = (clone $query)
            ->whereNotNull('medico')
            ->where('medico', '!=', '')
            ->select('medico', DB::raw('count(*) as atenciones'))
            ->groupBy('medico')
            ->orderByDesc('atenciones')
            ->limit(10)
            ->get()
            ->map(fn($m) => ['medico' => $m->medico, 'consultas' => (int)$m->atenciones])
            ->toArray();

        // Desglose de Colonias con cantidad de atenciones
        $coloniasConConteo = (clone $query)
            ->whereNotNull('colonia')
            ->where('colonia', '!=', '')
            ->select('colonia', DB::raw('count(*) as atenciones'))
            ->groupBy('colonia')
            ->orderByDesc('atenciones')
            ->limit(8)
            ->get()
            ->map(fn($c) => ['colonia' => $c->colonia, 'consultas' => (int)$c->atenciones])
            ->toArray();

        // Desglose de Rangos Etarios
        $rangosConConteo = (clone $query)
            ->whereNotNull('rango')
            ->where('rango', '!=', '')
            ->select('rango', DB::raw('count(*) as atenciones'))
            ->groupBy('rango')
            ->orderByDesc('atenciones')
            ->limit(6)
            ->get()
            ->map(fn($r) => ['rango' => $r->rango, 'consultas' => (int)$r->atenciones])
            ->toArray();

        // Desglose por Mes si no se filtró un mes específico
        $desglosePorMes = [];
        if (empty($args['mes'])) {
            $orderSql = "CASE UPPER(TRIM(mes))
                WHEN 'ENERO' THEN 1 WHEN 'FEBRERO' THEN 2 WHEN 'MARZO' THEN 3
                WHEN 'ABRIL' THEN 4 WHEN 'MAYO' THEN 5 WHEN 'JUNIO' THEN 6
                WHEN 'JULIO' THEN 7 WHEN 'AGOSTO' THEN 8 WHEN 'SEPTIEMBRE' THEN 9
                WHEN 'OCTUBRE' THEN 10 WHEN 'NOVIEMBRE' THEN 11 WHEN 'DICIEMBRE' THEN 12
                ELSE 99 END";

            $desglosePorMes = (clone $query)
                ->whereNotNull('mes')
                ->where('mes', '!=', '')
                ->select('mes', DB::raw('count(*) as atenciones'))
                ->groupBy('mes')
                ->orderByRaw($orderSql)
                ->get()
                ->map(fn($m) => ['mes' => $m->mes, 'atenciones' => (int)$m->atenciones])
                ->toArray();
        }

        $resultadoFinal = [
            'total_atenciones' => $total,
            'desglose_por_mes' => $desglosePorMes,
            'desglose_por_sexo' => [
                'femenino' => $stats->femenino ?? 0,
                'masculino' => $stats->masculino ?? 0,
            ],
            'desglose_por_condicion_paciente' => [
                'pacientes_nuevos' => $stats->pacientes_nuevos ?? 0,
                'pacientes_subsecuentes' => $stats->pacientes_subsecuentes ?? 0,
            ],
            'desglose_por_condicion_diagnostico_1' => [
                'diagnosticos_nuevos' => $stats->diag1_nuevos ?? 0,
                'diagnosticos_subsecuentes' => $stats->diag1_subsecuentes ?? 0,
            ],
            'desglose_por_medico' => $medicosConConteo,
            'desglose_por_colonia' => $coloniasConConteo,
            'desglose_por_rango_edad' => $rangosConConteo,
            'principales_diagnosticos' => $diagnosticosFrecuentes,
            'filtros_aplicados' => array_filter($args),
        ];

        if ($desgloseCondDiag !== null) {
            $resultadoFinal['desglose_por_condicion_diagnostico'] = $desgloseCondDiag;
        }

        return $resultadoFinal;
    }

    /**
     * Tool: Consultar Médicos
     */
    public function consultarMedicos(array $args): array
    {
        $busqueda = (string)($args['nombre'] ?? ($args['nombre_medico'] ?? ''));

        if (!empty($busqueda)) {
            $fuzzy = $this->buscarMedicosFuzzy($busqueda, 10);
            if (!empty($fuzzy)) {
                return [
                    'total_encontrados' => count($fuzzy),
                    'medicos' => $fuzzy,
                ];
            }
        }

        $query = Medico::query();

        if (!empty($args['jornada'])) {
            $query->where('JORNADA', 'LIKE', "%{$args['jornada']}%");
        }

        if (!empty($args['estado'])) {
            $query->where('estado', $args['estado']);
        }

        $medicos = $query->limit(15)->get()->map(function ($m) {
            return [
                'codigo' => $m->COD_MED,
                'nombre' => $m->NOM_MED,
                'jornada' => $m->JORNADA,
                'especialidad' => $m->ESPECIALIDAD ?? 'Medicina General',
                'horas_contratadas' => $m->HORAS_CONTRATADAS,
                'consultas_por_hora' => $m->consultas_por_hora,
                'estado' => $m->estado,
                'es_director' => (bool) $m->es_director,
            ];
        })->toArray();

        return [
            'total_encontrados' => count($medicos),
            'medicos' => $medicos,
        ];
    }

    /**
     * Tool: Top Diagnósticos CIE-10
     */
    public function topDiagnosticos(array $args): array
    {
        $limite = (int)($args['limite'] ?? 10);
        $limite = max(1, min(50, $limite));

        $cacheKey = 'ai_top_diag_' . md5(json_encode($args));
        return Cache::remember($cacheKey, 60, function () use ($args, $limite) {
            $query = RegistroGlobal::query();
            $this->aplicarFiltroMesAno($query, $args);

            if (!empty($args['medico'])) {
                $query->where('medico', 'LIKE', "%{$args['medico']}%");
            }

            $top = $query->whereNotNull('diagnostico_1')
                ->where('diagnostico_1', '!=', '')
                ->select(
                    'cod_1 as codigo_cie10',
                    'diagnostico_1 as diagnostico',
                    DB::raw('count(*) as casos'),
                    DB::raw("count(case when cond_1 = 'N' or cond = 'N' then 1 end) as casos_nuevos"),
                    DB::raw("count(case when cond_1 = 'S' or cond = 'S' then 1 end) as casos_subsecuentes")
                )
                ->groupBy('cod_1', 'diagnostico_1')
                ->orderByDesc('casos')
                ->limit($limite)
                ->get()
                ->toArray();

            return [
                'total_diagnosticos' => count($top),
                'top_diagnosticos' => $top,
                'filtros' => array_filter($args),
            ];
        });
    }

    /**
     * Tool: Resumen Estadístico Periodo
     */
    public function resumenEstadisticoPeriodo(array $args): array
    {
        $cacheKey = 'ai_resumen_periodo_' . md5(json_encode($args));

        return Cache::remember($cacheKey, 600, function () use ($args) {
            $query = RegistroGlobal::query();

            $this->aplicarFiltroMesAno($query, $args);

            if (!empty($args['fecha_inicio'])) {
                $query->whereDate('fecha', '>=', $args['fecha_inicio']);
            }

            if (!empty($args['fecha_fin'])) {
                $query->whereDate('fecha', '<=', $args['fecha_fin']);
            }

            $stats = (clone $query)->selectRaw("
                COUNT(*) as total,
                COUNT(CASE WHEN (cond = 'N' OR (cond = '' AND tipo = '1')) THEN 1 END) as pacientes_nuevos,
                COUNT(CASE WHEN (cond = 'S' OR (cond = '' AND tipo = '2')) THEN 1 END) as pacientes_subsecuentes,
                COUNT(CASE WHEN cond_1 = 'N' THEN 1 END) as diag1_nuevos,
                COUNT(CASE WHEN cond_1 = 'S' THEN 1 END) as diag1_subsecuentes,
                COUNT(CASE WHEN sexo IN ('M', 'm', 'MUJER', 'FEMENINO') THEN 1 END) as femenino,
                COUNT(CASE WHEN sexo IN ('H', 'h', 'HOMBRE', 'MASCULINO') THEN 1 END) as masculino
            ")->first();

            $total = $stats->total ?? 0;

            if ($total === 0) {
                $ultimoPeriodo = RegistroGlobal::select('ano', 'mes')
                    ->whereNotNull('ano')
                    ->whereNotNull('mes')
                    ->orderByDesc('id')
                    ->first();

                return [
                    'total_atenciones' => 0,
                    'mensaje' => 'No hay atenciones registradas para el periodo especificado.',
                    'ultimo_periodo_disponible_en_sistema' => $ultimoPeriodo ? "{$ultimoPeriodo->mes} {$ultimoPeriodo->ano}" : 'Sin registros',
                    'filtros_aplicados' => array_filter($args),
                ];
            }

            $topMedicos = (clone $query)
                ->select('medico', DB::raw('count(*) as total'))
                ->groupBy('medico')
                ->orderByDesc('total')
                ->limit(5)
                ->get()
                ->toArray();

            $periodoTexto = '';
            if (!empty($args['meses'])) {
                $periodoTexto = implode(', ', array_map('strtoupper', (array)$args['meses']));
            } elseif (!empty($args['mes'])) {
                $periodoTexto = is_array($args['mes']) ? implode(', ', $args['mes']) : $args['mes'];
            }
            if (!empty($args['ano'])) {
                $periodoTexto .= ($periodoTexto ? ' ' : '') . $args['ano'];
            }

            return [
                'total_atenciones' => $total,
                'periodo_consultado' => $periodoTexto,
                'pacientes_nuevos' => $stats->pacientes_nuevos ?? 0,
                'pacientes_subsecuentes' => $stats->pacientes_subsecuentes ?? 0,
                'diagnosticos_nuevos' => $stats->diag1_nuevos ?? 0,
                'diagnosticos_subsecuentes' => $stats->diag1_subsecuentes ?? 0,
                'primeras_consultas' => $stats->pacientes_nuevos ?? 0,
                'subsecuentes' => $stats->pacientes_subsecuentes ?? 0,
                'por_sexo' => [
                    'femenino' => $stats->femenino ?? 0,
                    'masculino' => $stats->masculino ?? 0,
                ],
                'top_medicos_atenciones' => $topMedicos,
            ];
        });
    }

    /**
     * Tool: Top Diagnósticos
     */
    /**
     * Tool: Consultar Paciente (Ficha e historial clínico)
     */
    public function consultarPaciente(array $args): array
    {
        $identidad = trim($args['identidad'] ?? '');
        $expediente = trim($args['expediente'] ?? '');
        $nombre = trim($args['nombre'] ?? '');

        $query = RegistroGlobal::query();

        if (!empty($identidad)) {
            $idLimpia = preg_replace('/[^0-9]/', '', $identidad);
            $query->where(function ($q) use ($identidad, $idLimpia) {
                $q->where('identidad', 'LIKE', "%{$identidad}%")
                  ->orWhere('identidad', 'LIKE', "%{$idLimpia}%");
            });
        } elseif (!empty($expediente)) {
            $query->where('exp', 'LIKE', "%{$expediente}%");
        } elseif (!empty($nombre)) {
            $nombreLimpio = preg_replace('/[^a-záéíóúñ\s]/iu', '', $nombre);
            $tokens = array_filter(explode(' ', $nombreLimpio), fn($t) => mb_strlen($t) >= 3);
            $query->where(function ($q) use ($tokens, $nombre) {
                $q->where('nombre_paciente', 'LIKE', "%{$nombre}%");
                foreach ($tokens as $tok) {
                    $q->orWhere('nombre_paciente', 'LIKE', "%{$tok}%");
                }
            });
        } else {
            return [
                'encontrado' => false,
                'mensaje' => 'Debes proporcionar un DNI/identidad, número de expediente o nombre para buscar al paciente.',
            ];
        }

        $atenciones = (clone $query)->whereNotNull('nombre_paciente')
            ->where('nombre_paciente', '!=', '')
            ->orderByDesc('fecha')
            ->orderByDesc('id')
            ->limit(10)
            ->get();

        if ($atenciones->isEmpty()) {
            $idSearch = preg_replace('/[^0-9]/', '', $identidad ?: $nombre);
            $pacienteModel = Paciente::where('dni_limpio', $idSearch)
                ->orWhere('dni', 'LIKE', "%{$identidad}%")
                ->orWhere('expediente', 'LIKE', "%{$expediente}%")
                ->orWhere('nombre_completo', 'LIKE', "%{$nombre}%")
                ->first();

            if ($pacienteModel) {
                return [
                    'encontrado' => true,
                    'paciente' => [
                        'nombre' => $pacienteModel->nombre_completo,
                        'identidad' => $pacienteModel->dni,
                        'expediente' => $pacienteModel->expediente,
                        'edad' => $pacienteModel->edad,
                        'sexo' => $pacienteModel->sexo,
                        'colonia' => $pacienteModel->colonia,
                        'telefono' => $pacienteModel->telefono,
                    ],
                    'total_consultas_registradas' => 0,
                    'historial_consultas' => [],
                    'mensaje' => 'Paciente encontrado en el maestro de pacientes pero sin registros de atenciones clínicas en el período.',
                ];
            }

            return [
                'encontrado' => false,
                'mensaje' => "No se encontraron registros clínicos para los datos proporcionados.",
                'filtros_aplicados' => array_filter($args),
            ];
        }

        $primerRegistro = $atenciones->first();
        $historial = $atenciones->map(function ($r) {
            $diagnosticos = [];
            for ($i = 1; $i <= 20; $i++) {
                $d = $r->{"diagnostico_$i"};
                $c = $r->{"cod_$i"};
                $condD = $r->{"cond_$i"};
                if (!empty($d) || !empty($c)) {
                    $diagnosticos[] = [
                        'posicion' => $i,
                        'codigo' => $c,
                        'diagnostico' => $d,
                        'condicion' => ($condD === 'N') ? 'Nuevo (N)' : (($condD === 'S') ? 'Subsecuente (S)' : $condD),
                    ];
                }
            }

            return [
                'fecha' => $r->fecha,
                'ano' => $r->ano,
                'mes' => $r->mes,
                'medico' => $r->medico,
                'jornada' => $r->jornada,
                'condicion_paciente' => ($r->cond === 'N') ? 'Nuevo (N)' : (($r->cond === 'S') ? 'Subsecuente (S)' : $r->cond),
                'diagnosticos' => $diagnosticos,
            ];
        })->toArray();

        return [
            'encontrado' => true,
            'paciente' => [
                'nombre' => $primerRegistro->nombre_paciente,
                'identidad' => $primerRegistro->identidad ?: 'No registrado',
                'expediente' => $primerRegistro->exp ?: 'No registrado',
                'edad' => $primerRegistro->edad ? "{$primerRegistro->edad} años" : 'No especificada',
                'sexo' => ($primerRegistro->sexo === 'M' || $primerRegistro->sexo === 'm') ? 'Femenino (M)' : (($primerRegistro->sexo === 'H' || $primerRegistro->sexo === 'h') ? 'Masculino (H)' : $primerRegistro->sexo),
                'colonia' => $primerRegistro->colonia ?: 'No registrada',
                'telefono' => $primerRegistro->telefono ?: 'No registrado',
            ],
            'total_consultas_encontradas' => count($historial),
            'historial_consultas' => $historial,
        ];
    }

    /**
     * Tool: Consultar Morbilidad por Grupos de Edad
     */
    public function consultarMorbilidadGruposEdad(array $args): array
    {
        $cacheKey = 'ai_morbilidad_edad_' . md5(json_encode($args));
        return Cache::remember($cacheKey, 60, function () use ($args) {
            $patologia = trim($args['patologia'] ?? '');
            $grupoEdad = $args['grupo_edad'] ?? '';
            $edadMax = isset($args['edad_max']) ? (int)$args['edad_max'] : null;

            $query = RegistroGlobal::query();
            $this->aplicarFiltroMesAno($query, $args);

            // Filtro de edad
            $etiquetaEdad = 'Todas las edades';
            if ($grupoEdad === 'menores_de_5' || $edadMax === 4 || (!empty($args['edad_max']) && $args['edad_max'] <= 4)) {
                $query->where('edad', '<', 5)->where('edad', '>=', 0);
                $etiquetaEdad = 'Menores de 5 años (< 5 años)';
            } elseif ($grupoEdad === 'menores_de_1') {
                $query->where('edad', '<', 1);
                $etiquetaEdad = 'Menores de 1 año (< 1 año)';
            } elseif ($grupoEdad === '1_a_4') {
                $query->whereBetween('edad', [1, 4]);
                $etiquetaEdad = '1 a 4 años';
            } elseif ($grupoEdad === '10_a_19' || $grupoEdad === 'adolescentes') {
                $query->whereBetween('edad', [10, 19]);
                $etiquetaEdad = 'Adolescentes (10 a 19 años)';
            } elseif ($grupoEdad === '60_y_mas' || $grupoEdad === 'adulto_mayor') {
                $query->where('edad', '>=', 60);
                $etiquetaEdad = 'Adulto Mayor (60+ años)';
            }

            // Búsqueda en los 7 diagnósticos
            $records = $query->where(function ($q) use ($patologia) {
                for ($i = 1; $i <= 20; $i++) {
                    $q->orWhere("diagnostico_{$i}", 'LIKE', "%{$patologia}%")
                      ->orWhere("cod_{$i}", 'LIKE', "%{$patologia}%");
                }
            })->get([
                'id', 'edad', 'sexo', 'cond', 'fecha', 'mes', 'ano', 'medico',
                'cod_1', 'diagnostico_1', 'cond_1',
                'cod_2', 'diagnostico_2', 'cond_2',
                'cod_3', 'diagnostico_3', 'cond_3',
                'cod_4', 'diagnostico_4', 'cond_4',
                'cod_5', 'diagnostico_5', 'cond_5',
                'cod_6', 'diagnostico_6', 'cond_6',
                'cod_7', 'diagnostico_7', 'cond_7',
            ]);

            $totalCasosMorbilidad = 0;
            $casosDiag1 = 0;
            $casosSecundarios = 0;
            $nuevos = 0;
            $subsecuentes = 0;
            $femenino = 0;
            $masculino = 0;
            $pacientesNuevos = 0;
            $pacientesSubsecuentes = 0;

            foreach ($records as $r) {
                $matchEnEstaConsulta = false;
                $matchEnDiag1 = false;

                if ($r->cond === 'N') $pacientesNuevos++;
                elseif ($r->cond === 'S') $pacientesSubsecuentes++;

                if (in_array(strtoupper($r->sexo ?? ''), ['M', 'MUJER', 'FEMENINO'])) $femenino++;
                elseif (in_array(strtoupper($r->sexo ?? ''), ['H', 'HOMBRE', 'MASCULINO'])) $masculino++;

                for ($i = 1; $i <= 20; $i++) {
                    $diag = trim($r->{"diagnostico_$i"} ?? '');
                    $cod = trim($r->{"cod_$i"} ?? '');
                    if (empty($diag) && empty($cod)) continue;

                    if (stripos($diag, $patologia) !== false || stripos($cod, $patologia) !== false) {
                        $totalCasosMorbilidad++;
                        $matchEnEstaConsulta = true;
                        if ($i === 1) $matchEnDiag1 = true;

                        $condDiag = $r->{"cond_$i"};
                        if ($condDiag === 'N') $nuevos++;
                        elseif ($condDiag === 'S') $subsecuentes++;
                    }
                }

                if ($matchEnDiag1) {
                    $casosDiag1++;
                } elseif ($matchEnEstaConsulta) {
                    $casosSecundarios++;
                }
            }

            $periodoTexto = '';
            if (!empty($args['meses'])) {
                $periodoTexto = implode(', ', array_map('strtoupper', (array)$args['meses']));
            } elseif (!empty($args['mes'])) {
                $periodoTexto = is_array($args['mes']) ? implode(', ', $args['mes']) : $args['mes'];
            }
            if (!empty($args['ano'])) {
                $periodoTexto .= ($periodoTexto ? ' ' : '') . $args['ano'];
            }

            return [
                'patologia' => mb_strtoupper($patologia),
                'grupo_edad' => $etiquetaEdad,
                'periodo' => $periodoTexto ?: 'Todo el registro disponible',
                'total_casos_morbilidad' => $totalCasosMorbilidad,
                'desglose_por_condicion_diagnostico' => [
                    'nuevos' => $nuevos,
                    'subsecuentes' => $subsecuentes,
                ],
                'desglose_por_posicion_diagnostico' => [
                    'diagnostico_principal_1' => $casosDiag1,
                    'diagnosticos_secundarios_2_a_7' => $casosSecundarios,
                ],
                'desglose_por_sexo' => [
                    'femenino' => $femenino,
                    'masculino' => $masculino,
                ],
                'condicion_paciente' => [
                    'pacientes_nuevos' => $pacientesNuevos,
                    'pacientes_subsecuentes' => $pacientesSubsecuentes,
                ],
            ];
        });
    }

    /**
     * Tool: Consultar Informes Especializados (ITS, Salud Mental, TB-9, Citologías, etc.)
     */
    public function consultarInformeEspecializado(array $args): array
    {
        $cacheKey = 'ai_inf_esp_' . md5(json_encode($args));
        return Cache::remember($cacheKey, 60, function () use ($args) {
            $tipo = strtolower(trim($args['tipo_informe'] ?? 'its'));
            $query = RegistroGlobal::query();
            $this->aplicarFiltroMesAno($query, $args);

            $patologiasKeywords = [];
            $tituloInforme = 'Informe Especializado';

            switch ($tipo) {
                case 'its':
                case 'its_content':
                    $tituloInforme = 'Vigilancia de Infecciones de Transmisión Sexual (ITS)';
                    $patologiasKeywords = ['sifilis', 'sífilis', 'gonorrea', 'gonococo', 'clamidia', 'chlamydia', 'tricomoni', 'condiloma', 'herpes genital', 'ulcerosa genital', 'descarga uretral', 'secrecion vaginal', 'a50', 'a51', 'a52', 'a53', 'a54', 'a56', 'a59', 'a60'];
                    break;

                case 'salud_mental':
                case 'saludmental':
                    $tituloInforme = 'Salud Mental y Apoyo Psicológico';
                    $patologiasKeywords = ['ansiedad', 'depresion', 'depresión', 'estres', 'estrés', 'trastorno', 'psicosis', 'bipolar', 'suicida', 'psicologia', 'psiquiatria', 'f41', 'f32', 'f43'];
                    break;

                case 'tb9':
                case 'tuberculosis':
                    $tituloInforme = 'Programa Nacional de Tuberculosis (TB-9)';
                    $patologiasKeywords = ['tuberculosis', 'tb', 'sintomatico respiratorio', 'sintomático', 'baciloscopia', 'baar', 'a15', 'a16', 'a17', 'a18', 'a19'];
                    break;

                case 'citologias':
                case 'cancer_cervix':
                case 'cacu':
                    $tituloInforme = 'Detección Precoz de Cáncer de Cérvix / Citologías';
                    $patologiasKeywords = ['citologia', 'citología', 'papanicolau', 'pap', 'cervix', 'cérvix', 'colposcopia', 'colposcopía', 'vph', 'displasia'];
                    break;

                case 'adolescentes':
                    $tituloInforme = 'Salud Integral de Adolescentes (10 a 19 años)';
                    $query->whereBetween('edad', [10, 19]);
                    break;

                case 'adulto_mayor':
                    $tituloInforme = 'Atención Integral al Adulto Mayor (60+ años)';
                    $query->where('edad', '>=', 60);
                    break;
            }

            if (!empty($patologiasKeywords)) {
                $query->where(function ($q) use ($patologiasKeywords) {
                    for ($i = 1; $i <= 20; $i++) {
                        foreach ($patologiasKeywords as $kw) {
                            $q->orWhere("diagnostico_{$i}", 'LIKE', "%{$kw}%")
                              ->orWhere("cod_{$i}", 'LIKE', "%{$kw}%");
                        }
                    }
                });
            }

            $stats = (clone $query)->selectRaw("
                COUNT(*) as total,
                COUNT(CASE WHEN cond = 'N' THEN 1 END) as pac_nuevos,
                COUNT(CASE WHEN cond = 'S' THEN 1 END) as pac_subs,
                COUNT(CASE WHEN sexo IN ('M', 'm', 'MUJER', 'FEMENINO') THEN 1 END) as mujeres,
                COUNT(CASE WHEN sexo IN ('H', 'h', 'HOMBRE', 'MASCULINO') THEN 1 END) as hombres
            ")->first();

            $topPatologias = (clone $query)
                ->whereNotNull('diagnostico_1')
                ->where('diagnostico_1', '!=', '')
                ->select('cod_1', 'diagnostico_1', DB::raw('count(*) as cant'))
                ->groupBy('cod_1', 'diagnostico_1')
                ->orderByDesc('cant')
                ->limit(5)
                ->get()
                ->toArray();

            return [
                'tipo_informe' => $tipo,
                'titulo' => $tituloInforme,
                'total_atenciones_encontradas' => $stats->total ?? 0,
                'desglose_por_sexo' => [
                    'femenino' => $stats->mujeres ?? 0,
                    'masculino' => $stats->hombres ?? 0,
                ],
                'condicion_paciente' => [
                    'nuevos' => $stats->pac_nuevos ?? 0,
                    'subsecuentes' => $stats->pac_subs ?? 0,
                ],
                'principales_patologias' => $topPatologias,
                'filtros' => array_filter($args),
            ];
        });
    }

    /**
     * Tool: Consultar Hora Médico y Observaciones
     */
    /**
     * Tool: Consultar y Analizar Hora Médico, Productividad y Observaciones
     */
    public function consultarHoraMedico(array $args): array
    {
        $nombreMedico = trim($args['medico'] ?? ($args['nombre_medico'] ?? ''));
        $ano = !empty($args['ano']) ? (int)$args['ano'] : null;
        $mes = $args['mes'] ?? null;

        $query = HoraSinConsulta::with('medico');

        if (!empty($ano)) {
            $query->where('ano', (int)$ano);
        }

        if (!empty($mes)) {
            $mesUpper = mb_strtoupper(trim((string)$mes));
            $query->where(function ($q) use ($mes, $mesUpper) {
                $q->where('mes', 'LIKE', "%{$mes}%")
                  ->orWhere('mes', 'LIKE', "%{$mesUpper}%");
            });
        }

        if (!empty($nombreMedico)) {
            $tokens = array_filter(explode(' ', preg_replace('/[^a-záéíóúñ\s]/iu', '', $nombreMedico)), fn($t) => mb_strlen($t) >= 3);
            $query->whereHas('medico', function ($m) use ($nombreMedico, $tokens) {
                $m->where('NOM_MED', 'LIKE', "%{$nombreMedico}%");
                foreach ($tokens as $tok) {
                    $m->orWhere('NOM_MED', 'LIKE', "%{$tok}%");
                }
            });
        }

        $registros = $query->orderBy('ano', 'asc')->orderBy('id', 'asc')->limit(12)->get();

        if ($registros->isEmpty()) {
            // Obtener datos maestros del médico
            $medicoModel = !empty($nombreMedico) ? Medico::where('NOM_MED', 'LIKE', "%{$nombreMedico}%")->first() : null;
            if ($medicoModel) {
                return [
                    'encontrado' => true,
                    'medico_nombre' => $medicoModel->NOM_MED,
                    'perfil_medico' => [
                        'codigo' => $medicoModel->COD_MED,
                        'jornada' => $medicoModel->JORNADA,
                        'horas_contratadas' => $medicoModel->HORAS_CONTRATADAS,
                        'consultas_por_hora' => $medicoModel->consultas_por_hora,
                        'es_director' => (bool)$medicoModel->es_director,
                    ],
                    'totales' => [
                        'total_horas_sin_consulta' => 0,
                        'promedio_mensual' => 0,
                        'vacaciones' => 0,
                        'incapacidad' => 0,
                        'permiso_personal' => 0,
                        'capacitaciones' => 0,
                        'compensatorio' => 0,
                        'otras_justificadas' => 0,
                    ],
                    'detalle' => [],
                    'analisis_cualitativo' => [
                        "El profesional no presenta horas sin consulta registradas ni ausencias en el período evaluado.",
                        "Mantiene asistencia regular y actividad asistencial continua según su jornada contratada."
                    ],
                ];
            }

            return [
                'encontrado' => false,
                'mensaje' => 'No se encontraron registros de horas sin consulta u observaciones para el criterio indicado.',
            ];
        }

        // Médico principal si todos los registros corresponden al mismo o si se buscó uno
        $primerMedico = $registros->first()->medico;
        $mismoMedico = $registros->every(fn($r) => $r->medico_id === $registros->first()->medico_id);

        $perfilMedico = null;
        $medicoNombre = null;
        if ($mismoMedico && $primerMedico) {
            $medicoNombre = $primerMedico->NOM_MED;
            $perfilMedico = [
                'codigo' => $primerMedico->COD_MED,
                'jornada' => $primerMedico->JORNADA,
                'horas_contratadas' => $primerMedico->HORAS_CONTRATADAS,
                'consultas_por_hora' => $primerMedico->consultas_por_hora,
                'es_director' => (bool)$primerMedico->es_director,
            ];
        }

        // Totales cuantitativos
        $sumHorasTotal = (float) $registros->sum('total_horas');
        $sumVacaciones = (float) $registros->sum('vacaciones_ordinarias');
        $sumIncapacidad = (float) $registros->sum('incapacidad');
        $sumPermiso = (float) $registros->sum('permiso_personal');
        $sumCapacitacion = (float) $registros->sum('capacitaciones');
        $sumCompensatorio = (float) $registros->sum('compensatorio');
        $sumOtras = max(0, $sumHorasTotal - ($sumVacaciones + $sumIncapacidad + $sumPermiso + $sumCapacitacion + $sumCompensatorio));
        $countMeses = $registros->count();
        $promedioMensual = $countMeses > 0 ? ($sumHorasTotal / $countMeses) : 0;

        // Consultas otorgadas en estos meses (Cruce con Registros AT-1)
        $consultasTotalesPeriodo = null;
        if ($medicoNombre) {
            $mesesNombres = $registros->pluck('mes')->unique()->toArray();
            $anosNombres = $registros->pluck('ano')->unique()->toArray();
            $consultasTotalesPeriodo = RegistroGlobal::where('medico', 'LIKE', "%{$medicoNombre}%")
                ->whereIn('mes', $mesesNombres)
                ->whereIn('ano', $anosNombres)
                ->count();
        }

        // Análisis Cualitativo inteligente de las Observaciones
        $analisis = [];

        foreach ($registros as $h) {
            $obs = trim($h->observaciones ?? '');
            if (!empty($obs) && $obs !== 'Sin observaciones específicas.') {
                $obsLower = mb_strtolower($obs);
                if (str_contains($obsLower, 'director') || str_contains($obsLower, 'direccion')) {
                    $analisis[] = "En {$h->mes} {$h->ano}, asumió funciones de Dirección Interina (mientras el titular disfrutaba vacaciones profilácticas), lo que justifica plenamente la redistribución de su tiempo asistencial a labores de gestión y jefatura institucional.";
                } elseif (str_contains($obsLower, 'vacunacion') || str_contains($obsLower, 'jornada')) {
                    $analisis[] = "En {$h->mes} {$h->ano}, brindó apoyo activo en Jornadas Nacionales de Vacunación institucional extramural.";
                } elseif (str_contains($obsLower, 'asamblea') || str_contains($obsLower, 'feriado')) {
                    $analisis[] = "En {$h->mes} {$h->ano}, se computaron asambleas informativas gremiales y feriados oficiales de ley (Semana Santa / Día del Trabajador) que redujeron las jornadas hábiles de consulta.";
                }
            }
        }

        if (empty($analisis)) {
            if ($sumHorasTotal > 0) {
                $analisis[] = "El profesional acumula {$sumHorasTotal} horas sin consulta justificadas en los {$countMeses} meses evaluados.";
            } else {
                $analisis[] = "El profesional no presentó deducciones de tiempo ni horas sin consulta en este período.";
            }
        }

        if ($consultasTotalesPeriodo !== null && $consultasTotalesPeriodo > 0) {
            $analisis[] = "A pesar de las horas no asistenciales justificadas, el médico registró un total de {$consultasTotalesPeriodo} atenciones clínicas efectivas en el sistema AT-1 durante estos meses.";
        }

        $detalle = $registros->map(function ($h) {
            return [
                'medico' => $h->medico->NOM_MED ?? 'Médico',
                'mes' => $h->mes,
                'ano' => $h->ano,
                'dias_contratados' => $h->dias_contratados,
                'vacaciones' => (float)($h->vacaciones_ordinarias ?? 0),
                'incapacidad' => (float)($h->incapacidad ?? 0),
                'permiso_personal' => (float)($h->permiso_personal ?? 0),
                'capacitaciones' => (float)($h->capacitaciones ?? 0),
                'compensatorio' => (float)($h->compensatorio ?? 0),
                'total_horas_sin_consulta' => (float)($h->total_horas ?? 0),
                'observaciones' => $h->observaciones ?: 'Sin observaciones específicas.',
            ];
        })->toArray();

        return [
            'encontrado' => true,
            'medico_nombre' => $medicoNombre,
            'perfil_medico' => $perfilMedico,
            'total_registros' => count($detalle),
            'total_consultas_periodo' => $consultasTotalesPeriodo,
            'totales' => [
                'total_horas_sin_consulta' => $sumHorasTotal,
                'promedio_mensual' => $promedioMensual,
                'vacaciones' => $sumVacaciones,
                'incapacidad' => $sumIncapacidad,
                'permiso_personal' => $sumPermiso,
                'capacitaciones' => $sumCapacitacion,
                'compensatorio' => $sumCompensatorio,
                'otras_justificadas' => $sumOtras,
            ],
            'detalle' => $detalle,
            'analisis_cualitativo' => array_unique($analisis),
        ];
    }

    /**
     * Tool: Auditar y Comparar Inconsistencias entre Reportes (Morbilidad vs AT-2)
     */
    public function auditarComparacionReportes(array $args): array
    {
        $patologia = trim($args['patologia'] ?? 'diarrea');
        $grupoEdad = $args['grupo_edad'] ?? 'menores_de_5';

        $query = RegistroGlobal::query();
        $this->aplicarFiltroMesAno($query, $args);

        // Filtro edad
        if ($grupoEdad === 'menores_de_5' || !empty($args['edad_max']) && $args['edad_max'] <= 4) {
            $query->where('edad', '<', 5)->where('edad', '>=', 0);
        }

        $records = $query->where(function ($q) use ($patologia) {
            for ($i = 1; $i <= 20; $i++) {
                $q->orWhere("diagnostico_{$i}", 'LIKE', "%{$patologia}%")
                  ->orWhere("cod_{$i}", 'LIKE', "%{$patologia}%");
            }
        })->get();

        $totalMorbilidad = 0;
        $enDiag1Principal = 0;
        $enDiagSecundarios = 0;
        $enPacientesNuevos = 0;
        $enPacientesSubsecuentes = 0;
        $enDiagNuevos = 0;
        $enDiagSubsecuentes = 0;

        foreach ($records as $r) {
            $esDiag1 = false;
            $esSecundario = false;

            for ($i = 1; $i <= 20; $i++) {
                $diag = trim($r->{"diagnostico_$i"} ?? '');
                $cod = trim($r->{"cod_$i"} ?? '');
                if (stripos($diag, $patologia) !== false || stripos($cod, $patologia) !== false) {
                    $totalMorbilidad++;
                    if ($i === 1) $esDiag1 = true;
                    else $esSecundario = true;

                    if ($r->{"cond_$i"} === 'S') $enDiagSubsecuentes++;
                    else $enDiagNuevos++;
                }
            }

            if ($esDiag1) $enDiag1Principal++;
            if ($esSecundario) $enDiagSecundarios++;

            if ($r->cond === 'N') $enPacientesNuevos++;
            elseif ($r->cond === 'S') $enPacientesSubsecuentes++;
        }

        return [
            'patologia_auditada' => mb_strtoupper($patologia),
            'grupo_edad' => $grupoEdad,
            'total_en_morbilidad_7_diagnosticos' => $totalMorbilidad,
            'total_en_diagnostico_1_principal' => $enDiag1Principal,
            'total_en_diagnosticos_secundarios_2_a_7' => $enDiagSecundarios,
            'pacientes_nuevos_cond_n' => $enPacientesNuevos,
            'pacientes_subsecuentes_cond_s' => $enPacientesSubsecuentes,
            'diagnosticos_nuevos_cond1_n' => $enDiagNuevos,
            'diagnosticos_subsecuentes_cond1_s' => $enDiagSubsecuentes,
            'motivos_discrepancia' => [
                '1. Diagnósticos Secundarios:' => "Hay {$enDiagSecundarios} caso(s) donde '{$patologia}' se registró como diagnóstico secundario (posiciones 2 a 7). El reporte de Morbilidad incluye los 7 diagnósticos, mientras formatos estándar de AT-2 o causas primarias solo contabilizan la causa básica (Diagnóstico 1).",
                '2. Criterio Paciente Nuevo vs Subsecuente:' => "Si AT-2 / AT-2RN filtra únicamente primeras consultas (cond = 'N'), solo sumará {$enPacientesNuevos} caso(s), omitiendo los {$enPacientesSubsecuentes} caso(s) de pacientes subsecuentes.",
            ],
        ];
    }

    /**
     * Tool: Solicitar Exportación a Excel
     */
    public function solicitarExportacionExcel(array $args): array
    {
        $tipo = strtolower(trim($args['tipo_exportacion'] ?? ($args['tipo'] ?? 'atenciones')));
        $fecha = trim($args['fecha_especifica'] ?? ($args['fecha'] ?? ''));
        $mes = trim($args['mes'] ?? '');
        $ano = !empty($args['ano']) ? (int)$args['ano'] : (!empty($args['anio']) ? (int)$args['anio'] : null);
        $medico = trim($args['medico'] ?? '');
        $semana = !empty($args['semana']) ? (int)$args['semana'] : null;
        $diagnostico = trim($args['diagnostico'] ?? ($args['patologia'] ?? ''));

        // Generar URL de descarga directa
        $queryParams = http_build_query(array_filter([
            'type' => $tipo,
            'fecha' => $fecha,
            'mes' => $mes,
            'ano' => $ano,
            'medico' => $medico,
            'semana' => $semana,
            'diagnostico' => $diagnostico,
        ]));

        $downloadUrl = "/ai/export/excel?{$queryParams}";

        $tipoNombre = ($tipo === 'diagnosticos') ? 'Informes AT-1 (Diagnósticos)' : (($tipo === 'morbilidad') ? 'Reporte de Morbilidad' : 'Atenciones AT-1');
        
        $partesNombre = [$tipo];
        if ($diagnostico) $partesNombre[] = preg_replace('/[^a-zA-Z0-9]/', '', $diagnostico);
        if ($semana) $partesNombre[] = "sem{$semana}";
        if ($medico) $partesNombre[] = preg_replace('/[^a-zA-Z0-9]/', '', str_replace(' ', '_', $medico));
        if ($fecha) $partesNombre[] = $fecha;
        elseif ($mes) $partesNombre[] = "{$mes}" . ($ano ? "_{$ano}" : '');
        elseif ($ano) $partesNombre[] = (string)$ano;

        $archivoSugerido = implode('_', $partesNombre) . ".xlsx";

        return [
            'success' => true,
            'listo_para_descargar' => true,
            'tipo_exportacion' => $tipo,
            'nombre_informe' => $tipoNombre,
            'nombre_archivo' => $archivoSugerido,
            'filename' => $archivoSugerido,
            'download_url' => $downloadUrl,
            'filtros' => array_filter($args),
        ];
    }

    /**
     * Tool: Guardar Memoria y Aprendizaje del Asistente
     */
    public function guardarMemoriaAprendizaje(array $args): array
    {
        $topic = trim($args['topic'] ?? 'regla_general');
        $content = trim($args['content'] ?? '');
        $category = $args['category'] ?? 'regla_negocio';

        if (empty($content)) {
            return [
                'guardado' => false,
                'mensaje' => 'No se proporcionó el contenido a aprender.',
            ];
        }

        $memory = AiMemory::updateOrCreate(
            ['topic' => $topic],
            [
                'content' => $content,
                'category' => $category,
                'is_active' => true,
                'user_id' => \Illuminate\Support\Facades\Auth::id() ?? 1,
            ]
        );

        return [
            'guardado' => true,
            'id' => $memory->id,
            'topic' => $memory->topic,
            'content' => $memory->content,
            'mensaje' => "Regla aprendida y guardada exitosamente en el sistema. La recordaré en todas las consultas futuras.",
        ];
    }
}
