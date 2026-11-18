<?php

namespace App\Services\AiV2\Mcp;

use App\Services\AiV2\Contracts\McpToolInterface;
use App\Services\AiV2\Mcp\Tools\ConsultarAtencionesMcp;
use App\Services\AiV2\Mcp\Tools\ConsultarProductividadMcp;
use App\Services\AiV2\Mcp\Tools\ExportarExcelMcp;
use App\Services\AiV2\Mcp\Tools\ConsultarPacienteMcp;
use Exception;

class McpRegistry
{
    /** @var McpToolInterface[] */
    protected array $tools = [];

    public function __construct(
        ConsultarAtencionesMcp $atenciones,
        ConsultarProductividadMcp $productividad,
        ExportarExcelMcp $excel,
        ConsultarPacienteMcp $pacientes
    ) {
        $this->register($atenciones);
        $this->register($productividad);
        $this->register($excel);
        $this->register($pacientes);
    }

    public function register(McpToolInterface $tool): void
    {
        $this->tools[$tool->getName()] = $tool;
    }

    public function get(string $name): ?McpToolInterface
    {
        return $this->tools[$name] ?? null;
    }

    /**
     * @return McpToolInterface[]
     */
    public function all(): array
    {
        return $this->tools;
    }

    /**
     * Return all tools formatted as JSON Schema according to Model Context Protocol
     */
    public function getMcpManifest(): array
    {
        $manifest = [];
        foreach ($this->tools as $name => $tool) {
            $manifest[] = [
                'name' => $name,
                'description' => $tool->getDescription(),
                'inputSchema' => $tool->getSchema(),
            ];
        }
        return $manifest;
    }

    /**
     * Execute a tool by name with arguments
     */
    public function execute(string $name, array $args = []): array
    {
        $tool = $this->get($name);
        if (!$tool) {
            throw new Exception("Herramienta MCP [{$name}] no registrada en el sistema.");
        }

        return $tool->execute($args);
    }
}
