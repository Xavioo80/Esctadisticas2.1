<?php

namespace App\Services\AiV2\Contracts;

interface McpToolInterface
{
    /**
     * Unique tool identifier (e.g. consultar_atenciones_mcp)
     */
    public function getName(): string;

    /**
     * Tool description for LLM reasoning
     */
    public function getDescription(): string;

    /**
     * Formal JSON Schema definition conforming to Model Context Protocol (MCP)
     */
    public function getSchema(): array;

    /**
     * Execute the tool with validated arguments
     */
    public function execute(array $arguments): array;

    /**
     * Format result to rich Markdown for user presentation
     */
    public function formatMarkdown(array $result, array $args = []): string;
}
