<?php

namespace App\Assistant\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class SemanticTrainingService
{
    protected string $storagePath = 'ai/semantic_training.json';

    /**
     * Obtiene los catálogos dinámicos completos para el Estudio de Entrenamiento Semántico
     */
    public function getCatalogs(): array
    {
        $medicos = [];
        try {
            $medicos = DB::table('medicos')
                ->select('id', 'COD_MED', 'NOM_MED', 'JORNADA', 'ESPECIALIDAD')
                ->where('estado', 'activo')
                ->orderBy('NOM_MED')
                ->get()
                ->map(function ($m) {
                    return [
                        'id' => $m->id,
                        'codigo' => $m->COD_MED,
                        'nombre' => trim($m->NOM_MED),
                        'jornada' => $m->JORNADA,
                        'especialidad' => $m->ESPECIALIDAD ?: 'MEDICO GENERAL'
                    ];
                })
                ->toArray();
        } catch (\Throwable $e) {
            Log::warning('[SemanticTrainingService] Error loading medicos: ' . $e->getMessage());
        }

        // Diagnósticos dinámicos (TODAS las patologías de la tabla de diagnósticos)
        $patologias = [];
        try {
            $dbDiags = DB::table('diagnosticos')
                ->select('codigo', 'patologia')
                ->whereNotNull('patologia')
                ->where('patologia', '!=', '')
                ->orderBy('patologia')
                ->get();
            
            $seen = [];
            foreach ($dbDiags as $d) {
                $nombre = trim($d->patologia);
                $key = mb_strtoupper($nombre);
                if (empty($key) || isset($seen[$key])) continue;
                $seen[$key] = true;

                $patologias[] = [
                    'codigo' => (string)$d->codigo,
                    'nombre' => $nombre,
                    'display' => $nombre . " (" . $d->codigo . ")"
                ];
            }
        } catch (\Throwable $e) {
            Log::warning('[SemanticTrainingService] Error loading all diagnosticos: ' . $e->getMessage());
        }

        if (empty($patologias)) {
            $patologias = [
                ['codigo' => '4', 'nombre' => 'DIARREAS', 'display' => 'Diarreas y gastroenteritis'],
                ['codigo' => '52', 'nombre' => 'RESFRIO COMUN', 'display' => 'Resfrío común'],
                ['codigo' => '330', 'nombre' => 'DENGUE', 'display' => 'Dengue sin signos de alarma'],
                ['codigo' => '331', 'nombre' => 'DENGUE', 'display' => 'Dengue con signos de alarma'],
                ['codigo' => '332', 'nombre' => 'DENGUE', 'display' => 'Dengue grave'],
                ['codigo' => '55', 'nombre' => 'HIPERTENSION ARTERIAL', 'display' => 'Hipertensión arterial'],
                ['codigo' => '30', 'nombre' => 'DIABETES', 'display' => 'Diabetes mellitus'],
                ['codigo' => '47', 'nombre' => 'NEUMONIAS', 'display' => 'Neumonías'],
                ['codigo' => '49', 'nombre' => 'ASMA BRONQUIAL', 'display' => 'Asma bronquial'],
                ['codigo' => '127', 'nombre' => 'PARASITOSIS INTESTINAL', 'display' => 'Parasitosis intestinal'],
                ['codigo' => '51', 'nombre' => 'FARINGITIS', 'display' => 'Faringitis aguda'],
                ['codigo' => '48', 'nombre' => 'FARINGOAMIGDALITIS', 'display' => 'Faringoamigdalitis'],
                ['codigo' => '110', 'nombre' => 'INFECCION DE VIAS URINARIAS', 'display' => 'Infección urinaria (IVU)'],
                ['codigo' => '682', 'nombre' => 'CELULITIS', 'display' => 'Celulitis / Infecciones de piel'],
                ['codigo' => '714', 'nombre' => 'ARTRITIS', 'display' => 'Artritis / Dolores articulares'],
            ];
        }

        // Colonias dinámicas desde la Base de Datos
        $colonias = [];
        try {
            $dbColonias = DB::table('colonias')
                ->select('COD_COL', 'COLONIA')
                ->orderBy('COLONIA')
                ->get();
            foreach ($dbColonias as $c) {
                $colonias[] = [
                    'codigo' => (string)$c->COD_COL,
                    'nombre' => trim($c->COLONIA)
                ];
            }
        } catch (\Throwable $e) {}

        // Referencias dinámicas desde la Base de Datos
        $referencias = [];
        try {
            $dbRefs = DB::table('referencias')
                ->select('id', 'nombre', 'tipo')
                ->orderBy('nombre')
                ->get();
            foreach ($dbRefs as $r) {
                $referencias[] = [
                    'id' => $r->id,
                    'nombre' => trim($r->nombre),
                    'tipo' => $r->tipo
                ];
            }
        } catch (\Throwable $e) {}

        $meses = [
            'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
            'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
        ];

        $anos = [2024, 2025, 2026, 2027];

        $semanas = range(1, 52);

        $gruposEdad = [
            ['key' => 'menores_de_5', 'label' => 'Menores de 5 Años (< 5)'],
            ['key' => 'menores_de_1', 'label' => 'Menores de 1 Año (< 1)'],
            ['key' => '1_a_4', 'label' => '1 a 4 Años'],
            ['key' => '5_a_9', 'label' => '5 a 9 Años'],
            ['key' => '10_a_14', 'label' => '10 a 14 Años'],
            ['key' => '15_a_19', 'label' => '15 a 19 Años (Adolescentes)'],
            ['key' => '20_a_49', 'label' => '20 a 49 Años (Adultos)'],
            ['key' => '50_a_59', 'label' => '50 a 59 Años'],
            ['key' => 'adulto_mayor', 'label' => 'Adultos Mayores (≥ 60 Años)']
        ];

        $condiciones = [
            ['key' => 'N', 'label' => 'Nuevos (N)'],
            ['key' => 'S', 'label' => 'Subsiguientes (S)'],
            ['key' => '', 'label' => 'Todos (Nuevos + Subsiguientes)']
        ];

        $sexos = [
            ['key' => 'M', 'label' => 'Femenino / Mujeres (M)'],
            ['key' => 'H', 'label' => 'Masculino / Hombres (H)'],
            ['key' => '', 'label' => 'Todos (Ambos Sexos)']
        ];

        $formatos = [
            ['key' => 'informes_at1', 'label' => 'Registros Individuales (Desglose Formato AT-1)'],
            ['key' => 'tabla', 'label' => 'Tabla Resumen Agrupada'],
            ['key' => 'grafico', 'label' => 'Gráfico Estadístico (ApexCharts)'],
            ['key' => 'excel', 'label' => 'Exportación Directa a Excel (.xlsx)']
        ];

        return [
            'patologias' => $patologias,
            'medicos' => $medicos,
            'colonias' => $colonias,
            'referencias' => $referencias,
            'meses' => $meses,
            'anos' => $anos,
            'semanas' => $semanas,
            'grupos_edad' => $gruposEdad,
            'condiciones' => $condiciones,
            'sexos' => $sexos,
            'formatos' => $formatos,
        ];
    }

    /**
     * Guarda o actualiza una regla de aprendizaje semántico en el JSON persistente
     */
    public function saveRule(string $prompt, array $semanticQuery): array
    {
        $rules = $this->loadRules();

        $cleanPrompt = mb_strtolower(trim($prompt));
        $ruleId = 'rule_' . substr(md5($cleanPrompt), 0, 10);

        $newRule = [
            'id' => $ruleId,
            'prompt' => trim($prompt),
            'clean_prompt' => $cleanPrompt,
            'semantic_query' => $semanticQuery,
            'created_at' => now()->toIso8601String(),
            'updated_at' => now()->toIso8601String(),
        ];

        $rules[$ruleId] = $newRule;

        Storage::disk('local')->put($this->storagePath, json_encode($rules, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        Log::info('[SemanticTrainingService] Regla de entrenamiento semántico guardada', [
            'id' => $ruleId,
            'prompt' => $prompt,
            'semantic_query' => $semanticQuery
        ]);

        return [
            'success' => true,
            'rule_id' => $ruleId,
            'message' => '¡Regla de entrenamiento semántico guardada exitosamente en el modelo de aprendizaje!',
            'rule' => $newRule
        ];
    }

    /**
     * Carga todas las reglas de entrenamiento semántico almacenadas
     */
    public function loadRules(): array
    {
        if (!Storage::disk('local')->exists($this->storagePath)) {
            return [];
        }

        try {
            $json = Storage::disk('local')->get($this->storagePath);
            $data = json_decode($json, true);
            return is_array($data) ? $data : [];
        } catch (\Throwable $e) {
            Log::error('[SemanticTrainingService] Error reading semantic_training.json: ' . $e->getMessage());
            return [];
        }
    }

    /**
     * Busca si un mensaje del usuario coincide con una regla aprendida de forma estricta y segura
     */
    public function findTrainedMatch(string $text): ?array
    {
        $clean = mb_strtolower(trim($text));
        $rules = $this->loadRules();

        // 1. Coincidencia exacta estricta
        foreach ($rules as $rule) {
            if ($rule['clean_prompt'] === $clean) {
                return $rule['semantic_query'];
            }
        }

        // 2. Coincidencia con alta similitud pero validando tokens críticos
        $userTokens = array_filter(preg_split('/[^\p{L}\p{N}]+/u', $clean), fn($t) => mb_strlen($t) >= 3);
        
        foreach ($rules as $rule) {
            if (similar_text($clean, $rule['clean_prompt'], $pct) && $pct >= 95) {
                $ruleTokens = array_filter(preg_split('/[^\p{L}\p{N}]+/u', $rule['clean_prompt']), fn($t) => mb_strlen($t) >= 3);
                $diff = array_diff($userTokens, $ruleTokens);
                // Si no hay palabras críticas diferentes (nombres de médicos o patologías diferentes), aceptar
                if (empty($diff)) {
                    return $rule['semantic_query'];
                }
            }
        }

        return null;
    }
}
