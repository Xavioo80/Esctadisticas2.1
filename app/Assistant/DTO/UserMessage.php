<?php

namespace App\Assistant\DTO;

class UserMessage
{
    public string $text;
    public string $cleanText;
    public ?int $conversationId;
    public ?int $userId;
    public array $metadata;
    public float $receivedAt;

    public function __construct(string $text, ?int $conversationId = null, ?int $userId = null, array $metadata = [])
    {
        $this->text = $text;
        $this->cleanText = mb_strtolower(trim($text));
        $this->conversationId = $conversationId;
        $this->userId = $userId;
        $this->metadata = $metadata;
        $this->receivedAt = microtime(true);
    }
}
