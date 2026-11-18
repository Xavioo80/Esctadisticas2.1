<?php

namespace App\Services\AiV2\Contracts;

interface AiProviderInterface
{
    /**
     * Get the unique name of the provider (e.g. gemini, groq, ollama)
     */
    public function getName(): string;

    /**
     * Get human-readable label
     */
    public function getLabel(): string;

    /**
     * Check if this provider is currently configured and operational
     */
    public function isAvailable(): bool;

    /**
     * Send chat messages and receive complete response
     *
     * @param array $messages Array of ['role' => 'user'|'assistant'|'system', 'content' => string]
     * @param array $tools Optional MCP tool definitions
     * @param array $options Additional options (model, temperature, maxTokens)
     * @return array Standardized response array: ['content' => string, 'tool_calls' => array, 'model' => string, 'provider' => string]
     */
    public function chat(array $messages, array $tools = [], array $options = []): array;

    /**
     * Stream response token by token
     *
     * @param array $messages
     * @param callable $onChunk callback(string $token, bool $isDone)
     * @param array $tools
     * @param array $options
     */
    public function stream(array $messages, callable $onChunk, array $tools = [], array $options = []): void;
}
