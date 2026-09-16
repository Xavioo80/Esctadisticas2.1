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
    public function interpret(string $prompt, ?ConversationMemory $memory = null, ?array $customContext = null): SemanticQuery
    {
        $clean = mb_strtolower(trim($prompt));
        $context = $memory ? $memory->getContextWindow(4) : ($customContext ?? []);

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

        // 0. Detección de Continuación de Formato Específico (Gráficos / Excel del turno anterior)
        $esPeticionGrafico = (bool)preg_match('/^[¿¡]?(?:(?:por\s+favor\s+)?(?:mostrar?|mu[eé]strame|ver|ver\s+en|generar?|dame|dibuja(?:r|me)?|hacer?)\s*(?:en\s+|un\s+|los\s+|las\s+)?gr[aá]fic[ao]s?|gr[aá]fic[ao]s?|en\s+gr[aá]fic[ao]s?)[\s\.,?!¿¡]*$/iu', $clean);
        $esPeticionExcel = (bool)preg_match('/^[¿¡]?(?:(?:por\s+favor\s+)?(?:descarga(?:r|me)?|b[aá]ja(?:r|me)?|exporta(?:r|me)?|dame)\s*(?:en\s+|el\s+|la\s+tabla\s+en\s+)?(?:excel|xlsx)|descargar\s+(?:en\s+)?excel|excel|en\s+excel)[\s\.,?!¿¡]*$/iu', $clean);

        if ($esPeticionGrafico || $esPeticionExcel) {
            $prevSq = null;
            if (isset($context['last_semantic_query']) && is_array($context['last_semantic_query'])) {
                $prevSq = SemanticQuery::fromArray($context['last_semantic_query']);
            }
            if ($prevSq && !empty($prevSq->intencion)) {
                $inherited = clone $prevSq;
                $inherited->es_continuacion_hilo = true;
                if ($esPeticionGrafico) {
                    $inherited->solicita_grafico = true;
                    $inherited->formato = 'grafico';
                    $inherited->explicacion = "Generación de gráficos estadísticos para la consulta previa de {$inherited->patologia}";
                }
                if ($esPeticionExcel) {
                    $inherited->solicita_excel = true;
                    $inherited->formato = 'excel';
                    $inherited->explicacion = "Descarga de archivo Excel para la consulta previa de {$inherited->patologia}";
                }
                $inherited->confianza = 1.0;
                return $inherited;
            }
        }

        // Extraer contexto del hilo previo
        $prevPathology = null;
        $prevCie = null;
        $prevTopic = null;
        $prevYear = 2026;
        $prevMonth = null;
        $prevDoctor = null;

        foreach ($context as $msg) {
            $c = mb_strtolower($msg['content'] ?? '');
            if (str_contains($c, 'dengue')) { $prevPathology = 'DENGUE'; $prevCie = '330'; }
            elseif (str_contains($c, 'resfri') || str_contains($c, 'gripe')) { $prevPathology = 'RESFRIO COMUN'; $prevCie = '52'; }
            elseif (str_contains($c, 'diarrea') || str_contains($c, 'gastroent')) { $prevPathology = 'DIARREAS'; $prevCie = '4'; }
            elseif (str_contains($c, 'hipertens')) { $prevPathology = 'HIPERTENSION ARTERIAL'; $prevCie = '55'; }
            elseif (str_contains($c, 'diabet') || str_contains($c, 'azucar') || str_contains($c, 'asucar')) { $prevPathology = 'DIABETES'; $prevCie = '30'; }
            elseif (str_contains($c, 'neumon')) { $prevPathology = 'NEUMONIAS'; $prevCie = '47'; }
            elseif (str_contains($c, 'asma')) { $prevPathology = 'ASMA BRONQUIAL'; $prevCie = '49'; }
            elseif (str_contains($c, 'parasit')) { $prevPathology = 'PARASITOSIS INTESTINAL'; $prevCie = '127'; }
            elseif (str_contains($c, 'faringit')) { $prevPathology = 'FARINGITIS'; $prevCie = '51'; }
            elseif (str_contains($c, 'amigdalit')) { $prevPathology = 'FARINGOAMIGDALITIS'; $prevCie = '48'; }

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

            if (preg_match('/\b(?:dr\.?|dra\.?|doctora?|m[eé]dico)\s+([a-záéíóúñ\s]+)/iu', $c, $mMed)) {
                $rawMed = trim(preg_split('/(?:\s+en\s+|\s+de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)|[,\.\|])/iu', $mMed[1])[0] ?? '');
                if (mb_strlen($rawMed) >= 3) {
                    $prevDoctor = $rawMed;
                }
            }
        }

        // A.0 Detección de Continuación con Rango de Meses ("de enero a mayo", "enero hasta mayo", "desde enero a mayo", "entre enero y mayo")
        $mesesCanonicos = [
            1 => 'ENERO', 2 => 'FEBRERO', 3 => 'MARZO', 4 => 'ABRIL',
            5 => 'MAYO', 6 => 'JUNIO', 7 => 'JULIO', 8 => 'AGOSTO',
            9 => 'SEPTIEMBRE', 10 => 'OCTUBRE', 11 => 'NOVIEMBRE', 12 => 'DICIEMBRE'
        ];
        $mesesAliases = [
            'enero' => 1, 'febrero' => 2, 'marzo' => 3, 'abril' => 4,
            'mayo' => 5, 'junio' => 6, 'julio' => 7, 'agosto' => 8,
            'septiembre' => 9, 'setiembre' => 9, 'octubre' => 10, 'noviembre' => 11, 'diciembre' => 12
        ];
        $mesesPattern = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre';
        $rangoSeguimientoPattern = '/^[¿¡]?(?:ahora\s+(?:en|para)|y\s+(?:en|para)|en|para|qu[eé]\s+tal\s+(?:en|para)|y|pero\s+en|solo\s+(?:el\s+)?(?:mes\s+de\s+)?|[uú]nicamente\s+(?:el\s+)?(?:mes\s+de\s+)?|del\s+mes\s+de\s+)?\s*(?:(?:(?:(?:en\s+el\s+)?(?:periodo|rango)(?:\s+de\s+meses|\s+de)?|desde|del?|de|entre|meses\s+de)\s+)?(?:(?:el\s+|los\s+)?mes(?:es)?\s+de\s+)?(' . $mesesPattern . ')\s*(?:hasta|al?|a|y|-|\/)\s*(?:(?:el\s+|los\s+)?mes(?:es)?\s+de\s+)?(' . $mesesPattern . '))\b(?:\s+(?:del?\s+)?(202[0-9]))?[\s\.,?!¿¡]*$/iu';

        if (preg_match($rangoSeguimientoPattern, $clean, $mRange)) {
            $m1Nom = strtolower(trim($mRange[1]));
            $m2Nom = strtolower(trim($mRange[2]));
            if (isset($mesesAliases[$m1Nom], $mesesAliases[$m2Nom])) {
                $numInicio = $mesesAliases[$m1Nom];
                $numFin = $mesesAliases[$m2Nom];
                $expandedMonths = [];
                if ($numInicio <= $numFin) {
                    for ($i = $numInicio; $i <= $numFin; $i++) $expandedMonths[] = $mesesCanonicos[$i];
                } else {
                    for ($i = $numInicio; $i <= 12; $i++) $expandedMonths[] = $mesesCanonicos[$i];
                    for ($i = 1; $i <= $numFin; $i++) $expandedMonths[] = $mesesCanonicos[$i];
                }

                $query->es_continuacion_hilo = true;
                $query->meses = $expandedMonths;
                $query->mes = $expandedMonths[0];
                $query->ano = !empty($mRange[3]) ? (int)$mRange[3] : $prevYear;

                $rangoLabel = ucfirst(strtolower($m1Nom)) . " a " . ucfirst(strtolower($m2Nom));

                if ($prevPathology === 'DENGUE') {
                    $query->intencion = 'dengue_desglose_clinico';
                    $query->patologia = 'DENGUE';
                    $query->explicacion = "Desglose clínico de dengue en rango {$rangoLabel} {$query->ano}";
                    $query->confianza = 1.0;
                    return $query;
                } elseif ($prevPathology) {
                    $query->intencion = 'patologia_por_mes';
                    $query->patologia = $prevPathology;
                    $query->codigo_cie10 = $prevCie;
                    $query->explicacion = "Casos de {$prevPathology} en rango {$rangoLabel} {$query->ano}";
                    $query->confianza = 1.0;
                    return $query;
                } else {
                    $query->intencion = 'atenciones_por_mes';
                    $query->explicacion = "Atenciones médicas en rango {$rangoLabel} {$query->ano}";
                    $query->confianza = 0.95;
                    return $query;
                }
            }
        }

        // A.0.1 Detección de Continuación Todo el Año ("todo el año", "ver atenciones de todo el año", "anual", "de todo el año")
        $esTodoElAno = (bool)preg_match('/\b(?:(?:ver\s+)?(?:atenciones|consultas|casos|rendimiento|informes?)?\s*(?:de\s+|en\s+|para\s+)?(?:todo\s+el\s+a[ñn]o|a[ñn]o\s+completo|todos\s+los\s+meses|por\s+cada\s+mes\s+del\s+a[ñn]o|durante\s+el\s+a[ñn]o|a\s+lo\s+largo\s+del\s+a[ñn]o)|todo\s+el\s+a[ñn]o|a[ñn]o\s+completo|anual(?:es)?|todos\s+los\s+meses|por\s+cada\s+mes\s+del\s+a[ñn]o)\b/iu', $clean);
        if ($esTodoElAno) {
            $query->es_continuacion_hilo = true;
            $query->meses = array_values($mesesCanonicos);
            $query->mes = null;
            $query->ano = $prevYear ?: (int)date('Y');
            if ($prevDoctor) {
                $query->medico = $prevDoctor;
            }

            if ($prevPathology === 'DENGUE') {
                $query->intencion = 'dengue_desglose_clinico';
                $query->patologia = 'DENGUE';
                $query->explicacion = "Desglose clínico de dengue de todo el año {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            } elseif ($prevPathology) {
                $query->intencion = 'patologia_por_mes';
                $query->patologia = $prevPathology;
                $query->codigo_cie10 = $prevCie;
                $query->explicacion = "Casos de {$prevPathology} de todo el año {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            } elseif ($prevTopic === 'rendimientos') {
                $query->intencion = 'informe_rendimiento_medico';
                $query->explicacion = "Rendimiento médico de todo el año {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            } else {
                $query->intencion = 'atenciones_por_mes';
                $query->explicacion = "Total de atenciones médicas de todo el año {$query->ano}" . (!empty($query->medico) ? " para {$query->medico}" : "");
                $query->confianza = 1.0;
                return $query;
            }
        }

        // A.0.2 Detección de Top / Ranking / Reglas Condicionales Estilo Excel de Morbilidad y Diagnósticos
        // Ej: "top 10 causas de morbilidad", "diagnósticos con más de 500 casos", "diagnósticos entre 100 y 300 casos", "por encima del promedio", "10 menos frecuentes"
        $esReglaCondicional = (bool)preg_match('/(?:mayor(?:es)?\s+(?:que|a)|m[aá]s\s+de|>\s*\d+|menor(?:es)?\s+(?:que|a)|menos\s+de|<\s*\d+|entre\s+\d+\s+y\s+\d+|de\s+\d+\s+a\s+\d+\s+casos|igual\s+(?:a|=)|por\s+encima\s+del?\s+(?:promedio|media)|por\s+debajo\s+del?\s+(?:promedio|media)|superiores?\s+al?\s+promedio|inferiores?\s+al?\s+promedio|[uú]ltim[oa]s?\s*(?:\d+)?|bottom\s*(?:\d+)?|(?:menos|menor)\s+frecuentes?|que\s+contengan?|con\s+palabra)\b/iu', $clean);

        $esTopMorbilidad = (bool)(
            preg_match('/(?:top\s*(?:\d+)?|primeras?\s*(?:\d+)?|\d+\s*primeras?|primeros?\s*(?:\d+)?|\d+\s*primeros?|principales|ranking|(?:m[aá]s|mayor(?:es)?)\s+(?:frecuentes?|comunes?|atendid[ao]s?|registrad[ao]s?))\s*(?:de\s+)?(?:morbilidad|patolog[ií]as?|diagn[oó]sticos?|enfermedad(?:es)?|causas?)/iu', $clean)
            || preg_match('/(?:causas?\s+de\s+morbilidad|diagn[oó]sticos?\s+m[aá]s\s+frecuentes?|patolog[ií]as?\s+m[aá]s\s+frecuentes?|ranking\s+de\s+morbilidad)/iu', $clean)
            || ($esReglaCondicional && preg_match('/(?:morbilidad|patolog[ií]as?|diagn[oó]sticos?|casos|enfermedades)/iu', $clean))
        );

        if ($esTopMorbilidad) {
            $query->intencion = 'top_diagnosticos';
            $lim = 10;

            if (preg_match('/\b(?:[uú]ltim[oa]s?|bottom|(?:menos|menor)\s+frecuentes?)\s*(\d+)?\b/iu', $clean, $mBot)) {
                $lim = !empty($mBot[1]) ? (int)$mBot[1] : 10;
                $query->regla_tipo = 'bottom_n';
                $query->orden = 'asc';
            } elseif (preg_match('/\b(?:top|primeras?|primeros?|ranking)\s*(\d+)\b/iu', $clean, $mLim)) {
                $lim = (int)$mLim[1];
                $query->regla_tipo = 'top_n';
                $query->orden = 'desc';
            } elseif (preg_match('/\b(\d+)\s*(?:primeras?|primeros?|principales|causas?|patolog[ií]as?|diagn[oó]sticos?)\b/iu', $clean, $mLim)) {
                $lim = (int)$mLim[1];
                $query->regla_tipo = 'top_n';
                $query->orden = 'desc';
            }

            // Reglas de comparación numérica (Excel Style)
            if (preg_match('/\b(?:entre|de)\s+(\d+(?:\.\d+)?)\s*(?:y|a|-)\s*(\d+(?:\.\d+)?)\b/iu', $clean, $mRange)) {
                $query->regla_tipo = 'entre';
                $query->regla_valor_1 = (float)$mRange[1];
                $query->regla_valor_2 = (float)$mRange[2];
                $lim = 100;
            } elseif (preg_match('/\b(?:mayor(?:es)?\s+(?:que|a)|m[aá]s\s+de|superiores?\s+a|>\s*)\s*(\d+(?:\.\d+)?)\b/iu', $clean, $mGt)) {
                $query->regla_tipo = 'mayor_que';
                $query->regla_valor_1 = (float)$mGt[1];
                $lim = 100;
            } elseif (preg_match('/\b(?:menor(?:es)?\s+(?:que|a)|menos\s+de|inferiores?\s+a|<\s*)\s*(\d+(?:\.\d+)?)\b/iu', $clean, $mLt)) {
                $query->regla_tipo = 'menor_que';
                $query->regla_valor_1 = (float)$mLt[1];
                $lim = 100;
            } elseif (preg_match('/\b(?:igual\s+(?:a|=)|exactamente)\s*(\d+(?:\.\d+)?)\b/iu', $clean, $mEq)) {
                $query->regla_tipo = 'igual_a';
                $query->regla_valor_1 = (float)$mEq[1];
                $lim = 100;
            } elseif (preg_match('/\b(?:por\s+encima\s+del?\s+(?:promedio|media)|superiores?\s+al?\s+promedio)\b/iu', $clean)) {
                $query->regla_tipo = 'por_encima_promedio';
                $lim = 100;
            } elseif (preg_match('/\b(?:por\s+debajo\s+del?\s+(?:promedio|media)|inferiores?\s+al?\s+promedio)\b/iu', $clean)) {
                $query->regla_tipo = 'por_debajo_promedio';
                $lim = 100;
            } elseif (preg_match('/\b(?:que\s+contengan?|con\s+palabra|que\s+tengan?)\s+[\'"]?([a-záéíóúñ\s]+)[\'"]?/iu', $clean, $mTxt)) {
                $txt = trim($mTxt[1]);
                if (!empty($txt)) {
                    $query->regla_tipo = 'texto_contiene';
                    $query->regla_texto = $txt;
                    $lim = 100;
                }
            }

            // Campo objetivo de la regla
            if (preg_match('/(?:casos?\s+nuevos?|nuevos?)/iu', $clean)) {
                $query->regla_campo = 'nuevos';
            } elseif (preg_match('/(?:subsiguientes?|casos?\s+subsiguientes?)/iu', $clean)) {
                $query->regla_campo = 'subsiguientes';
            } elseif (preg_match('/(?:mujeres?|femenin[oa]s?)/iu', $clean)) {
                $query->regla_campo = 'mujeres';
            } elseif (preg_match('/(?:hombres?|masculin[oa]s?)/iu', $clean)) {
                $query->regla_campo = 'hombres';
            } else {
                $query->regla_campo = 'total';
            }

            $query->limite = ($lim > 0 && $lim <= 500) ? $lim : 10;
            $query->ano = preg_match('/\b(202[0-9])\b/', $clean, $ym) ? (int)$ym[1] : ($prevYear ?: (int)date('Y'));
            
            // Meses
            $mesesNombres = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
            foreach ($mesesNombres as $mNom) {
                if (preg_match('/\b' . $mNom . '\b/iu', $clean)) {
                    $query->mes = strtoupper($mNom);
                    break;
                }
            }

            $query->formato = (preg_match('/(?:gr[aá]fic[ao]s?)/iu', $clean) ? 'grafico' : (preg_match('/(?:excel|descarga)/iu', $clean) ? 'excel' : 'tabla'));
            $query->solicita_grafico = ($query->formato === 'grafico');
            $query->solicita_excel = ($query->formato === 'excel');
            $query->explicacion = "Consulta condicional estilo Excel de morbilidad ({$query->regla_tipo})" . ($query->mes ? " en {$query->mes}" : "") . " en el año {$query->ano}";
            $query->confianza = 1.0;
            return $query;
        }

        // A. Detección de Continuación de Hilo Temporal ("ahora en junio", "y en julio", "en mayo", "solo el mes de julio")
        if (preg_match('/^(?:ahora\s+(?:en|para)|y\s+(?:en|para)|en|para|qu[eé]\s+tal\s+(?:en|para)|y|pero\s+en|solo\s+(?:el\s+)?(?:mes\s+de\s+)?|[uú]nicamente\s+(?:el\s+)?(?:mes\s+de\s+)?|del\s+mes\s+de\s+)?\s*(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?:\s+(?:del?\s+)?(202[0-9]))?[\s\.,?!]*$/iu', $clean, $mMonth)) {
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
                $query->intencion = 'patologia_en_mes';
                $query->patologia = $prevPathology;
                $query->codigo_cie10 = $prevCie;
                $query->explicacion = "Casos de {$prevPathology} en {$query->mes} {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            } else {
                $query->intencion = 'atenciones_en_mes';
                $query->explicacion = "Total de atenciones médicas en {$query->mes} {$query->ano}";
                $query->confianza = 0.95;
                return $query;
            }
        }

        // B. Detección de Patología Desglosada por Mes ("cuantos resfriados comunes hay por mes en el 2026")
        $patologias = [
            'resfri' => ['RESFRIO COMUN', '52'],
            'resfrio' => ['RESFRIO COMUN', '52'],
            'gripe' => ['RESFRIO COMUN', '52'],
            'catarro' => ['RESFRIO COMUN', '52'],
            'dengue' => ['DENGUE', '330'],
            'diarrea' => ['DIARREAS', '4'],
            'diarreas' => ['DIARREAS', '4'],
            'gastroent' => ['DIARREAS', '4'],
            'hipertens' => ['HIPERTENSION ARTERIAL', '55'],
            'presion alta' => ['HIPERTENSION ARTERIAL', '55'],
            'diabet' => ['DIABETES', '30'],
            'asucar' => ['DIABETES', '30'],
            'azucar' => ['DIABETES', '30'],
            'neumon' => ['NEUMONIAS', '47'],
            'asma' => ['ASMA BRONQUIAL', '49'],
            'parasit' => ['PARASITOSIS INTESTINAL', '127'],
            'faringit' => ['FARINGITIS', '51'],
            'amigdalit' => ['FARINGOAMIGDALITIS', '48']
        ];

        $esPorMes = preg_match('/(?:por\s+cada\s+mes|por\s+mes|cada\s+mes|mensual|mes\s+a\s+mes|en\s+qu[eé]\s+mes|cu[aá]l\s+mes|meses)/iu', $clean);
        $esPorMedico = preg_match('/(?:qui[eé]n|qui[eé]nes|qu[eé]\s+m[eé]dico|qu[eé]\s+doctor|cu[aá]l\s+m[eé]dico|cu[aá]l\s+doctor|por\s+m[eé]dico|por\s+doctor|por\s+cada\s+m[eé]dico|por\s+cada\s+doctor|por\s+profesional|por\s+m[eé]dicos|atendido\s+por|m[eé]dico\s+con\s+m[aá]s|doctor\s+con\s+m[aá]s)/iu', $clean);
        $esPorColonia = preg_match('/(?:d[oó]nde|en\s+d[oó]nde|qu[eé]\s+colonia|cu[aá]l\s+colonia|en\s+qu[eé]\s+colonia|por\s+colonia|por\s+barrio|en\s+qu[eé]\s+colonias|distribuci[oó]n\s+por\s+colonia|por\s+comunidad|colonias\s+con\s+m[aá]s)/iu', $clean);

        // Detectar rango de meses o mes explícito en la consulta (ej: "de enero a mayo", "enero hasta mayo", "de mayo")
        $rangoGenPattern = '/\b(?:(?:(?:en\s+el\s+)?(?:periodo|rango)(?:\s+de\s+meses|\s+de)?|desde|del?|de|entre|meses\s+de)\s+)?(?:(?:el\s+|los\s+)?mes(?:es)?\s+de\s+)?(' . $mesesPattern . ')\s*(?:hasta|al?|a|y|-|\/)\s*(?:(?:el\s+|los\s+)?mes(?:es)?\s+de\s+)?(' . $mesesPattern . ')\b/iu';

        if (preg_match($rangoGenPattern, $clean, $mRangeGen)) {
            $m1Nom = strtolower(trim($mRangeGen[1]));
            $m2Nom = strtolower(trim($mRangeGen[2]));
            if (isset($mesesAliases[$m1Nom], $mesesAliases[$m2Nom])) {
                $numInicio = $mesesAliases[$m1Nom];
                $numFin = $mesesAliases[$m2Nom];
                $expandedMonths = [];
                if ($numInicio <= $numFin) {
                    for ($i = $numInicio; $i <= $numFin; $i++) $expandedMonths[] = $mesesCanonicos[$i];
                } else {
                    for ($i = $numInicio; $i <= 12; $i++) $expandedMonths[] = $mesesCanonicos[$i];
                    for ($i = 1; $i <= $numFin; $i++) $expandedMonths[] = $mesesCanonicos[$i];
                }
                $query->meses = $expandedMonths;
                $query->mes = $expandedMonths[0];
            }
        }

        if (empty($query->meses)) {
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
            'neumonia' => ['NEUMONIAS', '47'],
            'neumonias' => ['NEUMONIAS', '47'],
            'resfriado' => ['RESFRIO COMUN', '52'],
            'resfriados' => ['RESFRIO COMUN', '52'],
            'gripe' => ['RESFRIO COMUN', '52'],
            'gripes' => ['RESFRIO COMUN', '52'],
            'dengue' => ['DENGUE', '330'],
            'dengues' => ['DENGUE', '330'],
            'diarrea' => ['DIARREAS', '4'],
            'diarreas' => ['DIARREAS', '4'],
            'gastroenteritis' => ['DIARREAS', '4'],
            'hipertension' => ['HIPERTENSION ARTERIAL', '55'],
            'diabetes' => ['DIABETES', '30'],
            'asma' => ['ASMA BRONQUIAL', '49'],
            'parasitos' => ['PARASITOSIS INTESTINAL', '127'],
            'parasitosis' => ['PARASITOSIS INTESTINAL', '127'],
            'faringitis' => ['FARINGITIS', '51'],
            'amigdalitis' => ['FARINGOAMIGDALITIS', '48']
        ];

        // 1. Coincidencia directa por prefijo / trigger
        foreach ($patologias as $trigger => $info) {
            if (str_contains($clean, $trigger)) {
                $patologiaEncontrada = $info;
                break;
            }
        }

        // 2. Si no hubo coincidencia exacta, buscar similitud fonética/ortográfica
        $stopWords = ['hasta', 'desde', 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre', 'meses', 'rango', 'tabla', 'todas', 'todos', 'total', 'sobre', 'estas', 'estos', 'entre', 'donde', 'quien', 'quienes', 'atencion', 'atenciones', 'consulta', 'consultas', 'medico', 'medicos', 'doctor', 'doctores', 'quiero', 'cuanto', 'cuantos', 'cuantas', 'mostrar', 'grafico', 'graficos'];

        if (!$patologiaEncontrada) {
            $palabras = preg_split('/[^\p{L}\p{N}]+/u', $clean);
            foreach ($palabras as $p) {
                if (mb_strlen($p) < 5 || in_array($p, $stopWords)) continue;
                foreach ($formasCanonicas as $canonica => $info) {
                    similar_text($p, $canonica, $pct);
                    $dist = levenshtein($p, $canonica);
                    if ($pct >= 80.0 || ($dist <= 2 && mb_strlen($canonica) >= 6)) {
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

            // Extraer grupo de edad / población
            if (preg_match('/(?:menores?\s+de\s+5(?:\s*a[ñn]os)?|< ?5|ni[ñn]os?\s+menores?|pedi[aá]tric)/iu', $clean)) {
                $query->grupo_edad = 'menores_de_5';
                $query->edad_max = 4;
            } elseif (preg_match('/(?:menores?\s+de\s+(?:1|un)(?:\s*a[ñn]o)?|lactantes?|< ?1)/iu', $clean)) {
                $query->grupo_edad = 'menores_de_1';
                $query->edad_max = 0;
            } elseif (preg_match('/(?:adultos?\s+mayores?|ancianos?|tercera\s+edad|mayores?\s+de\s+60|>= ?60)/iu', $clean)) {
                $query->grupo_edad = 'adulto_mayor';
                $query->edad_min = 60;
            }

            // 1. Solicitud de registros individuales / Formato Informes AT-1 (ej: "registros individuales de diarreas", "informes at1 de diarreas")
            $esIndividual = preg_match('/(?:individual(?:es)?|detalle|registros|pacientes|lista|informes?\s*at-?1|tabla\s+at-?1|desglose\s+individual)/iu', $clean);
            if ($esIndividual) {
                $query->intencion = 'patologia_registros_individuales';
                $query->explicacion = "Registros individuales de {$patologiaEncontrada[0]} en formato Informes AT-1" . ($query->mes ? " en {$query->mes}" : "") . " {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            }

            // 2. Desglose de patología por semana epidemiológica (ej: "neumnias de la semana 10")
            if ($semanaDetectada !== null) {
                $query->semana = $semanaDetectada;
                $query->intencion = 'patologia_por_semana';
                $query->explicacion = "Casos de {$patologiaEncontrada[0]} en la semana epidemiológica {$semanaDetectada}";
                $query->confianza = 1.0;
                return $query;
            }

            // 3. Desglose de patología por grupo de edad (ej: "diarreas menores de 5 años")
            if (!empty($query->grupo_edad)) {
                $query->intencion = 'patologia_por_grupo_edad';
                $query->explicacion = "Casos de {$patologiaEncontrada[0]} en {$query->grupo_edad} (Año {$query->ano})";
                $query->confianza = 1.0;
                return $query;
            }

            // 3. Desglose de patología por cada médico
            if ($esPorMedico) {
                $query->intencion = 'patologia_por_medico';
                $query->explicacion = "Casos de {$patologiaEncontrada[0]} desglosados por cada médico" . ($query->mes ? " en {$query->mes}" : "") . " {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            }

            // 4. Desglose de patología por RANGO DE MESES o por cada mes (evolución)
            $tieneRangoMeses = !empty($query->meses) && count($query->meses) > 1;
            if ($tieneRangoMeses || $esPorMes) {
                $query->intencion = 'patologia_por_mes';
                $query->explicacion = "Evolución de {$patologiaEncontrada[0]}" . ($tieneRangoMeses ? " en el rango de meses solicitado" : " mensual") . " en el año {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            }

            // 5. Desglose de patología en un ÚNICO MES ESPECÍFICO (ej: "diarreas del mes de julio 2026", "diarreas en mayo")
            if (!empty($query->mes) && !$esPorMes && !$tieneRangoMeses) {
                $query->intencion = 'patologia_en_mes';
                $query->explicacion = "Casos de {$patologiaEncontrada[0]} en el mes de {$query->mes} {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            }

            // 6. Desglose de patología por colonia
            if ($esPorColonia) {
                $query->intencion = 'patologia_por_colonia';
                $query->explicacion = "Casos de {$patologiaEncontrada[0]} distribuidos por colonia" . ($query->mes ? " en {$query->mes}" : "") . " {$query->ano}";
                $query->confianza = 1.0;
                return $query;
            }

            // 7. Si pide dengue sin especificar por mes ni médico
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

        // C. Solicitud de Gráficos del tema anterior ("mostrar gráficos", "ver gráficos", "en gráfica", "gráficos")
        if (preg_match('/(?:mostrar\s+gr[aá]ficos?|ver\s+gr[aá]ficos?|en\s+gr[aá]fica|en\s+gr[aá]ficos?|^gr[aá]ficos?$|hazme\s+un\s+gr[aá]fico)/iu', $clean)) {
            $query->es_continuacion_hilo = true;
            $query->formato = 'grafico';
            $query->solicita_grafico = true;
            $query->patologia = $prevPathology;
            $query->codigo_cie10 = $prevCie;
            $query->mes = $prevMonth;
            $query->ano = $prevYear;
            $query->intencion = $prevTopic ?: ($prevPathology ? 'patologia_por_mes' : 'atenciones_por_mes');
            $query->explicacion = "Visualización gráfica de la consulta previa";
            $query->confianza = 1.0;
            return $query;
        }

        // C.2 Solicitud de Excel del tema anterior ("dame eso en una tabla de excel", "descargar en excel")
        if (preg_match('/(?:dame\s+(?:eso|esto)\s+en\s+(?:una\s+)?tabla\s+de\s+excel|tabla\s+(?:de\s+)?excel|descargar\s+en\s+excel|exportar\s+a\s+excel|en\s+excel|descargar)/iu', $clean)) {
            $query->es_continuacion_hilo = true;
            $query->formato = 'excel';
            $query->solicita_excel = true;
            $query->patologia = $prevPathology;
            $query->codigo_cie10 = $prevCie;
            $query->mes = $prevMonth;
            $query->ano = $prevYear;
            $query->intencion = $prevTopic ?: ($prevPathology ? 'patologia_por_mes' : 'atenciones_por_mes');
            $query->explicacion = "Exportación a Excel de la consulta previa";
            $query->confianza = 1.0;
            return $query;
        }

        // D. Detección de Total General de Atenciones por Mes o Rango de Meses (ej: "QUIERO LAS ATENCIONES DE ENERO A JUNIO 2026 EN UNA TABLA", "atenciones por mes del 2026", "atenciones de julio 2026")
        if (preg_match('/(?:atenciones|consultas|pacientes\s+atendidos|total\s+de\s+atenciones)/iu', $clean) ||
            (!empty($query->meses) || !empty($query->mes))) {
            
            if (preg_match('/\b(202[0-9])\b/', $clean, $ym)) {
                $query->ano = (int)$ym[1];
            } else {
                $query->ano = $prevYear ?: (int)date('Y');
            }

            $tieneRangoMeses = !empty($query->meses) && count($query->meses) > 1;
            $esTodoElAno = (bool)preg_match('/\b(?:todo\s+el\s+a[ñn]o|anual(?:es)?|a[ñn]o\s+completo|todos\s+los\s+meses|por\s+cada\s+mes\s+del\s+a[ñn]o)\b/iu', $clean);

            if ($tieneRangoMeses || $esPorMes || $esTodoElAno || empty($query->mes)) {
                $query->intencion = 'atenciones_por_mes';
                if ($esTodoElAno) {
                    $query->mes = null;
                }
                $query->explicacion = "Total general de atenciones médicas" . ($tieneRangoMeses ? " en el rango de meses solicitado" : ($esTodoElAno ? " de todo el año" : " por mes")) . " en el año {$query->ano}";
            } else {
                $query->intencion = 'atenciones_en_mes';
                $query->explicacion = "Total de atenciones médicas en {$query->mes} {$query->ano}";
            }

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
