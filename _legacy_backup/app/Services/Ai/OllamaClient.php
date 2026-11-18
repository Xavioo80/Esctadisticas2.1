<?php

namespace App\Services\Ai;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Exception;

class OllamaClient
{
    protected string $baseUrl;
    protected string $defaultModel;
    protected int $timeout;

    public function __construct()
    {
        $this->baseUrl = rtrim(env('OLLAMA_BASE_URL', 'http://127.0.0.1:11434'), '/');
        $this->defaultModel = env('OLLAMA_MODEL', 'llama3.2:3b');
        $this->timeout = (int) env('OLLAMA_TIMEOUT', 120);
    }

    protected static ?array $cachedStatus = null;

    /**
     * Check if Ollama server is running and get available models
     */
    public function getStatus(): array
    {
        if (self::$cachedStatus !== null) {
            return self::$cachedStatus;
        }

        try {
            $response = Http::timeout(1)->get("{$this->baseUrl}/api/tags");
            
            if ($response->successful()) {
                $data = $response->json();
                $models = array_map(function ($m) {
                    return [
                        'name' => $m['name'] ?? '',
                        'size' => isset($m['size']) ? round($m['size'] / 1024 / 1024 / 1024, 2) . ' GB' : '',
                        'modified_at' => $m['modified_at'] ?? '',
                    ];
                }, $data['models'] ?? []);

                return self::$cachedStatus = [
                    'online' => true,
                    'baseUrl' => $this->baseUrl,
                    'currentModel' => $this->defaultModel,
                    'models' => $models,
                    'error' => null,
                ];
            }

            return self::$cachedStatus = [
                'online' => false,
                'baseUrl' => $this->baseUrl,
                'currentModel' => $this->defaultModel,
                'models' => [],
                'error' => 'Servidor Ollama respondió con código ' . $response->status(),
            ];
        } catch (Exception $e) {
            return self::$cachedStatus = [
                'online' => false,
                'baseUrl' => $this->baseUrl,
                'currentModel' => $this->defaultModel,
                'models' => [],
                'error' => 'No se pudo conectar a Ollama en ' . $this->baseUrl . '. Asegúrate de que Ollama esté iniciado (`ollama serve`).',
            ];
        }
    }

    /**
     * Send chat messages to Ollama API
     *
     * @param array $messages
     * @param array|null $tools
     * @param string|null $model
     * @param array $options
     * @return array
     * @throws Exception
     */
    public function chat(array $messages, ?array $tools = null, ?string $model = null, array $options = []): array
    {
        // 1. Obtener modelos disponibles actualmente en Ollama
        $status = $this->getStatus();
        if (!$status['online']) {
            throw new Exception($status['error'] ?? 'El servidor local de Ollama no responde.');
        }

        $availableModelNames = array_column($status['models'], 'name');

        if (empty($availableModelNames)) {
            throw new Exception("No tienes ningún modelo descargado en Ollama todavía.\n\nPara solucionarlo, abre tu consola/PowerShell y ejecuta:\n\n`ollama run llama3.1`\n\n(o si prefieres otro modelo ligero: `ollama run qwen2.5:7b` o `ollama run mistral`). Una vez descargado, el Asistente funcionará de inmediato.");
        }

        // 2. Determinar el modelo a utilizar
        $targetModel = $model ?: $this->defaultModel;

        // Si el modelo pedido no está en la lista pero hay otros disponibles, usar el primer modelo disponible
        $modelFound = false;
        foreach ($availableModelNames as $mName) {
            if ($mName === $targetModel || str_starts_with($mName, explode(':', $targetModel)[0])) {
                $targetModel = $mName;
                $modelFound = true;
                break;
            }
        }

        if (!$modelFound && !empty($availableModelNames)) {
            $targetModel = $availableModelNames[0];
        }

        // Descargar otros modelos de la RAM para liberar memoria si hay más de 1 modelo cargado
        try {
            $psResponse = Http::timeout(2)->get("{$this->baseUrl}/api/ps");
            if ($psResponse->successful()) {
                $running = $psResponse->json()['models'] ?? [];
                foreach ($running as $rm) {
                    $rmName = $rm['name'] ?? '';
                    if ($rmName && $rmName !== $targetModel) {
                        Http::timeout(2)->post("{$this->baseUrl}/api/generate", [
                            'model' => $rmName,
                            'keep_alive' => 0
                        ]);
                    }
                }
            }
        } catch (\Throwable $e) {}

        $payload = [
            'model' => $targetModel,
            'messages' => $messages,
            'stream' => false,
            'keep_alive' => env('OLLAMA_KEEP_ALIVE', '5m'), // 5 minutos de inactividad antes de liberar RAM automáticamente
            'options' => array_merge([
                'temperature' => 0.1,
                'num_thread' => (int) env('OLLAMA_NUM_THREAD', 8),   // Multi-hilo para CPU
                'num_ctx' => (int) env('OLLAMA_NUM_CTX', 4096),       // Contexto ágil y rápido
                'num_predict' => (int) env('OLLAMA_NUM_PREDICT', 384), // Respuestas concisas y de alta velocidad
            ], $options),
        ];

        if (!empty($tools)) {
            $payload['tools'] = $tools;
        }

        try {
            $response = Http::timeout($this->timeout)
                ->post("{$this->baseUrl}/api/chat", $payload);

            if (!$response->successful()) {
                Log::error('Ollama Chat Error', [
                    'status' => $response->status(),
                    'body' => $response->body(),
                    'payload' => $payload,
                ]);

                throw new Exception("Error en Ollama ({$response->status()}): " . $response->body());
            }

            return $response->json();
        } catch (Exception $e) {
            Log::error('Ollama Connection Exception: ' . $e->getMessage());
            throw $e;
        }
    }
}
