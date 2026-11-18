<?php

namespace App\Assistant\Contracts;

use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\ConversationContext;

interface ContextManagerInterface
{
    /**
     * Carga o reconstruye el contexto conversacional a partir del conversation_id.
     */
    public function loadContext(?int $conversationId): ConversationContext;

    /**
     * Guarda un turno conversacional (mensaje del usuario y respuesta generada).
     */
    public function rememberTurn(int $conversationId, UserMessage $message, string $responseContent, array $metadata = []): void;
}
