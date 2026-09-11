<?php

namespace App\Services\AiV2\Agents;

use App\Services\AiV2\Contracts\AgentInterface;

class AgentRouter
{
    /** @var AgentInterface[] */
    protected array $agents = [];

    public function __construct(
        StatisticalAgent $statistical,
        AuditorAgent $auditor,
        ClinicalAgent $clinical
    ) {
        $this->agents = [
            $auditor,
            $clinical,
            $statistical, // default fallback specialized agent
        ];
    }

    /**
     * Determine best agent for a prompt
     */
    public function route(string $prompt): AgentInterface
    {
        foreach ($this->agents as $agent) {
            if ($agent->canHandle($prompt)) {
                return $agent;
            }
        }

        // Por defecto, usar agente estadístico
        return end($this->agents);
    }

    /**
     * Get all registered agents
     * @return AgentInterface[]
     */
    public function all(): array
    {
        return $this->agents;
    }
}
