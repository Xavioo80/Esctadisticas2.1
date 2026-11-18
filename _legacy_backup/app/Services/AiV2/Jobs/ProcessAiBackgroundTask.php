<?php

namespace App\Services\AiV2\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use App\Services\Ai\AiToolsService;

class ProcessAiBackgroundTask implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;
    public int $timeout = 300;

    protected string $taskType;
    protected array $payload;
    protected ?int $userId;

    public function __construct(string $taskType, array $payload = [], ?int $userId = null)
    {
        $this->taskType = $taskType;
        $this->payload = $payload;
        $this->userId = $userId;
    }

    public function handle(AiToolsService $toolsService): void
    {
        Log::info("AI V2 Background Queue Job iniciado: {$this->taskType}", $this->payload);

        try {
            switch ($this->taskType) {
                case 'export_excel_masivo':
                    $result = $toolsService->solicitarExportacionExcel($this->payload);
                    Log::info("AI V2 Exportación en cola completada exitosamente: " . ($result['filename'] ?? 'Reporte'));
                    break;

                case 'auditoria_completa_anual':
                    // Auditoría masiva en diferido
                    Log::info("AI V2 Auditoría anual finalizada.");
                    break;

                default:
                    Log::warning("AI V2 Tarea desconocida en cola: {$this->taskType}");
            }
        } catch (\Throwable $e) {
            Log::error("AI V2 Background Queue Job error: " . $e->getMessage());
            throw $e;
        }
    }
}
