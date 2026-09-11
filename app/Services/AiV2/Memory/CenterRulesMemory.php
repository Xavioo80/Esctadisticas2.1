<?php

namespace App\Services\AiV2\Memory;

use App\Models\AiLearningRule;

class CenterRulesMemory
{
    /**
     * Get formatted string of learned rules for system prompt injection
     */
    public function getRulesPrompt(): string
    {
        try {
            $rules = AiLearningRule::where('active', true)
                ->orderBy('id', 'desc')
                ->limit(10)
                ->get();

            if ($rules->isEmpty()) {
                return '';
            }

            $out = "\nREGLAS DE APRENDIZAJE Y POLÍTICAS DEL CENTRO:\n";
            foreach ($rules as $r) {
                $out .= "- [{$r->category}] {$r->rule_content}\n";
            }
            return $out;
        } catch (\Throwable $e) {
            return '';
        }
    }
}
