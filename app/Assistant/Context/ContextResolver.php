<?php

namespace App\Assistant\Context;

use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\IntentResult;
use App\Assistant\DTO\EntityCollection;
use App\Assistant\DTO\ConversationContext;
use App\Assistant\Enums\IntentType;

class ContextResolver
{
    protected TopicChangeDetector $topicDetector;

    public function __construct(?TopicChangeDetector $topicDetector = null)
    {
        $this->topicDetector = $topicDetector ?: new TopicChangeDetector();
    }

    /**
     * Resuelve y fusiona el contexto de forma selectiva respetando el Principio Fundamental:
     * "El contexto ayuda a interpretar el mensaje, pero nunca debe imponerse sobre el mensaje actual."
     */
    public function resolve(
        UserMessage $message,
        IntentResult $intentResult,
        EntityCollection $entities,
        ConversationContext $context
    ): array {
        $topicChanged = $this->topicDetector->detect($message, $intentResult, $entities, $context);
        $contextUsed = false;

        $resolvedIntent = $intentResult->intent;
        $resolvedConfidence = $intentResult->confidence;
        $resolvedReason = $intentResult->reason;
        $finalEntities = clone $entities;

        if ($topicChanged) {
            // Cambio de tema detectado: NO heredar intenciones ni entidades del tema anterior
            $context->resetActiveState();
            $contextUsed = false;
        } else {
            // Continuación válida del tema previo: Heredar selectivamente dimensiones no especificadas
            $tieneReferenciaAnterior = $finalEntities->has('referencia_anterior');
            $formatoPresentacion = $finalEntities->getValue('formato_presentacion');

            if ($context->previousIntent) {
                if ($formatoPresentacion === 'tabla' || $formatoPresentacion === 'grafico') {
                    // Cambio a tabla resumen o gráfico interactivo
                    $resolvedIntent = in_array($context->previousIntent, [IntentType::CONSULTAR_INFORMES_AT1, IntentType::CONSULTAR_MORBILIDAD])
                        ? IntentType::CONSULTAR_MORBILIDAD
                        : $context->previousIntent;
                    $resolvedConfidence = 0.95;
                    $resolvedReason = "Continuación de hilo: presentación en {$formatoPresentacion} sobre {$context->previousIntent->value}";
                    $contextUsed = true;
                } elseif ($formatoPresentacion === 'informes_at1') {
                    $resolvedIntent = IntentType::CONSULTAR_INFORMES_AT1;
                    $resolvedConfidence = 0.95;
                    $resolvedReason = "Continuación de hilo: cambio de formato a registros individuales AT-1 sobre {$context->previousIntent->value}";
                    $contextUsed = true;
                } elseif ($resolvedIntent === IntentType::ACLARAR || $resolvedIntent === IntentType::DESCONOCIDO || $tieneReferenciaAnterior) {
                    $resolvedIntent = $context->previousIntent;
                    $resolvedConfidence = 0.95;
                    $resolvedReason = "Heredando intención previa {$context->previousIntent->value} con nuevo modificador de hilo";
                    $contextUsed = true;
                }
            }

            // Heredar entidades que no entren en conflicto con el mensaje actual
            $tieneTodoElAno = $finalEntities->has('todo_el_ano') || $finalEntities->has('periodo_anual') || (bool)($finalEntities->get('meses')?->metadata['es_todo_el_ano'] ?? false);
            foreach ($context->activeEntities->all() as $type => $entity) {
                if ($tieneTodoElAno && in_array($type, ['mes', 'rango_meses'])) {
                    // Si el usuario pidió explícitamente "todo el año" o "anual", NO heredar un mes específico previo
                    continue;
                }
                if (!$finalEntities->has($type)) {
                    $finalEntities->add($entity);
                    $contextUsed = true;
                }
            }
        }

        $context->topicChanged = $topicChanged;
        $context->contextUsed = $contextUsed;
        $context->previousIntent = $resolvedIntent;
        $context->activeEntities = $finalEntities;

        $updatedIntentResult = new IntentResult(
            $resolvedIntent,
            $resolvedConfidence,
            $resolvedReason,
            $intentResult->classifierUsed,
            ['topic_changed' => $topicChanged, 'context_used' => $contextUsed]
        );

        return [
            'intentResult' => $updatedIntentResult,
            'entities' => $finalEntities,
            'context' => $context,
            'topicChanged' => $topicChanged,
            'contextUsed' => $contextUsed,
        ];
    }
}
