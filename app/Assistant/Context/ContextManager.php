<?php

namespace App\Assistant\Context;

use App\Assistant\Contracts\ContextManagerInterface;
use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\ConversationContext;
use App\Assistant\DTO\EntityCollection;
use App\Assistant\Enums\IntentType;
use App\Models\AiMessage;

class ContextManager implements ContextManagerInterface
{
    public function loadContext(?int $conversationId): ConversationContext
    {
        if (!$conversationId) {
            return new ConversationContext();
        }

        $historyRecords = AiMessage::where('conversation_id', $conversationId)
            ->orderBy('id', 'desc')
            ->limit(6)
            ->get()
            ->reverse();

        $history = [];
        $lastIntent = null;
        $activeEntities = new EntityCollection();

        foreach ($historyRecords as $msg) {
            $history[] = [
                'role' => $msg->role,
                'content' => $msg->content ?? '',
            ];

            if ($msg->role === 'assistant') {
                $meta = $msg->tool_calls ?: $msg->metadata;
                if (is_string($meta)) {
                    $meta = json_decode($meta, true);
                }
                if (!empty($meta) && is_array($meta)) {
                    if (!empty($meta['intent'])) {
                        $lastIntent = IntentType::tryFrom($meta['intent']);
                    }
                    if (!empty($meta['entities']) && is_array($meta['entities'])) {
                        foreach ($meta['entities'] as $type => $val) {
                            $activeEntities->set($type, $val);
                        }
                    }
                }
            }
        }

        return new ConversationContext($history, $lastIntent, $activeEntities);
    }

    public function rememberTurn(int $conversationId, UserMessage $message, string $responseContent, array $metadata = []): void
    {
        // Guardar mensaje de usuario
        AiMessage::create([
            'conversation_id' => $conversationId,
            'role' => 'user',
            'content' => $message->text,
        ]);

        // Guardar respuesta del asistente con metadata estructurada de contexto en tool_calls
        AiMessage::create([
            'conversation_id' => $conversationId,
            'role' => 'assistant',
            'content' => $responseContent,
            'tool_calls' => !empty($metadata) ? $metadata : null,
        ]);
    }
}
