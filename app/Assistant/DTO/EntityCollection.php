<?php

namespace App\Assistant\DTO;

class EntityCollection
{
    /** @var array<string, Entity> */
    protected array $entities = [];

    public function add(Entity $entity): self
    {
        $this->entities[$entity->type] = $entity;
        return $this;
    }

    public function set(string $type, mixed $value, ?string $raw = null, float $confidence = 1.0, array $metadata = []): self
    {
        $this->entities[$type] = new Entity($type, $value, $raw, $confidence, $metadata);
        return $this;
    }

    public function get(string $type): ?Entity
    {
        return $this->entities[$type] ?? null;
    }

    public function getValue(string $type, mixed $default = null): mixed
    {
        return isset($this->entities[$type]) ? $this->entities[$type]->value : $default;
    }

    public function has(string $type): bool
    {
        return isset($this->entities[$type]) && $this->entities[$type]->value !== null && $this->entities[$type]->value !== '';
    }

    public function remove(string $type): self
    {
        unset($this->entities[$type]);
        return $this;
    }

    public function all(): array
    {
        return $this->entities;
    }

    public function toArray(): array
    {
        $res = [];
        foreach ($this->entities as $k => $e) {
            $res[$k] = $e->value;
        }
        return $res;
    }

    public function isEmpty(): bool
    {
        return empty($this->entities);
    }
}
