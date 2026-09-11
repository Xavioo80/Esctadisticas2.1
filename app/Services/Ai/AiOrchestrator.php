<?php

namespace App\Services\Ai;

use App\Models\AiConversation;
use App\Models\AiMessage;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Exception;

class AiOrchestrator
{
    protected OllamaClient $ollama;
    protected GeminiClient $gemini;
    protected AiToolsService $toolsService;

    public function __construct(OllamaClient $ollama, GeminiClient $gemini, AiToolsService $toolsService)
    {
        $this->ollama = $ollama;
        $this->gemini = $gemini;
        $this->toolsService = $toolsService;
    }

    /**
     * Process a user query through the AI Engine with Tool-Calling and Knowledge Base
     */
    public function ask(string $prompt, ?int $conversationId = null, ?string $model = null): array
    {
        // 1. Obtener o crear conversación
        $conversation = null;
        if ($conversationId) {
            $conversation = AiConversation::find($conversationId);
        }

        if (!$conversation) {
            $conversation = AiConversation::create([
                'user_id' => Auth::id() ?? 1,
                'title' => mb_substr($prompt, 0, 45) . (mb_strlen($prompt) > 45 ? '...' : ''),
                'model_used' => $model,
            ]);
        }

        // 2. Guardar mensaje del usuario
        $userMessage = AiMessage::create([
            'conversation_id' => $conversation->id,
            'role' => 'user',
            'content' => $prompt,
        ]);

        // 3. Detectar si es saludo o despedida simple
        $esSaludo = preg_match('/^(hola|buenos d[ií]as|buenas tardes|buenas noches|qu[eé] tal|saludos|gracias|muchas gracias|chao|adi[oó]s)[\s\.,!¡?¿]*$/iu', trim($prompt));

        if ($esSaludo) {
            $finalContent = "¡Hola! 👋 Soy tu **Asistente de Estadísticas 1.7**.\n\nTengo la capacidad de **razonar y comprender cualquier consulta** sin importar cómo la redactes o parafrasees:\n- **Fichas y productividad de médicos** (ej: *'Quién es la Dra. Isis Rivas'*, *'Horas sin consulta de los doctores'*).\n- **Atenciones y estadísticas por edad** (ej: *'Cuántos cipotes con diarrea se atendieron'*, *'Atenciones de agosto'*).\n- **Exportación directa a Excel** (ej: *'Hazme un vaciado en xls de los diagnósticos del 27 de agosto'*).\n- **Búsqueda de pacientes e historial** (ej: *'Quién atendió al paciente con expediente 1234'*).\n- **Auditoría de discrepancias** (ej: *'Por qué no me cuadra morbilidad con el AT-2'*).\n- **Aprendizaje permanente** (ej: *'Aprende que en este centro...'*\n\n¿En qué te puedo colaborar hoy?";
            $usedModel = 'Asistente Estadísticas 1.7';

            $assistantMessage = AiMessage::create([
                'conversation_id' => $conversation->id,
                'role' => 'assistant',
                'content' => $finalContent,
            ]);

            return [
                'success' => true,
                'conversation_id' => $conversation->id,
                'conversation_title' => $conversation->title,
                'user_message_id' => $userMessage->id,
                'assistant_message_id' => $assistantMessage->id,
                'content' => $finalContent,
                'tools_used' => [],
                'model' => $usedModel,
                'created_at' => $assistantMessage->created_at->toIso8601String(),
            ];
        }

        // 4. Estrategia Fast-Path (Instantánea en < 5ms si coincide de forma exacta)
        $preRetrieved = $this->toolsService->extractIntentData($prompt);
        $toolsUsedSummary = [];
        $toolCalls = [];
        $usedModel = $model;

        try {
            if ($preRetrieved !== null) {
                // Formatear respuesta directa ultrarrápida
                $finalContent = $this->formatearRespuestaDirecta($preRetrieved);
                $usedModel = 'Sistema Estadístico RAG (Instant)';

                $toolsUsedSummary[] = [
                    'tool' => 'consulta_inmediata_' . ($preRetrieved['tipo'] ?? 'datos'),
                    'args' => ['prompt' => $prompt],
                    'result' => $preRetrieved,
                ];

            } else {
                // 5. Motor de Razonamiento Autónomo Semántico con LLM (Interpreta cualquier paráfrasis)
                $razonamientoResult = $this->procesarRazonamientoSemantico($prompt, $conversation->id, $userMessage->id, $model);
                
                $finalContent = $razonamientoResult['content'];
                $toolsUsedSummary = $razonamientoResult['tools_used'] ?? [];
                $toolCalls = $razonamientoResult['tool_calls'] ?? [];
                $usedModel = $razonamientoResult['model'] ?? $model;
            }

            // 6. Guardar mensaje de respuesta del asistente
            $assistantMessage = AiMessage::create([
                'conversation_id' => $conversation->id,
                'role' => 'assistant',
                'content' => $finalContent,
                'tool_calls' => !empty($toolCalls) ? $toolCalls : null,
                'tool_results' => !empty($toolsUsedSummary) ? $toolsUsedSummary : null,
            ]);

            // Actualizar modelo en conversación
            if ($usedModel && $conversation->model_used !== $usedModel) {
                $conversation->update(['model_used' => $usedModel]);
            }

            return [
                'success' => true,
                'conversation_id' => $conversation->id,
                'conversation_title' => $conversation->title,
                'user_message_id' => $userMessage->id,
                'assistant_message_id' => $assistantMessage->id,
                'content' => $finalContent,
                'tools_used' => $toolsUsedSummary,
                'model' => $usedModel,
                'created_at' => $assistantMessage->created_at->toIso8601String(),
            ];

        } catch (Exception $e) {
            Log::error('AiOrchestrator Exception: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
            ]);

            $errorMsg = 'Error al comunicarse con el asistente de IA: ' . $e->getMessage();

            $assistantMessage = AiMessage::create([
                'conversation_id' => $conversation->id,
                'role' => 'assistant',
                'content' => $errorMsg,
            ]);

            return [
                'success' => false,
                'conversation_id' => $conversation->id,
                'conversation_title' => $conversation->title,
                'error' => $errorMsg,
                'content' => $errorMsg,
                'tools_used' => [],
                'model' => $model,
            ];
        }
    }

    /**
     * Motor de Razonamiento Semántico: interpreta cualquier pregunta parafraseada,
     * deduce la herramienta adecuada, extrae argumentos semánticos y ejecuta las acciones.
     */
    protected function procesarRazonamientoSemantico(string $prompt, int $conversationId, int $userMessageId, ?string $model): array
    {
        $systemKnowledge = AiKnowledgeBase::getSystemKnowledge();
        $nowFormatted = Carbon::now()->locale('es')->isoFormat('dddd D [de] MMMM [de] YYYY, H:mm');
        $currentDate = Carbon::now()->format('Y-m-d');
        $currentYear = Carbon::now()->year;
        $currentMonth = Carbon::now()->month;

        $toolsList = $this->toolsService->getToolsSchema();
        $toolsJson = json_encode($toolsList, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

        $systemPrompt = <<<EOT
{$systemKnowledge}

INFORMACIÓN TEMPORAL ACTUAL:
- Fecha y hora actual del servidor: {$nowFormatted}
- Fecha ISO: {$currentDate}
- Año actual: {$currentYear}
- Mes actual: {$currentMonth}

ERES EL MOTOR DE RAZONAMIENTO CLÍNICO Y ESTADÍSTICO DE "ESTADÍSTICAS 1.7".
Tu función principal es RAZONAR y COMPRENDER con total flexibilidad semántica cualquier consulta del usuario, sin importar qué tan parafraseada, coloquial, con modismos regionales, abreviaturas o faltas ortográficas esté escrita.

HERRAMIENTAS DEL SISTEMA DISPONIBLES:
{$toolsJson}

GUÍA DE INTERPRETACIÓN SEMÁNTICA:
1. Términos etarios y de población:
   - "cipotes", "chamacos", "güirros", "niños", "infantes", "menores de 5" -> usar `consultar_morbilidad_grupos_edad` con `grupo_edad: "menores_de_5"` o `edad_max: 4`.
   - "adolescentes", "jóvenes", "chavos" -> `consultar_informe_especializado` con `tipo_informe: "adolescentes"` o `consultar_morbilidad_grupos_edad` con `grupo_edad: "10_a_19"`.
   - "abuelitos", "ancianos", "tercera edad", "adulto mayor" -> `consultar_informe_especializado` con `tipo_informe: "adulto_mayor"`.
2. Jerga de descargas / reportes / hojas de cálculo:
   - "vaciado", "exel", "excel", "hoja de cálculo", "bájame", "descarga", "archivo xls", "exportar" -> `solicitar_exportacion_excel`. Si menciona diagnósticos específicos, patologías o informesat1, usar `tipo_exportacion: "diagnosticos"`. Si son atenciones generales o atencionesat1, usar `tipo_exportacion: "atenciones"`.
3. Búsqueda de personas y pacientes:
   - "quién es el paciente", "expediente de", "identidad de", "quién atendió a", "dónde vive", "historial médico de" -> `consultar_paciente`.
4. Informes especializados y programas de salud:
   - "citología", "papanicolau", "cáncer de cérvix", "pap" -> `consultar_informe_especializado` con `tipo_informe: "citologias"`.
   - "its", "enfermedades de transmisión sexual", "sífilis", "gonorrea" -> `consultar_informe_especializado` con `tipo_informe: "its"`.
   - "salud mental", "depresión", "ansiedad", "psicología" -> `consultar_informe_especializado` con `tipo_informe: "salud_mental"`.
   - "tb", "tuberculosis", "sintomático respiratorio", "tb9" -> `consultar_informe_especializado` con `tipo_informe: "tb9"`.
5. Productividad médica y horas:
   - "hora médico", "observaciones", "rendimiento", "horas perdidas", "vacaciones de los doctores", "incapacidades" -> `consultar_hora_medico`.
6. Discrepancias y auditorías entre reportes:
   - "por qué da diferente", "no me cuadran los datos", "diferencia entre morbilidad y at-2", "cuál es la razón de que difiera" -> `auditar_comparacion_reportes`.
7. Aprendizaje y reglas:
   - "aprende que", "recuerda que", "ten en cuenta esta regla", "guarda la aclaración" -> `guardar_memoria_aprendizaje`.
8. Médicos y Fichas:
   - "quién es el doctor X", "médicos activos", "jornada matutina", "consultas por hora" -> `consultar_medicos` o `consultar_atenciones`.

FORMATO DE RESPUESTA REQUERIDO:
Debes responder SIEMPRE con un único objeto JSON válido (sin explicaciones previas ni texto fuera del bloque JSON):

Si la consulta requiere consultar la base de datos o ejecutar una acción:
```json
{
  "razonamiento": "Explicación breve de lo que interpretaste y por qué seleccionas esta herramienta y argumentos",
  "accion": "ejecutar_herramienta",
  "herramienta": "nombre_exacto_de_la_herramienta",
  "argumentos": {
    "clave": "valor"
  }
}
```

Si la consulta es puramente teórica, conceptual o explicativa (ej: definiciones epidemiológicas, cómo funciona una fórmula):
```json
{
  "razonamiento": "Pregunta conceptual sobre...",
  "accion": "respuesta_conceptual",
  "respuesta": "Tu respuesta profesional con títulos en negrita (### **...**) y subtítulos en cursiva (*...:*)."
}
```
EOT;

        // Historial reciente de mensajes
        $history = AiMessage::where('conversation_id', $conversationId)
            ->where('id', '<', $userMessageId)
            ->orderBy('id', 'asc')
            ->limit(6)
            ->get();

        $messages = [
            ['role' => 'system', 'content' => $systemPrompt]
        ];

        foreach ($history as $msg) {
            if ($msg->role === 'user' || $msg->role === 'assistant') {
                $messages[] = [
                    'role' => $msg->role,
                    'content' => $msg->content ?? '',
                ];
            }
        }

        $messages[] = [
            'role' => 'user',
            'content' => $prompt,
        ];

        // Decidir proveedor: Gemini API (Cloud) vs Ollama (Local)
        $esGemini = ($model && str_contains(strtolower($model), 'gemini')) || (!$this->ollama->getStatus()['online'] && $this->gemini->isConfigured());

        if ($esGemini && $this->gemini->isConfigured()) {
            try {
                $response = $this->gemini->chat($messages, $model, [
                    'temperature' => 0.1,
                    'maxOutputTokens' => 1024,
                ]);
                $rawContent = trim($response['message']['content'] ?? '');
                $usedModel = '✨ ' . ($response['model'] ?? 'Gemini 3.5 Flash');
            } catch (\Throwable $geminiError) {
                Log::warning('Falla o timeout en Gemini Cloud, activando fallback automático a Ollama Local: ' . $geminiError->getMessage());
                if ($this->ollama->getStatus()['online']) {
                    $response = $this->ollama->chat($messages, null, 'llama3.2:3b', [
                        'temperature' => 0.1,
                        'num_predict' => 512,
                    ]);
                    $rawContent = trim($response['message']['content'] ?? '');
                    $usedModel = '🦙 ' . ($response['model'] ?? 'llama3.2:3b') . ' (Fallback Local)';
                } else {
                    throw $geminiError;
                }
            }
        } else {
            // Llamar a Ollama con temperatura baja para precisión determinista en JSON
            $response = $this->ollama->chat($messages, null, $model, [
                'temperature' => 0.1,
                'num_predict' => 512,
            ]);
            $rawContent = trim($response['message']['content'] ?? '');
            $usedModel = '🦙 ' . ($response['model'] ?? $model);
        }

        // Extraer bloque JSON de la respuesta
        $jsonData = null;
        if (preg_match('/\{[\s\S]*\}/u', $rawContent, $match)) {
            $jsonData = json_decode($match[0], true);
        }

        $toolsUsed = [];
        $toolCalls = [];

        // Si se extrajo una decisión JSON válida
        if (is_array($jsonData)) {
            $accion = $jsonData['accion'] ?? '';
            $herramienta = $jsonData['herramienta'] ?? ($jsonData['tool'] ?? '');
            $argumentos = $jsonData['argumentos'] ?? ($jsonData['arguments'] ?? []);
            $razonamiento = $jsonData['razonamiento'] ?? ($jsonData['thought'] ?? '');

            if ($accion === 'ejecutar_herramienta' && !empty($herramienta)) {
                $toolResult = $this->toolsService->executeTool($herramienta, $argumentos);
                
                $toolsUsed[] = [
                    'tool' => $herramienta,
                    'args' => $argumentos,
                    'reasoning' => $razonamiento,
                    'result' => $toolResult,
                ];

                $toolCalls[] = [
                    'id' => 'call_' . uniqid(),
                    'type' => 'function',
                    'function' => [
                        'name' => $herramienta,
                        'arguments' => json_encode($argumentos, JSON_UNESCAPED_UNICODE),
                    ],
                ];

                $formattedContent = $this->formatearRespuestaHerramienta($herramienta, $toolResult, $argumentos, $razonamiento);

                return [
                    'content' => $formattedContent,
                    'tools_used' => $toolsUsed,
                    'tool_calls' => $toolCalls,
                    'model' => $usedModel,
                ];
            }

            if ($accion === 'respuesta_conceptual' && !empty($jsonData['respuesta'])) {
                return [
                    'content' => $jsonData['respuesta'],
                    'tools_used' => [],
                    'tool_calls' => [],
                    'model' => $usedModel,
                ];
            }
        }

        // Fallback: si no devolvió JSON o falló, devolver el contenido textual generado
        return [
            'content' => $rawContent ?: 'Consulta procesada por el asistente.',
            'tools_used' => [],
            'tool_calls' => [],
            'model' => $usedModel,
        ];
    }

    /**
     * Formatea el resultado de cualquier herramienta ejecutada dinámicamente
     */
    public function formatearRespuestaHerramienta(string $toolName, array $result, array $args = [], string $razonamiento = ''): string
    {
        switch ($toolName) {
            case 'consultar_atenciones':
                if (!empty($result['coincidencias_multiples'])) {
                    $md = "### **👨‍⚕️ Múltiples Médicos Coincidentes**\n\n";
                    $md .= "*Se encontraron varias opciones para la búsqueda:*\n";
                    foreach ($result['opciones_medicos'] ?? [] as $opc) {
                        $md .= "- 🩺 {$opc['medico']} ({$opc['jornada']}): " . number_format($opc['atenciones_encontradas']) . " consultas\n";
                    }
                    return $md;
                }

                if (isset($result['total_atenciones']) && $result['total_atenciones'] === 0) {
                    $md = "### **📊 Atenciones Registradas**\n\n";
                    $md .= "⚠️ " . ($result['mensaje'] ?? 'No se encontraron registros con los filtros indicados.') . "\n\n";
                    if (!empty($result['ultimo_periodo_disponible_en_sistema'])) {
                        $md .= "*Último período disponible en base de datos:* {$result['ultimo_periodo_disponible_en_sistema']}\n";
                    }
                    return $md;
                }

                $total = number_format($result['total_atenciones'] ?? 0);
                $fem = number_format($result['desglose_por_sexo']['femenino'] ?? 0);
                $mas = number_format($result['desglose_por_sexo']['masculino'] ?? 0);
                $pacN = number_format($result['desglose_por_condicion_paciente']['pacientes_nuevos'] ?? 0);
                $pacS = number_format($result['desglose_por_condicion_paciente']['pacientes_subsecuentes'] ?? 0);
                $diagN = number_format($result['desglose_por_condicion_diagnostico_1']['diagnosticos_nuevos'] ?? 0);
                $diagS = number_format($result['desglose_por_condicion_diagnostico_1']['diagnosticos_subsecuentes'] ?? 0);

                $md = "### **📊 Atenciones Médicas Registradas**\n\n";
                $md .= "📌 Total de Consultas: {$total}\n\n";
                $md .= "*👥 Condición del Paciente (cond):*\n";
                $md .= "- 🆕 Pacientes Nuevos (N): {$pacN}\n";
                $md .= "- 🔄 Pacientes Subsecuentes (S): {$pacS}\n\n";
                $md .= "*📋 Condición del Diagnóstico Principal (cond_1):*\n";
                $md .= "- 🆕 Diagnósticos Nuevos (N): {$diagN}\n";
                $md .= "- 🔄 Diagnósticos Subsecuentes (S): {$diagS}\n\n";
                $md .= "*🚻 Distribución por Sexo (sexo):*\n";
                $md .= "- 👩 Femenino / Mujeres (M): {$fem}\n";
                $md .= "- 👨 Masculino / Hombres (H): {$mas}\n\n";

                if (!empty($result['principales_diagnosticos'])) {
                    $md .= "*📋 Principales Diagnósticos Atendidos:*\n";
                    foreach ($result['principales_diagnosticos'] as $pd) {
                        $md .= "- `{$pd['diagnostico']}`: " . number_format($pd['cantidad']) . " casos\n";
                    }
                    $md .= "\n";
                }

                if (!empty($result['medicos_muestra'])) {
                    $md .= "*👨‍⚕️ Médicos participantes:* " . implode(', ', array_slice($result['medicos_muestra'], 0, 5)) . "\n";
                }
                return $md;

            case 'consultar_medicos':
                return $this->formatearRespuestaDirecta(['tipo' => 'lista_medicos', 'datos' => $result]);

            case 'resumen_estadistico_periodo':
                return $this->formatearRespuestaDirecta(['tipo' => 'resumen_atenciones', 'datos' => $result]);

            case 'top_diagnosticos':
                return $this->formatearRespuestaDirecta(['tipo' => 'top_diagnosticos', 'datos' => $result]);

            case 'consultar_paciente':
                return $this->formatearRespuestaDirecta(['tipo' => 'ficha_paciente', 'datos' => $result]);

            case 'consultar_morbilidad_grupos_edad':
                return $this->formatearRespuestaDirecta(['tipo' => 'morbilidad_grupo_edad', 'datos' => $result]);

            case 'consultar_informe_especializado':
                return $this->formatearRespuestaDirecta(['tipo' => 'informe_especializado', 'datos' => $result]);

            case 'consultar_hora_medico':
                return $this->formatearRespuestaDirecta(['tipo' => 'hora_medico', 'datos' => $result]);

            case 'auditar_comparacion_reportes':
                return $this->formatearRespuestaDirecta(['tipo' => 'auditoria_comparacion', 'datos' => $result]);

            case 'solicitar_exportacion_excel':
                return $this->formatearRespuestaDirecta(['tipo' => 'solicitud_excel', 'datos' => $result]);

            case 'guardar_memoria_aprendizaje':
                return $this->formatearRespuestaDirecta(['tipo' => 'aprendizaje_guardado', 'datos' => $result]);

            default:
                return "```json\n" . json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "\n```";
        }
    }

    /**
     * Formateador de respuestas directas RAG con Markdown enriquecido y limpio
     * Reglas:
     * - Títulos: en negrita (### **Título**)
     * - Subtítulos: en cursiva (*Subtítulo:*)
     * - Contenido: sin negrita ni cursiva (texto regular)
     */
    protected function formatearRespuestaDirecta(array $data): string
    {
        $tipo = $data['tipo'] ?? '';

        switch ($tipo) {
            case 'medico_especifico':
                $m = $data['medico_encontrado'];
                $totalHist = number_format($data['total_atenciones_historicas'] ?? 0);
                $estadoBadge = ($m['estado'] === 'activo') ? '🟢 Activo' : '🔴 Inactivo';
                $directorBadge = $m['es_director'] ? ' | ⭐️ Director/a' : '';

                $md = "### **🩺 Ficha del Médico**\n\n";
                $md .= "*👤 {$m['nombre']} ({$estadoBadge}{$directorBadge})*\n\n";
                $md .= "- 🆔 Código Médico: `{$m['codigo']}`\n";
                $md .= "- 🎓 Especialidad: {$m['especialidad']}\n";
                $md .= "- ⏰ Jornada de Atención: {$m['jornada']}\n";
                $md .= "- ⏱️ Horas Contratadas: {$m['horas_contratadas']} hrs\n";
                $md .= "- 📈 Consultas por Hora: " . ($m['consultas_por_hora'] ?: 'No registrado') . "\n";
                $md .= "- 📊 Total Histórico: {$totalHist} consultas registradas\n\n";

                if (!empty($data['ultimos_periodos_actividad'])) {
                    $md .= "*🗓️ Actividad en Últimos Períodos:*\n";
                    foreach ($data['ultimos_periodos_actividad'] as $periodo) {
                        $cant = number_format($periodo['cant']);
                        $md .= "- 📅 {$periodo['mes']} {$periodo['ano']}: {$cant} atenciones\n";
                    }
                    $md .= "\n";
                }

                if (!empty($data['otros_posibles'])) {
                    $otrosNombres = array_map(fn($o) => $o['nombre'], $data['otros_posibles']);
                    $md .= "> 💡 *Otras coincidencias encontradas:* " . implode(', ', $otrosNombres) . "\n";
                }

                return $md;

            case 'lista_medicos':
                $medicos = $data['datos']['medicos'] ?? [];
                $total = count($medicos);

                $md = "### **👨‍⚕️ Médicos Registrados ({$total} encontrados)**\n\n";
                $md .= "*Listado de profesionales de la salud:*\n";
                foreach ($medicos as $m) {
                    $est = ($m['estado'] === 'activo') ? '🟢' : '⚪️';
                    $md .= "- `{$m['codigo']}` {$m['nombre']} — {$m['jornada']} ({$m['especialidad']}) {$est}\n";
                }
                return $md;

            case 'top_diagnosticos':
                $diagnosticos = $data['datos']['top_diagnosticos'] ?? [];
                $md = "### **📋 Diagnósticos CIE-10 Más Frecuentes**\n\n";
                $md .= "*Ranking por volumen de casos:*\n";
                $i = 1;
                foreach ($diagnosticos as $d) {
                    $casos = number_format($d['casos']);
                    $nuevos = isset($d['casos_nuevos']) ? number_format($d['casos_nuevos']) : null;
                    $subs = isset($d['casos_subsecuentes']) ? number_format($d['casos_subsecuentes']) : null;
                    $desgloseCond = ($nuevos !== null && $subs !== null) ? " (Nuevos: {$nuevos} | Subs: {$subs})" : '';
                    $md .= "{$i}. `{$d['codigo_cie10']}` {$d['diagnostico']} — {$casos} casos{$desgloseCond}\n";
                    $i++;
                }
                return $md;

            case 'resumen_atenciones':
                $res = $data['datos'] ?? [];
                $total = number_format($res['total_atenciones'] ?? 0);
                $pacNuevos = number_format($res['pacientes_nuevos'] ?? 0);
                $pacSubs = number_format($res['pacientes_subsecuentes'] ?? 0);
                $diagNuevos = number_format($res['diagnosticos_nuevos'] ?? 0);
                $diagSubs = number_format($res['diagnosticos_subsecuentes'] ?? 0);
                $femenino = number_format($res['por_sexo']['femenino'] ?? 0);
                $masculino = number_format($res['por_sexo']['masculino'] ?? 0);
                $periodo = !empty($res['periodo_consultado']) ? " ({$res['periodo_consultado']})" : '';

                $md = "### **📊 Resumen Estadístico de Atenciones{$periodo}**\n\n";
                $md .= "📌 Total de Consultas: {$total}\n\n";
                $md .= "*👥 Condición del Paciente (cond):*\n";
                $md .= "- 🆕 Pacientes Nuevos (N): {$pacNuevos}\n";
                $md .= "- 🔄 Pacientes Subsecuentes (S): {$pacSubs}\n\n";
                $md .= "*📋 Condición del Diagnóstico Principal (cond_1):*\n";
                $md .= "- 🆕 Diagnósticos Nuevos (N): {$diagNuevos}\n";
                $md .= "- 🔄 Diagnósticos Subsecuentes (S): {$diagSubs}\n\n";
                $md .= "*🚻 Distribución por Sexo (sexo):*\n";
                $md .= "- 👩 Femenino / Mujeres (M): {$femenino}\n";
                $md .= "- 👨 Masculino / Hombres (H): {$masculino}\n\n";

                if (!empty($res['top_medicos_atenciones'])) {
                    $md .= "*🏆 Médicos con mayor volumen de atenciones:*\n";
                    foreach ($res['top_medicos_atenciones'] as $tm) {
                        $c = number_format($tm['total']);
                        $md .= "- 👨‍⚕️ {$tm['medico']}: {$c} consultas\n";
                    }
                }
                return $md;

            case 'aprendizaje_guardado':
                $res = $data['datos'] ?? [];
                $topic = $res['topic'] ?? 'regla';
                $content = $res['content'] ?? '';
                $md = "### **🧠 Conocimiento Aprendido y Guardado**\n\n";
                $md .= "*Regla registrada exitosamente:*\n";
                $md .= "> [TEMA: {$topic}] {$content}\n\n";
                $md .= "Esta regla ahora está activa en mi memoria permanente y la aplicaré en todas las consultas futuras del sistema.\n";
                return $md;

            case 'solicitud_excel':
                $res = $data['datos'] ?? [];
                $nombre = $res['nombre_informe'] ?? 'Reporte';
                $archivo = $res['nombre_archivo'] ?? 'reporte.xlsx';
                $url = $res['download_url'] ?? '#';
                $filtros = $res['filtros'] ?? [];
                
                $detallesFiltro = [];
                if (!empty($filtros['diagnostico'])) $detallesFiltro[] = "Patología: " . ucfirst($filtros['diagnostico']);
                if (!empty($filtros['semana'])) $detallesFiltro[] = "Semana: " . $filtros['semana'];
                if (!empty($filtros['medico'])) $detallesFiltro[] = "Médico: " . $filtros['medico'];
                if (!empty($filtros['fecha'])) $detallesFiltro[] = "Fecha: " . $filtros['fecha'];
                if (!empty($filtros['mes'])) $detallesFiltro[] = "Mes: " . ucfirst($filtros['mes']);
                if (!empty($filtros['ano'])) $detallesFiltro[] = "Año: " . $filtros['ano'];

                $md = "### **📥 Archivo Excel Listo para Descarga**\n\n";
                $md .= "*Informe:* {$nombre}\n";
                if (!empty($detallesFiltro)) {
                    $md .= "*Filtros aplicados:* " . implode(' | ', $detallesFiltro) . "\n";
                }
                $md .= "*Nombre de archivo sugerido:* `{$archivo}`\n\n";
                $md .= "[EXCEL_DOWNLOAD|{$url}|{$archivo}]\n\n";
                $md .= "Haz clic en el botón superior para descargar la hoja de cálculo con la estructura y columnas exactas del proyecto.\n";
                return $md;

            case 'auditoria_comparacion':
                $res = $data['datos'] ?? [];
                $patologia = $res['patologia_auditada'] ?? 'PATOLOGÍA';
                $grupo = $res['grupo_edad'] ?? 'Todas las edades';
                $totalMorb = number_format($res['total_en_morbilidad_7_diagnosticos'] ?? 0);
                $enDiag1 = number_format($res['total_en_diagnostico_1_principal'] ?? 0);
                $enSec = number_format($res['total_en_diagnosticos_secundarios_2_a_7'] ?? 0);
                $pacN = number_format($res['pacientes_nuevos_cond_n'] ?? 0);
                $pacS = number_format($res['pacientes_subsecuentes_cond_s'] ?? 0);
                $diagN = number_format($res['diagnosticos_nuevos_cond1_n'] ?? 0);
                $diagS = number_format($res['diagnosticos_subsecuentes_cond1_s'] ?? 0);

                $md = "### **⚖️ Auditoría y Comparación de Reportes**\n\n";
                $md .= "*Patología Auditada: {$patologia} ({$grupo})*\n\n";
                $md .= "*📊 Desglose de Registros Encontrados:*\n";
                $md .= "- 📈 Total en Morbilidad (7 Diagnósticos unificados): {$totalMorb} casos\n";
                $md .= "- 🎯 Como Diagnóstico Principal 1 (Causa básica): {$enDiag1} casos\n";
                $md .= "- 📑 Como Diagnósticos Secundarios (2 al 7): {$enSec} casos\n";
                $md .= "- 👥 Condición Paciente (cond): Nuevos: {$pacN} | Subsecuentes: {$pacS}\n";
                $md .= "- 📋 Condición Diagnóstico (cond_1): Nuevos: {$diagN} | Subsecuentes: {$diagS}\n\n";

                $md .= "*💡 Por qué difieren las cifras con AT-2 / AT-2RN:*\n";
                $md .= "1. Diagnósticos Secundarios: Existen {$enSec} caso(s) donde '{$patologia}' se registró como diagnóstico secundario (posiciones 2 a 7). El reporte de Morbilidad incluye los 7 diagnósticos, mientras que formatos como AT-2 solo contabilizan la causa básica (Diagnóstico 1).\n";
                $md .= "2. Criterio Paciente Nuevo vs Subsecuente: Si el informe AT-2RN filtra únicamente primeras consultas (cond = 'N'), solo sumará {$pacN} caso(s), excluyendo los {$pacS} de pacientes subsecuentes en seguimiento.\n";
                return $md;

            case 'ficha_paciente':
                $res = $data['datos'] ?? [];
                if (empty($res['encontrado'])) {
                    return "### **👤 Búsqueda de Paciente**\n\n⚠️ " . ($res['mensaje'] ?? 'No se encontraron registros de pacientes con los datos proporcionados.');
                }

                $p = $res['paciente'];
                $totalConsultas = $res['total_consultas_encontradas'] ?? count($res['historial_consultas'] ?? []);

                $md = "### **👤 Ficha e Historial del Paciente**\n\n";
                $md .= "*👤 {$p['nombre']}*\n\n";
                $md .= "- 🆔 Identidad / DNI: `{$p['identidad']}`\n";
                $md .= "- 📁 Expediente Clínico: `{$p['expediente']}`\n";
                $md .= "- 🎂 Edad: {$p['edad']} | Sexo: {$p['sexo']}\n";
                $md .= "- 📍 Colonia / Comunidad: {$p['colonia']}\n";
                $md .= "- 📞 Teléfono: {$p['telefono']}\n\n";

                if (!empty($res['historial_consultas'])) {
                    $md .= "*📋 Historial de Consultas Médicas ({$totalConsultas} registradas):*\n";
                    foreach ($res['historial_consultas'] as $h) {
                        $f = $h['fecha'] ?: "{$h['mes']} {$h['ano']}";
                        $md .= "- 📅 {$f} — 👨‍⚕️ {$h['medico']} ({$h['jornada']}) | {$h['condicion_paciente']}\n";
                        if (!empty($h['diagnosticos'])) {
                            foreach ($h['diagnosticos'] as $d) {
                                $md .= "  * `{$d['codigo']}` {$d['diagnostico']} ({$d['condicion']})\n";
                            }
                        }
                    }
                }
                return $md;

            case 'morbilidad_grupo_edad':
                $res = $data['datos'] ?? [];
                $patologia = $res['patologia'] ?? 'PATOLOGÍA';
                $grupo = $res['grupo_edad'] ?? 'Todas las edades';
                $periodo = $res['periodo'] ?? '';
                $total = number_format($res['total_casos_morbilidad'] ?? 0);
                $diagN = number_format($res['desglose_por_condicion_diagnostico']['nuevos'] ?? 0);
                $diagS = number_format($res['desglose_por_condicion_diagnostico']['subsecuentes'] ?? 0);
                $diag1 = number_format($res['desglose_por_posicion_diagnostico']['diagnostico_principal_1'] ?? 0);
                $diagSec = number_format($res['desglose_por_posicion_diagnostico']['diagnosticos_secundarios_2_a_7'] ?? 0);
                $femenino = number_format($res['desglose_por_sexo']['femenino'] ?? 0);
                $masculino = number_format($res['desglose_por_sexo']['masculino'] ?? 0);

                $md = "### **🩺 Morbilidad por Grupo de Edad: {$patologia}**\n\n";
                $md .= "*Grupo Etario: {$grupo} ({$periodo})*\n";
                $md .= "📌 Total de Casos Registrados: {$total}\n\n";
                $md .= "*📋 Condición del Diagnóstico:*\n";
                $md .= "- 🆕 Diagnósticos Nuevos: {$diagN}\n";
                $md .= "- 🔄 Diagnósticos Subsecuentes: {$diagS}\n\n";
                $md .= "*🎯 Distribución por Posición:*\n";
                $md .= "- 🥇 Como Diagnóstico Principal (Diag 1): {$diag1}\n";
                $md .= "- 📑 Como Diagnósticos Secundarios (Diag 2-7): {$diagSec}\n\n";
                $md .= "*🚻 Distribución por Sexo:*\n";
                $md .= "- 👩 Femenino (Mujeres): {$femenino}\n";
                $md .= "- 👨 Masculino (Hombres): {$masculino}\n";
                return $md;

            case 'informe_especializado':
                $res = $data['datos'] ?? [];
                $titulo = $res['titulo'] ?? 'Informe Especializado';
                $total = number_format($res['total_atenciones_encontradas'] ?? 0);
                $femenino = number_format($res['desglose_por_sexo']['femenino'] ?? 0);
                $masculino = number_format($res['desglose_por_sexo']['masculino'] ?? 0);
                $pacN = number_format($res['condicion_paciente']['nuevos'] ?? 0);
                $pacS = number_format($res['condicion_paciente']['subsecuentes'] ?? 0);

                $md = "### **📑 {$titulo}**\n\n";
                $md .= "📌 Total de Atenciones: {$total}\n\n";
                $md .= "*🚻 Distribución por Sexo:*\n";
                $md .= "- 👩 Femenino (Mujeres): {$femenino}\n";
                $md .= "- 👨 Masculino (Hombres): {$masculino}\n\n";
                $md .= "*👥 Condición del Paciente:*\n";
                $md .= "- 🆕 Pacientes Nuevos (N): {$pacN}\n";
                $md .= "- 🔄 Pacientes Subsecuentes (S): {$pacS}\n\n";

                if (!empty($res['principales_patologias'])) {
                    $md .= "*📋 Patologías Más Frecuentes:*\n";
                    foreach ($res['principales_patologias'] as $tp) {
                        $cant = number_format($tp['cant']);
                        $md .= "- `{$tp['cod_1']}` {$tp['diagnostico_1']}: {$cant} casos\n";
                    }
                }
                return $md;

            case 'hora_medico':
                $res = $data['datos'] ?? [];
                if (isset($res['encontrado']) && $res['encontrado'] === false) {
                    return "### **⏱️ Análisis de Hora Médico**\n\n⚠️ " . ($res['mensaje'] ?? 'No se encontraron registros de horas sin consulta.');
                }

                $medicoNombre = $res['medico_nombre'] ?? ($res['medico'] ?? null);
                $perfil = $res['perfil_medico'] ?? null;
                $totales = $res['totales'] ?? [];
                $detalle = $res['detalle'] ?? [];
                $sintesis = $res['analisis_cualitativo'] ?? [];
                $totalReg = count($detalle);

                $md = "### **⏱️ Análisis Integral de Hora Médico y Rendimiento**\n\n";

                if ($medicoNombre) {
                    $jornadaInfo = !empty($perfil['jornada']) ? " (Jornada: {$perfil['jornada']})" : '';
                    $directorBadge = !empty($perfil['es_director']) ? " | ⭐️ Director/a" : '';
                    $md .= "*👨‍⚕️ Profesional: {$medicoNombre}{$jornadaInfo}{$directorBadge}*\n";
                    if (!empty($perfil['horas_contratadas'])) {
                        $md .= "- ⏱️ Horas Contratadas: {$perfil['horas_contratadas']} hrs/día | Consultas Esperadas/Hora: " . ($perfil['consultas_por_hora'] ?: 'No fijado') . "\n";
                    }
                    if (isset($res['total_consultas_periodo']) && $res['total_consultas_periodo'] !== null) {
                        $md .= "- 📊 Consultas Reales Registradas en este Período: " . number_format($res['total_consultas_periodo']) . " consultas\n";
                    }
                    $md .= "\n";
                }

                if (!empty($totales)) {
                    $md .= "*📊 Resumen Cuantitativo de Horas ({$totalReg} meses evaluados):*\n";
                    $md .= "- ⏱️ Total Horas sin Consulta: " . number_format($totales['total_horas_sin_consulta'], 2) . " hrs (Promedio mensual: " . number_format($totales['promedio_mensual'], 2) . " hrs/mes)\n";
                    if ($totales['vacaciones'] > 0) $md .= "- 🏖️ Vacaciones Ordinarias: " . number_format($totales['vacaciones'], 2) . " hrs\n";
                    if ($totales['incapacidad'] > 0) $md .= "- 🏥 Incapacidades Médicas: " . number_format($totales['incapacidad'], 2) . " hrs\n";
                    if ($totales['permiso_personal'] > 0) $md .= "- 📝 Permisos Personales: " . number_format($totales['permiso_personal'], 2) . " hrs\n";
                    if ($totales['capacitaciones'] > 0) $md .= "- 🎓 Capacitaciones: " . number_format($totales['capacitaciones'], 2) . " hrs\n";
                    if ($totales['compensatorio'] > 0) $md .= "- 🔄 Días Compensatorios: " . number_format($totales['compensatorio'], 2) . " hrs\n";
                    if ($totales['otras_justificadas'] > 0) $md .= "- 🏛️ Otras Justificaciones (Feriados, Asambleas, Funciones Administrativas): " . number_format($totales['otras_justificadas'], 2) . " hrs\n";
                    $md .= "\n";
                }

                if (!empty($detalle)) {
                    $md .= "*🗓️ Desglose Mensual y Justificaciones Registradas:*\n";
                    foreach ($detalle as $d) {
                        $nombreMed = (!empty($d['medico']) && !$medicoNombre) ? " — {$d['medico']}" : '';
                        $md .= "- 📅 {$d['mes']} {$d['ano']}{$nombreMed}: " . number_format($d['total_horas_sin_consulta'], 2) . " hrs sin consulta\n";
                        $md .= "  * Observación: {$d['observaciones']}\n";
                    }
                    $md .= "\n";
                }

                if (!empty($sintesis)) {
                    $md .= "*💡 Análisis y Conclusiones de Productividad:*\n";
                    foreach ($sintesis as $punto) {
                        $md .= "- {$punto}\n";
                    }
                }

                return $md;

            default:
                return "Datos recuperados satisfactoriamente.";
        }
    }
}
