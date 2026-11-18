<?php

namespace App\Services\AiV2\Memory;

use App\Services\AiV2\Contracts\MemoryInterface;
use App\Models\AiMessage;

class ConversationMemory implements MemoryInterface
{
    protected ?int $conversationId;

    public function __construct(?int $conversationId = null)
    {
        $this->conversationId = $conversationId;
    }

    public function setConversationId(int $id): self
    {
        $this->conversationId = $id;
        return $this;
    }

    public function remember(string $role, string $content, array $metadata = []): void
    {
        if (!$this->conversationId) return;

        AiMessage::create([
            'conversation_id' => $this->conversationId,
            'role' => $role,
            'content' => $content,
            'metadata' => !empty($metadata) ? json_encode($metadata) : null,
        ]);
    }

    public function getContextWindow(int $limit = 6): array
    {
        if (!$this->conversationId) return [];

        $history = AiMessage::where('conversation_id', $this->conversationId)
            ->orderBy('id', 'desc')
            ->limit($limit)
            ->get()
            ->reverse();

        $messages = [];
        foreach ($history as $msg) {
            $messages[] = [
                'role' => $msg->role,
                'content' => $msg->content ?? '',
            ];
        }

        return $messages;
    }

    public function clear(): void
    {
        if (!$this->conversationId) return;
        AiMessage::where('conversation_id', $this->conversationId)->delete();
    }
}
