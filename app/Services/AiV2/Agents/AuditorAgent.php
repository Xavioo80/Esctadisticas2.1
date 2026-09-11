<?php

namespace App\Services\AiV2\Agents;

use App\Services\AiV2\Contracts\AgentInterface;
use App\Services\AiV2\Mcp\Tools\ConsultarProductividadMcp;

class AuditorAgent implements AgentInterface
{
    protected ConsultarProductividadMcp $productividadTool;

    public function __construct(ConsultarProductividadMcp $productividadTool)
    {
        $this->productividadTool = $productividadTool;
    }

    public function getName(): string
    {
        return 'agente_auditor';
    }

    public function getRoleDescription(): string
    {
        return '⏱️ Agente Auditor de Productividad: Auditoría de hora médico, rendimiento, ausencias y discrepancias.';
    }

    public function getSystemPrompt(): string
    {
        return "Eres el AGENTE AUDITOR DE PRODUCTIVIDAD MÉDICA de Estadísticas 1.7.\n" .
               "Tu especialidad es calcular horas contratadas vs trabajadas, consultas por hora, identificar sobrecarga o subutilización médica, y explicar discrepancias entre reportes.";
    }

    public function getTools(): array
    {
        return [
            $this->productividadTool,
        ];
    }

    public function canHandle(string $prompt): bool
    {
        $p = mb_strtolower($prompt);
        return str_contains($p, 'hora') || str_contains($p, 'rendimiento') || str_contains($p, 'productividad') ||
               str_contains($p, 'discrepancia') || str_contains($p, 'no cuadra') || str_contains($p, 'diferencia') ||
               str_contains($p, 'vacacion') || str_contains($p, 'incapacidad');
    }
}
