<?php

namespace App\Assistant\NLU;

use App\Assistant\Contracts\IntentClassifierInterface;
use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\IntentResult;
use App\Assistant\DTO\ConversationContext;
use App\Assistant\Enums\IntentType;

class RuleBasedIntentClassifier implements IntentClassifierInterface
{
    public function classify(UserMessage $message, ?ConversationContext $context = null): IntentResult
    {
        $clean = $message->cleanText;

        // 1. Saludos y Cortesía
        if (preg_match('/^(hola|buenos d[ií]as|buenas tardes|buenas noches|qu[eé] tal|saludos|chao|adi[oó]s)[\s\.,!¡?¿]*$/iu', $clean)) {
            return new IntentResult(IntentType::SALUDO, 1.0, 'Saludo o cortesía detectada', 'RuleBased');
        }

        // 2. Ayuda / Qué puedes hacer
        if (preg_match('/^(?:ayuda|qu[eé] puedes hacer|mostrar datos|ver opciones|comandos|men[uú])[\s\.,!¡?¿]*$/iu', $clean)) {
            return new IntentResult(IntentType::AYUDA, 1.0, 'Solicitud explícita de ayuda', 'RuleBased');
        }

        // 2.1 Estudio de Entrenamiento Semántico
        if (preg_match('/^(?:entrenar|entrenamiento|modo\s+entrenamiento|estudio\s+sem[aá]ntico|aprender\s+consulta|alimentar\s+sem[aá]ntica)[\s\.,!¡?¿]*$/iu', $clean)) {
            return new IntentResult(IntentType::ENTRENAR, 1.0, 'Solicitud de apertura del Estudio de Entrenamiento Semántico', 'RuleBased');
        }

        // 3. Reglas de Negocio / Aprendizaje en Memoria
        if (preg_match('/^(?:recuerda que|toma en cuenta que|aprende que|guarda esta regla:|a partir de ahora|regla de negocio:)\s+(.+)/iu', $clean)) {
            return new IntentResult(IntentType::APRENDIZAJE_MEMORIA, 1.0, 'Comando de aprendizaje autónomo', 'RuleBased');
        }

        // 3.5 Detección de Top / Ranking / Reglas Condicionales Estilo Excel de Morbilidad y Diagnósticos
        $esReglaCondicional = preg_match('/(?:mayor(?:es)?\s+(?:que|a)|m[aá]s\s+de|>\s*\d+|menor(?:es)?\s+(?:que|a)|menos\s+de|<\s*\d+|entre\s+\d+\s+y\s+\d+|de\s+\d+\s+a\s+\d+\s+casos|igual\s+(?:a|=)|por\s+encima\s+del?\s+(?:promedio|media)|por\s+debajo\s+del?\s+(?:promedio|media)|superiores?\s+al?\s+promedio|inferiores?\s+al?\s+promedio|[uú]ltim[oa]s?\s*(?:\d+)?|bottom\s*(?:\d+)?|(?:menos|menor)\s+frecuentes?|que\s+contengan?|con\s+palabra)\b/iu', $clean);
        
        $esTopMorbilidad = preg_match('/(?:top\s*(?:\d+)?|primeras?\s*(?:\d+)?|\d+\s*primeras?|primeros?\s*(?:\d+)?|\d+\s*primeros?|principales|ranking|(?:m[aá]s|mayor(?:es)?)\s+(?:frecuentes?|comunes?|atendid[ao]s?|registrad[ao]s?))\s*(?:de\s+)?(?:morbilidad|patolog[ií]as?|diagn[oó]sticos?|enfermedad(?:es)?|causas?)/iu', $clean)
            || preg_match('/(?:causas?\s+de\s+morbilidad|diagn[oó]sticos?\s+m[aá]s\s+frecuentes?|patolog[ií]as?\s+m[aá]s\s+frecuentes?|ranking\s+de\s+morbilidad)/iu', $clean)
            || ($esReglaCondicional && preg_match('/(?:morbilidad|patolog[ií]as?|diagn[oó]sticos?|casos|enfermedades)/iu', $clean));

        if ($esTopMorbilidad) {
            return new IntentResult(IntentType::CONSULTAR_TOP_DIAGNOSTICOS, 0.99, 'Consulta de top / reglas condicionales de morbilidad y diagnósticos', 'RuleBased');
        }

        // 4. Detección de Patologías / Morbilidad / Diagnósticos
        $tieneDiagnostico = preg_match('/(?:diarrea|gastroenterit|resfri|gripe|catarro|dengue|hipertens|presion alta|diabet|azucar|asucar|neumon|asma|parasit|faringit|amigdalit)/iu', $clean);
        $esInformesAt1 = preg_match('/(?:individual(?:es)?|detalle|registros|lista|informes?\s*at-?1|tabla\s+at-?1)/iu', $clean);
        $esMorbilidadTerm = preg_match('/(?:morbilidad|patolog[ií]as?|diagn[oó]sticos?|casos|enfermedad(?:es)?)/iu', $clean);

        if ($tieneDiagnostico || $esMorbilidadTerm) {
            if ($esInformesAt1) {
                return new IntentResult(IntentType::CONSULTAR_INFORMES_AT1, 0.98, 'Consulta de registros individuales formato AT-1', 'RuleBased');
            }

            // Si es una sola palabra diagnóstica ambigua (ej: "diarreas"), confianza moderada para evaluar si se aclara o se resume
            if (preg_match('/^(?:diarreas?|dengue|resfrios?|neumonias?|diabetes|hipertension)[\s\.,?!]*$/iu', $clean)) {
                return new IntentResult(IntentType::CONSULTAR_MORBILIDAD, 0.75, 'Término diagnóstico aislado (puede requerir aclaración)', 'RuleBased');
            }

            return new IntentResult(IntentType::CONSULTAR_MORBILIDAD, 0.95, 'Consulta de morbilidad o diagnóstico clínico', 'RuleBased');
        }

        // 5. Rendimiento y Productividad Médica
        if (preg_match('/(?:rendimiento|productividad|cumplimiento|meta\s+de\s+consultas|cu[aá]nto\s+rindi[oó])/iu', $clean)) {
            return new IntentResult(IntentType::CONSULTAR_RENDIMIENTO, 0.96, 'Consulta sobre rendimiento o productividad médica', 'RuleBased');
        }

        // 6. Horas Sin Consulta (HSC) y permisos
        if (preg_match('/(?:hsc|horas?\s+sin\s+consulta|vacaciones|permisos?\s+m[eé]dico|incapacidad)/iu', $clean)) {
            return new IntentResult(IntentType::CONSULTAR_HSC, 0.96, 'Consulta de horas sin consulta (HSC)', 'RuleBased');
        }

        // 7. Horas Médico / Horas Contratadas
        if (preg_match('/(?:hora\s+m[eé]dico|horas\s+contratadas|horas\s+cumplidas|d[ií]as\s+contratados)/iu', $clean)) {
            return new IntentResult(IntentType::CONSULTAR_HORA_MEDICO, 0.95, 'Consulta de reporte Hora Médico', 'RuleBased');
        }

        // 8. Atenciones y Consultas Médicas Generales
        if (preg_match('/(?:atenciones|consultas\s+m[eé]dicas|pacientes\s+atendidos|total\s+de\s+consultas)/iu', $clean) ||
            preg_match('/^(?:quiero\s+(?:las\s+)?)?atenciones(?:\s+por\s+mes)?(?:\s+(?:del?\s+)?(202[0-9]))?[\s\.,?!]*$/iu', $clean) ||
            preg_match('/^(?:ver\s+)?(?:atenciones|consultas)(?:\s+de)?\s+(?:todo\s+el\s+a[ñn]o|a[ñn]o\s+completo|anual(?:es)?)/iu', $clean)) {
            return new IntentResult(IntentType::CONSULTAR_ATENCIONES, 0.95, 'Consulta de volumen general de atenciones médicas', 'RuleBased');
        }

        // 9. Búsqueda de Pacientes
        if (preg_match('/(?:expediente|identidad|paciente|qui[eé]n\s+atendi[oó]\s+a|historial\s+de)/iu', $clean)) {
            return new IntentResult(IntentType::CONSULTAR_PACIENTE, 0.90, 'Búsqueda de expediente o paciente', 'RuleBased');
        }

        // 10. Continuación de hilo conversacional (modificador de formato, desglose, anáforas o tiempo relativo)
        // Ejemplo: "mostrarlos en tabla", "en tabla", "en gráfica", "por médico", "¿y en abril?", "todo el año"
        $esFormatoTabla = preg_match('/(?:(?:mostrarl[oa]s?|verl[oa]s?|ponl[oa]s?|p[aá]sal[oa]s?|d[aá]mel[oa]s?|cambial[oa]s?\s+a|en)\s+tabla|tabla\s+(?:resumen|agrupada)|en\s+resumen|^tabla$)/iu', $clean);
        $esFormatoAt1 = preg_match('/(?:individual(?:es)?|detalle|registros\s+individuales|lista\s+individual|informes?\s*at-?1|tabla\s+at-?1)/iu', $clean);
        $esFormatoGrafico = preg_match('/(?:(?:mostrar(?:los)?|ver(?:los)?|hacer|en|generar|sacar|dame|presentar)\s+)?gr[aá]fic[ao]s?(?:\s+estad[ií]stic[ao]s?)?|^gr[aá]fic[ao]s?$/iu', $clean);
        $esAnaforaSeguimiento = preg_match('/^(?:mostrarl[oa]s?|verl[oa]s?|ponl[oa]s?|d[aá]mel[oa]s?|de\s+(?:es[oa]s?|ell[oa]s)|(?:ahora\s+)?(?:por|seg[uú]n)\s+(?:m[eé]dicos?|edades?|grupos?\s+de\s+edad|sexos?|colonias?))/iu', $clean);
        $mesesPattern = '(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)';
        $rangoPattern = "(?:(?:(?:en\s+el\s+)?(?:periodo|rango)(?:\s+de\s+meses|\s+de)?|desde|del?|de|entre|meses\s+de)\s+)?(?:(?:el\s+|los\s+)?mes(?:es)?\s+de\s+)?{$mesesPattern}\s*(?:hasta|al?|a|y|-|\/)\s*(?:(?:el\s+|los\s+)?mes(?:es)?\s+de\s+)?{$mesesPattern}";
        $anualPattern = '(?:(?:de\s+|en\s+|para\s+)?(?:todo\s+el\s+a[ñn]o|a[ñn]o\s+completo|anual(?:es)?|todos\s+los\s+meses|por\s+cada\s+mes\s+del\s+a[ñn]o))';
        $esModificadorTemporal = preg_match('/^[¿¡]?(?:ahora\s+(?:en|para)|y\s+(?:en|para)|en|para|qu[eé]\s+tal\s+(?:en|para)|y|pero\s+en|solo\s+(?:el\s+)?(?:mes\s+de\s+)?|[uú]nicamente\s+(?:el\s+)?(?:mes\s+de\s+)?|del\s+mes\s+de\s+)?\s*(?:' . $rangoPattern . '|' . $mesesPattern . '|' . $anualPattern . '|semana\s*\d+|se\s*\d+)(?:\s+(?:del?\s+)?202[0-9])?[\s\.,?!¿¡]*$/iu', $clean);

        if ($context && $context->previousIntent) {
            if ($esFormatoTabla) {
                $intentRes = in_array($context->previousIntent, [IntentType::CONSULTAR_INFORMES_AT1, IntentType::CONSULTAR_MORBILIDAD])
                    ? IntentType::CONSULTAR_MORBILIDAD
                    : $context->previousIntent;
                return new IntentResult($intentRes, 0.95, 'Continuación de hilo: cambio de formato a tabla resumen', 'RuleBased');
            }

            if ($esFormatoGrafico) {
                $intentRes = in_array($context->previousIntent, [IntentType::CONSULTAR_INFORMES_AT1, IntentType::CONSULTAR_MORBILIDAD])
                    ? IntentType::CONSULTAR_MORBILIDAD
                    : $context->previousIntent;
                return new IntentResult($intentRes, 0.95, 'Continuación de hilo: solicitud de gráficos interactivos', 'RuleBased');
            }

            if ($esFormatoAt1) {
                return new IntentResult(IntentType::CONSULTAR_INFORMES_AT1, 0.95, 'Continuación de hilo: cambio de formato a registros individuales AT-1', 'RuleBased');
            }

            if ($esAnaforaSeguimiento || $esModificadorTemporal) {
                return new IntentResult(
                    $context->previousIntent,
                    0.92,
                    "Continuación de hilo conversacional heredando {$context->previousIntent->value}",
                    'RuleBased'
                );
            }
        } else {
            if ($esFormatoTabla || $esFormatoAt1 || $esFormatoGrafico || $esAnaforaSeguimiento || $esModificadorTemporal) {
                return new IntentResult(IntentType::ACLARAR, 0.85, 'Modificador de formato o seguimiento que requiere contexto de sesión', 'RuleBased');
            }
        }

        return new IntentResult(IntentType::DESCONOCIDO, 0.30, 'No se encontró patrón de reglas coincidente', 'RuleBased');
    }
}
