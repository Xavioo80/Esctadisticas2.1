<?php

namespace App\Assistant\DTO;

use App\Assistant\Enums\IntentType;
use App\Assistant\Enums\RoutingDecision;

class RoutingResult
{
    public RoutingDecision $decision;
    public IntentType $intent;
    public EntityCollection $entities;
    public ?string $selectedSkill;
    public ?string $selectedTool;
    public ?string $clarificationMessage;
    public float $confidence;
    public bool $topicChanged;
    public bool $contextUsed;
    public array $metadata;

    public function __construct(
        RoutingDecision $decision = RoutingDecision::UNKNOWN,
        IntentType $intent = IntentType::DESCONOCIDO,
        ?EntityCollection $entities = null,
        ?string $selectedSkill = null,
        ?string $selectedTool = null,
        ?string $clarificationMessage = null,
        float $confidence = 0.0,
        bool $topicChanged = false,
        bool $contextUsed = false,
        array $metadata = []
    ) {
        $this->decision = $decision;
        $this->intent = $intent;
        $this->entities = $entities ?? new EntityCollection();
        $this->selectedSkill = $selectedSkill;
        $this->selectedTool = $selectedTool;
        $this->clarificationMessage = $clarificationMessage;
        $this->confidence = $confidence;
        $this->topicChanged = $topicChanged;
        $this->contextUsed = $contextUsed;
        $this->metadata = $metadata;
    }

    public function isExecutable(): bool
    {
        return $this->decision === RoutingDecision::EXECUTE;
    }

    public function requiresClarification(): bool
    {
        return $this->decision === RoutingDecision::CLARIFY;
    }
}
