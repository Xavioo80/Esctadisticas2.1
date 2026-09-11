<?php

namespace App\Services\AiV2\Providers;

use App\Services\AiV2\Contracts\AiProviderInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Exception;

class GeminiProvider implements AiProviderInterface
{
    protected ?string $apiKey;
    protected string $model;
    protected int $timeout;
    protected string $baseUrl;
    protected array $fallbackModels;

    public function __construct()
    {
        $this->apiKey = env('GEMINI_API_KEY');
        $this->model = env('GEMINI_MODEL', 'gemini-3-flash-preview');
        $this->timeout = (int) env('GEMINI_TIMEOUT', 20);
        $this->baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
        $this->fallbackModels = [
            'gemini-3-flash-preview',
            'gemini-3.1-flash-lite',
            'gemini-3.6-flash',
            'gemini-3.5-flash-lite',
        ];
    }

    public function getName(): string
    {
        return 'gemini';
    }

    public function getLabel(): string
    {
        return '✨ Google Gemini Cloud (' . $this->model . ')';
    }

    public function isAvailable(): bool
    {
        return !empty($this->apiKey) && strlen(trim($this->apiKey)) > 10;
    }

    public function chat(array $messages, array $tools = [], array $options = []): array
    {
        if (!$this->isAvailable()) {
            throw new Exception("Gemini API key no configurada.");
        }

        $requestedModel = $options['model'] ?? $this->model;
        $requestedModel = str_replace(['models/', 'gemini/'], '', $requestedModel);

        // Lista de modelos a intentar en cascada dentro de Gemini
        $modelQueue = array_unique(array_merge([$requestedModel], $this->fallbackModels));

        $systemInstruction = null;
        $contents = [];

        foreach ($messages as $msg) {
            $role = $msg['role'] ?? 'user';
            $content = $msg['content'] ?? '';
            if (empty($content)) continue;

            if ($role === 'system') {
                $systemInstruction = ['parts' => [['text' => $content]]];
            } else {
                $geminiRole = ($role === 'assistant') ? 'model' : 'user';
                $contents[] = [
                    'role' => $geminiRole,
                    'parts' => [['text' => $content]],
                ];
            }
        }

        if (empty($contents)) {
            $contents[] = ['role' => 'user', 'parts' => [['text' => 'Hola']]];
        }

        $payload = [
            'contents' => $contents,
            'generationConfig' => [
                'temperature' => $options['temperature'] ?? 0.1,
                'maxOutputTokens' => $options['maxTokens'] ?? 1024,
            ]
        ];

        if ($systemInstruction) {
            $payload['system_instruction'] = $systemInstruction;
        }

        $lastError = null;

        foreach ($modelQueue as $currentModel) {
            try {
                $endpoint = "{$this->baseUrl}/models/{$currentModel}:generateContent?key={$this->apiKey}";

                $response = Http::timeout($this->timeout)
                    ->withOptions(['curl' => [CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4]])
                    ->withHeaders(['Content-Type' => 'application/json'])
                    ->post($endpoint, $payload);

                if ($response->successful()) {
                    $data = $response->json();
                    $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
                    if (!empty($text)) {
                        return [
                            'content' => $text,
                            'tool_calls' => [],
                            'model' => $currentModel,
                            'provider' => 'gemini',
                        ];
                    }
                }

                $status = $response->status();
                $err = $response->json()['error']['message'] ?? $response->body();
                $lastError = "Gemini Error [{$currentModel}] ({$status}): {$err}";
                Log::warning("Gemini Model Fallback: Modelo [{$currentModel}] falló ({$status}). Probando siguiente...");

            } catch (\Throwable $e) {
                $lastError = "Gemini cURL Error [{$currentModel}]: " . $e->getMessage();
                Log::warning("Gemini Model Fallback: cURL en [{$currentModel}] falló: " . $e->getMessage());
            }
        }

        throw new Exception("Todos los modelos de Gemini Cloud fallaron: {$lastError}");
    }

    public function stream(array $messages, callable $onChunk, array $tools = [], array $options = []): void
    {
        $res = $this->chat($messages, $tools, $options);
        $text = $res['content'];
        $words = preg_split('/(\s+)/u', $text, -1, PREG_SPLIT_DELIM_CAPTURE);
        
        foreach ($words as $w) {
            $onChunk($w, false);
            usleep(15000);
        }
        $onChunk('', true);
    }
}
