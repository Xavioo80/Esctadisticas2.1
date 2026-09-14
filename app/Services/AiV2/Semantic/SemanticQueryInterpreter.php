<?php

namespace App\Services\AiV2\Semantic;

use App\DTO\SemanticQuery;
use App\Services\AiV2\Memory\ConversationMemory;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Capa de Traducción Semántica (Query Understanding)
 *
 * Normaliza lenguaje ambiguo, errores de ortografía y seguimiento de hilo
 * en un DTO estructurado antes de consultar la base de datos.
 */
class SemanticQueryInterpreter
{
    protected ?string $apiKey;
    protected string $model;
    protected array $fallbackModels;

    public function __construct()
    {
        $this->apiKey = config('services.gemini.key') ?? env('GEMINI_API_KEY');
        $this->model = config('services.gemini.model') ?? env('GEMINI_MODEL', 'gemini-3-flash-preview');
        $this->fallbackModels = [
            'gemini-3-flash-preview',
            'gemini-3.1-flash-lite',
            'gemini-3.6-flash',
            'gemini-1.5-flash'
        ];
    }

    /**
     * Traduce la consulta del usuario a un SemanticQuery estructurado.
     */
    public function interpret(string $prompt, ?ConversationMemory $memory = null): SemanticQuery
    {
        $clean = mb_strtolower(trim($prompt));
        $context = $memory ? $memory->getContextWindow(4) : [];

        // 1. Detección Rápida Local (0ms) para términos y patrones comunes conocidos
        $local = $this->fastLocalInterpretation($clean, $context);
        if ($local !== null && $local->confianza >= 0.9) {
            return $local;
        }

        // 2. Si la consulta es ambigua o con lenguaje complejo, usar Structured Outputs de Gemini
        if (!empty($this->apiKey)) {
            try {
                $cloud = $this->interpretWithGeminiStructuredOutput($prompt, $context);
                if ($cloud !== null) {
                    return $cloud;
                }
            } catch (\Throwable $e) {
                Log::warning("SemanticQueryInterpreter: Error en Gemini Structured Output: " . $e->getMessage());
            }
        }

        // Fallback a la mejor inferencia local
        return $local ?: new SemanticQuery();
    }

    /**
     * Motor de normalización rápida local (0ms de latencia)
     */
    protected function fastLocalInterpretation(string $clean, array $context): ?SemanticQuery
    {
        $query = new SemanticQuery();

        // Extraer contexto del hilo previo
        $prevPathology = null;
        $prevTopic = null;
        $prevYear = 2026;
        $prevMonth = null;
        $prevDoctor = null;

        foreach ($context as $msg) {
            $c = mb_strtolower($msg['content'] ?? '');
            if (str_contains($c, 'dengue')) $prevPathology = 'DENGUE';
            elseif (str_contains($c, 'resfri') || str_contains($c, 'gripe')) $prevPathology = 'RESFRIADO COMUN';
            elseif (str_contains($c, 'diarrea')) $prevPathology = 'DIARREA';
            elseif (str_contains($c, 'hipertens')) $prevPathology = 'HIPERTENSION ARTERIAL';
            elseif (str_contains($c, 'diabet')) $prevPathology = 'DIABETES';

            if (str_contains($c, 'hora médico') || str_contains($c, 'hora medico')) $prevTopic = 'hora_medico';
            elseif (str_contains($c, 'rendimiento')) $prevTopic = 'rendimientos';
            elseif (str_contains($c, 'horas sin consulta') || str_contains($c, 'hsc')) $prevTopic = 'hsc';

            if (preg_match('/\b(202[0-9])\b/', $c, $ym)) $prevYear = (int)$ym[1];

            $mesesNombres = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
            foreach ($mesesNombres as $mNom) {
                if (preg_match('/\b' . $mNom . '\b/iu', $c)) {
                    $prevMonth = strtoupper($mNom);
                }
            }
        }

        // A. Detección de Continuación de Hilo Temporal ("ahora en junio", "y en julio", "en mayo")
        if (preg_match('/^(?:ahora\s+(?:en|para)|y\s+(?:en|para)|en|para|qu[eé]\s+tal\s+(?:en|para)|y|pero\s+en)?\s*(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?:\s+(?:del?\s+)?(202[0-9]))?[\s\.,?!]*$/iu', $clean, $mMonth)) {
            $query->es_continuacion_hilo = true;
            $query->mes = strtoupper($mMonth[1]);
            $query->ano = !empty($mMonth[2]) ? (int)$mMonth[2] : $prevYear;

            if ($prevPathology === 'DENGUE') {
                $query->intencion = 'dengue_desglose_clinico';
                $query->patologia = 'DENGUE';
                $query->explicacion = "Desglose clínico de dengue continuando en {$query->mes} {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            } elseif ($prevTopic === 'hora_medico') {
                $query->intencion = 'informe_hora_medico';
                $query->explicacion = "Informe de hora médico continuando en {$query->mes} {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            } elseif ($prevTopic === 'rendimientos') {
                $query->intencion = 'informe_rendimiento_medico';
                $query->explicacion = "Rendimientos médicos continuando en {$query->mes} {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            } elseif ($prevTopic === 'hsc') {
                $query->intencion = 'informe_hsc';
                $query->explicacion = "Informe de horas sin consulta continuando en {$query->mes} {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            } elseif ($prevPathology) {
                $query->intencion = 'patologia_por_mes';
                $query->patologia = $prevPathology;
                $query->explicacion = "Casos de {$prevPathology} en {$query->mes} {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            }
        }

        // B. Detección de Patología Desglosada por Mes ("cuantos resfriados comunes hay por mes en el 2026")
        $patologias = [
            'resfri' => ['RESFRIADO COMUN', '52'],
            'resfrio' => ['RESFRIADO COMUN', '52'],
            'gripe' => ['RESFRIADO COMUN', '52'],
            'catarro' => ['RESFRIADO COMUN', '52'],
            'dengue' => ['DENGUE', '330-332'],
            'diarrea' => ['DIARREA Y GASTROENTERITIS', '009'],
            'hipertens' => ['HIPERTENSION ARTERIAL', 'I10'],
            'presion alta' => ['HIPERTENSION ARTERIAL', 'I10'],
            'diabet' => ['DIABETES MELLITUS', 'E14'],
            'asucar' => ['DIABETES MELLITUS', 'E14'],
            'neumon' => ['NEUMONIA', 'J18'],
            'asma' => ['ASMA', 'J45'],
            'parasit' => ['PARASITOSIS INTESTINAL', '127'],
            'faringit' => ['FARINGITIS AGUDA', '462'],
            'amigdalit' => ['AMIGDALITIS AGUDA', '463']
        ];

        $esPorMes = preg_match('/(?:por\s+cada\s+mes|por\s+mes|cada\s+mes|mensual|mes\s+a\s+mes|en\s+qu[eé]\s+mes|cu[aá]l\s+mes|meses)/iu', $clean);
        $esPorMedico = preg_match('/(?:qui[eé]n|qui[eé]nes|qu[eé]\s+m[eé]dico|qu[eé]\s+doctor|cu[aá]l\s+m[eé]dico|cu[aá]l\s+doctor|por\s+m[eé]dico|por\s+doctor|por\s+cada\s+m[eé]dico|por\s+cada\s+doctor|por\s+profesional|por\s+m[eé]dicos|atendido\s+por|m[eé]dico\s+con\s+m[aá]s|doctor\s+con\s+m[aá]s)/iu', $clean);
        $esPorColonia = preg_match('/(?:d[oó]nde|en\s+d[oó]nde|qu[eé]\s+colonia|cu[aá]l\s+colonia|en\s+qu[eé]\s+colonia|por\s+colonia|por\s+barrio|en\s+qu[eé]\s+colonias|distribuci[oó]n\s+por\s+colonia|por\s+comunidad|colonias\s+con\s+m[aá]s)/iu', $clean);

        // Detectar mes explícito en la consulta (ej: "de mayo", "en junio")
        $mesesNombres = [
            'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
            'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
        ];
        foreach ($mesesNombres as $mNom) {
            if (preg_match('/\b' . $mNom . '\b/iu', $clean)) {
                $query->mes = strtoupper($mNom);
                break;
            }
        }

        // Extraer Semana Epidemiológica si se especificó
        $semanaDetectada = null;
        if (preg_match('/\b(?:semana|se)\s*(\d+)\b/iu', $clean, $mSe)) {
            $semanaDetectada = (int)$mSe[1];
        }

        // B. Detección de Patología Desglosada (con tolerancia a faltas ortográficas mediante similar_text y Levenshtein)
        $patologiaEncontrada = null;

        // Lista de formas canónicas para cotejar errores ortográficos
        $formasCanonicas = [
            'neumonia' => ['NEUMONIA', 'J18'],
            'neumonias' => ['NEUMONIA', 'J18'],
            'resfriado' => ['RESFRIADO COMUN', '52'],
            'resfriados' => ['RESFRIADO COMUN', '52'],
            'gripe' => ['RESFRIADO COMUN', '52'],
            'gripes' => ['RESFRIADO COMUN', '52'],
            'dengue' => ['DENGUE', '330-332'],
            'dengues' => ['DENGUE', '330-332'],
            'diarrea' => ['DIARREA Y GASTROENTERITIS', '009'],
            'diarreas' => ['DIARREA Y GASTROENTERITIS', '009'],
            'hipertension' => ['HIPERTENSION ARTERIAL', 'I10'],
            'diabetes' => ['DIABETES MELLITUS', 'E14'],
            'asma' => ['ASMA', 'J45'],
            'parasitos' => ['PARASITOSIS INTESTINAL', '127'],
            'parasitosis' => ['PARASITOSIS INTESTINAL', '127'],
            'faringitis' => ['FARINGITIS AGUDA', '462'],
            'amigdalitis' => ['AMIGDALITIS AGUDA', '463']
        ];

        // 1. Coincidencia directa por prefijo / trigger
        foreach ($patologias as $trigger => $info) {
            if (str_contains($clean, $trigger)) {
                $patologiaEncontrada = $info;
                break;
            }
        }

        // 2. Si no hubo coincidencia exacta, buscar similitud fonética/ortográfica (ej: "neumnias" -> 87.5% similar a "neumonia")
        if (!$patologiaEncontrada) {
            $palabras = preg_split('/[^\p{L}\p{N}]+/u', $clean);
            foreach ($palabras as $p) {
                if (mb_strlen($p) < 4) continue;
                foreach ($formasCanonicas as $canonica => $info) {
                    similar_text($p, $canonica, $pct);
                    $dist = levenshtein($p, $canonica);
                    if ($dist <= 2 || $pct >= 75.0) {
                        $patologiaEncontrada = $info;
                        break 2;
                    }
                }
            }
        }

        if ($patologiaEncontrada) {
            $query->patologia = $patologiaEncontrada[0];
            $query->codigo_cie10 = $patologiaEncontrada[1];

            if (preg_match('/\b(202[0-9])\b/', $clean, $ym)) {
                $query->ano = (int)$ym[1];
            } else {
                $query->ano = $prevYear ?: (int)date('Y');
            }

            // 1. Desglose de patología por semana epidemiológica (ej: "neumnias de la semana 10")
            if ($semanaDetectada !== null) {
                $query->semana = $semanaDetectada;
                $query->intencion = 'patologia_por_semana';
                $query->explicacion = "Casos de {$patologiaEncontrada[0]} en la semana epidemiológica {$semanaDetectada}";
                $query->confianza = 1.0;
                return $query;
            }

            // 2. Desglose de patología por cada médico
            if ($esPorMedico) {
                $query->intencion = 'patologia_por_medico';
                $query->explicacion = "Casos de {$patologiaEncontrada[0]} desglosados por cada médico" . ($query->mes ? " en {$query->mes}" : "") . " {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            }

            // 3. Desglose de patología por cada mes (evolución mensual)
            if ($esPorMes) {
                $query->intencion = 'patologia_por_mes';
                $query->explicacion = "Evolución mensual de {$patologiaEncontrada[0]} en el año {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            }

            // 4. Desglose de patología por colonia
            if ($esPorColonia) {
                $query->intencion = 'patologia_por_colonia';
                $query->explicacion = "Casos de {$patologiaEncontrada[0]} distribuidos por colonia" . ($query->mes ? " en {$query->mes}" : "") . " {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            }

            // 5. Si pide dengue sin especificar por mes ni médico
            if (str_contains($patologiaEncontrada[0], 'DENGUE')) {
                $query->intencion = 'dengue_desglose_clinico';
                $query->explicacion = "Desglose clínico de Dengue (DSSA, DCSA, DG)";
                $query->confianza = 1.0;
                return $query;
            }

            // Por defecto para una patología sin periodo específico: resumen por mes
            $query->intencion = 'patologia_por_mes';
            $query->explicacion = "Casos de {$patologiaEncontrada[0]} por mes";
            $query->confianza = 0.95;
            return $query;
        }

        // C. Solicitud de Excel del tema anterior ("dame eso en una tabla de excel", "descargar en excel")
        if (preg_match('/(?:dame\s+(?:eso|esto)\s+en\s+(?:una\s+)?tabla\s+de\s+excel|tabla\s+(?:de\s+)?excel|descargar\s+en\s+excel|exportar\s+a\s+excel|en\s+excel)/iu', $clean)) {
            $query->es_continuacion_hilo = true;
            $query->formato = 'excel';
            $query->patologia = $prevPathology;
            $query->mes = $prevMonth;
            $query->ano = $prevYear;
            $query->intencion = $prevTopic ?: ($prevPathology ? 'patologia_por_mes' : 'atenciones_por_mes');
            $query->explicacion = "Exportación a Excel de la consulta previa";
            $query->confianza = 1.0;
            return $query;
        }

        return null;
    }

    /**
     * Traducción Semántica con Gemini Structured Outputs
     */
    protected function interpretWithGeminiStructuredOutput(string $prompt, array $context): ?SemanticQuery
    {
        $systemPrompt = <<<SYS
Eres la Capa de Traducción Semántica (Query Understanding) de un Sistema Hospitalario en Laravel.
Tu trabajo es interpretar la pregunta del usuario (que puede tener errores ortográficos, lenguaje coloquial o referencias al mensaje anterior) y devolver estrictamente un objeto JSON normalizado.

DICCIONARIO DE INTENCIONES:
- 'patologia_por_mes': Si consulta casos de una enfermedad específica (resfriado, dengue, diarrea, hipertensión, etc.) por mes / mensual.
- 'dengue_desglose_clinico': Si consulta dengue, sospechas de dengue o subtipos de dengue en un mes/año.
- 'hora_medico': Si consulta informe de hora médico, horas contratadas vs cumplidas.
- 'rendimientos': Si consulta productividad médica o rendimiento porcentual.
- 'hsc': Si consulta horas sin consulta, vacaciones o permisos.
- 'morbilidad': Si consulta causas de morbilidad o top enfermedades.
- 'atenciones_por_mes': ÚNICAMENTE si consulta el total general de consultas o atenciones de todas las enfermedades por mes.
- 'buscar_paciente': Si busca por nombre, expediente o DNI.

REGLAS DE ORO:
1. Si el usuario pregunta "cuantos resfriados comunes hay por mes en el 2026", la intención es 'patologia_por_mes', patologia: 'RESFRIADO COMUN', codigo_cie10: '52', ano: 2026. ¡NUNCA 'atenciones_por_mes'!
2. Si el usuario escribe una frase de seguimiento como "ahora en junio" o "y en julio", detecta que es_continuacion_hilo=true, hereda la patología del historial y asigna mes='JUNIO'.
3. Normaliza errores como "resfriaos", "dengues", "presion", "asucar".
SYS;

        $modelsToTry = array_unique(array_merge([$this->model], $this->fallbackModels));

        $schema = [
            'type' => 'OBJECT',
            'properties' => [
                'intencion' => [
                    'type' => 'STRING',
                    'enum' => [
                        'patologia_por_mes',
                        'patologia_por_semana',
                        'patologia_por_medico',
                        'patologia_por_colonia',
                        'dengue_desglose_clinico',
                        'hora_medico',
                        'rendimientos',
                        'hsc',
                        'morbilidad',
                        'atenciones_por_mes',
                        'buscar_paciente',
                        'exportar_excel',
                        'desconocido'
                    ]
                ],
                'patologia' => ['type' => 'STRING'],
                'codigo_cie10' => ['type' => 'STRING'],
                'ano' => ['type' => 'INTEGER'],
                'mes' => ['type' => 'STRING'],
                'semana' => ['type' => 'INTEGER'],
                'medico' => ['type' => 'STRING'],
                'colonia' => ['type' => 'STRING'],
                'condicion' => ['type' => 'STRING', 'enum' => ['N', 'S', 'TODOS']],
                'sexo' => ['type' => 'STRING', 'enum' => ['M', 'H', 'TODOS']],
                'es_continuacion_hilo' => ['type' => 'BOOLEAN'],
                'formato' => ['type' => 'STRING', 'enum' => ['tabla', 'resumen', 'excel']],
                'explicacion' => ['type' => 'STRING']
            ],
            'required' => ['intencion', 'explicacion']
        ];

        foreach ($modelsToTry as $targetModel) {
            try {
                $response = Http::timeout(10)
                    ->withHeaders(['Content-Type' => 'application/json'])
                    ->post("https://generativelanguage.googleapis.com/v1beta/models/{$targetModel}:generateContent?key={$this->apiKey}", [
                        'systemInstruction' => [
                            'parts' => [['text' => $systemPrompt]]
                        ],
                        'contents' => [
                            [
                                'role' => 'user',
                                'parts' => [['text' => "Historial reciente: " . json_encode($context, JSON_UNESCAPED_UNICODE) . "\nConsulta del usuario: " . $prompt]]
                            ]
                        ],
                        'generationConfig' => [
                            'responseMimeType' => 'application/json',
                            'responseSchema' => $schema
                        ]
                    ]);

                if ($response->successful()) {
                    $text = $response->json('candidates.0.content.parts.0.text');
                    $data = json_decode($text, true);
                    if (is_array($data) && isset($data['intencion'])) {
                        return SemanticQuery::fromArray($data);
                    }
                }
            } catch (\Throwable $e) {
                Log::warning("SemanticQueryInterpreter: fallo con {$targetModel}: " . $e->getMessage());
                continue;
            }
        }

        return null;
    }
}
