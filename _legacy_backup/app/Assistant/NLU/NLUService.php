<?php

namespace App\Assistant\NLU;

use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\IntentResult;
use App\Assistant\DTO\EntityCollection;
use App\Assistant\DTO\ConversationContext;
use App\Assistant\Contracts\IntentClassifierInterface;
use App\Assistant\Contracts\EntityExtractorInterface;

class NLUService
{
    protected IntentClassifierInterface $ruleClassifier;
    protected ?IntentClassifierInterface $fallbackClassifier;
    protected EntityExtractorInterface $entityExtractor;

    public function __construct(
        RuleBasedIntentClassifier $ruleClassifier,
        EntityExtractor $entityExtractor,
        ?OllamaIntentClassifier $fallbackClassifier = null
    ) {
        $this->ruleClassifier = $ruleClassifier;
        $this->entityExtractor = $entityExtractor;
        $this->fallbackClassifier = $fallbackClassifier;
    }

    /**
     * Ejecuta la extracción de entidades y clasificación de intención del mensaje.
     * Retorna un arreglo asociativo con ['intentResult' => IntentResult, 'entities' => EntityCollection]
     */
    public function analyze(UserMessage $message, ?ConversationContext $context = null): array
    {
        // 1. Extraer entidades presentes en el mensaje
        $entities = $this->entityExtractor->extract($message);

        // 2. Clasificar intención mediante motor basado en reglas (0ms)
        $intentResult = $this->ruleClassifier->classify($message, $context);

        // 3. Si la confianza es baja (< 0.60) y hay fallback disponible, intentar LLM
        if ($intentResult->isLowConfidence(0.60) && $this->fallbackClassifier) {
            $fallbackResult = $this->fallbackClassifier->classify($message, $context);
            if ($fallbackResult->confidence > $intentResult->confidence) {
                $intentResult = $fallbackResult;
            }
        }

        return [
            'intentResult' => $intentResult,
            'entities' => $entities,
        ];
    }
}
