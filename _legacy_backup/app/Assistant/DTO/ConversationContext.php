<?php

namespace App\Assistant\DTO;

use App\Assistant\Enums\IntentType;

class ConversationContext
{
    /** @var array Historial de mensajes recientes */
    public array $history = [];

    /** @var IntentType|null Intención activa previamente */
    public ?IntentType $previousIntent = null;

    /** @var EntityCollection Entidades acumuladas activas */
    public EntityCollection $activeEntities;

    /** @var bool Indica si se detectó un cambio de tema con respecto al contexto previo */
    public bool $topicChanged = false;

    /** @var bool Indica si el contexto anterior fue utilizado */
    public bool $contextUsed = false;

    /** @var array Preferencias o reglas aprendidas del centro */
    public array $centerRules = [];

    public function __construct(array $history = [], ?IntentType $previousIntent = null, ?EntityCollection $activeEntities = null)
    {
        $this->history = $history;
        $this->previousIntent = $previousIntent;
        $this->activeEntities = $activeEntities ?? new EntityCollection();
    }

    public function resetActiveState(): void
    {
        $this->previousIntent = null;
        $this->activeEntities = new EntityCollection();
        $this->topicChanged = true;
        $this->contextUsed = false;
    }
}
