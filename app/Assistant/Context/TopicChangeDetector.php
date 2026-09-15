<?php

namespace App\Assistant\Context;

use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\IntentResult;
use App\Assistant\DTO\EntityCollection;
use App\Assistant\DTO\ConversationContext;
use App\Assistant\Enums\IntentType;

class TopicChangeDetector
{
    /**
     * Determina si el mensaje actual representa un cambio de tema o una continuación legítima.
     */
    public function detect(
        UserMessage $message,
        IntentResult $currentIntent,
        EntityCollection $currentEntities,
        ConversationContext $context
    ): bool {
        // 1. Si no hay contexto previo o es el primer mensaje, no hay cambio de tema
        if (!$context->previousIntent && $context->activeEntities->isEmpty()) {
            return false;
        }

        $prevIntent = $context->previousIntent;

        // 2. Si el mensaje actual es un saludo, ayuda o aprendizaje, es un nuevo tema
        if (in_array($currentIntent->intent, [IntentType::SALUDO, IntentType::AYUDA, IntentType::APRENDIZAJE_MEMORIA])) {
            return true;
        }

        // 2.1 Continuación prioritaria de hilo por formato, anáfora o modificadores de desglose
        // Ejemplo: "mostrarlos en tabla", "en gráfica", "por médico", "en excel", "de eso"
        if ($currentEntities->has('referencia_anterior') || $currentEntities->has('formato_presentacion')) {
            return false;
        }

        $esModificadorSeguimiento = preg_match('/(?:mostrarl[oa]s?|verl[oa]s?|ponl[oa]s?|p[aá]sal[oa]s?|d[aá]mel[oa]s?|cambial[oa]s?|en\s+tabla|en\s+resumen|(?:mostrar(?:los)?|ver(?:los)?|hacer|en|generar)?\s*gr[aá]fic[ao]s?|en\s+excel|a\s+excel|por\s+m[eé]dicos?|por\s+doctores?|por\s+edad(?:es)?|por\s+grupos?\s+de\s+edad|por\s+sexos?|por\s+colonias?|en\s+hombres|en\s+mujeres|individual(?:es)?|en\s+detalle)/iu', $message->cleanText);

        if ($esModificadorSeguimiento) {
            return false;
        }

        // 3. REGLA CLAVE: De Operativo/Médico a Clínico/Epidemiológico
        // Ejemplo: Estaba en rendimiento/HSC y ahora menciona DIARREAS, DENGUE, NEUMONIAS, MENORES DE 5
        $intencionesOperativas = [IntentType::CONSULTAR_RENDIMIENTO, IntentType::CONSULTAR_HSC, IntentType::CONSULTAR_HORA_MEDICO];
        $intencionesClinicas = [IntentType::CONSULTAR_MORBILIDAD, IntentType::CONSULTAR_INFORMES_AT1];

        if (in_array($prevIntent, $intencionesOperativas) && ($currentEntities->has('diagnostico') || in_array($currentIntent->intent, $intencionesClinicas))) {
            return true;
        }

        // 4. REGLA CLAVE: De Clínico/Epidemiológico a Operativo/Médico
        // Ejemplo: Estaba en diarreas y ahora escribe "¿y el rendimiento?" o "¿cuántas horas trabajó?"
        if (in_array($prevIntent, $intencionesClinicas) && in_array($currentIntent->intent, $intencionesOperativas)) {
            return true;
        }

        // 5. Cambio explícito de patología
        // Ejemplo: Estaba en DENGUE y ahora escribe "ahora resfriados comunes"
        if ($context->activeEntities->has('diagnostico') && $currentEntities->has('diagnostico')) {
            $prevDiag = $context->activeEntities->getValue('diagnostico');
            $currDiag = $currentEntities->getValue('diagnostico');
            if ($prevDiag !== $currDiag) {
                return true;
            }
        }

        // 6. Si el mensaje es una frase de continuación temporal explícita ("¿y en abril?", "solo el mes de julio", "y en la semana 31")
        $mesesPattern = '(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)';
        $rangoPattern = "(?:(?:(?:en\s+el\s+)?(?:periodo|rango)(?:\s+de\s+meses|\s+de)?|desde|del?|de|entre|meses\s+de)\s+)?(?:(?:el\s+|los\s+)?mes(?:es)?\s+de\s+)?{$mesesPattern}\s*(?:hasta|al?|a|y|-|\/)\s*(?:(?:el\s+|los\s+)?mes(?:es)?\s+de\s+)?{$mesesPattern}";
        $esModificadorTemporal = preg_match('/^[¿¡]?(?:ahora\s+(?:en|para)|y\s+(?:en|para)|en|para|qu[eé]\s+tal\s+(?:en|para)|y|pero\s+en|solo\s+(?:el\s+)?(?:mes\s+de\s+)?|[uú]nicamente\s+(?:el\s+)?(?:mes\s+de\s+)?|del\s+mes\s+de\s+)?\s*(?:' . $rangoPattern . '|' . $mesesPattern . '|semana\s*\d+|se\s*\d+)(?:\s+(?:del?\s+)?202[0-9])?[\s\.,?!¿¡]*$/iu', $message->cleanText);

        if ($esModificadorTemporal) {
            return false; // Es continuación del tema previo
        }

        // 7. Si el intent detectado coincide con el previo y tiene alta confianza
        if ($currentIntent->intent === $prevIntent) {
            return false;
        }

        // 8. Si la intención actual es desconocida o baja, no forzar cambio radical pero tampoco heredar ciegamente
        if ($currentIntent->intent === IntentType::DESCONOCIDO) {
            if ($esModificadorSeguimiento || $currentEntities->has('formato_presentacion') || $currentEntities->has('referencia_anterior')) {
                return false;
            }
            // Si tiene entidades que no cuadran con el tema previo, marcar cambio de tema
            if ($currentEntities->has('diagnostico') && in_array($prevIntent, $intencionesOperativas)) {
                return true;
            }
        }

        return false;
    }
}
