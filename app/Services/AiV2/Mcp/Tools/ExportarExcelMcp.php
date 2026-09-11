<?php

namespace App\Services\AiV2\Mcp\Tools;

use App\Services\AiV2\Contracts\McpToolInterface;
use App\Services\Ai\AiToolsService;

class ExportarExcelMcp implements McpToolInterface
{
    protected AiToolsService $toolsService;

    public function __construct(AiToolsService $toolsService)
    {
        $this->toolsService = $toolsService;
    }

    public function getName(): string
    {
        return 'solicitar_exportacion_excel';
    }

    public function getDescription(): string
    {
        return 'Genera y descarga un archivo Excel (.xlsx) estructurado con atenciones, diagnósticos o productividad según filtros de fecha.';
    }

    public function getSchema(): array
    {
        return [
            'type' => 'object',
            'properties' => [
                'tipo_exportacion' => [
                    'type' => 'string',
                    'enum' => ['atenciones', 'diagnosticos', 'hora_medico'],
                    'description' => 'Tipo de información a vaciar en el Excel.'
                ],
                'fecha_especifica' => [
                    'type' => 'string',
                    'description' => 'Fecha exacta YYYY-MM-DD.'
                ],
                'mes' => [
                    'type' => 'integer',
                    'description' => 'Mes (1-12).'
                ],
                'anio' => [
                    'type' => 'integer',
                    'description' => 'Año.'
                ],
                'medico' => [
                    'type' => 'string',
                    'description' => 'Filtro por médico.'
                ]
            ],
            'required' => ['tipo_exportacion']
        ];
    }

    public function execute(array $arguments): array
    {
        return $this->toolsService->executeTool('solicitar_exportacion_excel', $arguments);
    }

    public function formatMarkdown(array $result, array $args = []): string
    {
        $isOk = !empty($result['listo_para_descargar']) || !empty($result['success']);
        if (!$isOk) {
            return "### **📥 Exportación a Excel (MCP)**\n\n⚠️ No fue posible generar el archivo: " . ($result['mensaje'] ?? 'Sin datos disponibles.');
        }

        $url = $result['download_url'] ?? '#';
        $filename = $result['filename'] ?? ($result['nombre_archivo'] ?? 'Reporte.xlsx');
        $tipoNombre = $result['nombre_informe'] ?? 'Vaciado de Atenciones';

        $filtros = [];
        if (!empty($args['medico'])) $filtros[] = "🩺 **Médico:** " . ucwords(strtolower($args['medico']));
        if (!empty($args['mes'])) $filtros[] = "🗓️ **Mes:** " . $args['mes'];
        if (!empty($args['ano']) || !empty($args['anio'])) $filtros[] = "📅 **Año:** " . ($args['ano'] ?? $args['anio']);
        if (!empty($args['fecha_especifica']) || !empty($args['fecha'])) $filtros[] = "📆 **Fecha:** " . ($args['fecha_especifica'] ?? $args['fecha']);
        if (!empty($args['diagnostico'])) $filtros[] = "🔬 **Diagnóstico:** " . $args['diagnostico'];

        $md = "### **📥 Archivo Excel Generado Exitosamente ({$tipoNombre})**\n\n";
        $md .= "He preparado tu vaciado de datos listo para abrir y analizar en Microsoft Excel o LibreOffice:\n\n";
        $md .= "- 📄 **Archivo:** `{$filename}`\n";
        if (!empty($filtros)) {
            $md .= "- 🔍 **Filtros aplicados:** " . implode(' | ', $filtros) . "\n";
        }
        $md .= "\n[EXCEL_DOWNLOAD|{$url}|{$filename}]\n\n";
        $md .= "👉 *Haz clic en el botón superior para descargar el archivo Excel inmediatamente.*";

        return $md;
    }
}
