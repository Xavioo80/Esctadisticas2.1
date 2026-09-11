<?php

namespace App\Services\AiV2\Mcp\Tools;

use App\Services\AiV2\Contracts\McpToolInterface;
use App\Services\Ai\AiToolsService;

class ConsultarProductividadMcp implements McpToolInterface
{
    protected AiToolsService $toolsService;

    public function __construct(AiToolsService $toolsService)
    {
        $this->toolsService = $toolsService;
    }

    public function getName(): string
    {
        return 'consultar_hora_medico';
    }

    public function getDescription(): string
    {
        return 'Analiza la productividad médica, horas contratadas, horas trabajadas, consultas por hora, vacaciones e incapacidades.';
    }

    public function getSchema(): array
    {
        return [
            'type' => 'object',
            'properties' => [
                'medico' => [
                    'type' => 'string',
                    'description' => 'Nombre del profesional médico a auditar.'
                ],
                'mes' => [
                    'type' => 'integer',
                    'description' => 'Número de mes (1 al 12).'
                ],
                'anio' => [
                    'type' => 'integer',
                    'description' => 'Año a auditar (ej: 2024).'
                ]
            ],
            'required' => []
        ];
    }

    public function execute(array $arguments): array
    {
        return $this->toolsService->executeTool('consultar_hora_medico', $arguments);
    }

    public function formatMarkdown(array $result, array $args = []): string
    {
        if (isset($result['total_medicos']) && $result['total_medicos'] === 0) {
            return "### **⏱️ Productividad y Hora Médico (MCP)**\n\n⚠️ " . ($result['mensaje'] ?? 'No se registraron datos para este período.');
        }

        $medicos = $result['medicos'] ?? [];
        $md = "### **⏱️ Análisis de Productividad y Horas de Médicos (MCP Engine)**\n\n";

        foreach (array_slice($medicos, 0, 5) as $m) {
            $md .= "#### 🩺 **{$m['nombre']}** ({$m['especialidad']} - {$m['jornada']})\n";
            $md .= "- ⏱️ **Horas Contratadas:** `{$m['horas_contratadas']}` | **Horas Trabajadas:** `{$m['horas_trabajadas']}`\n";
            $md .= "- 🩺 **Consultas Realizadas:** `{$m['consultas_totales']}`\n";
            $md .= "- ⚡ **Rendimiento:** `{$m['consultas_por_hora']} consultas/hora` *(Estado: {$m['diagnostico_rendimiento']})*\n\n";
        }

        return $md;
    }
}
