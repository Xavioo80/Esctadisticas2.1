<?php

namespace App\Services\AiV2\Boost;

use Illuminate\Support\Facades\Cache;

class AiBoostCache
{
    protected int $defaultTtl;

    public function __construct()
    {
        $this->defaultTtl = (int) env('AI_BOOST_CACHE_TTL', 300); // 5 minutos por defecto
    }

    /**
     * Compute a deterministic cache key for a prompt and options
     */
    public function makeKey(string $prompt, array $options = []): string
    {
        $normalized = mb_strtolower(trim(preg_replace('/\s+/', ' ', $prompt)));
        return 'ai_boost_' . md5($normalized . '_' . json_encode($options));
    }

    /**
     * Get cached result if available
     */
    public function get(string $prompt, array $options = []): ?array
    {
        $key = $this->makeKey($prompt, $options);
        return Cache::get($key);
    }

    /**
     * Store result in Boost Cache
     */
    public function put(string $prompt, array $result, array $options = [], ?int $ttl = null): void
    {
        // Don't cache errors
        if (empty($result['success'])) {
            return;
        }

        $key = $this->makeKey($prompt, $options);
        Cache::put($key, $result, $ttl ?? $this->defaultTtl);
    }

    /**
     * Clear all boost cache
     */
    public function clear(): void
    {
        // Limpieza de etiquetas o prefijos si es redis/memcached
    }
}
