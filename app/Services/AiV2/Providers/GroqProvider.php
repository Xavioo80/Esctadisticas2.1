<?php

namespace App\Services\AiV2\Providers;

use App\Services\AiV2\Contracts\AiProviderInterface;
use Illuminate\Support\Facades\Http;
use Exception;

class GroqProvider implements AiProviderInterface
{
    protected ?string $apiKey;
    protected string $model;
    protected int $timeout;
    protected string $baseUrl;

    public function __construct()
    {
        $this->apiKey = env('GROQ_API_KEY');
        $this->model = env('GROQ_MODEL', 'llama-3.3-70b-versatile');
        $this->timeout = (int) env('GROQ_TIMEOUT', 8);
        $this->baseUrl = 'https://api.groq.com/openai/v1';
    }

    public function getName(): string
    {
        return 'groq';
    }

    public function getLabel(): string
    {
        return '⚡️ Groq Cloud (500 tokens/s - Ultra Rápido)';
    }

    public function isAvailable(): bool
    {
        return !empty($this->apiKey) && strlen(trim($this->apiKey)) > 10;
    }

    public function chat(array $messages, array $tools = [], array $options = []): array
    {
        if (!$this->isAvailable()) {
            throw new Exception("Groq API key no configurada.");
        }

        $targetModel = $options['model'] ?? $this->model;

        $response = Http::timeout($this->timeout)
            ->withToken($this->apiKey)
            ->withOptions(['curl' => [CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4]])
            ->post("{$this->baseUrl}/chat/completions", [
                'model' => $targetModel,
                'messages' => $messages,
                'temperature' => $options['temperature'] ?? 0.1,
                'max_tokens' => $options['maxTokens'] ?? 1024,
            ]);

        if (!$response->successful()) {
            throw new Exception("Groq API Error ({$response->status()}): " . $response->body());
        }

        $data = $response->json();
        $text = $data['choices'][0]['message']['content'] ?? '';

        return [
            'content' => $text,
            'tool_calls' => [],
            'model' => $targetModel,
            'provider' => 'groq',
        ];
    }

    public function stream(array $messages, callable $onChunk, array $tools = [], array $options = []): void
    {
        $res = $this->chat($messages, $tools, $options);
        $words = preg_split('/(\s+)/u', $res['content'], -1, PREG_SPLIT_DELIM_CAPTURE);
        foreach ($words as $w) {
            $onChunk($w, false);
            usleep(10000);
        }
        $onChunk('', true);
    }
}
