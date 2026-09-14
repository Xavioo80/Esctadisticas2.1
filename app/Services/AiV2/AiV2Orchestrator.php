<?php

namespace App\Services\AiV2;

use App\Services\AiV2\Providers\MultiProviderManager;
use App\Services\AiV2\Agents\AgentRouter;
use App\Services\AiV2\Mcp\McpRegistry;
use App\Services\AiV2\Boost\AiBoostCache;
use App\Services\AiV2\Memory\ConversationMemory;
use App\Services\AiV2\Memory\CenterRulesMemory;
use App\Services\AiV2\Memory\DataDictionary;
use App\Models\AiConversation;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Exception;

class AiV2Orchestrator
{
    protected MultiProviderManager $providerManager;
    protected AgentRouter $agentRouter;
    protected McpRegistry $mcpRegistry;
    protected AiBoostCache $boostCache;
    protected CenterRulesMemory $rulesMemory;
    protected DataDictionary $dataDictionary;
    protected \App\Services\AiV2\Memory\QueryRegistryService $queryRegistry;

    public function __construct(
        MultiProviderManager $providerManager,
        AgentRouter $agentRouter,
        McpRegistry $mcpRegistry,
        AiBoostCache $boostCache,
        CenterRulesMemory $rulesMemory,
        DataDictionary $dataDictionary,
        \App\Services\AiV2\Memory\QueryRegistryService $queryRegistry
    ) {
        $this->providerManager = $providerManager;
        $this->agentRouter = $agentRouter;
        $this->mcpRegistry = $mcpRegistry;
        $this->boostCache = $boostCache;
        $this->rulesMemory = $rulesMemory;
        $this->dataDictionary = $dataDictionary;
        $this->queryRegistry = $queryRegistry;
    }

    /**
     * Process query using V2 Enterprise Architecture (Boost, MCP, Agents, Multi-Provider Failover)
     */
    public function ask(string $prompt, ?int $conversationId = null, ?string $preferredProvider = null): array
    {
        $t0 = microtime(true);
        $trimmedPrompt = trim($prompt);

        // 1. Gestionar Conversación y Memoria de Hilo Conversacional
        $conversation = null;
        if ($conversationId) {
            $conversation = AiConversation::find($conversationId);
        }
        if (!$conversation) {
            $conversation = AiConversation::create([
                'user_id' => Auth::id() ?? 1,
                'title' => mb_substr($trimmedPrompt, 0, 45) . (mb_strlen($trimmedPrompt) > 45 ? '...' : ''),
                'model_used' => 'AI V2 Enterprise SDK',
            ]);
        }

        $memory = new ConversationMemory($conversation->id);

        // 2. Interceptor de Aprendizaje Autónomo Permanente (Sin modificar código)
        if (preg_match('/^(?:recuerda que|toma en cuenta que|aprende que|guarda esta regla:|a partir de ahora|regla de negocio:)\s+(.+)/iu', $trimmedPrompt, $lm)) {
            $ruleContent = trim($lm[1]);
            $userId = Auth::id() ?? 1;

            $memRecord = \App\Models\AiMemory::create([
                'user_id' => $userId,
                'category' => 'regla_negocio',
                'topic' => mb_substr($ruleContent, 0, 50),
                'content' => $ruleContent,
                'metadata' => [
                    'origen' => 'chat_aprendizaje_autonomo',
                    'fecha' => now()->toIso8601String()
                ],
                'is_active' => true,
            ]);

            $content = "✅ **Regla registrada y aprendida con éxito en la memoria del sistema:**\n\n" .
                       "> *\"{$ruleContent}\"*\n\n" .
                       "He incorporado este conocimiento de forma permanente. Se aplicará automáticamente en todas las consultas futuras del centro de salud sin requerir ninguna modificación manual de código en el sistema.\n\n" .
                       "[SUGGESTIONS: Ver reglas activas en memoria | Continuar con mi consulta anterior | Casos de Dengue y desglose clínico]";

            $memory->remember('user', $trimmedPrompt);
            $memory->remember('assistant', $content);

            return [
                'success' => true,
                'conversation_id' => $conversation->id,
                'content' => $content,
                'agent' => 'Memoria de Aprendizaje Autónomo',
                'provider' => 'Memory Store (Local)',
                'model' => 'Auto-Learning Engine 🧠',
                'tools_used' => [
                    [
                        'tool' => 'guardar_memoria_aprendizaje',
                        'args' => ['regla' => $ruleContent],
                        'result' => ['id' => $memRecord->id, 'estado' => 'guardado_permanente']
                    ]
                ],
                'latency_ms' => round((microtime(true) - $t0) * 1000),
                'boost_cache_hit' => false,
            ];
        }

        // 3. Interceptor para listar reglas aprendidas
        if (preg_match('/^(?:ver|mostrar|cu[aá]les son)\s+(?:las\s+)?(?:reglas|memorias)(?:\s+activas|\s+aprendidas)?/iu', $trimmedPrompt)) {
            $rules = \App\Models\AiMemory::where('is_active', true)->orderByDesc('id')->limit(10)->get();
            if ($rules->isEmpty()) {
                $content = "ℹ️ **Aún no hay reglas personalizadas registradas en la memoria permanente.**\n\nPuedes enseñarme nuevas reglas en cualquier momento escribiendo por ejemplo:\n- *\"Recuerda que en el centro el horario vespertino inicia a la 1:00 PM\"*\n- *\"Aprende que cuando consulte dengue me muestres siempre los casos graves primero\"*";
            } else {
                $content = "🧠 **Reglas y Conocimientos Aprendidos en Memoria Permanente:**\n\n";
                foreach ($rules as $idx => $r) {
                    $pos = $idx + 1;
                    $top = !empty($r->topic) ? "**({$r->topic})** " : "";
                    $content .= "{$pos}. {$top}{$r->content}\n";
                }
                $content .= "\n> *Estas reglas se inyectan automáticamente en el razonamiento del asistente sin tocar el código.*";
            }

            $content .= "\n\n[SUGGESTIONS: ¿Cuántas atenciones se han registrado este mes? | Casos de Dengue y desglose clínico | Top 10 causas de morbilidad]";
            $memory->remember('user', $trimmedPrompt);
            $memory->remember('assistant', $content);

            return [
                'success' => true,
                'conversation_id' => $conversation->id,
                'content' => $content,
                'agent' => 'Memoria de Aprendizaje',
                'provider' => 'Memory Store (Local)',
                'model' => 'Auto-Learning Engine',
                'tools_used' => [],
                'latency_ms' => round((microtime(true) - $t0) * 1000),
                'boost_cache_hit' => false,
            ];
        }

        // 4. Interceptor de Clarificación y Manejo de Ambigüedad
        if (preg_match('/^(?:datos|informaci[oó]n|estad[ií]sticas?|reportes?|resumen|qu[eé] puedes hacer|ayuda|mostrar datos|ver registros)[\s\.,!¡?¿]*$/iu', $trimmedPrompt)) {
            $content = "👋 **¿Qué área de datos o reporte clínico deseas consultar?**\n\n" .
                       "Para darte la información exacta y precisa del centro de salud, por favor selecciona una de las consultas frecuentes o escribe tu pregunta detallada:\n\n" .
                       "[SUGGESTIONS: ¿Cuántas atenciones se han registrado este mes? | Casos de Dengue y desglose clínico | Top 10 causas de morbilidad | Ranking de productividad médica | Distribución por colonias]";

            $memory->remember('user', $trimmedPrompt);
            $memory->remember('assistant', $content);

            return [
                'success' => true,
                'conversation_id' => $conversation->id,
                'content' => $content,
                'agent' => 'Orientación y Clarificación',
                'provider' => 'Clarification Engine',
                'model' => 'Prompt Assistant',
                'tools_used' => [],
                'latency_ms' => round((microtime(true) - $t0) * 1000),
                'boost_cache_hit' => false,
            ];
        }

        // 5. Pipeline Especializado de 3 Etapas (Intérprete -> Buscador -> Presentador)
        // Resuelve de forma infalible consultas individuales vs globales, rendimiento médico, horas contratadas, HSC y patologías
        $pipelineInterpreter = app(\App\Services\AiV2\Pipeline\InterpreterSkill::class);
        $pipelineSemanticQuery = $pipelineInterpreter->interpret($trimmedPrompt, $memory);

        if ($pipelineSemanticQuery->intencion !== 'desconocido') {
            $pipelineQuery = app(\App\Services\AiV2\Pipeline\QuerySkill::class);
            $queryData = $pipelineQuery->execute($pipelineSemanticQuery);

            if (!empty($queryData['items']) || ($queryData['scope'] ?? '') !== 'UNKNOWN') {
                $pipelinePresenter = app(\App\Services\AiV2\Pipeline\PresenterSkill::class);
                $pipelineResult = $pipelinePresenter->present($pipelineSemanticQuery, $queryData, $t0);

                if (!empty($pipelineResult['success'])) {
                    $memory->remember('user', $trimmedPrompt);
                    $memory->remember('assistant', $pipelineResult['content'], [
                        'pipeline_intent' => $pipelineSemanticQuery->intencion,
                        'scope' => $pipelineSemanticQuery->scope,
                        'medico' => $pipelineSemanticQuery->medico,
                        'ano' => $pipelineSemanticQuery->ano,
                        'mes' => $pipelineSemanticQuery->mes
                    ]);
                    $pipelineResult['conversation_id'] = $conversation->id;
                    return $pipelineResult;
                }
            }
        }

        // 5b. Capa de Traducción Semántica (Query Understanding) & Continuidad de Hilos
        $semanticInterpreter = app(\App\Services\AiV2\Semantic\SemanticQueryInterpreter::class);
        $semanticQuery = $semanticInterpreter->interpret($trimmedPrompt, $memory);

        if ($semanticQuery->intencion !== 'desconocido' && $semanticQuery->confianza >= 0.9) {
            $semanticExecutor = app(\App\Services\AiV2\Semantic\SemanticQueryExecutor::class);
            $semanticResult = $semanticExecutor->execute($semanticQuery);
            if (!empty($semanticResult['success'])) {
                $memory->remember('user', $trimmedPrompt);
                $memory->remember('assistant', $semanticResult['content'], [
                    'semantic_intent' => $semanticQuery->intencion,
                    'patologia' => $semanticQuery->patologia,
                    'ano' => $semanticQuery->ano,
                    'mes' => $semanticQuery->mes
                ]);
                $semanticResult['conversation_id'] = $conversation->id;
                return $semanticResult;
            }
        }

        // 5b. Enriquecimiento de Contexto de Hilo Conversacional
        $enrichedPrompt = $this->enrichPromptWithContext($trimmedPrompt, $memory);

        // 6. Catálogo JSON de Consultas Reutilizables (Instantáneo en < 15ms sin LLM)
        $registryResult = $this->queryRegistry->matchAndExecute($enrichedPrompt);
        if ($registryResult !== null) {
            $memory->remember('user', $trimmedPrompt);
            $memory->remember('assistant', $registryResult['content'], [
                'matched_template' => $registryResult['matched_template'] ?? null,
                'params' => $registryResult['tools_used'][0]['args'] ?? []
            ]);

            $registryResult['conversation_id'] = $conversation->id;
            return $registryResult;
        }

        // 7. Boost Cache Check (0ms Response)
        $cached = $this->boostCache->get($enrichedPrompt);
        if ($cached !== null) {
            $cached['boost_cache_hit'] = true;
            $cached['latency_ms'] = round((microtime(true) - $t0) * 1000);
            return $cached;
        }

        // Registrar entrada de usuario en memoria
        $memory->remember('user', $trimmedPrompt);

        // 8. Routing de Agente Especializado
        $agent = $this->agentRouter->route($enrichedPrompt);

        // 9. Saludos o Despedidas rápidas
        if (preg_match('/^(hola|buenos d[ií]as|buenas tardes|buenas noches|qu[eé] tal|saludos|gracias|chao)[\s\.,!¡?¿]*$/iu', $trimmedPrompt)) {
            $content = "¡Hola! 👋 Soy el **Asistente IA V2 (Laravel SDK Enterprise)**.\n\n" .
                       "Opero con **Multi-Provider Failover en cascada**, **Protocolo MCP** y **Agentes Especializados**:\n" .
                       "- {$agent->getRoleDescription()}\n\n" .
                       "¿Qué reporte, estadística o cálculo deseas consultar hoy?\n\n" .
                       "[SUGGESTIONS: ¿Cuántas atenciones médicas se han registrado este mes? | Casos de Dengue y desglose clínico | Top 10 diagnósticos CIE-10 | Médicos activos y jornadas]";
            
            $memory->remember('assistant', $content);

            return [
                'success' => true,
                'conversation_id' => $conversation->id,
                'content' => $content,
                'agent' => $agent->getName(),
                'provider' => 'Instant Agent Rule',
                'tools_used' => [],
                'latency_ms' => round((microtime(true) - $t0) * 1000),
                'boost_cache_hit' => false,
            ];
        }

        // 5. Construcción de Prompt con Contexto Temporal Dinámico, Herramientas MCP y Reglas
        $now = \Carbon\Carbon::now();
        $mesesEspanol = [
            1 => 'enero', 2 => 'febrero', 3 => 'marzo', 4 => 'abril',
            5 => 'mayo', 6 => 'junio', 7 => 'julio', 8 => 'agosto',
            9 => 'septiembre', 10 => 'octubre', 11 => 'noviembre', 12 => 'diciembre'
        ];
        $mesActualNombre = $mesesEspanol[$now->month];

        $contextoTemporal = <<<TIME
CONTEXTO TEMPORAL DEL SISTEMA:
- Fecha de hoy: {$now->toDateString()} ({$now->day} de {$mesActualNombre} de {$now->year})
- Mes actual ('este mes', 'mes en curso'): {$now->month} ({$mesActualNombre})
- Año actual ('este año'): {$now->year}
- REGLA CRÍTICA TEMPORAL: Si el usuario pregunta por "este mes", "mes actual", "hoy" o "este año", DEBES OBLIGATORIAMENTE enviar los argumentos exactos: `mes: {$now->month}` y `ano: {$now->year}`. NUNCA ejecutes herramientas con argumentos vacíos si la consulta contiene referencias temporales relativas.
TIME;

        $mcpManifest = $this->mcpRegistry->getMcpManifest();
        $rulesPrompt = $this->rulesMemory->getRulesPrompt();
        $dictionaryPrompt = $this->dataDictionary->getDictionaryPrompt();

        $systemPrompt = <<<EOT
{$agent->getSystemPrompt()}

{$contextoTemporal}

{$dictionaryPrompt}

{$rulesPrompt}

HERRAMIENTAS DISPONIBLES (PROTOCOLO MCP):
{$this->formatToolsForPrompt($mcpManifest)}

INSTRUCCIONES DE RAZONAMIENTO:
Analiza la consulta del usuario y el historial previo.

1. Si el usuario reporta un problema, error o indica que un archivo Excel está vacío o falló (ej: "está vacío el excel", "no me salen datos"):
Responde de inmediato con `respuesta_directa` analizando el contexto de la conversación previa, aclarando qué filtros se usaron o disculpándote y ofreciendo regenerar el archivo con los parámetros exactos (médico, mes, año). NO ejecutes consultas generales masivas sin filtros.

2. Si requiere consultar estadísticas, base de datos o exportar Excel:
Responde ÚNICAMENTE con un JSON:
{
  "accion": "ejecutar_herramienta",
  "herramienta": "nombre_de_la_herramienta",
  "argumentos": {
    "medico": "nombre del médico si fue mencionado",
    "mes": {$now->month} (si pide este mes) o el número/nombre correspondiente,
    "ano": {$now->year} (si pide este año o este mes) o el año correspondiente,
    "fecha_especifica": "YYYY-MM-DD si aplica"
  }
}

3. Si es una pregunta conceptual, teórica o médica general:
{
  "accion": "respuesta_directa",
  "respuesta": "Tu explicación médica/estadística detallada con títulos en negrita."
}
EOT;

        $messages = [
            ['role' => 'system', 'content' => $systemPrompt],
        ];

        // Añadir memoria reciente
        foreach ($memory->getContextWindow(4) as $m) {
            $messages[] = $m;
        }
        $messages[] = ['role' => 'user', 'content' => $prompt];

        // 6. Invocación al MultiProvider con Failover Automático
        $llmResult = $this->providerManager->chatWithFailover($messages, $preferredProvider);
        $rawText = trim($llmResult['content'] ?? '');
        $usedProvider = $llmResult['used_provider'] ?? 'gemini';

        // 7. Parsear Decisión JSON de forma robusta
        $finalMarkdown = '';
        $toolsUsed = [];
        $data = $this->extractJsonAction($rawText);

        if (is_array($data)) {
            $accion = $data['accion'] ?? '';
            $toolName = $data['herramienta'] ?? '';
            $toolArgs = $data['argumentos'] ?? [];

            if ($accion === 'ejecutar_herramienta' && !empty($toolName)) {
                $tool = $this->mcpRegistry->get($toolName);
                if ($tool) {
                    $toolResult = $tool->execute($toolArgs);
                    $toolsUsed[] = [
                        'tool' => $toolName,
                        'args' => $toolArgs,
                        'result' => $toolResult,
                    ];

                    if ($toolName === 'solicitar_exportacion_excel') {
                        $finalMarkdown = $tool->formatMarkdown($toolResult, $toolArgs);
                    } else {
                        // Síntesis inteligente con el LLM para responder con exactitud analítica
                        try {
                            $synthesisSystem = "Eres el Asistente IA de Estadísticas CIS San Miguel. Tu misión es responder DIRECTA Y ESPECÍFICAMENTE a la pregunta del usuario usando los datos oficiales obtenidos de la base de datos. Utiliza formato Markdown elegante, negritas, emojis y tablas o listas. Si el usuario preguntó por médicos específicos, lista los médicos con sus cantidades exactas. Si preguntó por totales, semanas epidemiológicas o colonias, responde con precisión. Si hay descargas o enlaces de Excel, incluye el tag [EXCEL_DOWNLOAD|URL|nombre_archivo.xlsx]. Sé analítico, claro y profesional.";
                            $synthesisPrompt = "PREGUNTA DEL USUARIO: \"{$prompt}\"\n\n" .
                                "DATOS REALES OBTENIDOS DE LA BASE DE DATOS:\n" .
                                json_encode($toolResult, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "\n\n" .
                                "INSTRUCCIÓN: Redacta la respuesta completa en español que responda exactamente a la pregunta del usuario con los datos de arriba.";

                            $synthesisMessages = [
                                ['role' => 'system', 'content' => $synthesisSystem],
                                ['role' => 'user', 'content' => $synthesisPrompt]
                            ];

                            $synthesisResult = $this->providerManager->chatWithFailover($synthesisMessages, $preferredProvider, [], ['temperature' => 0.2]);
                            $finalMarkdown = trim($synthesisResult['content'] ?? '');
                        } catch (\Throwable $e) {
                            $finalMarkdown = $tool->formatMarkdown($toolResult, $toolArgs);
                        }
                    }

                    if (empty($finalMarkdown)) {
                        $finalMarkdown = $tool->formatMarkdown($toolResult, $toolArgs);
                    }
                }
            } elseif ($accion === 'respuesta_directa' && !empty($data['respuesta'])) {
                $finalMarkdown = $data['respuesta'];
            }
        }

        if (empty($finalMarkdown)) {
            $finalMarkdown = $rawText ?: 'Consulta atendida por el Asistente V2.';
        }

        $memory->remember('assistant', $finalMarkdown);

        $responsePayload = [
            'success' => true,
            'conversation_id' => $conversation->id,
            'content' => $finalMarkdown,
            'agent' => $agent->getName(),
            'provider' => $usedProvider,
            'model' => $llmResult['model'] ?? 'N/A',
            'failover_history' => $llmResult['failover_history'] ?? [],
            'tools_used' => $toolsUsed,
            'latency_ms' => round((microtime(true) - $t0) * 1000),
            'boost_cache_hit' => false,
        ];

        // Guardar en Boost Cache para futuras consultas
        $this->boostCache->put($prompt, $responsePayload);

        return $responsePayload;
    }

    /**
     * Formatea el manifiesto de herramientas MCP para inyectarlo en el LLM
     */
    protected function formatToolsForPrompt(array $manifest): string
    {
        $out = "";
        foreach ($manifest as $tool) {
            $out .= "- Herramienta: `{$tool['name']}`: {$tool['description']}\n";
            $out .= "  Esquema de parámetros: " . json_encode($tool['inputSchema'], JSON_UNESCAPED_UNICODE) . "\n";
        }
        return $out;
    }

    /**
     * Extrae de forma robusta cualquier bloque JSON de acción devuelto por el LLM
     */
    protected function extractJsonAction(string $text): ?array
    {
        // 1. Bloques de código Markdown ```json ... ```
        if (preg_match('/```(?:json)?\s*(\{[\s\S]*?\})\s*```/u', $text, $m)) {
            $decoded = json_decode($m[1], true);
            if (is_array($decoded) && isset($decoded['accion'])) {
                return $decoded;
            }
        }

        // 2. Búsqueda de objetos JSON balanceados
        if (preg_match_all('/\{(?:[^{}]|(?R))*\}/u', $text, $matches)) {
            foreach ($matches[0] as $candidate) {
                $decoded = json_decode($candidate, true);
                if (is_array($decoded) && (isset($decoded['accion']) || isset($decoded['herramienta']))) {
                    return $decoded;
                }
            }
        }

        // 3. Fallback de coincidencia voraz
        if (preg_match('/\{[\s\S]*\}/u', $text, $m)) {
            $decoded = json_decode($m[0], true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }

        return null;
    }

    /**
     * Enriquece la consulta con el contexto del hilo conversacional para consultas elípticas o de seguimiento.
     */
    protected function enrichPromptWithContext(string $prompt, ConversationMemory $memory): string
    {
        $clean = mb_strtolower(trim($prompt));
        $contextWindow = $memory->getContextWindow(4);

        if (empty($contextWindow)) {
            return $prompt;
        }

        // Buscar temas previos (patología, doctor, año) en el historial reciente
        $previousPathology = null;
        $previousDoctor = null;
        $previousYear = null;

        foreach ($contextWindow as $msg) {
            $c = mb_strtolower($msg['content'] ?? '');
            if (str_contains($c, 'dengue')) $previousPathology = 'dengue';
            elseif (str_contains($c, 'diarrea')) $previousPathology = 'diarrea';
            elseif (str_contains($c, 'hipertension') || str_contains($c, 'hipertensión')) $previousPathology = 'hipertension';
            elseif (str_contains($c, 'diabetes')) $previousPathology = 'diabetes';
            elseif (str_contains($c, 'neumonia') || str_contains($c, 'neumonía')) $previousPathology = 'neumonia';

            if (preg_match('/\b(202[0-9])\b/', $c, $ym)) {
                $previousYear = $ym[1];
            }

            if (preg_match('/(?:dr\.|dra\.|doctor|doctora)\s+([a-záéíóúñ\s]+?)(?:\s+en|\s+el|\s+de|\s+durante|\||$)/iu', $c, $dm)) {
                $previousDoctor = trim($dm[1]);
            }
        }

        $yearSuffix = (!preg_match('/\b202[0-9]\b/', $clean) && $previousYear) ? " en {$previousYear}" : "";

        // 1. Pregunta por desglose por médico ("y por médico?", "por cada doctor", etc.)
        if (preg_match('/^(?:y\s+)?(?:por\s+m[eé]dico|por\s+doctor|por\s+cada\s+m[eé]dico|cu[aá]ntos\s+por\s+m[eé]dico|desgl[oó]salo\s+por\s+m[eé]dico)[\s\.,?!]*$/iu', $clean)) {
            if ($previousPathology) {
                return "casos de {$previousPathology} por médico{$yearSuffix}";
            }
            return "ranking de productividad médica{$yearSuffix}";
        }

        // 2. Solicitud de Excel o tabla de registros de la consulta anterior
        if (preg_match('/^(?:dame|descargar|generar|exportar|quiero)?\s*(?:el\s+)?excel(?:\s+de\s+eso|\s+de\s+esto|\s+por\s+favor)?[\s\.,?!]*$/iu', $clean) ||
            preg_match('/^(?:tabla\s+de\s+registros|ver\s+registros|ver\s+tabla|quiero\s+la\s+tabla)[\s\.,?!]*$/iu', $clean)) {
            if ($previousPathology === 'dengue') {
                return "casos de dengue{$yearSuffix}";
            } elseif ($previousPathology) {
                return "pacientes con {$previousPathology}{$yearSuffix}";
            } elseif ($previousDoctor) {
                return "atenciones de Dr. {$previousDoctor}{$yearSuffix}";
            }
            return "atenciones médicas{$yearSuffix}";
        }

        // 3. Desglose por colonia
        if (preg_match('/^(?:y\s+)?(?:desgl[oó]salo\s+)?por\s+colonia(?:s)?[\s\.,?!]*$/iu', $clean) ||
            preg_match('/^(?:en\s+qu[eé]\s+colonias|por\s+barrios|distribuci[oó]n\s+por\s+colonia)[\s\.,?!]*$/iu', $clean)) {
            if ($previousPathology) {
                return "casos de {$previousPathology} por colonia{$yearSuffix}";
            }
            return "atenciones por colonia{$yearSuffix}";
        }

        // 4. Sub-clasificaciones clínicas de dengue
        if ($previousPathology === 'dengue' || str_contains($clean, 'dengue')) {
            if (preg_match('/^(?:solo\s+)?(?:los\s+)?graves[\s\.,?!]*$/iu', $clean) || preg_match('/^dengue\s+grave[\s\.,?!]*$/iu', $clean)) {
                return "dengue grave{$yearSuffix}";
            }
            if (preg_match('/^(?:solo\s+)?con\s+signos(?:s)?(?:\s+de\s+alarma)?[\s\.,?!]*$/iu', $clean)) {
                return "dengue con signos de alarma{$yearSuffix}";
            }
            if (preg_match('/^(?:solo\s+)?sin\s+signos(?:s)?(?:\s+de\s+alarma)?[\s\.,?!]*$/iu', $clean)) {
                return "dengue sin signos de alarma{$yearSuffix}";
            }
        }

        // 5. En niños o grupos de edad
        if (preg_match('/^(?:y\s+)?(?:en\s+ni[ñn]os|en\s+menores|por\s+edades?|por\s+edad)[\s\.,?!]*$/iu', $clean)) {
            if ($previousPathology) {
                return "casos de {$previousPathology} en niños{$yearSuffix}";
            }
            return "atenciones por edad{$yearSuffix}";
        }

        return $prompt;
    }
}
