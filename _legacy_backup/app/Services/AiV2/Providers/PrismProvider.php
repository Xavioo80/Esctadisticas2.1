<?php

namespace App\Services\AiV2\Providers;

use App\Services\AiV2\Contracts\AiProviderInterface;
use Prism\Prism\Facades\Prism;
use Prism\Prism\Enums\Provider;
use Illuminate\Support\Facades\Log;
use Exception;

class PrismProvider implements AiProviderInterface
{
    protected string $apiKey;
    protected string $model;
    protected array $fallbackModels;

    public function __construct()
    {
        $this->apiKey = (string)(config('services.gemini.key') ?? env('GEMINI_API_KEY', ''));
        $this->model = (string)(env('PRISM_GEMINI_MODEL', 'gemini-3.1-flash-lite'));
        $this->fallbackModels = [
            'gemini-3.1-flash-lite',
            'gemini-3-flash-preview',
            'gemini-3.6-flash',
            'gemini-1.5-flash',
        ];
    }

    public function getName(): string
    {
        return 'prism';
    }

    public function getLabel(): string
    {
        return '⚡ Prism PHP Enterprise SDK (' . $this->model . ')';
    }

    public function isAvailable(): bool
    {
        return !empty($this->apiKey) && strlen(trim($this->apiKey)) > 10;
    }

    public function chat(array $messages, array $tools = [], array $options = []): array
    {
        $systemPrompt = '';
        $userPrompt = '';
        $history = [];

        foreach ($messages as $msg) {
            $role = $msg['role'] ?? 'user';
            $content = $msg['content'] ?? '';

            if ($role === 'system') {
                $systemPrompt .= ($systemPrompt ? "\n\n" : "") . $content;
            } elseif ($role === 'user') {
                $userPrompt = $content; // Último mensaje de usuario
            } else {
                $history[] = $msg;
            }
        }

        $modelsToTry = array_unique(array_merge([$this->model], $this->fallbackModels));
        $lastException = null;

        foreach ($modelsToTry as $candidateModel) {
            try {
                $request = Prism::text()
                    ->using(Provider::Gemini, $candidateModel);

                if (!empty($systemPrompt)) {
                    $request->withSystemPrompt($systemPrompt);
                }

                $request->withPrompt($userPrompt ?: "Hola");

                if (!empty($options['temperature'])) {
                    $request->usingTemperature((float)$options['temperature']);
                }

                $response = $request->generate();

                return [
                    'content' => $response->text,
                    'tool_calls' => [],
                    'model' => $candidateModel,
                    'provider' => 'prism (gemini)',
                    'usage' => [
                        'prompt_tokens' => $response->usage->promptTokens ?? 0,
                        'completion_tokens' => $response->usage->completionTokens ?? 0,
                    ]
                ];
            } catch (\Throwable $e) {
                $lastException = $e;
                Log::warning("PrismProvider: intento fallido con {$candidateModel}: " . $e->getMessage());
                continue;
            }
        }

        throw new Exception("PrismProvider: todos los modelos de Prism fallaron. Último error: " . ($lastException ? $lastException->getMessage() : 'Desconocido'));
    }

    public function stream(array $messages, callable $onChunk, array $tools = [], array $options = []): void
    {
        // En fallback estándar para CLI/HTTP síncrono
        $result = $this->chat($messages, $tools, $options);
        $onChunk($result['content'], true);
    }
}
