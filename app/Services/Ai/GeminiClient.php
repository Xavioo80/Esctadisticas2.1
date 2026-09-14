<?php

namespace App\Services\Ai;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Exception;

class GeminiClient
{
    protected ?string $apiKey;
    protected string $defaultModel;
    protected int $timeout;
    protected string $baseUrl;

    public function __construct()
    {
        $this->apiKey = env('GEMINI_API_KEY');
        $this->defaultModel = env('GEMINI_MODEL', 'gemini-3.5-flash');
        $this->timeout = (int) env('GEMINI_TIMEOUT', 8);
        $this->baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
    }

    /**
     * Check if Gemini API is configured and accessible
     */
    public function isConfigured(): bool
    {
        return !empty($this->apiKey) && strlen(trim($this->apiKey)) > 10;
    }

    /**
     * Get available Gemini models
     */
    public function getAvailableModels(): array
    {
        return [
            [
                'name' => 'gemini-3.5-flash',
                'label' => '⚡️ Gemini 3.5 Flash (Estable & Ultra Rápido ~1.5s)',
                'provider' => 'gemini',
                'description' => 'Modelo de máxima estabilidad y baja latencia de Google Cloud.',
            ],
            [
                'name' => 'gemini-3.6-flash',
                'label' => '✨ Gemini 3.6 Flash (Alta Precisión Clínica)',
                'provider' => 'gemini',
                'description' => 'Mayor profundidad de análisis para consultas complejas.',
            ],
        ];
    }

    /**
     * Send chat messages to Google Gemini API
     *
     * @param array $messages Array of ['role' => 'system'|'user'|'assistant', 'content' => '...']
     * @param string|null $model
     * @param array $options
     * @return array
     * @throws Exception
     */
    public function chat(array $messages, ?string $model = null, array $options = []): array
    {
        if (!$this->isConfigured()) {
            throw new Exception("La API de Google Gemini no está configurada.\n\nPara activarla:\n1. Obtén una clave API gratuita en Google AI Studio (https://aistudio.google.com/app/apikey).\n2. Agrega en tu archivo `.env`: `GEMINI_API_KEY=tu_clave_aqui`\n3. ¡Listo! El Asistente usará Gemini con razonamiento autónomo.");
        }

        $targetModel = $model ?: $this->defaultModel;

        // Limpiar nombre si viene con prefijos
        $targetModel = str_replace(['models/', 'gemini/'], '', $targetModel);

        $systemInstruction = null;
        $contents = [];

        foreach ($messages as $msg) {
            $role = $msg['role'] ?? 'user';
            $content = $msg['content'] ?? '';

            if (empty($content)) continue;

            if ($role === 'system') {
                $systemInstruction = [
                    'parts' => [
                        ['text' => $content]
                    ]
                ];
            } else {
                $geminiRole = ($role === 'assistant') ? 'model' : 'user';
                $contents[] = [
                    'role' => $geminiRole,
                    'parts' => [
                        ['text' => $content]
                    ]
                ];
            }
        }

        // Si no hay contenido de usuario, agregar uno básico
        if (empty($contents)) {
            $contents[] = [
                'role' => 'user',
                'parts' => [['text' => 'Hola']]
            ];
        }

        $payload = [
            'contents' => $contents,
            'generationConfig' => [
                'temperature' => $options['temperature'] ?? 0.1,
                'maxOutputTokens' => $options['maxOutputTokens'] ?? 1024,
            ]
        ];

        if ($systemInstruction) {
            $payload['system_instruction'] = $systemInstruction;
        }

        if (!empty($options['response_mime_type'])) {
            $payload['generationConfig']['responseMimeType'] = $options['response_mime_type'];
        }

        try {
            $endpoint = "{$this->baseUrl}/models/{$targetModel}:generateContent?key={$this->apiKey}";
            
            $response = Http::timeout($this->timeout)
                ->withOptions([
                    'curl' => [
                        CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4,
                    ]
                ])
                ->withHeaders(['Content-Type' => 'application/json'])
                ->post($endpoint, $payload);

            if (!$response->successful()) {
                Log::error('Gemini API Error', [
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                $errJson = $response->json();
                $errMsg = $errJson['error']['message'] ?? $response->body();
                throw new Exception("Error en Gemini API ({$response->status()}): {$errMsg}");
            }

            $data = $response->json();
            $rawText = '';
            
            if (!empty($data['candidates'][0]['content']['parts'][0]['text'])) {
                $rawText = $data['candidates'][0]['content']['parts'][0]['text'];
            }

            return [
                'model' => $targetModel,
                'provider' => 'gemini',
                'message' => [
                    'role' => 'assistant',
                    'content' => $rawText,
                ],
                'raw' => $data,
            ];

        } catch (Exception $e) {
            Log::error('Gemini API Exception: ' . $e->getMessage());
            throw $e;
        }
    }
}
