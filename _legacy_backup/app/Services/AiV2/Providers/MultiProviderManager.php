<?php

namespace App\Services\AiV2\Providers;

use App\Services\AiV2\Contracts\AiProviderInterface;
use Illuminate\Support\Facades\Log;
use Exception;

class MultiProviderManager
{
    /** @var AiProviderInterface[] */
    protected array $providers = [];

    public function __construct()
    {
        // Registro de proveedores Cloud & Prism SDK
        $this->providers = [
            'prism' => app(PrismProvider::class),
            'gemini' => app(GeminiProvider::class),
            'groq' => app(GroqProvider::class),
        ];
    }

    /**
     * Get list of all registered providers and their availability
     */
    public function getStatus(): array
    {
        $status = [];
        foreach ($this->providers as $key => $p) {
            $status[$key] = [
                'name' => $p->getName(),
                'label' => $p->getLabel(),
                'available' => $p->isAvailable(),
            ];
        }
        return $status;
    }

    /**
     * Execute chat with Automatic Multi-Provider Failover
     *
     * @param array $messages
     * @param string|null $preferredProvider
     * @param array $tools
     * @param array $options
     * @return array Standardized result with failover details
     */
    public function chatWithFailover(array $messages, ?string $preferredProvider = null, array $tools = [], array $options = []): array
    {
        $orderedQueue = $this->buildProviderQueue($preferredProvider);
        $attempts = [];

        foreach ($orderedQueue as $providerKey => $provider) {
            if (!$provider->isAvailable()) {
                continue;
            }

            try {
                $t0 = microtime(true);
                $result = $provider->chat($messages, $tools, $options);
                $duration = round((microtime(true) - $t0) * 1000);

                $result['latency_ms'] = $duration;
                $result['failover_history'] = $attempts;
                $result['used_provider'] = $providerKey;

                return $result;

            } catch (\Throwable $e) {
                Log::warning("AI V2 Failover: Proveedor [{$providerKey}] falló: " . $e->getMessage());
                $attempts[] = [
                    'provider' => $providerKey,
                    'error' => $e->getMessage(),
                ];
                // Continúa automáticamente al siguiente proveedor en la cola
            }
        }

        // Si todos fallaron, arrojar resumen descriptivo
        throw new Exception("Todos los proveedores de IA fallaron tras los reintentos: " . json_encode($attempts, JSON_UNESCAPED_UNICODE));
    }

    /**
     * Stream with Automatic Multi-Provider Failover
     */
    public function streamWithFailover(array $messages, callable $onChunk, ?string $preferredProvider = null, array $tools = [], array $options = []): string
    {
        $orderedQueue = $this->buildProviderQueue($preferredProvider);

        foreach ($orderedQueue as $providerKey => $provider) {
            if (!$provider->isAvailable()) {
                continue;
            }

            try {
                $provider->stream($messages, $onChunk, $tools, $options);
                return $providerKey;
            } catch (\Throwable $e) {
                Log::warning("AI V2 Stream Failover: Proveedor [{$providerKey}] falló: " . $e->getMessage());
            }
        }

        throw new Exception("No fue posible transmitir la respuesta con ningún proveedor disponible.");
    }

    /**
     * Build queue prioritizing the user preference, then falling back safely
     */
    protected function buildProviderQueue(?string $preferred): array
    {
        $queue = [];

        if ($preferred) {
            $prefKey = null;
            if (isset($this->providers[$preferred])) {
                $prefKey = $preferred;
            } elseif (str_contains(strtolower($preferred), 'gemini') && isset($this->providers['gemini'])) {
                $prefKey = 'gemini';
            } elseif (str_contains(strtolower($preferred), 'groq') && isset($this->providers['groq'])) {
                $prefKey = 'groq';
            }

            if ($prefKey) {
                $queue[$prefKey] = $this->providers[$prefKey];
            }
        }

        foreach ($this->providers as $k => $p) {
            if (!isset($queue[$k])) {
                $queue[$k] = $p;
            }
        }

        return $queue;
    }
}
