<?php

namespace App\Services\AiV2\Memory;

use App\Models\AiMemory;

class CenterRulesMemory
{
    /**
     * Get formatted string of learned rules for system prompt injection
     */
    public function getRulesPrompt(): string
    {
        try {
            $rules = AiMemory::where('is_active', true)
                ->orderBy('id', 'desc')
                ->limit(15)
                ->get();

            if ($rules->isEmpty()) {
                return '';
            }

            $out = "\nREGLAS DE APRENDIZAJE Y MEMORIAS PERMANENTES:\n";
            foreach ($rules as $r) {
                $topic = !empty($r->topic) ? "({$r->topic}) " : "";
                $out .= "- [{$r->category}] {$topic}{$r->content}\n";
            }
            return $out;
        } catch (\Throwable $e) {
            return '';
        }
    }
}
