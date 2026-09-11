<?php

namespace App\Services\AiV2\Contracts;

interface AgentInterface
{
    /**
     * Unique name of the agent
     */
    public function getName(): string;

    /**
     * Title and specialty description
     */
    public function getRoleDescription(): string;

    /**
     * System instructions specialized for this agent
     */
    public function getSystemPrompt(): string;

    /**
     * MCP tools available to this specific agent
     * @return McpToolInterface[]
     */
    public function getTools(): array;

    /**
     * Determine if this agent specializes in the given user prompt
     */
    public function canHandle(string $prompt): bool;
}
