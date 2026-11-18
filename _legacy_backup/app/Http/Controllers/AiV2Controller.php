<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Services\AiV2\AiV2Orchestrator;
use App\Services\AiV2\Providers\MultiProviderManager;
use App\Services\AiV2\Mcp\McpRegistry;
use App\Services\AiV2\Stream\StreamResponseHandler;
use App\Services\AiV2\Jobs\ProcessAiBackgroundTask;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Illuminate\Support\Facades\Auth;
use Exception;

class AiV2Controller extends Controller
{
    protected AiV2Orchestrator $orchestrator;
    protected MultiProviderManager $providerManager;
    protected McpRegistry $mcpRegistry;
    protected StreamResponseHandler $streamHandler;

    public function __construct(
        AiV2Orchestrator $orchestrator,
        MultiProviderManager $providerManager,
        McpRegistry $mcpRegistry,
        StreamResponseHandler $streamHandler
    ) {
        $this->orchestrator = $orchestrator;
        $this->providerManager = $providerManager;
        $this->mcpRegistry = $mcpRegistry;
        $this->streamHandler = $streamHandler;
    }

    /**
     * Estado del ecosistema AI V2 (Providers, MCP tools, Agents)
     */
    public function status(): JsonResponse
    {
        return response()->json([
            'version' => '2.0-Enterprise-SDK',
            'providers' => $this->providerManager->getStatus(),
            'mcp_tools' => array_keys($this->mcpRegistry->all()),
            'boost_cache_enabled' => true,
            'streaming_enabled' => true,
            'queues_enabled' => true,
        ]);
    }

    /**
     * Enviar mensaje al Asistente V2
     */
    public function chat(Request $request): JsonResponse
    {
        @set_time_limit(180);
        $request->validate([
            'prompt' => 'required|string|max:4000',
            'conversation_id' => 'nullable|integer',
            'preferred_provider' => 'nullable|string',
        ]);

        $prompt = trim($request->input('prompt'));
        $conversationId = $request->input('conversation_id');
        $preferred = $request->input('preferred_provider');

        try {
            $result = $this->orchestrator->ask($prompt, $conversationId, $preferred);
            return response()->json($result);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('AI V2 Chat Error: ' . $e->getMessage(), [
                'prompt' => $prompt,
                'file' => $e->getFile() . ':' . $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'content' => "⚠️ **Atención:** Ocurrió un inconveniente al procesar la consulta:\n\n> *{$e->getMessage()}*\n\nPuedes intentar reformular tu consulta o verificar los parámetros clínicos ingresados.",
                'error' => $e->getMessage(),
                'provider' => 'Fallback Handler',
                'model' => 'Assistant Safe Recovery',
                'latency_ms' => 0,
            ], 200);
        }
    }

    /**
     * Streaming SSE token por token
     */
    public function stream(Request $request): StreamedResponse
    {
        $prompt = trim($request->query('prompt', ''));
        $preferred = $request->query('preferred_provider');

        return $this->streamHandler->createStream(function ($emit) use ($prompt, $preferred) {
            try {
                $emit('start', ['status' => 'processing', 'prompt' => $prompt]);

                // Ejecutar y transmitir
                $result = $this->orchestrator->ask($prompt, null, $preferred);

                $words = preg_split('/(\s+)/u', $result['content'], -1, PREG_SPLIT_DELIM_CAPTURE);
                foreach ($words as $w) {
                    $emit('token', ['text' => $w]);
                    usleep(12000);
                }

                $emit('metadata', [
                    'agent' => $result['agent'] ?? 'General',
                    'provider' => $result['provider'] ?? 'auto',
                    'latency_ms' => $result['latency_ms'] ?? 0,
                    'boost_cache_hit' => $result['boost_cache_hit'] ?? false,
                ]);

            } catch (\Throwable $e) {
                $emit('error', ['message' => $e->getMessage()]);
            }
        });
    }

    /**
     * Despachar tarea pesada en segundo plano con Colas de Laravel
     */
    public function dispatchBackgroundTask(Request $request): JsonResponse
    {
        $request->validate([
            'task_type' => 'required|string',
            'payload' => 'nullable|array',
        ]);

        $taskType = $request->input('task_type');
        $payload = $request->input('payload', []);
        $userId = Auth::id() ?? 1;

        ProcessAiBackgroundTask::dispatch($taskType, $payload, $userId);

        return response()->json([
            'success' => true,
            'message' => 'Tarea enviada a la cola de Laravel en segundo plano.',
            'queue' => 'default',
        ]);
    }

    /**
     * Guardar regla de entrenamiento semántico
     */
    public function saveTrainingRule(Request $request, \App\Assistant\Services\SemanticTrainingService $trainingService): JsonResponse
    {
        $request->validate([
            'prompt' => 'required|string|max:500',
            'semantic_query' => 'required|array',
        ]);

        $prompt = $request->input('prompt');
        $semanticQuery = $request->input('semantic_query');

        $result = $trainingService->saveRule($prompt, $semanticQuery);

        return response()->json($result);
    }

    /**
     * Obtener catálogos para el Estudio de Entrenamiento
     */
    public function getTrainingCatalogs(\App\Assistant\Services\SemanticTrainingService $trainingService): JsonResponse
    {
        $catalogs = $trainingService->getCatalogs();
        return response()->json([
            'success' => true,
            'catalogs' => $catalogs
        ]);
    }
}
