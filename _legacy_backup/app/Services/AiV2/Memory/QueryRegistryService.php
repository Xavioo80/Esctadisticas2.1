<?php

namespace App\Services\AiV2\Memory;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class QueryRegistryService
{
    protected string $filePath;
    protected array $catalog = [];

    public function __construct()
    {
        $this->filePath = storage_path('app/ai/query_catalog.json');
        $this->loadCatalog();
    }

    /**
     * Cargar el catálogo desde el archivo JSON
     */
    protected function loadCatalog(): void
    {
        if (file_exists($this->filePath)) {
            $content = file_get_contents($this->filePath);
            $this->catalog = json_decode($content, true) ?: [];
        } else {
            $this->catalog = [];
        }
    }

    /**
     * Guardar el catálogo actualizado en disco
     */
    protected function saveCatalog(): void
    {
        $dir = dirname($this->filePath);
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        file_put_contents($this->filePath, json_encode($this->catalog, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }

    /**
     * Intentar emparejar la pregunta del usuario con una plantilla del catálogo JSON
     * y ejecutarla de forma instantánea sin llamar a un LLM.
     *
     * @param string $prompt
     * @return array|null Retorna los datos y markdown formateado si hubo coincidencia, o null si no existe plantilla
     */
    public function matchAndExecute(string $prompt): ?array
    {
        $t0 = microtime(true);
        $cleanPrompt = mb_strtolower(trim($prompt));

        foreach ($this->catalog as $key => $tpl) {
            $matched = false;
            $patterns = $tpl['patrones'] ?? [];

            foreach ($patterns as $pattern) {
                if (@preg_match($pattern, $prompt) || @preg_match($pattern, $cleanPrompt)) {
                    $matched = true;
                    break;
                }
            }

            if ($matched) {
                $params = $this->extractParameters($cleanPrompt, $tpl['parametros'] ?? []);
                
                try {
                    $resultados = $this->executeTemplate($key, $tpl, $params);
                    $markdown = $this->formatResult($key, $tpl, $resultados, $params);

                    return [
                        'success' => true,
                        'matched_template' => $key,
                        'title' => $tpl['titulo'] ?? $key,
                        'content' => $markdown,
                        'data' => array_slice($resultados, 0, 50),
                        'total_rows' => count($resultados),
                        'latency_ms' => round((microtime(true) - $t0) * 1000),
                        'provider' => 'JSON Query Registry (Local Instant)',
                        'model' => 'Plantilla SQL Reutilizada ⚡',
                        'boost_cache_hit' => true,
                        'tools_used' => [
                            [
                                'tool' => 'catalogo_json_' . $key,
                                'args' => $params,
                                'result' => [
                                    'filas' => count($resultados),
                                    'plantilla' => $key
                                ]
                            ]
                        ]
                    ];
                } catch (\Throwable $e) {
                    Log::warning("QueryRegistryService: Error ejecutando plantilla [{$key}]: " . $e->getMessage());
                    return null;
                }
            }
        }

        return null;
    }

    /**
     * Extraer parámetros de la consulta del usuario
     */
    protected function extractParameters(string $prompt, array $paramDefinitions): array
    {
        $params = [];
        $now = Carbon::now();

        // 1. Extraer Año
        if (preg_match('/\b(202[0-9])\b/', $prompt, $m)) {
            $params['ano'] = (int) $m[1];
        } else {
            $params['ano'] = null;
        }

        // 2. Extraer Mes
        $meses = [
            'enero' => 'ENERO', 'febrero' => 'FEBRERO', 'marzo' => 'MARZO',
            'abril' => 'ABRIL', 'mayo' => 'MAYO', 'junio' => 'JUNIO',
            'julio' => 'JULIO', 'agosto' => 'AGOSTO', 'septiembre' => 'SEPTIEMBRE',
            'setiembre' => 'SEPTIEMBRE', 'octubre' => 'OCTUBRE',
            'noviembre' => 'NOVIEMBRE', 'diciembre' => 'DICIEMBRE'
        ];

        $params['mes'] = null;
        foreach ($meses as $mesNombre => $mesDb) {
            if (str_contains($prompt, $mesNombre)) {
                $params['mes'] = $mesDb;
                break;
            }
        }

        // 3. Extraer Límite (ej: "primeras 10", "top 5")
        if (preg_match('/\b(?:primeras|primeros|top)\s+(\d+)\b/i', $prompt, $m)) {
            $params['limite'] = (int) $m[1];
        } else {
            $params['limite'] = 10;
        }

        // 4. Extraer Semana Epidemiológica (ej: "semana 35", "se 9")
        if (preg_match('/\b(?:semana|se)\s*(\d+)\b/i', $prompt, $m)) {
            $params['se'] = (int) $m[1];
        } else {
            $params['se'] = null;
        }

        // 5. Extraer Patología si aplica
        $patologiasComunes = [
            'diarrea' => '%DIARREA%',
            'dengue' => '%DENGUE%',
            'hipertension' => '%HIPERTENSION%',
            'diabetes' => '%DIABETES%',
            'neumonia' => '%NEUMONIA%',
            'resfriado' => '%RESFRIADO%',
            'faringitis' => '%FARINGITIS%',
            'embarazo' => '%PRENATAL%'
        ];
        $params['patologia'] = null;
        foreach ($patologiasComunes as $termino => $like) {
            if (str_contains($prompt, $termino)) {
                $params['patologia'] = $like;
                break;
            }
        }

        // 6. Extraer Nombre de Médico si aplica
        $params['medico'] = null;
        if (preg_match('/(?:dr\.|dra\.|doctor|doctora)\s+([a-záéíóúñ\s]+?)(?:\s+en|\s+el|\s+de|\s+durante|$)/iu', $prompt, $m)) {
            $nombreLimpio = trim($m[1]);
            if (strlen($nombreLimpio) > 3) {
                $params['medico'] = '%' . mb_strtoupper($nombreLimpio) . '%';
            }
        }

        // 7. Extraer Parámetro de Búsqueda de Paciente (Nombre, Identidad o Expediente)
        $params['busqueda'] = null;
        $params['pregunta_expediente_directo'] = false;
        $params['pregunta_dni_directo'] = false;

        if (preg_match('/(?:cu[aá]l\s+es\s+el\s+expediente|n[uú]mero\s+de\s+expediente|expediente\s+de)\s+/iu', $prompt)) {
            $params['pregunta_expediente_directo'] = true;
        }
        if (preg_match('/(?:cu[aá]l\s+es\s+la\s+identidad|cu[aá]l\s+es\s+el\s+dni|n[uú]mero\s+de\s+identidad|identidad\s+de|dni\s+de)\s+/iu', $prompt)) {
            $params['pregunta_dni_directo'] = true;
        }

        if (preg_match('/([0-9]{13}|[0-9]{4}-[0-9]{4}-[0-9]{5})/i', $prompt, $m)) {
            // DNI hondureño directo
            $params['busqueda'] = str_replace('-', '', $m[1]);
        } elseif (preg_match('/(?:expediente|dni|identidad|paciente|ficha|historial|buscar)\s+(?:del?|de\s+la|de\s+los|para|a)?\s*([a-záéíóúñ\s0-9\-]{3,})/iu', $prompt, $m)) {
            $raw = trim($m[1]);
            $cleaned = preg_replace('/^(?:de|del|la|el|los|un|una|paciente)\s+/iu', '', $raw);
            if (mb_strlen(trim($cleaned)) >= 2) {
                $params['busqueda'] = trim($cleaned);
            }
        } elseif (preg_match('/(?:de|del)\s+([A-ZÁÉÍÓÚÑ\s]{4,})/u', $prompt, $m)) {
            $params['busqueda'] = trim($m[1]);
        }

        // 8. Extraer Sexo (H = Hombre, M = Mujer)
        $params['sexo'] = null;
        if (preg_match('/\b(hombre|hombres|masculino|varon|varones)\b/i', $prompt)) {
            $params['sexo'] = 'H';
        } elseif (preg_match('/\b(mujer|mujeres|femenino|dama|damas)\b/i', $prompt)) {
            $params['sexo'] = 'M';
        }

        // 9. Extraer Condición del Paciente (N = Nuevo, S = Subsiguiente)
        $params['cond'] = null;
        if (preg_match('/\b(nuevo|nuevos|primera vez)\b/i', $prompt)) {
            $params['cond'] = 'N';
        } elseif (preg_match('/\b(subsiguiente|subsiguientes|subsecuente|subsecuentes|control|seguimiento)\b/i', $prompt)) {
            $params['cond'] = 'S';
        }

        // 10. Extraer Fecha Específica (YYYY-MM-DD o "27 de agosto")
        $params['fecha'] = null;
        if (preg_match('/\b(\d{4}-\d{2}-\d{2})\b/', $prompt, $m)) {
            $params['fecha'] = $m[1];
        } elseif (preg_match('/\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+del?\s+(\d{4}))?\b/iu', $prompt, $m)) {
            $mesesMap = [
                'enero'=>'01','febrero'=>'02','marzo'=>'03','abril'=>'04','mayo'=>'05','junio'=>'06',
                'julio'=>'07','agosto'=>'08','septiembre'=>'09','setiembre'=>'09','octubre'=>'10',
                'noviembre'=>'11','diciembre'=>'12'
            ];
            $dia = str_pad($m[1], 2, '0', STR_PAD_LEFT);
            $mesNum = $mesesMap[mb_strtolower($m[2])] ?? '01';
            $anoNum = !empty($m[3]) ? $m[3] : Carbon::now()->year;
            $params['fecha'] = "{$anoNum}-{$mesNum}-{$dia}";
        } elseif (str_contains($prompt, 'de hoy')) {
            $params['fecha'] = Carbon::now()->format('Y-m-d');
        } elseif (str_contains($prompt, 'de ayer')) {
            $params['fecha'] = Carbon::yesterday()->format('Y-m-d');
        }

        return $params;
    }

    /**
     * Ejecutar la consulta SQL parametrizada de forma segura
     */
    protected function executeTemplate(string $key, array $tpl, array $params): array
    {
        $limit = (int) ($params['limite'] ?? 10);
        if ($limit <= 0) $limit = 10;

        // 1. Manejador de Alto Rendimiento: Morbilidad
        if ($key === 'morbilidad_por_mes_ano') {
            $q = DB::table('registros_globales')
                ->selectRaw("COALESCE(NULLIF(TRIM(diagnostico_1), ''), 'SIN DIAGNOSTICO') AS diagnostico, COUNT(*) AS total")
                ->whereNotNull('diagnostico_1')
                ->where('diagnostico_1', '!=', '');

            if (!empty($params['ano'])) {
                $q->where('ano', (int) $params['ano']);
            }
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)
                        ->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->groupBy('diagnostico')
                ->orderByDesc('total')
                ->limit($limit)
                ->get();

            return json_decode(json_encode($results), true);
        }

        // 2. Manejador de Alto Rendimiento: Patología por Médico
        if ($key === 'patologia_por_medico') {
            $q = DB::table('registros_globales')
                ->select(['fecha', 'identidad', 'nombre_paciente', 'edad', 'tipo', 'sexo', 'diagnostico_1', 'colonia']);

            if (!empty($params['medico'])) {
                $q->where('medico', 'LIKE', $params['medico']);
            }
            if (!empty($params['patologia'])) {
                $pat = $params['patologia'];
                $q->where(function ($sub) use ($pat) {
                    $sub->where('diagnostico_1', 'LIKE', $pat)
                        ->orWhere('diagnostico_2', 'LIKE', $pat)
                        ->orWhere('diagnostico_3', 'LIKE', $pat);
                });
            }
            if (!empty($params['ano'])) {
                $q->where('ano', (int) $params['ano']);
            }
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)
                        ->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->orderByDesc('fecha')->limit($limit)->get();
            return json_decode(json_encode($results), true);
        }

        // 3. Manejador de Alto Rendimiento: Atenciones por Médico
        if ($key === 'atenciones_por_medico') {
            $q = DB::table('registros_globales')
                ->selectRaw("COUNT(*) AS total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) AS mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) AS hombres, 
                    SUM(CASE WHEN cond = 'N' THEN 1 ELSE 0 END) AS nuevos, 
                    SUM(CASE WHEN cond = 'S' THEN 1 ELSE 0 END) AS subsiguientes");

            if (!empty($params['medico'])) {
                $q->where('medico', 'LIKE', $params['medico']);
            }
            if (!empty($params['ano'])) {
                $q->where('ano', (int) $params['ano']);
            }
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)
                        ->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->get();
            return json_decode(json_encode($results), true);
        }

        // 3b. Manejador de Alto Rendimiento: Ranking de Productividad Médica
        if ($key === 'ranking_medicos_productividad') {
            $q = DB::table('registros_globales')
                ->selectRaw("medico, prof, COUNT(*) as total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres")
                ->whereNotNull('medico')
                ->where('medico', '!=', '');

            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->groupBy(['medico', 'prof'])
                ->orderByDesc('total')
                ->limit($limit)
                ->get();
            return json_decode(json_encode($results), true);
        }

        // 4. Manejador de Alto Rendimiento: Semana Epidemiológica
        if ($key === 'semana_epidemiologica') {
            $q = DB::table('registros_globales')
                ->selectRaw("se, ano, COUNT(*) as total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres");

            if (!empty($params['se'])) {
                $q->where('se', (int) $params['se']);
            }
            if (!empty($params['ano'])) {
                $q->where('ano', (int) $params['ano']);
            }

            $results = $q->groupBy(['se', 'ano'])->get();
            return json_decode(json_encode($results), true);
        }

        // 5. Manejador de Alto Rendimiento: Búsqueda de Paciente (Ficha, DNI, Exp)
        if ($key === 'buscar_paciente') {
            $term = trim($params['busqueda'] ?? '');
            if (empty($term)) {
                return [];
            }

            $q = DB::table('registros_globales')
                ->select(['fecha', 'exp', 'identidad', 'nombre_paciente', 'edad', 'tipo', 'sexo', 'cond', 'medico', 'diagnostico_1', 'cod_1', 'cond_1']);

            $cleanDni = preg_replace('/[^0-9]/', '', $term);

            $q->where(function ($sub) use ($term, $cleanDni) {
                // Coincidencia directa por nombre, exp o identidad
                $sub->where('nombre_paciente', 'LIKE', "%{$term}%")
                    ->orWhere('exp', 'LIKE', "%{$term}%")
                    ->orWhere('identidad', 'LIKE', "%{$term}%");

                if (strlen($cleanDni) >= 5) {
                    $sub->orWhere('identidad', 'LIKE', "%{$cleanDni}%");
                }

                // Coincidencia por múltiples palabras del nombre (ej: "ANA" y "MARLENE" y "EUCEDA")
                $words = array_filter(explode(' ', $term), fn($w) => mb_strlen(trim($w)) >= 3);
                if (count($words) > 1) {
                    $sub->orWhere(function ($wq) use ($words) {
                        foreach ($words as $w) {
                            $wq->where('nombre_paciente', 'LIKE', "%{$w}%");
                        }
                    });
                }
            });

            $results = $q->orderByDesc('fecha')->limit($limit)->get();
            return json_decode(json_encode($results), true);
        }

        // 6. Manejador de Alto Rendimiento: Atenciones por Sexo y Condición
        if ($key === 'atenciones_por_sexo_y_condicion') {
            $q = DB::table('registros_globales')
                ->selectRaw("COUNT(*) as total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres, 
                    SUM(CASE WHEN cond = 'N' THEN 1 ELSE 0 END) as nuevos, 
                    SUM(CASE WHEN cond = 'S' THEN 1 ELSE 0 END) as subsiguientes");

            if (!empty($params['ano'])) {
                $q->where('ano', (int) $params['ano']);
            }
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)
                        ->orWhere('mes', ucfirst(strtolower($m)));
                });
            }
            if (!empty($params['se'])) {
                $q->where('se', (int) $params['se']);
            }

            $results = $q->get();
            return json_decode(json_encode($results), true);
        }

        // 7. Manejador de Alto Rendimiento: Atenciones por Cada Mes (Desglose Mensual)
        if ($key === 'atenciones_por_mes') {
            $q = DB::table('registros_globales')
                ->selectRaw("ano, mes, COUNT(*) as total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres, 
                    SUM(CASE WHEN cond = 'N' THEN 1 ELSE 0 END) as nuevos, 
                    SUM(CASE WHEN cond = 'S' THEN 1 ELSE 0 END) as subsiguientes")
                ->whereNotNull('mes')
                ->where('mes', '!=', '');

            if (!empty($params['ano'])) {
                $q->where('ano', (int) $params['ano']);
            }

            $orderSql = "CASE UPPER(TRIM(mes))
                WHEN 'ENERO' THEN 1 WHEN 'FEBRERO' THEN 2 WHEN 'MARZO' THEN 3
                WHEN 'ABRIL' THEN 4 WHEN 'MAYO' THEN 5 WHEN 'JUNIO' THEN 6
                WHEN 'JULIO' THEN 7 WHEN 'AGOSTO' THEN 8 WHEN 'SEPTIEMBRE' THEN 9
                WHEN 'OCTUBRE' THEN 10 WHEN 'NOVIEMBRE' THEN 11 WHEN 'DICIEMBRE' THEN 12
                ELSE 99 END";

            $results = $q->groupBy(['ano', 'mes'])
                ->orderBy('ano', 'desc')
                ->orderByRaw($orderSql)
                ->get();

            return json_decode(json_encode($results), true);
        }

        // 8. Manejador de Alto Rendimiento: Atenciones por Fecha Exacta
        if ($key === 'atenciones_por_fecha') {
            $fecha = $params['fecha'] ?? Carbon::now()->format('Y-m-d');
            $q = DB::table('registros_globales')
                ->selectRaw("fecha, COUNT(*) as total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres, 
                    SUM(CASE WHEN cond = 'N' THEN 1 ELSE 0 END) as nuevos, 
                    SUM(CASE WHEN cond = 'S' THEN 1 ELSE 0 END) as subsiguientes")
                ->whereDate('fecha', $fecha);

            $results = $q->groupBy('fecha')->get();
            return json_decode(json_encode($results), true);
        }

        // 9. Manejador de Alto Rendimiento: Top Colonias / Procedencia
        if ($key === 'atenciones_por_colonia') {
            $q = DB::table('registros_globales')
                ->selectRaw("colonia, COUNT(*) as total")
                ->whereNotNull('colonia')
                ->where('colonia', '!=', '');

            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->groupBy('colonia')->orderByDesc('total')->limit($limit)->get();
            return json_decode(json_encode($results), true);
        }

        // 10. Manejador de Alto Rendimiento: Distribución por Rangos de Edad
        if ($key === 'atenciones_por_rangos_edad') {
            $q = DB::table('registros_globales')
                ->selectRaw("rango, COUNT(*) as total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres")
                ->whereNotNull('rango')
                ->where('rango', '!=', '');

            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->groupBy('rango')->orderBy('rango', 'asc')->get();
            return json_decode(json_encode($results), true);
        }

        // 11. Manejador de Alto Rendimiento: Atenciones por Jornada
        if ($key === 'atenciones_por_jornada') {
            $q = DB::table('registros_globales')
                ->selectRaw("jornada, COUNT(*) as total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres")
                ->whereNotNull('jornada')
                ->where('jornada', '!=', '');

            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->groupBy('jornada')->orderByDesc('total')->get();
            return json_decode(json_encode($results), true);
        }

        // 12. Manejador de Alto Rendimiento: Patología por Grupo de Edad
        if ($key === 'patologia_por_edad') {
            $q = DB::table('registros_globales')
                ->selectRaw("diagnostico_1, edad, tipo, sexo, COUNT(*) as total")
                ->whereNotNull('diagnostico_1')
                ->where('diagnostico_1', '!=', '');

            if (!empty($params['patologia'])) {
                $pat = $params['patologia'];
                $q->where(function ($sub) use ($pat) {
                    $sub->where('diagnostico_1', 'LIKE', $pat)
                        ->orWhere('diagnostico_2', 'LIKE', $pat);
                });
            }
            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->groupBy(['diagnostico_1', 'edad', 'tipo', 'sexo'])
                ->orderByDesc('total')
                ->limit($limit)
                ->get();
            return json_decode(json_encode($results), true);
        }

        // 13. Manejador de Alto Rendimiento: Auditoría y Calidad de Datos
        if ($key === 'auditoria_calidad_datos') {
            $q = DB::table('registros_globales')
                ->selectRaw("COUNT(*) as total, 
                    SUM(CASE WHEN diagnostico_1 IS NULL OR diagnostico_1 = '' THEN 1 ELSE 0 END) as sin_diagnostico, 
                    SUM(CASE WHEN exp IS NULL OR exp = '' THEN 1 ELSE 0 END) as sin_expediente, 
                    SUM(CASE WHEN identidad IS NULL OR identidad = '' THEN 1 ELSE 0 END) as sin_identidad");

            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->get();
            return json_decode(json_encode($results), true);
        }

        // 14. Manejador de Alto Rendimiento: Total Histórico Acumulado
        if ($key === 'total_acumulado_sistema') {
            $results = DB::table('registros_globales')
                ->selectRaw("COUNT(*) as total_registros, MIN(ano) as primer_ano, MAX(ano) as ultimo_ano, COUNT(DISTINCT medico) as medicos_activos")
                ->get();
            return json_decode(json_encode($results), true);
        }

        // 14b. Manejador de Alto Rendimiento: Desglose Clínico de Dengue (DSSA, DCSA, DG)
        if ($key === 'dengue_desglose_clinico') {
            $q = DB::table('registros_globales')
                ->selectRaw("COUNT(*) as total_general,
                    SUM(CASE WHEN cod_1 = '330' OR diagnostico_1 LIKE '%SIN SIGNOS%' OR diagnostico_1 LIKE '%S.S.A%' THEN 1 ELSE 0 END) as dssa,
                    SUM(CASE WHEN cod_1 = '331' OR diagnostico_1 LIKE '%CON SIGNOS%' OR diagnostico_1 LIKE '%C.S.A%' THEN 1 ELSE 0 END) as dcsa,
                    SUM(CASE WHEN cod_1 = '332' OR diagnostico_1 LIKE '%GRAVE%' THEN 1 ELSE 0 END) as dg,
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres,
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres")
                ->where(function($sub) {
                    $sub->whereIn('cod_1', ['330', '331', '332'])
                        ->orWhere('diagnostico_1', 'LIKE', '%DENGUE%')
                        ->orWhere('diagnostico_2', 'LIKE', '%DENGUE%');
                });

            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->get();
            return json_decode(json_encode($results), true);
        }

        // 14c. Manejador: Dengue Grave (DG / Cod 332)
        if ($key === 'dengue_grave') {
            $q = DB::table('registros_globales')
                ->select(['fecha', 'identidad', 'nombre_paciente', 'edad', 'tipo', 'sexo', 'diagnostico_1', 'colonia', 'medico'])
                ->where(function($sub) {
                    $sub->where('cod_1', '332')
                        ->orWhere('diagnostico_1', 'LIKE', '%DENGUE GRAVE%')
                        ->orWhere('diagnostico_1', 'LIKE', '%SOSPECHOSO DENGUE GRAVE%');
                });

            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->orderByDesc('fecha')->limit($limit)->get();
            return json_decode(json_encode($results), true);
        }

        // 14d. Manejador: Dengue Con Signos (DCSA / 331) o Sin Signos (DSSA / 330)
        if ($key === 'dengue_con_signos' || $key === 'dengue_sin_signos') {
            $cod = ($key === 'dengue_con_signos') ? '331' : '330';
            $like = ($key === 'dengue_con_signos') ? '%CON SIGNOS%' : '%SIN SIGNOS%';

            $q = DB::table('registros_globales')
                ->select(['fecha', 'identidad', 'nombre_paciente', 'edad', 'tipo', 'sexo', 'diagnostico_1', 'colonia', 'medico'])
                ->where(function($sub) use ($cod, $like) {
                    $sub->where('cod_1', $cod)
                        ->orWhere('diagnostico_1', 'LIKE', $like);
                });

            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->orderByDesc('fecha')->limit($limit)->get();
            return json_decode(json_encode($results), true);
        }

        // 14e. Manejador: Dengue por Colonia
        if ($key === 'dengue_por_colonia') {
            $q = DB::table('registros_globales')
                ->selectRaw("colonia, COUNT(*) as total,
                    SUM(CASE WHEN cod_1 = '332' OR diagnostico_1 LIKE '%GRAVE%' THEN 1 ELSE 0 END) as graves,
                    SUM(CASE WHEN cod_1 = '331' OR diagnostico_1 LIKE '%CON SIGNOS%' THEN 1 ELSE 0 END) as con_signos,
                    SUM(CASE WHEN cod_1 = '330' OR diagnostico_1 LIKE '%SIN SIGNOS%' THEN 1 ELSE 0 END) as sin_signos")
                ->where(function($sub) {
                    $sub->whereIn('cod_1', ['330', '331', '332'])
                        ->orWhere('diagnostico_1', 'LIKE', '%DENGUE%');
                })
                ->whereNotNull('colonia')
                ->where('colonia', '!=', '');

            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->groupBy('colonia')->orderByDesc('total')->limit($limit)->get();
            return json_decode(json_encode($results), true);
        }

        // 14f. Manejador: Dengue por Médico
        if ($key === 'dengue_por_medico') {
            $q = DB::table('registros_globales')
                ->selectRaw("medico, prof, COUNT(*) as total,
                    SUM(CASE WHEN cod_1 = '332' OR diagnostico_1 LIKE '%GRAVE%' THEN 1 ELSE 0 END) as graves,
                    SUM(CASE WHEN cod_1 = '331' OR diagnostico_1 LIKE '%CON SIGNOS%' THEN 1 ELSE 0 END) as con_signos")
                ->where(function($sub) {
                    $sub->whereIn('cod_1', ['330', '331', '332'])
                        ->orWhere('diagnostico_1', 'LIKE', '%DENGUE%');
                })
                ->whereNotNull('medico')
                ->where('medico', '!=', '');

            if (!empty($params['ano'])) $q->where('ano', (int) $params['ano']);
            if (!empty($params['mes'])) {
                $m = $params['mes'];
                $q->where(function ($sub) use ($m) {
                    $sub->where('mes', $m)->orWhere('mes', ucfirst(strtolower($m)));
                });
            }

            $results = $q->groupBy(['medico', 'prof'])->orderByDesc('total')->limit($limit)->get();
            return json_decode(json_encode($results), true);
        }

        // 14g. Manejador: Informe Hora Médico y Rendimientos
        if ($key === 'informe_hora_medico' || $key === 'informe_rendimiento_medico') {
            $ano = !empty($params['ano']) ? (int) $params['ano'] : Carbon::now()->year;
            $mes = !empty($params['mes']) ? $params['mes'] : null;

            $medicosQuery = DB::table('medicos')->where('estado', 'activo');

            if (!empty($params['medico'])) {
                $medicosQuery->where('NOM_MED', 'LIKE', $params['medico']);
            }
            if (!empty($params['jornada'])) {
                $medicosQuery->where('JORNADA', strtoupper($params['jornada']));
            }

            $medicos = $medicosQuery->orderBy('JORNADA')->orderBy('NOM_MED')->get();

            $hscQuery = DB::table('hora_sin_consultas')->where('ano', $ano);
            if ($mes) {
                $hscQuery->where(function($q) use ($mes) {
                    $q->where('mes', strtoupper($mes))->orWhere('mes', ucfirst(strtolower($mes)));
                });
            }
            $hscMap = $hscQuery->get()->keyBy('medico_id');

            $rgQuery = DB::table('registros_globales')
                ->where('ano', $ano)
                ->whereNotNull('medico')
                ->where('medico', '!=', '');
            if ($mes) {
                $rgQuery->where(function($q) use ($mes) {
                    $q->where('mes', strtoupper($mes))->orWhere('mes', ucfirst(strtolower($mes)));
                });
            }
            $atencionesMap = $rgQuery->selectRaw('medico, cm, COUNT(*) as total')
                ->groupBy('medico', 'cm')
                ->get();

            $atencionesByName = [];
            $atencionesByCm = [];
            foreach ($atencionesMap as $row) {
                $atencionesByName[trim($row->medico)] = ($atencionesByName[trim($row->medico)] ?? 0) + $row->total;
                if (!empty($row->cm)) {
                    $atencionesByCm[$row->cm] = ($atencionesByCm[$row->cm] ?? 0) + $row->total;
                }
            }

            $data = [];
            foreach ($medicos as $m) {
                $hsc = $hscMap->get($m->id);
                $nom = trim($m->NOM_MED);
                $atenciones = $atencionesByCm[$m->COD_MED] ?? ($atencionesByName[$nom] ?? 0);

                $horasContratadas = (float) ($m->HORAS_CONTRATADAS ?: 6);
                $horasPorDia = ($horasContratadas > 12) ? ($horasContratadas / 5) : $horasContratadas;
                $diasContratados = 20;
                if ($hsc && $hsc->dias_contratados > 0) {
                    $diasContratados = $hsc->dias_contratados;
                }
                $horasContratadasMes = $horasPorDia * $diasContratados;

                $totalOfic = $hsc->total_horas_oficiales ?? 0;
                $totalVac = $hsc->total_vacaciones ?? 0;
                $totalPers = $hsc->total_horas_personales ?? 0;
                $horasDescontadas = $totalOfic + $totalVac;

                $horasCumplidas = max(0, $horasContratadasMes - $horasDescontadas);
                $pacientesPorHora = ($m->ESPECIALIDAD && $m->ESPECIALIDAD !== 'MEDICO GENERAL') ? 4 : 6;
                $prog = $diasContratados * $horasPorDia * $pacientesPorHora;
                $repr = max(0, $prog - ($horasDescontadas * $pacientesPorHora));

                $rendimiento = ($repr > 0) ? round(($atenciones / $repr) * 100, 1) : 100;

                $data[] = [
                    'medico' => $nom,
                    'codigo' => $m->COD_MED,
                    'jornada' => $m->JORNADA,
                    'especialidad' => $m->ESPECIALIDAD ?: 'MEDICO GENERAL',
                    'horas_contratadas' => $horasContratadasMes,
                    'horas_cumplidas' => $horasCumplidas,
                    'total_hsc' => $totalOfic + $totalVac + $totalPers,
                    'prog' => $prog,
                    'repr' => $repr,
                    'atenciones' => $atenciones,
                    'rendimiento' => $rendimiento
                ];
            }

            if ($key === 'informe_rendimiento_medico') {
                usort($data, fn($a, $b) => $b['rendimiento'] <=> $a['rendimiento']);
            }

            return $data;
        }

        // 14h. Manejador: Informe HSC (Horas Sin Consulta)
        if ($key === 'informe_hsc') {
            $ano = !empty($params['ano']) ? (int) $params['ano'] : Carbon::now()->year;
            $mes = !empty($params['mes']) ? $params['mes'] : null;

            $q = DB::table('hora_sin_consultas')
                ->join('medicos', 'hora_sin_consultas.medico_id', '=', 'medicos.id')
                ->select(
                    'medicos.NOM_MED as medico',
                    'medicos.JORNADA as jornada',
                    'medicos.ESPECIALIDAD as especialidad',
                    'hora_sin_consultas.ano',
                    'hora_sin_consultas.mes',
                    'hora_sin_consultas.dias_contratados',
                    'hora_sin_consultas.total_horas_oficiales as oficiales',
                    'hora_sin_consultas.total_vacaciones as vacaciones',
                    'hora_sin_consultas.total_horas_personales as personales',
                    'hora_sin_consultas.total_horas as total_hsc',
                    'hora_sin_consultas.observaciones'
                )
                ->where('hora_sin_consultas.ano', $ano);

            if ($mes) {
                $q->where(function($sub) use ($mes) {
                    $sub->where('hora_sin_consultas.mes', strtoupper($mes))
                        ->orWhere('hora_sin_consultas.mes', ucfirst(strtolower($mes)));
                });
            }

            $results = $q->orderBy('medicos.JORNADA')->orderByDesc('hora_sin_consultas.total_horas')->get();
            return json_decode(json_encode($results), true);
        }

        // 14i. Manejador: Catálogo de Informes Disponibles
        if ($key === 'informes_disponibles') {
            return [
                ['informe' => 'Hora Médico', 'descripcion' => 'Productividad, horas contratadas vs cumplidas y reprogramación'],
                ['informe' => 'HSC (Horas Sin Consulta)', 'descripcion' => 'Desglose de horas oficiales, vacaciones y permisos personales'],
                ['informe' => 'Rendimiento Médico', 'descripcion' => 'Evaluación de porcentajes de cumplimiento de metas de atención'],
                ['informe' => 'AT-1 Mensual', 'descripcion' => 'Consolidado mensual de consultas médicas, nuevas y subsiguientes'],
                ['informe' => 'AT-2 / AT-2R / AT-2R-N', 'descripcion' => 'Atenciones por rangos de edad, sexo y especialidades'],
                ['informe' => 'Morbilidad CIE-10', 'descripcion' => 'Principales causas de enfermedad registradas'],
                ['informe' => 'SM107 / Salud Materna', 'descripcion' => 'Control prenatal, captación precoz (<12 SG) y puerperio'],
                ['informe' => 'TB-9 Tuberculosis', 'descripcion' => 'Sintomáticos respiratorios y casos de tuberculosis'],
                ['informe' => 'Alerta Semanal SVS', 'descripcion' => 'Vigilancia epidemiológica semanal por semana (SE 1-53)'],
                ['informe' => 'Referencias Médicas', 'descripcion' => 'Pacientes remitidos a hospitales de tercer nivel (San Felipe, Escuela, etc.)']
            ];
        }

        // 15. Fallback con enlace posicional seguro
        $sql = $tpl['sql'] ?? '';
        $bindings = [];
        $transformedSql = preg_replace_callback('/:([a-zA-Z0-9_]+)/', function ($m) use ($params, &$bindings) {
            $name = $m[1];
            $bindings[] = $params[$name] ?? null;
            return '?';
        }, $sql);

        $results = DB::select($transformedSql, $bindings);
        return json_decode(json_encode($results), true);
    }

    /**
     * Formatear los resultados en Markdown elegante
     */
    protected function formatResult(string $key, array $tpl, array $rows, array $params): string
    {
        $titulo = $tpl['titulo'] ?? 'Reporte del Catálogo JSON';
        $periodo = [];
        if (!empty($params['mes'])) $periodo[] = "Mes: " . ucfirst(strtolower($params['mes']));
        if (!empty($params['ano'])) $periodo[] = "Año: " . $params['ano'];
        if (!empty($params['se'])) $periodo[] = "SE: " . $params['se'];
        $sub = !empty($periodo) ? " (" . implode(' | ', $periodo) . ")" : "";

        $md = "### **⚡ {$titulo}{$sub}**\n\n";

        if (empty($rows)) {
            $md .= "⚠️ *No se encontraron registros en la base de datos para los criterios seleccionados.*\n";
            return $md;
        }

        if ($key === 'morbilidad_por_mes_ano') {
            $md .= "📊 *Principales causas de morbilidad registradas (Consulta Instantánea desde Catálogo JSON):*\n\n";
            foreach ($rows as $idx => $row) {
                $pos = $idx + 1;
                $diag = $row['diagnostico'] ?? 'Sin diagnóstico';
                $cant = number_format($row['total'] ?? 0);
                $md .= "{$pos}. 🩺 **{$diag}:** `{$cant}` casos\n";
            }
        } elseif ($key === 'atenciones_por_medico') {
            $r = $rows[0] ?? [];
            $total = number_format($r['total'] ?? 0);
            $mujeres = number_format($r['mujeres'] ?? 0);
            $hombres = number_format($r['hombres'] ?? 0);
            $nuevos = number_format($r['nuevos'] ?? 0);
            $subs = number_format($r['subsiguientes'] ?? 0);

            $md .= "- 📈 **Total de atenciones:** `{$total}`\n";
            $md .= "- 👩 **Mujeres (M):** `{$mujeres}` | 👨 **Hombres (H):** `{$hombres}`\n";
            $md .= "- 🆕 **Pacientes Nuevos (N):** `{$nuevos}` | 🔄 **Subsecuentes (S):** `{$subs}`\n";
        } elseif ($key === 'atenciones_por_sexo_y_condicion') {
            $r = $rows[0] ?? [];
            $total = number_format($r['total'] ?? 0);
            $mujeres = number_format($r['mujeres'] ?? 0);
            $hombres = number_format($r['hombres'] ?? 0);
            $nuevos = number_format($r['nuevos'] ?? 0);
            $subs = number_format($r['subsiguientes'] ?? 0);

            $md .= "| Métrica | Total Pacientes | Porcentaje |\n";
            $md .= "| :--- | :--- | :--- |\n";
            $totVal = (int) ($r['total'] ?? 0);
            $pMuj = $totVal > 0 ? round(($r['mujeres'] / $totVal) * 100, 1) : 0;
            $pHom = $totVal > 0 ? round(($r['hombres'] / $totVal) * 100, 1) : 0;
            $pNue = $totVal > 0 ? round(($r['nuevos'] / $totVal) * 100, 1) : 0;
            $pSub = $totVal > 0 ? round(($r['subsiguientes'] / $totVal) * 100, 1) : 0;

            $md .= "| 📊 **Total Atenciones** | **`{$total}`** | 100% |\n";
            $md .= "| 👩 **Mujeres (`sexo = M`)** | `{$mujeres}` | {$pMuj}% |\n";
            $md .= "| 👨 **Hombres (`sexo = H`)** | `{$hombres}` | {$pHom}% |\n";
            $md .= "| 🆕 **Pacientes Nuevos (`cond = N`)** | `{$nuevos}` | {$pNue}% |\n";
            $md .= "| 🔄 **Pacientes Subsiguientes (`cond = S`)** | `{$subs}` | {$pSub}% |\n";
        } elseif ($key === 'buscar_paciente') {
            $primer = $rows[0];
            $nomP = $primer['nombre_paciente'] ?? 'Paciente';
            $expP = $primer['exp'] ?? 'No registrado';
            $dniP = $primer['identidad'] ?? 'No registrada';
            $sexP = ($primer['sexo'] === 'M') ? 'Mujer (M)' : (($primer['sexo'] === 'H') ? 'Hombre (H)' : ($primer['sexo'] ?? '-'));

            if (!empty($params['pregunta_expediente_directo'])) {
                $md .= "📁 El expediente clínico de **{$nomP}** es: **`{$expP}`**\n\n";
                $md .= "> 🪪 **DNI / Identidad:** `{$dniP}` | 👤 **Sexo:** {$sexP}\n\n";
            } elseif (!empty($params['pregunta_dni_directo'])) {
                $md .= "🪪 El documento de identidad de **{$nomP}** es: **`{$dniP}`**\n\n";
                $md .= "> 📁 **Expediente Clínico:** `{$expP}` | 👤 **Sexo:** {$sexP}\n\n";
            } else {
                $md .= "👤 **Ficha Localizada:** **{$nomP}** | 📁 **Expediente:** `{$expP}` | 🪪 **DNI:** `{$dniP}`\n\n";
            }

            $md .= "#### *Historial de atenciones registradas para este paciente:*\n\n";
            $md .= "| Fecha | Paciente | DNI / Identidad | Exp | Sexo | Cond | Médico | Diagnóstico Principal |\n";
            $md .= "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n";
            foreach ($rows as $row) {
                $f = $row['fecha'] ?? '';
                $nom = $row['nombre_paciente'] ?? 'Sin Nombre';
                $dni = $row['identidad'] ?? '-';
                $exp = $row['exp'] ?? '-';
                $sex = ($row['sexo'] === 'M') ? '👩 M' : (($row['sexo'] === 'H') ? '👨 H' : $row['sexo']);
                $c = ($row['cond'] === 'N') ? '🆕 N' : (($row['cond'] === 'S') ? '🔄 S' : $row['cond']);
                $med = $row['medico'] ?? '-';
                $d1 = $row['diagnostico_1'] ?? 'Sin diagnóstico';
                $cod1 = !empty($row['cod_1']) ? " `[{$row['cod_1']}]`" : "";
                $cond1 = !empty($row['cond_1']) ? " ({$row['cond_1']})" : "";

                $md .= "| {$f} | **{$nom}** | `{$dni}` | `{$exp}` | {$sex} | {$c} | {$med} | {$d1}{$cod1}{$cond1} |\n";
            }
        } elseif ($key === 'atenciones_por_mes') {
            $md .= "| Mes | Total Atenciones | Mujeres (M) | Hombres (H) | Pacientes Nuevos (N) | Subsecuentes (S) |\n";
            $md .= "| :--- | :--- | :--- | :--- | :--- | :--- |\n";
            $totGlobal = 0;
            $mujGlobal = 0;
            $homGlobal = 0;
            $nueGlobal = 0;
            $subGlobal = 0;

            foreach ($rows as $r) {
                $mesNom = ucfirst(strtolower($r['mes'] ?? 'Sin Mes'));
                $tot = (int) ($r['total'] ?? 0);
                $muj = (int) ($r['mujeres'] ?? 0);
                $hom = (int) ($r['hombres'] ?? 0);
                $nue = (int) ($r['nuevos'] ?? 0);
                $sub = (int) ($r['subsiguientes'] ?? 0);

                $totGlobal += $tot;
                $mujGlobal += $muj;
                $homGlobal += $hom;
                $nueGlobal += $nue;
                $subGlobal += $sub;

                $md .= "| 📅 **{$mesNom}** | **`" . number_format($tot) . "`** | `" . number_format($muj) . "` | `" . number_format($hom) . "` | `" . number_format($nue) . "` | `" . number_format($sub) . "` |\n";
            }

            $md .= "| :--- | :--- | :--- | :--- | :--- | :--- |\n";
            $md .= "| 🏆 **TOTAL ANUAL** | **`" . number_format($totGlobal) . "`** | **`" . number_format($mujGlobal) . "`** | **`" . number_format($homGlobal) . "`** | **`" . number_format($nueGlobal) . "`** | **`" . number_format($subGlobal) . "`** |\n\n";

            if (!empty($params['solicita_excel'])) {
                $anoParam = !empty($params['ano']) ? "&ano=" . $params['ano'] : "";
                $excelUrl = url("/ai/export/excel?type=atenciones_por_mes{$anoParam}");
                $md .= "[EXCEL_DOWNLOAD|{$excelUrl}|atenciones_por_mes" . (!empty($params['ano']) ? "_{$params['ano']}" : "") . ".xlsx]\n\n";
            }
            $md .= "[SUGGESTIONS: Descargar esta tabla en Excel | ¿Cuáles son las principales causas de morbilidad? | ¿Cuáles son los médicos con mayor productividad? | Ver informe de Hora Médico]";
        } elseif ($key === 'ranking_medicos_productividad') {
            $md .= "| # | Médico | Cargo / Especialidad | Consultas Atendidas | Mujeres (M) | Hombres (H) |\n";
            $md .= "| :---: | :--- | :--- | :---: | :---: | :---: |\n";
            foreach ($rows as $idx => $r) {
                $pos = $idx + 1;
                $med = $r['medico'] ?? 'Sin Nombre';
                $prof = $r['prof'] ?? 'MÉDICO';
                $tot = number_format($r['total'] ?? 0);
                $muj = number_format($r['mujeres'] ?? 0);
                $hom = number_format($r['hombres'] ?? 0);
                $badge = ($pos === 1) ? '🥇 ' : (($pos === 2) ? '🥈 ' : (($pos === 3) ? '🥉 ' : ''));
                $md .= "| **{$pos}** | {$badge}**{$med}** | `{$prof}` | **`{$tot}`** | `{$muj}` | `{$hom}` |\n";
            }
        } elseif ($key === 'atenciones_por_fecha') {
            $r = $rows[0] ?? [];
            $tot = number_format($r['total'] ?? 0);
            $muj = number_format($r['mujeres'] ?? 0);
            $hom = number_format($r['hombres'] ?? 0);
            $nue = number_format($r['nuevos'] ?? 0);
            $sub = number_format($r['subsiguientes'] ?? 0);
            $f = $r['fecha'] ?? ($params['fecha'] ?? 'Fecha consultada');

            $md .= "- 📅 **Fecha:** `{$f}`\n";
            $md .= "- 📈 **Total de Atenciones:** `{$tot}`\n";
            $md .= "- 👩 **Mujeres (M):** `{$muj}` | 👨 **Hombres (H):** `{$hom}`\n";
            $md .= "- 🆕 **Pacientes Nuevos (N):** `{$nue}` | 🔄 **Subsecuentes (S):** `{$sub}`\n";
        } elseif ($key === 'atenciones_por_colonia') {
            $md .= "| # | Colonia / Comunidad de Procedencia | Total Pacientes |\n";
            $md .= "| :---: | :--- | :---: |\n";
            foreach ($rows as $idx => $r) {
                $pos = $idx + 1;
                $col = $r['colonia'] ?? 'Sin Colonia';
                $tot = number_format($r['total'] ?? 0);
                $md .= "| **{$pos}** | 📍 **{$col}** | **`{$tot}`** |\n";
            }
        } elseif ($key === 'atenciones_por_rangos_edad') {
            $md .= "| Rango de Edad Ministerial | Total Atenciones | Mujeres (M) | Hombres (H) |\n";
            $md .= "| :--- | :---: | :---: | :---: |\n";
            $totG = 0;
            foreach ($rows as $r) {
                $rng = $r['rango'] ?? 'Sin Rango';
                $tot = (int) ($r['total'] ?? 0);
                $totG += $tot;
                $muj = number_format($r['mujeres'] ?? 0);
                $hom = number_format($r['hombres'] ?? 0);
                $md .= "| 👶 **{$rng}** | **`" . number_format($tot) . "`** | `{$muj}` | `{$hom}` |\n";
            }
            $md .= "| :--- | :---: | :---: | :---: |\n";
            $md .= "| 🏆 **TOTAL GENERAL** | **`" . number_format($totG) . "`** | - | - |\n";
        } elseif ($key === 'atenciones_por_jornada') {
            $md .= "| Jornada / Turno | Total Atenciones | Mujeres (M) | Hombres (H) |\n";
            $md .= "| :--- | :---: | :---: | :---: |\n";
            foreach ($rows as $r) {
                $jrn = $r['jornada'] ?? 'Sin Jornada';
                $tot = number_format($r['total'] ?? 0);
                $muj = number_format($r['mujeres'] ?? 0);
                $hom = number_format($r['hombres'] ?? 0);
                $md .= "| ⏰ **{$jrn}** | **`{$tot}`** | `{$muj}` | `{$hom}` |\n";
            }
        } elseif ($key === 'patologia_por_edad') {
            $md .= "| Diagnóstico | Edad | Sexo | Total Casos |\n";
            $md .= "| :--- | :---: | :---: | :---: |\n";
            foreach ($rows as $r) {
                $diag = $r['diagnostico_1'] ?? 'Sin Diagnóstico';
                $ed = ($r['edad'] ?? '0') . ' ' . ($r['tipo'] ?? 'A');
                $sx = ($r['sexo'] === 'M') ? '👩 M' : (($r['sexo'] === 'H') ? '👨 H' : ($r['sexo'] ?? '-'));
                $tot = number_format($r['total'] ?? 0);
                $md .= "| 🩺 **{$diag}** | `{$ed}` | {$sx} | **`{$tot}`** |\n";
            }
        } elseif ($key === 'auditoria_calidad_datos') {
            $r = $rows[0] ?? [];
            $tot = (int) ($r['total'] ?? 0);
            $sinD = (int) ($r['sin_diagnostico'] ?? 0);
            $sinE = (int) ($r['sin_expediente'] ?? 0);
            $sinI = (int) ($r['sin_identidad'] ?? 0);

            $pD = $tot > 0 ? round(($sinD / $tot) * 100, 2) : 0;
            $pE = $tot > 0 ? round(($sinE / $tot) * 100, 2) : 0;
            $pI = $tot > 0 ? round(($sinI / $tot) * 100, 2) : 0;

            $md .= "| Indicador de Calidad del Registro | Casos con Omisión | % de Error |\n";
            $md .= "| :--- | :---: | :---: |\n";
            $md .= "| 📋 **Total Atenciones Evaluadas** | **`" . number_format($tot) . "`** | 100% |\n";
            $md .= "| ⚠️ **Sin Diagnóstico Principal (Vacío)** | `{$sinD}` | {$pD}% |\n";
            $md .= "| ⚠️ **Sin Expediente Clínico** | `{$sinE}` | {$pE}% |\n";
            $md .= "| ⚠️ **Sin Documento de Identidad / DNI** | `{$sinI}` | {$pI}% |\n";
        } elseif ($key === 'total_acumulado_sistema') {
            $r = $rows[0] ?? [];
            $tot = number_format($r['total_registros'] ?? 0);
            $pAno = $r['primer_ano'] ?? '-';
            $uAno = $r['ultimo_ano'] ?? '-';
            $meds = number_format($r['medicos_activos'] ?? 0);

            $md .= "🏛️ **Base de Datos Histórica Registros Globales:**\n\n";
            $md .= "- 💾 **Total de Atenciones Almacenadas:** `{$tot}` registros\n";
            $md .= "- 📅 **Cobertura Cronológica:** Desde **{$pAno}** hasta **{$uAno}**\n";
            $md .= "- 🩺 **Profesionales Médicos Registrados:** `{$meds}` médicos/enfermeros distintos\n";
            $md .= "\n[SUGGESTIONS: ¿Cuáles son los médicos con mayor productividad? | ¿Cuáles son las principales causas de morbilidad? | ¿Cuántas atenciones médicas se han registrado este mes?]";
        } elseif ($key === 'dengue_desglose_clinico') {
            $r = $rows[0] ?? [];
            $total = (int) ($r['total_general'] ?? 0);
            $dssa = (int) ($r['dssa'] ?? 0);
            $dcsa = (int) ($r['dcsa'] ?? 0);
            $dg = (int) ($r['dg'] ?? 0);
            $mujeres = (int) ($r['mujeres'] ?? 0);
            $hombres = (int) ($r['hombres'] ?? 0);

            $pDssa = $total > 0 ? round(($dssa / $total) * 100, 1) : 0;
            $pDcsa = $total > 0 ? round(($dcsa / $total) * 100, 1) : 0;
            $pDg = $total > 0 ? round(($dg / $total) * 100, 1) : 0;
            $pMuj = $total > 0 ? round(($mujeres / $total) * 100, 1) : 0;
            $pHom = $total > 0 ? round(($hombres / $total) * 100, 1) : 0;

            $md .= "🦟 **Consolidado Clínico de Casos de Dengue:**\n\n";
            $md .= "| Clasificación Clínica Oficial | Código CIE-10 / SESAL | Casos Registrados | Distribución |\n";
            $md .= "| :--- | :---: | :---: | :---: |\n";
            $md .= "| 🟢 **Dengue Sin Signos de Alarma (DSSA)** | `330` / `A97.0` | **" . number_format($dssa) . "** | `{$pDssa}%` |\n";
            $md .= "| 🟡 **Dengue Con Signos de Alarma (DCSA)** | `331` / `A97.1` | **" . number_format($dcsa) . "** | `{$pDcsa}%` |\n";
            $md .= "| 🔴 **Dengue Grave (DG)** *(Atención Prioritaria)* | `332` / `A97.2` | **" . number_format($dg) . "** | `{$pDg}%` |\n";
            $md .= "| :--- | :---: | :---: | :---: |\n";
            $md .= "| 📊 **TOTAL GENERAL DE DENGUE** | **330-332** | **`" . number_format($total) . "`** | `100%` |\n\n";

            $md .= "👥 **Demografía de Pacientes:** 👩 Mujeres: `" . number_format($mujeres) . "` ({$pMuj}%) | 👨 Hombres: `" . number_format($hombres) . "` ({$pHom}%)\n\n";

            $md .= "> 💡 **Aclaración y Selección:** ¿Deseas enfocar la consulta en los casos graves, ver las colonias más afectadas o exportar los registros?\n\n";

            if (!empty($params['solicita_excel'])) {
                $anoParam = !empty($params['ano']) ? "&ano=" . $params['ano'] : "";
                $mesParam = !empty($params['mes']) ? "&mes=" . urlencode($params['mes']) : "";
                $excelUrl = url("/ai/export/excel?patologia=DENGUE{$anoParam}{$mesParam}");
                $md .= "[EXCEL_DOWNLOAD|{$excelUrl}|reporte_dengue_consolidado.xlsx]\n\n";
            }

            $md .= "[SUGGESTIONS: Ver solo Dengue Grave | Ver Dengue con Signos de Alarma | Ver dengue por colonia | Ver casos por médico | Descargar registros en Excel]";
        } elseif ($key === 'dengue_grave') {
            $md .= "🚨 **Casos Críticos de Dengue Grave (DG / Código 332):**\n\n";
            $md .= "| Fecha | Paciente | Identidad / DNI | Edad | Sexo | Colonia | Médico |\n";
            $md .= "| :--- | :--- | :--- | :---: | :---: | :--- | :--- |\n";
            foreach ($rows as $r) {
                $f = $r['fecha'] ?? '-';
                $nom = $r['nombre_paciente'] ?? 'Sin Nombre';
                $dni = $r['identidad'] ?? '-';
                $edad = $r['edad'] ?? '-';
                $sex = ($r['sexo'] === 'M') ? '👩 M' : (($r['sexo'] === 'H') ? '👨 H' : '-');
                $col = $r['colonia'] ?? 'No registrada';
                $med = $r['medico'] ?? '-';
                $md .= "| {$f} | **{$nom}** | `{$dni}` | {$edad} | {$sex} | {$col} | {$med} |\n";
            }
            $md .= "\n";
            if (!empty($params['solicita_excel'])) {
                $anoParam = !empty($params['ano']) ? "&ano=" . $params['ano'] : "";
                $excelUrl = url("/ai/export/excel?diagnostico=DENGUE%20GRAVE{$anoParam}");
                $md .= "[EXCEL_DOWNLOAD|{$excelUrl}|pacientes_dengue_grave.xlsx]\n\n";
            }
            $md .= "[SUGGESTIONS: Ver Dengue con Signos de Alarma | Ver todos los tipos de dengue | Ver dengue por colonia | Ver casos por médico]";
        } elseif ($key === 'dengue_con_signos' || $key === 'dengue_sin_signos') {
            $esCon = ($key === 'dengue_con_signos');
            $subtitulo = $esCon ? "🟡 Dengue Con Signos de Alarma (DCSA / Código 331)" : "🟢 Dengue Sin Signos de Alarma (DSSA / Código 330)";
            $md .= "**{$subtitulo}:**\n\n";
            $md .= "| Fecha | Paciente | Identidad / DNI | Edad | Sexo | Colonia | Médico |\n";
            $md .= "| :--- | :--- | :--- | :---: | :---: | :--- | :--- |\n";
            foreach (array_slice($rows, 0, 15) as $r) {
                $f = $r['fecha'] ?? '-';
                $nom = $r['nombre_paciente'] ?? 'Sin Nombre';
                $dni = $r['identidad'] ?? '-';
                $edad = $r['edad'] ?? '-';
                $sex = ($r['sexo'] === 'M') ? '👩 M' : (($r['sexo'] === 'H') ? '👨 H' : '-');
                $col = $r['colonia'] ?? 'No registrada';
                $med = $r['medico'] ?? '-';
                $md .= "| {$f} | **{$nom}** | `{$dni}` | {$edad} | {$sex} | {$col} | {$med} |\n";
            }
            $md .= "\n";
            if (!empty($params['solicita_excel'])) {
                $fileSub = $esCon ? "dengue_con_signos" : "dengue_sin_signos";
                $anoParam = !empty($params['ano']) ? "&ano=" . $params['ano'] : "";
                $excelUrl = url("/ai/export/excel?patologia=" . ($esCon ? "CON%20SIGNOS" : "SIN%20SIGNOS") . "{$anoParam}");
                $md .= "[EXCEL_DOWNLOAD|{$excelUrl}|pacientes_{$fileSub}.xlsx]\n\n";
            }
            $md .= "[SUGGESTIONS: Ver solo Dengue Grave | Ver todos los tipos de dengue | Ver dengue por colonia | Ver casos por médico]";
        } elseif ($key === 'dengue_por_colonia') {
            $md .= "📍 **Concentración Geográfica de Casos de Dengue:**\n\n";
            $md .= "| # | Colonia / Barrio | Total Casos | 🔴 Graves (DG) | 🟡 Con Signos (DCSA) | 🟢 Sin Signos (DSSA) |\n";
            $md .= "| :---: | :--- | :---: | :---: | :---: | :---: |\n";
            foreach ($rows as $idx => $r) {
                $pos = $idx + 1;
                $col = $r['colonia'] ?? 'No registrada';
                $tot = number_format($r['total'] ?? 0);
                $grv = (int) ($r['graves'] ?? 0);
                $cs = number_format($r['con_signos'] ?? 0);
                $ss = number_format($r['sin_signos'] ?? 0);
                $grvStr = $grv > 0 ? "**`{$grv}`** ⚠️" : "0";
                $md .= "| {$pos} | **{$col}** | `{$tot}` | {$grvStr} | `{$cs}` | `{$ss}` |\n";
            }
            $md .= "\n[SUGGESTIONS: Ver solo Dengue Grave | Ver todos los tipos de dengue | Ver casos por médico | Descargar registros en Excel]";
        } elseif ($key === 'dengue_por_medico') {
            $md .= "🩺 **Atenciones de Dengue por Profesional Médico:**\n\n";
            $md .= "| # | Médico | Cargo / Especialidad | Pacientes Dengue | 🔴 Casos Graves | 🟡 Con Signos |\n";
            $md .= "| :---: | :--- | :--- | :---: | :---: | :---: |\n";
            foreach ($rows as $idx => $r) {
                $pos = $idx + 1;
                $med = $r['medico'] ?? 'Sin Nombre';
                $prof = $r['prof'] ?? 'MÉDICO';
                $tot = number_format($r['total'] ?? 0);
                $grv = (int) ($r['graves'] ?? 0);
                $cs = number_format($r['con_signos'] ?? 0);
                $grvStr = $grv > 0 ? "**`{$grv}`** ⚠️" : "0";
                $md .= "| {$pos} | **{$med}** | {$prof} | `{$tot}` | {$grvStr} | `{$cs}` |\n";
            }
            $md .= "\n[SUGGESTIONS: Ver solo Dengue Grave | Ver dengue por colonia | Ver todos los tipos de dengue | Descargar registros en Excel]";
        } else {
            // Tabla genérica
            $headers = array_keys($rows[0]);
            $md .= "| " . implode(' | ', array_map('ucfirst', $headers)) . " |\n";
            $md .= "| " . implode(' | ', array_fill(0, count($headers), '---')) . " |\n";
            foreach (array_slice($rows, 0, 15) as $row) {
                $md .= "| " . implode(' | ', array_values($row)) . " |\n";
            }
        }

        $md .= "\n> 💡 *Consulta servida en milisegundos desde tu catálogo interno reutilizable (0% consumo de cuota externa).*";

        return $md;
    }

    /**
     * Aprender y registrar una nueva plantilla SQL
     */
    public function learn(string $key, array $templateData): bool
    {
        $this->catalog[$key] = array_merge([
            'key' => $key,
            'titulo' => ucwords(str_replace('_', ' ', $key)),
            'descripcion' => 'Consulta auto-aprendida por el asistente',
            'patrones' => [],
            'sql' => '',
            'parametros' => [],
            'created_at' => Carbon::now()->toIso8601String()
        ], $templateData);

        $this->saveCatalog();
        return true;
    }
}
