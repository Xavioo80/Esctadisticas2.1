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

        // 3. Extraer Patología
        $patologias = [
            'resfri' => ['RESFRIADO COMUN', '52'],
            'resfrio' => ['RESFRIADO COMUN', '52'],
            'gripe' => ['RESFRIADO COMUN', '52'],
            'dengue' => ['DENGUE', '330-332'],
            'diarrea' => ['DIARREA Y GASTROENTERITIS', '009'],
            'hipertens' => ['HIPERTENSION ARTERIAL', 'I10'],
            'presion' => ['HIPERTENSION ARTERIAL', 'I10'],
            'diabet' => ['DIABETES MELLITUS', 'E14'],
            'asucar' => ['DIABETES MELLITUS', 'E14'],
            'neumon' => ['NEUMONIA', 'J18'],
            'asma' => ['ASMA', 'J45'],
            'parasit' => ['PARASITOSIS INTESTINAL', '127']
        ];

        foreach ($patologias as $trigger => $info) {
            if (str_contains($clean, $trigger)) {
                $query->patologia = $info[0];
                $query->codigo_cie10 = $info[1];
                break;
            }
        }

        // 4. Determinar Métrica / Intención
        $esRendimiento = preg_match('/(?:rendimiento|productividad|cumplimiento|meta)/iu', $clean);
        $esHoraMedico = preg_match('/(?:hora\s+m[eé]dico|horas\s+contratadas|horas\s+cumplidas)/iu', $clean);
        $esHsc = preg_match('/(?:hsc|horas?\s+sin\s+consulta|vacaciones|permiso)/iu', $clean);
        $esPorMes = preg_match('/(?:por\s+cada\s+mes|por\s+mes|cada\s+mes|mensual|mes\s+a\s+mes)/iu', $clean);
        $esPorMedico = preg_match('/(?:por\s+m[eé]dico|por\s+doctor|por\s+cada\s+m[eé]dico|por\s+cada\s+doctor)/iu', $clean);

        if ($esRendimiento) {
            $query->intencion = 'rendimiento';
        } elseif ($esHsc) {
            $query->intencion = 'hsc';
        } elseif ($esHoraMedico) {
            $query->intencion = 'hora_medico';
        } elseif ($query->patologia) {
            if ($esPorMedico) {
                $query->intencion = 'patologia_por_medico';
            } elseif ($esPorMes) {
                $query->intencion = 'patologia_por_mes';
            } elseif ($query->patologia === 'DENGUE') {
                $query->intencion = 'dengue_desglose_clinico';
            } else {
                $query->intencion = 'patologia_resumen';
            }
        } elseif ($esPorMes) {
            $query->intencion = 'atenciones_por_mes';
        }

        // 5. Continuidad de Hilo: Si faltan datos (intención, mes, año), heredar de la conversación previa
        if ($memory) {
            $recent = $memory->getContextWindow(6);
            foreach ($recent as $msg) {
                $c = mb_strtolower($msg['content'] ?? '');

                // Heredar intención si aún no se detectó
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
}
