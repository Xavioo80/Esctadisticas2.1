<?php

namespace App\Assistant\Contracts;

use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\IntentResult;
use App\Assistant\DTO\EntityCollection;
use App\Assistant\DTO\ConversationContext;
use App\Assistant\DTO\RoutingResult;

interface IntentRouterInterface
{
    /**
     * Enruta la consulta validando confianza, suficiencia de entidades y decisiones de aclaración.
     */
    public function route(
        UserMessage $message,
        IntentResult $intentResult,
        EntityCollection $entities,
        ConversationContext $context
    ): RoutingResult;
}
