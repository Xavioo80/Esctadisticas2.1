<?php

namespace App\Services\AiV2\Agents;

use App\Services\AiV2\Contracts\AgentInterface;
use App\Services\AiV2\Mcp\Tools\ConsultarAtencionesMcp;
use App\Services\AiV2\Mcp\Tools\ExportarExcelMcp;

class StatisticalAgent implements AgentInterface
{
    protected ConsultarAtencionesMcp $atencionesTool;
    protected ExportarExcelMcp $excelTool;

    public function __construct(ConsultarAtencionesMcp $atencionesTool, ExportarExcelMcp $excelTool)
    {
        $this->atencionesTool = $atencionesTool;
        $this->excelTool = $excelTool;
    }

    public function getName(): string
    {
        return 'agente_estadistico';
    }

    public function getRoleDescription(): string
    {
        return '📊 Agente Estadístico & Epidemiológico: Análisis de atenciones, morbilidad, grupos de edad y reportes AT-2.';
    }

    public function getSystemPrompt(): string
    {
        return "Eres el AGENTE ESTADÍSTICO Y EPIDEMIOLÓGICO de la Secretaría de Salud (Estadísticas 1.7).\n" .
               "Tu especialidad son los conteos epidemiológicos, atenciones médicas, censos por edad y sexo, pirámides poblacionales y exportación de datos.\n" .
               "Usa lenguaje riguroso y formatos limpios con viñetas claras.";
    }

    public function getTools(): array
    {
        return [
            $this->atencionesTool,
            $this->excelTool,
        ];
    }

    public function canHandle(string $prompt): bool
    {
        $p = mb_strtolower($prompt);
        return str_contains($p, 'atencion') || str_contains($p, 'consulta') || str_contains($p, 'cuanto') ||
               str_contains($p, 'cipote') || str_contains($p, 'diarrea') || str_contains($p, 'edad') ||
               str_contains($p, 'sexo') || str_contains($p, 'morbilidad') || str_contains($p, 'tasa') ||
               str_contains($p, 'excel') || str_contains($p, 'vaciado');
    }
}
