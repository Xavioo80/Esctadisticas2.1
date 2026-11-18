<?php

namespace App\Services\AiV2\Mcp\Tools;

use App\Services\AiV2\Contracts\McpToolInterface;
use App\Services\Ai\AiToolsService;

class ConsultarPacienteMcp implements McpToolInterface
{
    protected AiToolsService $toolsService;

    public function __construct(AiToolsService $toolsService)
    {
        $this->toolsService = $toolsService;
    }

    public function getName(): string
    {
        return 'consultar_paciente';
    }

    public function getDescription(): string
    {
        return 'Busca pacientes e historial clínico por nombre, número de identidad (DNI) o número de expediente. Devuelve ficha del paciente y sus consultas con médicos, diagnósticos (posiciones 1-7) y condiciones.';
    }

    public function getSchema(): array
    {
        return [
            'type' => 'object',
            'properties' => [
                'nombre' => [
                    'type' => 'string',
                    'description' => 'Nombre completo o parcial del paciente (ej: "Juan Perez", "Maria Lopez").'
                ],
                'identidad' => [
                    'type' => 'string',
                    'description' => 'Número de identidad o DNI del paciente con o sin guiones (ej: "0801199512345").'
                ],
                'expediente' => [
                    'type' => 'string',
                    'description' => 'Número o código de expediente clínico del paciente (ej: "12345", "CHTA720").'
                ],
            ],
            'required' => []
        ];
    }

    public function execute(array $arguments): array
    {
        return $this->toolsService->executeTool('consultar_paciente', $arguments);
    }

    public function formatMarkdown(array $result, array $args = []): string
    {
        if (empty($result['encontrado'])) {
            $msg = $result['mensaje'] ?? 'No se encontraron registros para los datos de búsqueda proporcionados.';
            return "### **🔍 Búsqueda de Paciente**\n\n> ⚠️ {$msg}\n\n*Intenta buscando por número de identidad exacto, número de expediente o con un apellido específico.*";
        }

        $p = $result['paciente'] ?? [];
        $nombre = $p['nombre'] ?? 'Desconocido';
        $identidad = $p['identidad'] ?? 'No registrado';
        $exp = $p['expediente'] ?? 'No registrado';
        $edad = $p['edad'] ?? 'No especificada';
        $sexo = $p['sexo'] ?? 'No especificado';
        $colonia = $p['colonia'] ?? 'No registrada';
        $telefono = $p['telefono'] ?? 'No registrado';

        $totalConsultas = $result['total_consultas_encontradas'] ?? count($result['historial_consultas'] ?? []);

        $md = "### **👤 Ficha Clínica: {$nombre}**\n\n";
        $md .= "| Campo | Información |\n";
        $md .= "| :--- | :--- |\n";
        $md .= "| **Identidad (DNI)** | `{$identidad}` |\n";
        $md .= "| **Expediente Clínico** | `{$exp}` |\n";
        $md .= "| **Sexo** | **{$sexo}** |\n";
        $md .= "| **Edad** | {$edad} |\n";
        $md .= "| **Colonia / Procedencia** | {$colonia} |\n";
        $md .= "| **Teléfono** | {$telefono} |\n";
        $md .= "| **Total Atenciones Halladas** | **{$totalConsultas} consulta(s)** |\n\n";

        $historial = $result['historial_consultas'] ?? [];
        if (!empty($historial)) {
            $md .= "#### **📅 Historial Reciente de Atenciones y Diagnósticos**\n\n";
            $md .= "| Fecha | Médico | Cond. Paciente | Diagnósticos Registrados |\n";
            $md .= "| :--- | :--- | :--- | :--- |\n";

            foreach (array_slice($historial, 0, 10) as $h) {
                $fecha = $h['fecha'] ?? 'N/D';
                $medico = $h['medico'] ?? 'N/D';
                $condPac = $h['condicion_paciente'] ?? 'N/D';
                
                $diags = [];
                foreach ($h['diagnosticos'] ?? [] as $d) {
                    $pos = $d['posicion'] ?? 1;
                    $nombreDiag = $d['diagnostico'] ?? '';
                    $cod = !empty($d['codigo']) ? " `[{$d['codigo']}]`" : "";
                    $cond = !empty($d['condicion']) ? " ({$d['condicion']})" : "";
                    $diags[] = "• **Diag {$pos}:** {$nombreDiag}{$cod}{$cond}";
                }
                $diagsStr = !empty($diags) ? implode("<br>", $diags) : "Sin diagnóstico registrado";

                $md .= "| {$fecha} | {$medico} | **{$condPac}** | {$diagsStr} |\n";
            }
        }

        return $md;
    }
}
