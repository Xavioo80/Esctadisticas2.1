<?php

namespace App\Services\AiV2\Providers;

use App\Services\AiV2\Contracts\AiProviderInterface;
use Illuminate\Support\Facades\Http;
use Exception;

class OllamaProvider implements AiProviderInterface
{
    protected string $baseUrl;
    protected string $model;
    protected int $timeout;

    public function __construct()
    {
        $this->baseUrl = env('OLLAMA_BASE_URL', 'http://127.0.0.1:11434');
        $this->model = env('OLLAMA_MODEL', 'llama3.2:3b');
        $this->timeout = (int) env('OLLAMA_TIMEOUT', 45);
    }

    public function getName(): string
    {
        return 'ollama';
    }

    public function getLabel(): string
    {
        return '🦙 Ollama Local (' . $this->model . ' - 100% Offline)';
    }

    public function isAvailable(): bool
    {
        try {
            $res = Http::timeout(2)->get("{$this->baseUrl}/api/tags");
            return $res->successful();
        } catch (\Throwable $e) {
            return false;
        }
    }

    public function chat(array $messages, array $tools = [], array $options = []): array
    {
        $targetModel = $options['model'] ?? $this->model;

        $payload = [
            'model' => $targetModel,
            'messages' => $messages,
            'stream' => false,
            'options' => [
                'temperature' => $options['temperature'] ?? 0.1,
                'num_predict' => $options['maxTokens'] ?? 512,
            ]
        ];

        $response = Http::timeout($this->timeout)->post("{$this->baseUrl}/api/chat", $payload);

        if (!$response->successful()) {
            throw new Exception("Ollama Local Error ({$response->status()}): " . $response->body());
        }

        $data = $response->json();
        $text = $data['message']['content'] ?? '';

        return [
            'content' => $text,
            'tool_calls' => [],
            'model' => $targetModel,
            'provider' => 'ollama',
        ];
    }

    public function stream(array $messages, callable $onChunk, array $tools = [], array $options = []): void
    {
        $res = $this->chat($messages, $tools, $options);
        $words = preg_split('/(\s+)/u', $res['content'], -1, PREG_SPLIT_DELIM_CAPTURE);
        foreach ($words as $w) {
            $onChunk($w, false);
            usleep(15000);
        }
        $onChunk('', true);
    }
}
