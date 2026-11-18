<?php

namespace App\Services\AiV2\Contracts;

interface MemoryInterface
{
    /**
     * Store a message in memory
     */
    public function remember(string $role, string $content, array $metadata = []): void;

    /**
     * Retrieve recent context window formatted for LLM
     */
    public function getContextWindow(int $limit = 6): array;

    /**
     * Clear active session memory
     */
    public function clear(): void;
}
