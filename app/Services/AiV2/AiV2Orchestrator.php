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

    public function __construct(
        MultiProviderManager $providerManager,
        AgentRouter $agentRouter,
        McpRegistry $mcpRegistry,
        AiBoostCache $boostCache,
        CenterRulesMemory $rulesMemory,
        DataDictionary $dataDictionary
    ) {
        $this->providerManager = $providerManager;
        $this->agentRouter = $agentRouter;
        $this->mcpRegistry = $mcpRegistry;
        $this->boostCache = $boostCache;
        $this->rulesMemory = $rulesMemory;
        $this->dataDictionary = $dataDictionary;
    }

    /**
     * Process query using V2 Enterprise Architecture (Boost, MCP, Agents, Multi-Provider Failover)
     */
    public function ask(string $prompt, ?int $conversationId = null, ?string $preferredProvider = null): array
    {
        $t0 = microtime(true);

        // 1. Boost Cache Check (0ms Response)
        $cached = $this->boostCache->get($prompt);
        if ($cached !== null) {
            $cached['boost_cache_hit'] = true;
            $cached['latency_ms'] = round((microtime(true) - $t0) * 1000);
            return $cached;
        }

        // 2. Gestionar Conversación
        $conversation = null;
        if ($conversationId) {
            $conversation = AiConversation::find($conversationId);
        }
        if (!$conversation) {
            $conversation = AiConversation::create([
                'user_id' => Auth::id() ?? 1,
                'title' => mb_substr($prompt, 0, 45) . (mb_strlen($prompt) > 45 ? '...' : ''),
                'model_used' => 'AI V2 Enterprise SDK',
            ]);
        }

        $memory = new ConversationMemory($conversation->id);
        $memory->remember('user', $prompt);

        // 3. Routing de Agente Especializado
        $agent = $this->agentRouter->route($prompt);

        // 4. Saludos o Despedidas rápidas
        if (preg_match('/^(hola|buenos d[ií]as|buenas tardes|buenas noches|qu[eé] tal|saludos|gracias|chao)[\s\.,!¡?¿]*$/iu', trim($prompt))) {
            $content = "¡Hola! 👋 Soy el **Asistente IA V2 (Laravel SDK Enterprise)**.\n\n" .
                       "Opero con **Multi-Provider Failover en cascada**, **Protocolo MCP** y **Agentes Especializados**:\n" .
                       "- {$agent->getRoleDescription()}\n\n" .
                       "¿Qué reporte, estadística o cálculo deseas consultar hoy?";
            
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
                        // Síntesis inteligente con el LLM para responder exactamente lo que el usuario preguntó
                        try {
                            $synthesisSystem = "Eres el Asistente IA de Estadísticas CIS San Miguel. Tu misión es responder DIRECTA Y ESPECÍFICAMENTE a la pregunta del usuario usando los datos oficiales obtenidos de la base de datos. Utiliza formato Markdown elegante, negritas, emojis y listas con viñetas. Si el usuario preguntó por qué médicos vieron los casos, lista los médicos con sus cantidades exactas. Si preguntó por totales o colonias, responde con precisión. Si hay enlaces o descargas, incluye el tag [EXCEL_DOWNLOAD|URL|nombre_archivo.xlsx]. Sé analítico, claro y profesional.";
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
}
