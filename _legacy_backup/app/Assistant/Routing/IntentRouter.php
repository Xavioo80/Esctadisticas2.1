<?php

namespace App\Assistant\Routing;

use App\Assistant\Contracts\IntentRouterInterface;
use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\IntentResult;
use App\Assistant\DTO\EntityCollection;
use App\Assistant\DTO\ConversationContext;
use App\Assistant\DTO\RoutingResult;
use App\Assistant\Enums\IntentType;
use App\Assistant\Enums\RoutingDecision;

class IntentRouter implements IntentRouterInterface
{
    protected SkillResolver $skillResolver;
    protected float $highConfidenceThreshold;
    protected float $lowConfidenceThreshold;

    public function __construct(
        ?SkillResolver $skillResolver = null,
        float $highConfidenceThreshold = 0.85,
        float $lowConfidenceThreshold = 0.60
    ) {
        $this->skillResolver = $skillResolver ?: new SkillResolver();
        $this->highConfidenceThreshold = $highConfidenceThreshold;
        $this->lowConfidenceThreshold = $lowConfidenceThreshold;
    }

    public function route(
        UserMessage $message,
        IntentResult $intentResult,
        EntityCollection $entities,
        ConversationContext $context
    ): RoutingResult {
        $intent = $intentResult->intent;
        $confidence = $intentResult->confidence;
        $topicChanged = $context->topicChanged;
        $contextUsed = $context->contextUsed;

        // 1. Si la intención es desconocida o confianza muy baja (< 0.60)
        if ($intent === IntentType::DESCONOCIDO || $confidence < $this->lowConfidenceThreshold) {
            return new RoutingResult(
                RoutingDecision::CLARIFY,
                $intent,
                $entities,
                null,
                null,
                "No pude comprender con certeza tu consulta. ¿Deseas consultar atenciones médicas, morbilidad de patologías, rendimiento médico o expedientes?",
                $confidence,
                $topicChanged,
                $contextUsed
            );
        }

        // 2. Resolver la Skill y Tool asociadas
        $resolvedSkill = $this->skillResolver->resolve($intent, $entities);
        $skillName = $resolvedSkill['skill'];
        $toolName = $resolvedSkill['tool'];
        $missingEntities = $resolvedSkill['missing_entities'] ?? [];

        // 3. Caso: Ambigüedad con término aislado (0.60 <= confidence < 0.85)
        // Ejemplo: usuario escribió únicamente "diarreas"
        if ($confidence >= $this->lowConfidenceThreshold && $confidence < $this->highConfidenceThreshold) {
            if ($intent === IntentType::CONSULTAR_MORBILIDAD && $entities->has('diagnostico')) {
                $diagName = $entities->getValue('diagnostico');
                $clarifyMsg = "Entiendo que estás consultando sobre **{$diagName}**. ¿Qué deseas conocer?\n\n" .
                              "[SUGGESTIONS: Casos de {$diagName} por cada mes | Casos de {$diagName} en menores de 5 años | Registros individuales de {$diagName} (AT-1) | Médicos que atendieron {$diagName}]";

                return new RoutingResult(
                    RoutingDecision::CLARIFY,
                    $intent,
                    $entities,
                    $skillName,
                    $toolName,
                    $clarifyMsg,
                    $confidence,
                    $topicChanged,
                    $contextUsed
                );
            }
        }

        // 4. Si faltan entidades indispensables
        if (!empty($missingEntities)) {
            $missingStr = implode(', ', $missingEntities);
            return new RoutingResult(
                RoutingDecision::CLARIFY,
                $intent,
                $entities,
                $skillName,
                $toolName,
                "Para completar esta consulta necesito que indiques: {$missingStr}.",
                $confidence,
                $topicChanged,
                $contextUsed
            );
        }

        // 5. Confianza Alta (>= 0.85) y entidades completas -> Ejecución directa
        return new RoutingResult(
            RoutingDecision::EXECUTE,
            $intent,
            $entities,
            $skillName,
            $toolName,
            null,
            $confidence,
            $topicChanged,
            $contextUsed
        );
    }
}
