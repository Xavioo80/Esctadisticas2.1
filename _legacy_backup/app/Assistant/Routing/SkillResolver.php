<?php

namespace App\Assistant\Routing;

use App\Assistant\Enums\IntentType;
use App\Assistant\DTO\EntityCollection;

class SkillResolver
{
    /**
     * Resuelve la Skill y Tool correspondientes para una intención y entidades dadas.
     * Retorna ['skill' => string, 'tool' => string, 'missing_entities' => array]
     */
    public function resolve(IntentType $intent, EntityCollection $entities): array
    {
        $mesesList = (array)($entities->getValue('meses') ?: ($entities->has('mes') ? [$entities->getValue('mes')] : []));
        $mesesCount = count($mesesList);

        return match($intent) {
            IntentType::CONSULTAR_MORBILIDAD,
            IntentType::CONSULTAR_INFORMES_AT1 => [
                'skill' => 'EpidemiologySkill',
                'tool' => $entities->getValue('formato_presentacion') === 'informes_at1' 
                    ? 'semantic_informes_at1_diagnosticos'
                    : ($entities->has('semana') 
                        ? 'semantic_patologia_por_semana' 
                        : ($entities->has('grupo_edad') 
                            ? 'semantic_patologia_por_grupo_edad' 
                            : ($mesesCount === 1 ? 'semantic_patologia_en_mes' : 'semantic_patologia_por_mes'))),
                'required_entities' => ['diagnostico'],
                'missing_entities' => (!$entities->has('diagnostico') && !$entities->has('diagnosticos')) ? ['diagnostico'] : []
            ],

            IntentType::CONSULTAR_TOP_DIAGNOSTICOS => [
                'skill' => 'EpidemiologySkill',
                'tool' => 'semantic_top_diagnosticos',
                'required_entities' => [],
                'missing_entities' => []
            ],

            IntentType::CONSULTAR_RENDIMIENTO => [
                'skill' => 'PerformanceSkill',
                'tool' => 'consultar_rendimiento_medico',
                'required_entities' => [],
                'missing_entities' => []
            ],

            IntentType::CONSULTAR_HORA_MEDICO => [
                'skill' => 'PerformanceSkill',
                'tool' => 'consultar_hora_medico',
                'required_entities' => [],
                'missing_entities' => []
            ],

            IntentType::CONSULTAR_HSC => [
                'skill' => 'PerformanceSkill',
                'tool' => 'consultar_hsc',
                'required_entities' => [],
                'missing_entities' => []
            ],

            IntentType::CONSULTAR_ATENCIONES => [
                'skill' => 'GeneralSkill',
                'tool' => ($mesesCount === 1) ? 'semantic_atenciones_en_mes' : 'semantic_atenciones_por_mes',
                'required_entities' => [],
                'missing_entities' => []
            ],

            IntentType::CONSULTAR_PACIENTE => [
                'skill' => 'PatientsSkill',
                'tool' => 'consultar_paciente',
                'required_entities' => ['paciente'],
                'missing_entities' => !$entities->has('paciente') && !$entities->has('expediente') ? ['paciente_o_expediente'] : []
            ],

            IntentType::SALUDO => [
                'skill' => 'ConversationSkill',
                'tool' => 'respuesta_saludo',
                'required_entities' => [],
                'missing_entities' => []
            ],

            IntentType::AYUDA => [
                'skill' => 'ConversationSkill',
                'tool' => 'respuesta_ayuda',
                'required_entities' => [],
                'missing_entities' => []
            ],

            IntentType::ENTRENAR => [
                'skill' => 'TrainerSkill',
                'tool' => 'render_training_studio',
                'required_entities' => [],
                'missing_entities' => []
            ],

            IntentType::APRENDIZAJE_MEMORIA => [
                'skill' => 'MemorySkill',
                'tool' => 'guardar_memoria_aprendizaje',
                'required_entities' => [],
                'missing_entities' => []
            ],

            default => [
                'skill' => 'GeneralSkill',
                'tool' => 'fallback_llm',
                'required_entities' => [],
                'missing_entities' => []
            ],
        };
    }
}
