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

    public function __construct()
    {
        $this->apiKey = env('GEMINI_API_KEY');
        $this->model = env('GEMINI_MODEL', 'gemini-3.5-flash');
        $this->timeout = (int) env('GEMINI_TIMEOUT', 10);
        $this->baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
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

        $targetModel = $options['model'] ?? $this->model;
        $targetModel = str_replace(['models/', 'gemini/'], '', $targetModel);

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

        $endpoint = "{$this->baseUrl}/models/{$targetModel}:generateContent?key={$this->apiKey}";

        $response = Http::timeout($this->timeout)
            ->withOptions(['curl' => [CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4]])
            ->withHeaders(['Content-Type' => 'application/json'])
            ->post($endpoint, $payload);

        if (!$response->successful()) {
            $err = $response->json()['error']['message'] ?? $response->body();
            throw new Exception("Gemini Cloud Error ({$response->status()}): {$err}");
        }

        $data = $response->json();
        $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';

        return [
            'content' => $text,
            'tool_calls' => [],
            'model' => $targetModel,
            'provider' => 'gemini',
        ];
    }

    public function stream(array $messages, callable $onChunk, array $tools = [], array $options = []): void
    {
        // En caso de que se use stream, enviamos chunks simulados o respuesta completa
        $res = $this->chat($messages, $tools, $options);
        $text = $res['content'];
        $words = preg_split('/(\s+)/u', $text, -1, PREG_SPLIT_DELIM_CAPTURE);
        
        foreach ($words as $w) {
            $onChunk($w, false);
            usleep(15000); // 15ms suave
        }
        $onChunk('', true);
    }
}
