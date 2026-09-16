<?php

namespace App\Services\AiV2\Pipeline;

use App\DTO\SemanticQuery;
use App\Services\AiV2\Memory\ConversationMemory;
use Illuminate\Support\Facades\DB;

/**
 * SKILL 1: INTÉRPRETE SEMÁNTICO Y EXTRACTOR DE DIMENSIONES
 *
 * Se encarga ÚNICAMENTE de comprender la consulta del usuario,
 * resolver nombres difusos (fuzzy matching de médicos, patologías, fechas)
 * y determinar si la consulta es INDIVIDUAL o GLOBAL.
 */
class InterpreterSkill
{
    protected array $medicosCache = [];

    public function __construct()
    {
        $this->loadMedicosCache();
    }

    protected function loadMedicosCache(): void
    {
        try {
            $medicos = DB::table('medicos')->select('id', 'COD_MED', 'NOM_MED', 'JORNADA', 'ESPECIALIDAD')->get();
            foreach ($medicos as $m) {
                $this->medicosCache[] = [
                    'id' => $m->id,
                    'codigo' => $m->COD_MED,
                    'nombre' => trim($m->NOM_MED),
                    'jornada' => $m->JORNADA,
                    'especialidad' => $m->ESPECIALIDAD ?: 'MEDICO GENERAL'
                ];
            }
        } catch (\Throwable $e) {
            $this->medicosCache = [];
        }
    }

    /**
     * Interpretar consulta y generar el plan de ejecución semántico
     */
    public function interpret(string $prompt, ?ConversationMemory $memory = null): SemanticQuery
    {
        $clean = mb_strtolower(trim($prompt));
        $query = new SemanticQuery();

        // 1. Detectar Tiempo (Mes y Año)
        $meses = [
            'enero' => 1, 'febrero' => 2, 'marzo' => 3, 'abril' => 4,
            'mayo' => 5, 'junio' => 6, 'julio' => 7, 'agosto' => 8,
            'septiembre' => 9, 'octubre' => 10, 'noviembre' => 11, 'diciembre' => 12
        ];

        foreach ($meses as $mNom => $mNum) {
            if (preg_match('/\b' . $mNom . '\b/iu', $clean)) {
                $query->mes = strtoupper($mNom);
                $query->mes_numero = $mNum;
                break;
            }
        }

        if (preg_match('/\b(202[0-9])\b/', $clean, $ym)) {
            $query->ano = (int)$ym[1];
        } else {
            $query->ano = 2026; // Año de datos activos en el sistema
        }

        // 2. Extraer Médico con Fuzzy Matching
        $query->medico = $this->resolveFuzzyDoctor($clean);

        // 3. Extraer Patología con Coincidencia Fonética y Distancia Levenshtein (Tolera errores ortográficos: neumnias, resfrio, diarreas, dengu, etc.)
        $patologiaDetectada = $this->resolveFuzzyPathology($clean);
        if ($patologiaDetectada) {
            $query->patologia = $patologiaDetectada['nombre'];
            $query->codigo_cie10 = $patologiaDetectada['codigo'];
        }

        // 3b. Extraer Grupo de Edad / Población
        if (preg_match('/(?:menores?\s+de\s+5(?:\s*a[ñn]os)?|< ?5|ni[ñn]os?\s+menores?|pedi[aá]tric)/iu', $clean)) {
            $query->grupo_edad = 'menores_de_5';
            $query->edad_max = 4;
        } elseif (preg_match('/(?:menores?\s+de\s+(?:1|un)(?:\s*a[ñn]o)?|lactantes?|< ?1)/iu', $clean)) {
            $query->grupo_edad = 'menores_de_1';
            $query->edad_max = 0;
        } elseif (preg_match('/(?:adultos?\s+mayores?|ancianos?|tercera\s+edad|mayores?\s+de\s+60|>= ?60)/iu', $clean)) {
            $query->grupo_edad = 'adulto_mayor';
            $query->edad_min = 60;
        }

        // 3c. Extraer Semana Epidemiológica (ej: "semana 10", "se 10", "de la semana 10")
        if (preg_match('/\b(?:semana|se)\s*(\d+)\b/iu', $clean, $mSe)) {
            $query->semana = (int)$mSe[1];
        }

        // 4. Determinar Métrica / Intención
        $esRendimiento = preg_match('/(?:rendimiento|productividad|cumplimiento|meta)/iu', $clean);
        $esHoraMedico = preg_match('/(?:hora\s+m[eé]dico|horas\s+contratadas|horas\s+cumplidas)/iu', $clean);
        $esHsc = preg_match('/(?:hsc|horas?\s+sin\s+consulta|vacaciones|permiso)/iu', $clean);
        $esPorMes = preg_match('/(?:por\s+cada\s+mes|por\s+mes|cada\s+mes|mensual|mes\s+a\s+mes)/iu', $clean);
        $esPorMedico = preg_match('/(?:por\s+m[eé]dico|por\s+doctor|por\s+cada\s+m[eé]dico|por\s+cada\s+doctor)/iu', $clean);
        $esPorColonia = preg_match('/(?:por\s+colonia|por\s+barrio|en\s+qu[eé]\s+colonias|distribuci[oó]n\s+por\s+colonia)/iu', $clean);

        if ($esRendimiento) {
            $query->intencion = 'rendimiento';
        } elseif ($esHsc) {
            $query->intencion = 'hsc';
        } elseif ($esHoraMedico) {
            $query->intencion = 'hora_medico';
        } elseif ($patologiaDetectada) {
            // Es una consulta clínica / patológica. NO debe marcarse como rendimiento o HSC.
            $query->intencion = 'desconocido'; // Se delega a SemanticQueryExecutor o Pipeline Clínico
        }

        // 5. Continuidad de Hilo: SOLO si es una continuación explícita y NO hay cambio de tema
        $esContinuacionExplicita = preg_match('/^(?:y\s+(?:en|para|el|la|del|de)|ahora\s+(?:en|para)|pero\s+en|qu[eé]\s+tal|cu[aá]ntas?\s+horas?|y\s+su\s+rendimiento)/iu', $clean);

        if ($memory && $esContinuacionExplicita && !$patologiaDetectada) {
            $recent = $memory->getContextWindow(4);
            foreach ($recent as $msg) {
                $c = mb_strtolower($msg['content'] ?? '');

                // Heredar intención solo si la continuación es explícita
                if ($query->intencion === 'desconocido') {
                    if (str_contains($c, 'rendimiento')) $query->intencion = 'rendimiento';
                    elseif (str_contains($c, 'hora médico') || str_contains($c, 'hora medico')) $query->intencion = 'hora_medico';
                    elseif (str_contains($c, 'hsc') || str_contains($c, 'sin consulta')) $query->intencion = 'hsc';
                }

                // Heredar mes si aún no se detectó
                if ($query->mes === null) {
                    $mesesNombres = ['enero'=>1,'febrero'=>2,'marzo'=>3,'abril'=>4,'mayo'=>5,'junio'=>6,'julio'=>7,'agosto'=>8,'septiembre'=>9,'octubre'=>10,'noviembre'=>11,'diciembre'=>12];
                    foreach ($mesesNombres as $mNom => $mNum) {
                        if (preg_match('/\b' . $mNom . '\b/iu', $c)) {
                            $query->mes = strtoupper($mNom);
                            $query->mes_numero = $mNum;
                            break;
                        }
                    }
                }

                // Heredar médico si aún no se detectó
                if ($query->medico === null) {
                    $doc = $this->resolveFuzzyDoctor($c);
                    if ($doc) {
                        $query->medico = $doc;
                        $query->es_continuacion_hilo = true;
                    }
                }
            }
        }

        // Si se especificó un médico particular (ej: "del dr varela" o "solo pedi de varela")
        if ($query->medico !== null) {
            $query->scope = 'INDIVIDUAL';
            $query->explicacion = "Consulta individual para {$query->medico}";
        } else {
            $query->scope = 'GLOBAL';
        }

        return $query;
    }

    /**
     * Resuelve el nombre de un médico aunque el usuario escriba solo el apellido o apodo
     * Ej: "varela" -> "DR. JOSUE RICARDO VARELA"
     */
    protected function resolveFuzzyDoctor(string $clean): ?string
    {
        // 1. Prioridad: Buscar coincidencia exacta de dos o más términos (ej: "josue varela", "dr varela")
        foreach ($this->medicosCache as $m) {
            $nombreCompleto = mb_strtolower($m['nombre']);
            // Quitar prefijos dr./dra.
            $nombreSinPrefijo = trim(preg_replace('/^(?:dr\.|dra\.|g\.o\.\s*dra\.|mss\.)\s+/iu', '', $nombreCompleto));
            
            // Si el nombre sin prefijo está completo en el texto
            if (!empty($nombreSinPrefijo) && str_contains($clean, $nombreSinPrefijo)) {
                return $m['nombre'];
            }
        }

        // 2. Buscar por palabras distintivas (apellidos o nombres de al menos 4 caracteres)
        foreach ($this->medicosCache as $m) {
            $nombreCompleto = mb_strtolower($m['nombre']);
            $partes = preg_split('/\s+/', $nombreCompleto);

            foreach ($partes as $p) {
                if (in_array($p, ['dr.', 'dra.', 'dr', 'dra', 'de', 'del', 'la', 'los', 'mss.', 'g.o.', 'medico', 'general'])) continue;
                if (mb_strlen($p) < 4) continue;

                if (preg_match('/\b' . preg_quote($p, '/') . '\b/iu', $clean)) {
                    return $m['nombre'];
                }
            }
        }

        return null;
    }

    /**
     * Resuelve patologías clínicas incluso con faltas de ortografía o lenguaje informal
     * Ejemplos: "neumnias" -> NEUMONIA, "resfrio" -> RESFRIADO COMUN, "dengu" -> DENGUE
     */
    protected function resolveFuzzyPathology(string $clean): ?array
    {
        $catalogo = [
            'NEUMONIAS' => ['codigo' => '47', 'triggers' => ['neumon', 'neumnia', 'pulmon', 'bronconeum', 'neumo']],
            'RESFRIO COMUN' => ['codigo' => '52', 'triggers' => ['resfri', 'resfrio', 'gripe', 'catarro', 'resfriado', 'rinofarin']],
            'DENGUE' => ['codigo' => '330', 'triggers' => ['dengue', 'dengu', 'quebrantahueso', 'signos de alarma', 'dengue grave']],
            'DIARREAS' => ['codigo' => '4', 'triggers' => ['diarrea', 'diarreas', 'gastroent', 'estomago', 'infeccion estomacal']],
            'HIPERTENSION ARTERIAL' => ['codigo' => '55', 'triggers' => ['hipertens', 'presion alta', 'presion', 'hta', 'presion arterial']],
            'DIABETES' => ['codigo' => '30', 'triggers' => ['diabet', 'asucar', 'azucar', 'glucosa', 'azucar en sangre']],
            'ASMA BRONQUIAL' => ['codigo' => '49', 'triggers' => ['asma', 'asmat', 'broncoespasmo']],
            'PARASITOSIS INTESTINAL' => ['codigo' => '127', 'triggers' => ['parasit', 'lombric', 'amiba', 'parasito']],
            'FARINGITIS' => ['codigo' => '51', 'triggers' => ['faringit', 'garganta', 'dolor de garganta']],
            'FARINGOAMIGDALITIS' => ['codigo' => '48', 'triggers' => ['amigdalit', 'anginas', 'placas']]
        ];

        // 1. Coincidencia directa por prefijo / trigger
        foreach ($catalogo as $nombre => $info) {
            foreach ($info['triggers'] as $trig) {
                if (str_contains($clean, $trig)) {
                    return ['nombre' => $nombre, 'codigo' => $info['codigo']];
                }
            }
        }

        // 2. Coincidencia por distancia de Levenshtein palabra por palabra
        $palabras = preg_split('/[^\p{L}\p{N}]+/u', $clean);
        foreach ($palabras as $p) {
            if (mb_strlen($p) < 4) continue;

            foreach ($catalogo as $nombre => $info) {
                foreach ($info['triggers'] as $trig) {
                    $dist = levenshtein($p, $trig);
                    $len = max(mb_strlen($p), mb_strlen($trig));
                    $similarPct = 1 - ($dist / $len);

                    // Si hay más del 70% de similitud de letras (ej: "neumnia" vs "neumonia" = 87%)
                    if ($dist <= 2 || $similarPct >= 0.70) {
                        return ['nombre' => $nombre, 'codigo' => $info['codigo']];
                    }
                }
            }
        }

        return null;
    }
}
