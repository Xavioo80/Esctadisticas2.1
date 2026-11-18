<?php

namespace App\Assistant\DTO;

class Entity
{
    public string $type;         // 'medico', 'diagnostico', 'grupo_edad', 'mes', 'ano', 'semana', 'colonia'
    public mixed $value;         // Normalized value: 'DIARREAS', 'menores_de_5', 'JULIO', 2026, 30
    public ?string $raw;         // Raw matched string from user
    public float $confidence;    // Confidence score (0.0 to 1.0)
    public array $metadata;      // Additional data (e.g. ['codigo_cie10' => '4'])

    public function __construct(string $type, mixed $value, ?string $raw = null, float $confidence = 1.0, array $metadata = [])
    {
        $this->type = $type;
        $this->value = $value;
        $this->raw = $raw;
        $this->confidence = $confidence;
        $this->metadata = $metadata;
    }
}
