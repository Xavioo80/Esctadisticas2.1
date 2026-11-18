<?php

namespace App\Assistant\DTO;

use App\Assistant\Enums\IntentType;

class IntentResult
{
    public IntentType $intent;
    public float $confidence;
    public string $reason;
    public string $classifierUsed; // 'RuleBased', 'Ollama', 'External'
    public array $metadata;

    public function __construct(
        IntentType $intent = IntentType::DESCONOCIDO,
        float $confidence = 0.0,
        string $reason = '',
        string $classifierUsed = 'RuleBased',
        array $metadata = []
    ) {
        $this->intent = $intent;
        $this->confidence = $confidence;
        $this->reason = $reason;
        $this->classifierUsed = $classifierUsed;
        $this->metadata = $metadata;
    }

    public function isHighConfidence(float $threshold = 0.85): bool
    {
        return $this->confidence >= $threshold;
    }

    public function isAmbiguous(float $lowThreshold = 0.60, float $highThreshold = 0.85): bool
    {
        return $this->confidence >= $lowThreshold && $this->confidence < $highThreshold;
    }

    public function isLowConfidence(float $lowThreshold = 0.60): bool
    {
        return $this->confidence < $lowThreshold;
    }
}
