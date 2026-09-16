<?php

namespace App\Assistant\Contracts;

use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\IntentResult;
use App\Assistant\DTO\ConversationContext;

interface IntentClassifierInterface
{
    /**
     * Clasifica la intención del mensaje del usuario de forma independiente del contexto previo.
     */
    public function classify(UserMessage $message, ?ConversationContext $context = null): IntentResult;
}
