<?php

namespace App\Services\AiV2\Agents;

use App\Services\AiV2\Contracts\AgentInterface;
use App\Services\AiV2\Mcp\Tools\ConsultarAtencionesMcp;
use App\Services\AiV2\Mcp\Tools\ConsultarPacienteMcp;

class ClinicalAgent implements AgentInterface
{
    protected ConsultarAtencionesMcp $atencionesTool;
    protected ConsultarPacienteMcp $pacientesTool;

    public function __construct(
        ConsultarAtencionesMcp $atencionesTool,
        ConsultarPacienteMcp $pacientesTool
    ) {
        $this->atencionesTool = $atencionesTool;
        $this->pacientesTool = $pacientesTool;
    }

    public function getName(): string
    {
        return 'agente_clinico';
    }

    public function getRoleDescription(): string
    {
        return '🩺 Agente Clínico & Diagnóstico: Conocimiento CIE-10, fichas médicas, expedientes, pacientes y patologías.';
    }

    public function getSystemPrompt(): string
    {
        return "Eres el AGENTE CLÍNICO Y DIAGNÓSTICO de Estadísticas 1.7.\n" .
               "Tu especialidad es la búsqueda de pacientes (por nombre, DNI/identidad o expediente clínico), terminología médica, códigos CIE-10, médicos tratantes, jornadas de atención y patologías.";
    }

    public function getTools(): array
    {
        return [
            $this->atencionesTool,
            $this->pacientesTool,
        ];
    }

    public function canHandle(string $prompt): bool
    {
        $p = mb_strtolower($prompt);
        return str_contains($p, 'dr') || str_contains($p, 'doctor') || str_contains($p, 'medico') ||
               str_contains($p, 'cie') || str_contains($p, 'paciente') || str_contains($p, 'expediente') ||
               str_contains($p, 'diagnostico') || str_contains($p, 'clinico');
    }
}
