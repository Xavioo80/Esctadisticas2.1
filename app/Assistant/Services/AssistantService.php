<?php

namespace App\Assistant\Services;

use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\RoutingResult;
use App\Assistant\DTO\EntityCollection;
use App\Assistant\DTO\SemanticQuery;
use App\Assistant\Enums\IntentType;
use App\Assistant\Enums\RoutingDecision;
use App\Assistant\NLU\NLUService;
use App\Assistant\Context\ContextManager;
use App\Assistant\Context\ContextResolver;
use App\Assistant\Routing\IntentRouter;
use App\Services\AiV2\Semantic\SemanticQueryExecutor;
use App\Services\AiV2\Pipeline\InterpreterSkill;
use App\Services\AiV2\Pipeline\QuerySkill;
use App\Services\AiV2\Pipeline\PresenterSkill;
use Illuminate\Support\Facades\Log;

class AssistantService
{
    protected NLUService $nluService;
    protected ContextManager $contextManager;
    protected ContextResolver $contextResolver;
    protected IntentRouter $intentRouter;
    protected SemanticQueryExecutor $semanticExecutor;
    protected QuerySkill $querySkill;
    protected PresenterSkill $presenterSkill;
    protected SemanticTrainingService $trainingService;

    public function __construct(
        NLUService $nluService,
        ContextManager $contextManager,
        ContextResolver $contextResolver,
        IntentRouter $intentRouter,
        SemanticQueryExecutor $semanticExecutor,
        QuerySkill $querySkill,
        PresenterSkill $presenterSkill,
        SemanticTrainingService $trainingService
    ) {
        $this->nluService = $nluService;
        $this->contextManager = $contextManager;
        $this->contextResolver = $contextResolver;
        $this->intentRouter = $intentRouter;
        $this->semanticExecutor = $semanticExecutor;
        $this->querySkill = $querySkill;
        $this->presenterSkill = $presenterSkill;
        $this->trainingService = $trainingService;
    }

    /**
     * Procesa una consulta mediante el ciclo completo desacoplado:
     * UserMessage -> NLU -> ContextDecision -> IntentRouter -> Skill Execution -> Logging & Memory
     */
    public function handle(string $prompt, ?int $conversationId = null, ?int $userId = null): array
    {
        $t0 = microtime(true);
        $message = new UserMessage($prompt, $conversationId, $userId);

        // 1. Cargar Contexto Conversacional
        $context = $this->contextManager->loadContext($conversationId);

        // 2. Análisis NLU (Extracción de Entidades + Clasificación de Intención)
        $nluResult = $this->nluService->analyze($message, $context);
        $intentResult = $nluResult['intentResult'];
        $entities = $nluResult['entities'];

        // 3. Resolución Contextual y Detección de Cambio de Tema
        $contextResolved = $this->contextResolver->resolve($message, $intentResult, $entities, $context);
        $finalIntentResult = $contextResolved['intentResult'];
        $finalEntities = $contextResolved['entities'];
        $topicChanged = $contextResolved['topicChanged'];
        $contextUsed = $contextResolved['contextUsed'];

        // 4. Enrutamiento y Decisión de Ejecución / Aclaración
        $routingResult = $this->intentRouter->route($message, $finalIntentResult, $finalEntities, $context);

        // 5. Logging Estructurado de Observabilidad
        Log::info('[AssistantService] Routing Decision', [
            'user_message' => $message->text,
            'detected_intent' => $finalIntentResult->intent->value,
            'confidence' => $finalIntentResult->confidence,
            'entities' => $finalEntities->toArray(),
            'topic_changed' => $topicChanged,
            'context_used' => $contextUsed,
            'routing_decision' => $routingResult->decision->value,
            'selected_skill' => $routingResult->selectedSkill,
            'selected_tool' => $routingResult->selectedTool,
        ]);

        // 6. Ejecución según la Decisión del Router
        $response = $this->executeDecision($routingResult, $finalEntities, $t0);

        // 7. Persistir Turno en la Memoria Conversacional
        if ($conversationId) {
            $this->contextManager->rememberTurn($conversationId, $message, $response['content'], [
                'intent' => $finalIntentResult->intent->value,
                'entities' => $finalEntities->toArray(),
                'topic_changed' => $topicChanged,
                'decision' => $routingResult->decision->value
            ]);
        }

        $response['conversation_id'] = $conversationId;
        $response['routing'] = [
            'intent' => $finalIntentResult->intent->value,
            'confidence' => $finalIntentResult->confidence,
            'topic_changed' => $topicChanged,
            'context_used' => $contextUsed,
            'decision' => $routingResult->decision->value,
            'skill' => $routingResult->selectedSkill,
            'tool' => $routingResult->selectedTool,
        ];

        return $response;
    }

    protected function buildSemanticQuery(RoutingResult $routing, EntityCollection $entities): \App\DTO\SemanticQuery
    {
        $sq = new \App\DTO\SemanticQuery();
        $sq->patologia = $entities->getValue('diagnostico');
        $sq->codigo_cie10 = $entities->get('diagnostico')?->metadata['codigo_cie10'] ?? null;
        $sq->patologias = (array)($entities->getValue('diagnosticos') ?: ($sq->patologia ? [$sq->patologia] : []));
        $sq->codigos_cie10 = (array)(($entities->get('diagnostico')?->metadata['codigos_cie10'] ?? null) ?: ($sq->codigo_cie10 ? [$sq->codigo_cie10] : []));

        $sq->medico = $entities->getValue('medico');
        $sq->medicos = (array)($entities->getValue('medicos') ?: ($sq->medico ? [$sq->medico] : []));

        $sq->mes = $entities->getValue('mes');
        $sq->mes_numero = $entities->get('mes')?->metadata['numero_mes'] ?? null;
        $sq->meses = (array)($entities->getValue('meses') ?: ($sq->mes ? [$sq->mes] : []));

        $sq->ano = $entities->getValue('ano', 2026);
        $sq->anos = (array)($entities->getValue('anos') ?: [$sq->ano]);

        $sq->semana = $entities->getValue('semana');
        $sq->semanas = (array)($entities->getValue('semanas') ?: ($sq->semana ? [$sq->semana] : []));

        $sq->grupo_edad = $entities->getValue('grupo_edad');
        $sq->grupos_edad = (array)($entities->getValue('grupos_edad') ?: ($sq->grupo_edad ? [$sq->grupo_edad] : []));
        $sq->desglose_por_edad = (bool)$entities->getValue('desglose_por_edad', false);
        $sq->colonia = $entities->getValue('colonia');
        $sq->colonias = (array)($entities->getValue('colonias') ?: ($sq->colonia ? [$sq->colonia] : []));
        $sq->sexo = $entities->getValue('sexo');
        $sq->sexos = (array)($entities->getValue('sexos') ?: ($sq->sexo ? [$sq->sexo] : []));
        $sq->condicion = $entities->getValue('condicion');
        $sq->limite = (int)$entities->getValue('limite', 10);
        $sq->regla_tipo = $entities->getValue('regla_tipo');
        $sq->regla_valor_1 = $entities->getValue('regla_valor_1');
        $sq->regla_valor_2 = $entities->getValue('regla_valor_2');
        $sq->regla_campo = $entities->getValue('regla_campo', 'total');
        $sq->regla_texto = $entities->getValue('regla_texto');
        $sq->orden = $entities->getValue('orden', 'desc');
        $formatoPresentacion = $entities->getValue('formato_presentacion', 'tabla');
        $sq->formato = $formatoPresentacion;
        $sq->solicita_grafico = ($formatoPresentacion === 'grafico' || (bool)$entities->getValue('solicita_grafico', false));
        $sq->solicita_excel = ($formatoPresentacion === 'excel' || (bool)$entities->getValue('solicita_exportacion', false) || (bool)$entities->getValue('solicita_excel', false));
        return $sq;
    }

    protected function executeDecision(RoutingResult $routing, EntityCollection $entities, float $t0): array
    {
        // A. Caso: Requiere Aclaración o Decisión No Ejecutable
        if ($routing->decision === RoutingDecision::CLARIFY || !empty($routing->clarificationMessage)) {
            return [
                'success' => true,
                'content' => $routing->clarificationMessage,
                'provider' => 'Capa de Clarificación y Guía',
                'model' => 'Assistant Router 🎯',
                'tools_used' => [],
                'latency_ms' => round((microtime(true) - $t0) * 1000)
            ];
        }

        // B. Caso: Saludo o Ayuda
        if ($routing->intent === IntentType::SALUDO) {
            return [
                'success' => true,
                'content' => "¡Hola! 👋 Soy tu **Asistente de Estadísticas 1.7**.\n\n¿En qué te puedo colaborar hoy? Puedes consultarme sobre **patologías y diagnósticos (Diarreas, Dengue, etc.)**, **top causas de morbilidad**, **rendimiento médico**, **horas sin consulta (HSC)** o solicitar **reportes en Excel**.",
                'provider' => 'Conversation Engine',
                'model' => 'Assistant Core',
                'tools_used' => [],
                'latency_ms' => round((microtime(true) - $t0) * 1000)
            ];
        }

        if ($routing->intent === IntentType::AYUDA) {
            return [
                'success' => true,
                'content' => "👋 **¿Qué área de datos o reporte clínico deseas consultar?**\n\n- **Morbilidad y Patologías:** *'Top 10 causas de morbilidad'*, *'Diarreas en menores de 5 años'*, *'Casos de dengue por mes'*\n- **Registros Individuales AT-1:** *'Registros individuales de diarreas julio'*\n- **Rendimiento Médico:** *'Rendimiento de la Dra. Ivins en mayo'*\n- **Horas Sin Consulta:** *'Horas sin consulta de los doctores'*",
                'provider' => 'Conversation Engine',
                'model' => 'Assistant Core',
                'tools_used' => [],
                'latency_ms' => round((microtime(true) - $t0) * 1000)
            ];
        }

        // B.1 Caso: Estudio de Entrenamiento Semántico
        if ($routing->intent === IntentType::ENTRENAR) {
            $catalogs = $this->trainingService->getCatalogs();
            $catalogsJson = json_encode($catalogs, JSON_UNESCAPED_UNICODE);
            return [
                'success' => true,
                'content' => "🧪 **Estudio de Entrenamiento Semántico & Aprendizaje Continuo**\n\nConfigura y combina las variables clínicas abajo para generar la consulta semántica en tiempo real y alimentar el modelo de conocimiento:\n\n[TRAINING_STUDIO: {$catalogsJson}]",
                'provider' => 'Semantic Training Engine',
                'model' => 'Assistant Studio 🧪',
                'tools_used' => ['render_training_studio'],
                'latency_ms' => round((microtime(true) - $t0) * 1000)
            ];
        }

        // B.2 Caso: Top Causas de Morbilidad / Ranking Diagnósticos Más Frecuentes
        if ($routing->intent === IntentType::CONSULTAR_TOP_DIAGNOSTICOS) {
            $sq = $this->buildSemanticQuery($routing, $entities);
            $sq->intencion = 'top_diagnosticos';
            return $this->semanticExecutor->execute($sq);
        }

        // C. Caso: Morbilidad / Epidemiología / Informes AT-1
        if (in_array($routing->intent, [IntentType::CONSULTAR_MORBILIDAD, IntentType::CONSULTAR_INFORMES_AT1])) {
            $sq = $this->buildSemanticQuery($routing, $entities);

            $formato = $entities->getValue('formato_presentacion');

            if ($formato === 'tabla' || $formato === 'grafico') {
                if ($sq->semana !== null) {
                    $sq->intencion = 'patologia_por_semana';
                } elseif ($sq->grupo_edad !== null && count($sq->meses) === 1) {
                    $sq->intencion = 'patologia_en_mes';
                } elseif ($sq->grupo_edad !== null) {
                    $sq->intencion = 'patologia_por_grupo_edad';
                } elseif (count($sq->meses) === 1) {
                    $sq->intencion = 'patologia_en_mes';
                } else {
                    $sq->intencion = 'patologia_por_mes';
                }
            } elseif ($routing->intent === IntentType::CONSULTAR_INFORMES_AT1 || $formato === 'informes_at1') {
                $sq->intencion = 'patologia_registros_individuales';
            } elseif ($sq->semana !== null) {
                $sq->intencion = 'patologia_por_semana';
            } elseif ($sq->grupo_edad !== null && count($sq->meses) === 1) {
                $sq->intencion = 'patologia_en_mes';
            } elseif ($sq->grupo_edad !== null) {
                $sq->intencion = 'patologia_por_grupo_edad';
            } elseif (count($sq->meses) === 1) {
                $sq->intencion = 'patologia_en_mes';
            } else {
                $sq->intencion = 'patologia_por_mes';
            }

            return $this->semanticExecutor->execute($sq);
        }

        // D. Caso: Rendimiento Médico / Horas Sin Consulta / Hora Médico
        if (in_array($routing->intent, [IntentType::CONSULTAR_RENDIMIENTO, IntentType::CONSULTAR_HORA_MEDICO, IntentType::CONSULTAR_HSC])) {
            $sq = $this->buildSemanticQuery($routing, $entities);
            $sq->intencion = match($routing->intent) {
                IntentType::CONSULTAR_RENDIMIENTO => 'rendimiento',
                IntentType::CONSULTAR_HSC => 'hsc',
                IntentType::CONSULTAR_HORA_MEDICO => 'hora_medico',
                default => 'rendimiento'
            };

            $queryData = $this->querySkill->execute($sq);
            return $this->presenterSkill->present($sq, $queryData, $t0);
        }

        // E. Caso: Atenciones Generales
        if ($routing->intent === IntentType::CONSULTAR_ATENCIONES) {
            $sq = $this->buildSemanticQuery($routing, $entities);
            $sq->intencion = (count($sq->meses) === 1 && !empty($sq->mes)) ? 'atenciones_en_mes' : 'atenciones_por_mes';
            return $this->semanticExecutor->execute($sq);
        }

        // Fallback genérico seguro
        return [
            'success' => false,
            'content' => 'No se pudo completar la ejecución de la consulta.',
            'provider' => 'Fallback Handler',
            'model' => 'Assistant Core',
            'tools_used' => [],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }
}
