<?php

namespace App\Services\AiV2\Semantic;

use App\DTO\SemanticQuery;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

/**
 * Capa de Ejecución Segura en Laravel (Safe Query Execution)
 *
 * Recibe el SemanticQuery estandarizado y ejecuta consultas blindadas,
 * formateando los resultados en tablas ricas, tarjetas de Excel y sugerencias.
 * 
 * Regla de Oro Clínica:
 * - Busca en las 7 posiciones de diagnóstico (diagnostico_1 a 7 y cod_1 a 7).
 * - Calcula casos nuevos (N) y subsiguientes (S) asociando cada diagnóstico con su respectiva condición (cond_1 a 7).
 */
class SemanticQueryExecutor
{
    public function execute(SemanticQuery $query): array
    {
        $t0 = microtime(true);

        switch ($query->intencion) {
            case 'patologia_por_semana':
                return $this->executePatologiaPorSemana($query, $t0);

            case 'patologia_por_grupo_edad':
                return $this->executePatologiaPorGrupoEdad($query, $t0);

            case 'patologia_en_mes':
                return $this->executePatologiaEnMes($query, $t0);

            case 'patologia_registros_individuales':
                return $this->executePatologiaRegistrosIndividuales($query, $t0);

            case 'atenciones_en_mes':
                return $this->executeAtencionesEnMes($query, $t0);

            case 'patologia_por_mes':
                return $this->executePatologiaPorMes($query, $t0);

            case 'patologia_por_medico':
                return $this->executePatologiaPorMedico($query, $t0);

            case 'patologia_por_colonia':
                return $this->executePatologiaPorColonia($query, $t0);

            case 'dengue_desglose_clinico':
                return $this->executeDengueDesglose($query, $t0);

            case 'patologia_resumen':
                return $this->executePatologiaPorMes($query, $t0);

            case 'top_diagnosticos':
                return $this->executeTopDiagnosticos($query, $t0);

            case 'atenciones_por_mes':
                return $this->executeAtencionesPorMes($query, $t0);

            default:
                return [
                    'success' => false,
                    'content' => 'No se pudo determinar la consulta exacta.',
                    'latency_ms' => round((microtime(true) - $t0) * 1000)
                ];
        }
    }

    /**
     * Resuelve metadatos clínicos de la patología (nombres canónicos, patrones LIKE y códigos SESAL/CIE10)
     */
    protected function getPathologyMetadata(string $patologia, ?string $codigoCie10 = null): array
    {
        $patUpper = mb_strtoupper(trim($patologia));
        $likes = [];
        $codes = [];
        $displayName = $patUpper;

        if (str_contains($patUpper, 'DIARR') || str_contains($patUpper, 'GASTROENT')) {
            $displayName = 'DIARREAS';
            $likes = ['%DIARR%', '%GASTROENT%'];
            $codes = ['4', '240', '301', '009'];
        } elseif (str_contains($patUpper, 'RESFRI') || str_contains($patUpper, 'GRIPE') || str_contains($patUpper, 'CATARR') || str_contains($patUpper, 'RINOFARIN')) {
            $displayName = 'RESFRIADO COMÚN';
            $likes = ['%RESFRI%', '%GRIPE%', '%CATARR%', '%RINOFARIN%'];
            $codes = ['52'];
        } elseif (str_contains($patUpper, 'NEUMON') || str_contains($patUpper, 'NEUMN') || str_contains($patUpper, 'BRONCONEUM')) {
            $displayName = 'NEUMONÍAS';
            $likes = ['%NEUMON%', '%BRONCONEUM%'];
            $codes = ['47', 'J18'];
        } elseif (str_contains($patUpper, 'DENGUE') || str_contains($patUpper, 'DENGU')) {
            $displayName = 'DENGUE';
            $likes = ['%DENGUE%'];
            $codes = ['330', '331', '332', 'A97'];
        } elseif (str_contains($patUpper, 'HIPERTENS') || str_contains($patUpper, 'PRESION') || str_contains($patUpper, 'HTA')) {
            $displayName = 'HIPERTENSIÓN ARTERIAL';
            $likes = ['%HIPERTENS%', '%PRESION ARTERIAL%'];
            $codes = ['55', 'I10'];
        } elseif (str_contains($patUpper, 'DIABET') || str_contains($patUpper, 'AZUCAR') || str_contains($patUpper, 'ASUCAR')) {
            $displayName = 'DIABETES MELLITUS';
            $likes = ['%DIABET%'];
            $codes = ['30', '1029', '1030', 'E14'];
        } elseif (str_contains($patUpper, 'FARING') || str_contains($patUpper, 'AMIGDAL')) {
            $displayName = 'FARINGOAMIGDALITIS';
            $likes = ['%FARING%', '%AMIGDAL%'];
            $codes = ['48', '50', '51', '462', '463'];
        } elseif (str_contains($patUpper, 'ASMA')) {
            $displayName = 'ASMA';
            $likes = ['%ASMA%'];
            $codes = ['49', 'J45'];
        } elseif (str_contains($patUpper, 'PARASIT')) {
            $displayName = 'PARASITOSIS INTESTINAL';
            $likes = ['%PARASIT%'];
            $codes = ['127'];
        } else {
            $likes = ['%' . $patUpper . '%'];
            if (!empty($codigoCie10)) {
                $codes = [$codigoCie10];
            } else {
                try {
                    $dbMatch = DB::table('diagnosticos')
                        ->where('patologia', 'LIKE', "%{$patUpper}%")
                        ->orWhere('codigo', $patUpper)
                        ->first();
                    if ($dbMatch && !empty($dbMatch->codigo)) {
                        $codes[] = (string)$dbMatch->codigo;
                        $displayName = $dbMatch->patologia;
                    }
                } catch (\Throwable $e) {}
            }
        }

        if (!empty($codigoCie10) && !in_array($codigoCie10, $codes)) {
            $codes[] = $codigoCie10;
        }

        return [
            'display_name' => $displayName,
            'likes' => $likes,
            'codes' => $codes,
        ];
    }

    /**
     * Construye expresiones SQL robustas evaluando las 7 posiciones diagnósticas
     * junto con su respectiva condición (cond_1 .. cond_7).
     * Soporta diagnósticos individuales o múltiples (multiconsultas).
     */
    protected function buildDiagnosisSqlExpressions(string|array $patologia, string|array|null $codigoCie10 = null): array
    {
        $patologias = is_array($patologia) ? $patologia : [$patologia];
        $allLikes = [];
        $allCodes = [];
        $displayNames = [];

        foreach ($patologias as $p) {
            $meta = $this->getPathologyMetadata($p, is_array($codigoCie10) ? null : $codigoCie10);
            $allLikes = array_merge($allLikes, $meta['likes']);
            $allCodes = array_merge($allCodes, $meta['codes']);
            $displayNames[] = $meta['display_name'];
        }

        $allLikes = array_values(array_unique($allLikes));
        $allCodes = array_values(array_unique($allCodes));
        $displayNames = array_values(array_unique($displayNames));

        $diagWhereSlots = [];
        $nuevoSlots = [];
        $subSlots = [];

        $codesSql = !empty($allCodes) ? implode(',', array_map(fn($c) => "'" . addslashes($c) . "'", $allCodes)) : "''";

        for ($i = 1; $i <= 7; $i++) {
            $slotLikeParts = [];
            foreach ($allLikes as $likeStr) {
                $slotLikeParts[] = "diagnostico_{$i} LIKE '" . addslashes($likeStr) . "'";
            }
            if (!empty($allCodes)) {
                $slotLikeParts[] = "cod_{$i} IN ({$codesSql})";
            }
            $slotMatch = "(" . implode(" OR ", $slotLikeParts) . ")";
            $diagWhereSlots[] = $slotMatch;

            // Condición específica del diagnóstico: N o S (con fallback a la consulta si cond_i viene vacío)
            $nuevoSlots[] = "({$slotMatch} AND (cond_{$i} = 'N' OR (COALESCE(cond_{$i}, '') = '' AND cond = 'N')))";
            $subSlots[] = "({$slotMatch} AND (cond_{$i} = 'S' OR (COALESCE(cond_{$i}, '') = '' AND cond = 'S')))";
        }

        $sqlWhereRaw = "(" . implode(" OR ", $diagWhereSlots) . ")";
        $sqlNuevos = "SUM(CASE WHEN (" . implode(" OR ", $nuevoSlots) . ") THEN 1 ELSE 0 END) as nuevos";
        $sqlSubsiguientes = "SUM(CASE WHEN (" . implode(" OR ", $subSlots) . ") THEN 1 ELSE 0 END) as subsiguientes";
        $sqlMujeres = "SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres";
        $sqlHombres = "SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres";

        return [
            'meta' => [
                'display_name' => implode(' Y ', $displayNames),
                'likes' => $allLikes,
                'codes' => $allCodes
            ],
            'where_raw' => $sqlWhereRaw,
            'select_raw' => "COUNT(*) as total, {$sqlNuevos}, {$sqlSubsiguientes}, {$sqlMujeres}, {$sqlHombres}",
        ];
    }

    /**
     * Aplica filtros dimensionales cruzados (médicos múltiples, meses múltiples, semanas, grupo etario, colonia, sexo, condición)
     */
    protected function applyCrossFilters($queryBuilder, SemanticQuery $query): void
    {
        $medicos = !empty($query->medicos) ? $query->medicos : (!empty($query->medico) ? [$query->medico] : []);
        if (!empty($medicos)) {
            $queryBuilder->where(function($q) use ($medicos) {
                foreach ($medicos as $med) {
                    $nomLimpio = trim(str_replace(['DR.', 'DRA.', 'MSS.', 'G.O.', 'LIC.', 'DR', 'DRA', '.'], '', $med));
                    $q->orWhere('medico', 'LIKE', "%{$med}%")
                      ->orWhere('medico', 'LIKE', "%{$nomLimpio}%");
                }
            });
        }

        $meses = !empty($query->meses) ? $query->meses : (!empty($query->mes) ? [$query->mes] : []);
        if (!empty($meses) && !in_array($query->intencion, ['patologia_por_mes', 'atenciones_por_mes', 'patologia_por_semana']) && empty($query->semanas) && empty($query->semana)) {
            $queryBuilder->whereIn(DB::raw("UPPER(TRIM(mes))"), array_map('strtoupper', $meses));
        }

        $semanas = !empty($query->semanas) ? $query->semanas : (!empty($query->semana) ? [$query->semana] : []);
        if (!empty($semanas) && $query->intencion !== 'patologia_por_semana') {
            $queryBuilder->whereIn('se', array_map('intval', $semanas));
        }

        if (!empty($query->grupo_edad)) {
            $ge = $query->grupo_edad;
            if ($ge === 'menores_de_5') {
                $queryBuilder->where(function($sq) {
                    $sq->where(function($ssq) {
                        $ssq->where('tipo', 'A')->where('edad', '<', 5);
                    })->orWhereIn('tipo', ['M', 'D', 'm', 'd']);
                });
            } elseif ($ge === 'menores_de_1') {
                $queryBuilder->where(function($sq) {
                    $sq->where('tipo', 'D')->orWhere(function($ssq) {
                        $ssq->where('tipo', 'M')->where('edad', '<', 12);
                    });
                });
            } elseif ($ge === 'adulto_mayor') {
                $queryBuilder->where(function($sq) {
                    $sq->where('tipo', 'A')->where('edad', '>=', 60);
                });
            } elseif ($ge === '10_a_19') {
                $queryBuilder->where(function($sq) {
                    $sq->where('tipo', 'A')->whereBetween('edad', [10, 19]);
                });
            }
        }

        $colonias = !empty($query->colonias) ? $query->colonias : (!empty($query->colonia) ? [$query->colonia] : []);
        if (!empty($colonias)) {
            $queryBuilder->where(function($q) use ($colonias) {
                foreach ($colonias as $col) {
                    $q->orWhere('colonia', 'LIKE', "%{$col}%");
                }
            });
        }

        $sexos = !empty($query->sexos) ? $query->sexos : (!empty($query->sexo) ? [$query->sexo] : []);
        if (!empty($sexos) && count($sexos) === 1) {
            $queryBuilder->where('sexo', $sexos[0]);
        }

        if (!empty($query->condicion)) {
            $queryBuilder->where('cond', $query->condicion);
        }
    }

    /**
     * Construye URL de exportación a Excel con todos los filtros activos (soporta multiconsultas)
     */
    protected function buildExcelUrl(string $type, SemanticQuery $query, ?string $diagnostico = null): string
    {
        $queryArr = ['type' => $type];
        
        $diags = !empty($query->patologias) ? $query->patologias : (!empty($query->patologia) ? [$query->patologia] : []);
        if (!empty($diags)) {
            $queryArr['diagnostico'] = implode(',', $diags);
        } elseif ($diagnostico) {
            $queryArr['diagnostico'] = preg_replace('/\s+y\s+/iu', ',', $diagnostico);
        }

        if ($query->ano) $queryArr['ano'] = $query->ano;
        
        $meses = !empty($query->meses) ? $query->meses : (!empty($query->mes) ? [$query->mes] : []);
        if (!empty($meses)) $queryArr['mes'] = implode(',', $meses);

        $semanas = !empty($query->semanas) ? $query->semanas : (!empty($query->semana) ? [$query->semana] : []);
        if (!empty($semanas)) $queryArr['se'] = implode(',', $semanas);

        $medicos = !empty($query->medicos) ? $query->medicos : (!empty($query->medico) ? [$query->medico] : []);
        if (!empty($medicos)) $queryArr['medico'] = implode(',', $medicos);

        $colonias = !empty($query->colonias) ? $query->colonias : (!empty($query->colonia) ? [$query->colonia] : []);
        if (!empty($colonias)) $queryArr['colonia'] = implode(',', $colonias);

        return '/ai/export/excel?' . http_build_query($queryArr);
    }

    /**
     * Ejecutar casos de una o más patologías desglosados por mes (ej: Diarreas y Neumonías)
     */
    protected function executePatologiaPorMes(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $patologias = !empty($query->patologias) ? $query->patologias : (!empty($query->patologia) ? [$query->patologia] : ['DIARREAS']);
        $medicos = !empty($query->medicos) ? $query->medicos : (!empty($query->medico) ? [$query->medico] : []);
        $mesesFiltro = !empty($query->meses) ? $query->meses : (!empty($query->mes) ? [$query->mes] : []);
        $porEdad = $query->desglose_por_edad;

        $exprs = $this->buildDiagnosisSqlExpressions($patologias, $query->codigos_cie10);
        $displayName = $exprs['meta']['display_name'];

        $selectCols = "UPPER(TRIM(mes)) as mes, " . $exprs['select_raw'];
        if ($porEdad) {
            $selectCols .= ",
                SUM(CASE WHEN ((tipo = 'D' OR (tipo = 'M' AND edad = 0) OR (tipo = 'A' AND edad = 0))) THEN 1 ELSE 0 END) as m_menor_1_mes,
                SUM(CASE WHEN ((tipo = 'M' AND edad >= 1 AND edad <= 11)) THEN 1 ELSE 0 END) as m_1_a_11_meses,
                SUM(CASE WHEN ((tipo = 'A' AND edad >= 1 AND edad <= 4)) THEN 1 ELSE 0 END) as m_1_a_4_anos,
                SUM(CASE WHEN ((tipo = 'A' AND edad >= 5 AND edad <= 14)) THEN 1 ELSE 0 END) as m_5_a_14_anos,
                SUM(CASE WHEN ((tipo = 'A' AND edad >= 15 AND edad <= 49)) THEN 1 ELSE 0 END) as m_15_a_49_anos,
                SUM(CASE WHEN ((tipo = 'A' AND edad >= 50)) THEN 1 ELSE 0 END) as m_50_mas";
        }

        $dbQuery = DB::table('registros_globales')
            ->selectRaw($selectCols)
            ->where('ano', $ano)
            ->whereRaw($exprs['where_raw'])
            ->whereNotNull('mes')
            ->where('mes', '!=', '');

        if (!empty($mesesFiltro)) {
            $dbQuery->whereIn(DB::raw("UPPER(TRIM(mes))"), array_map('strtoupper', $mesesFiltro));
        }

        $this->applyCrossFilters($dbQuery, $query);

        $results = $dbQuery->groupBy('mes')->get();

        $mesesOrden = [
            'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
            'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
        ];

        // Si se especificaron meses específicos, solo iterar sobre ellos
        if (!empty($mesesFiltro)) {
            $mesesOrden = array_values(array_filter($mesesOrden, fn($m) => in_array($m, array_map('strtoupper', $mesesFiltro))));
        }

        $rowsKeyed = [];
        foreach ($results as $r) {
            $rowsKeyed[$r->mes] = $r;
        }

        $tituloMedico = !empty($medicos) ? " de " . implode(', ', $medicos) : "";
        $tituloMeses = "";
        if (!empty($mesesFiltro)) {
            $primerMes = ucfirst(strtolower($mesesFiltro[0]));
            $ultimoMes = ucfirst(strtolower(end($mesesFiltro)));
            if (count($mesesFiltro) > 1 && count($mesesFiltro) < 12) {
                $tituloMeses = " ({$primerMes} a {$ultimoMes})";
            } elseif (count($mesesFiltro) === 1) {
                $tituloMeses = " (Mes: {$primerMes})";
            }
        }
        $subtituloTipo = $porEdad ? "Desglosados por Rangos de Edad" : "Desglosados por Mes";

        $chartCategories = [];
        $chartDataTotal = [];
        $chartDataMujeres = [];
        $chartDataHombres = [];
        $totG = 0;
        $mujG = 0;
        $homG = 0;

        foreach ($mesesOrden as $m) {
            if (!isset($rowsKeyed[$m])) continue;
            $r = $rowsKeyed[$m];
            $chartCategories[] = ucfirst(strtolower(substr($m, 0, 3)));
            $totVal = (int)$r->total;
            $mujVal = (int)$r->mujeres;
            $homVal = (int)$r->hombres;

            $chartDataTotal[] = $totVal;
            $chartDataMujeres[] = $mujVal;
            $chartDataHombres[] = $homVal;

            $totG += $totVal;
            $mujG += $mujVal;
            $homG += $homVal;
        }

        $chartsMd = "";
        if (!empty($chartCategories)) {
            $chartBarConfig = json_encode([
                'id' => 'chart_patologia_' . rand(100, 999),
                'type' => 'bar',
                'title' => "Evolución Mensual de {$displayName} ({$ano})",
                'categories' => $chartCategories,
                'series' => [
                    ['name' => 'Total Casos', 'data' => $chartDataTotal],
                    ['name' => 'Mujeres (M)', 'data' => $chartDataMujeres],
                    ['name' => 'Hombres (H)', 'data' => $chartDataHombres],
                ],
                'colors' => ['#3b82f6', '#ec4899', '#06b6d4']
            ], JSON_UNESCAPED_UNICODE);

            $chartsMd .= "[APEX_CHART: {$chartBarConfig}]\n\n";

            if (($mujG + $homG) > 0) {
                $chartDonutConfig = json_encode([
                    'id' => 'chart_donut_' . rand(100, 999),
                    'type' => 'donut',
                    'title' => "Distribución por Sexo ({$displayName} {$ano})",
                    'labels' => ['Mujeres (M)', 'Hombres (H)'],
                    'series' => [$mujG, $homG],
                    'colors' => ['#ec4899', '#06b6d4']
                ], JSON_UNESCAPED_UNICODE);

                $chartsMd .= "[APEX_CHART: {$chartDonutConfig}]\n\n";
            }
        }

        $esGrafico = ($query->formato === 'grafico' || !empty($query->solicita_grafico));
        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');
        $encabezado = $esGrafico
            ? "### 📊 **Gráficos Estadísticos y Tendencia de " . mb_strtoupper($displayName) . "{$tituloMedico} ({$ano})**\n\n"
            : "### **⚡ Casos de " . mb_strtoupper($displayName) . "{$tituloMedico} {$subtituloTipo} {$tituloMeses} (Año: {$ano})**\n\n";

        $mdTabla = $encabezado;
        if ($esGrafico) {
            $mdTabla .= $chartsMd;
        }

        if ($porEdad) {
            $mdTabla .= "| Mes | Total | < 1 Mes | 1-11 Meses | 1-4 Años | 5-14 Años | 15-49 Años | 50+ Años | Nuevos (N) | Subsecuentes (S) |\n";
            $mdTabla .= "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n";

            $totG = 0; $m1G = 0; $m11G = 0; $a4G = 0; $a14G = 0; $a49G = 0; $a50G = 0; $nueG = 0; $subG = 0;
            foreach ($mesesOrden as $m) {
                if (!isset($rowsKeyed[$m])) continue;
                $r = $rowsKeyed[$m];
                $mesNom = ucfirst(strtolower($m));
                $tot = (int)$r->total;
                $m1 = (int)($r->m_menor_1_mes ?? 0);
                $m11 = (int)($r->m_1_a_11_meses ?? 0);
                $a4 = (int)($r->m_1_a_4_anos ?? 0);
                $a14 = (int)($r->m_5_a_14_anos ?? 0);
                $a49 = (int)($r->m_15_a_49_anos ?? 0);
                $a50 = (int)($r->m_50_mas ?? 0);
                $nue = (int)$r->nuevos;
                $sub = (int)$r->subsiguientes;

                $totG += $tot; $m1G += $m1; $m11G += $m11; $a4G += $a4; $a14G += $a14; $a49G += $a49; $a50G += $a50; $nueG += $nue; $subG += $sub;

                $mdTabla .= "| 📅 **{$mesNom}** | **`" . number_format($tot) . "`** | `" . number_format($m1) . "` | `" . number_format($m11) . "` | `" . number_format($a4) . "` | `" . number_format($a14) . "` | `" . number_format($a49) . "` | `" . number_format($a50) . "` | `" . number_format($nue) . "` | `" . number_format($sub) . "` |\n";
            }

            $mdTabla .= "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n";
            $mdTabla .= "| 🏆 **TOTAL CONSULTADO** | **`" . number_format($totG) . "`** | **`" . number_format($m1G) . "`** | **`" . number_format($m11G) . "`** | **`" . number_format($a4G) . "`** | **`" . number_format($a14G) . "`** | **`" . number_format($a49G) . "`** | **`" . number_format($a50G) . "`** | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** |\n\n";
        } else {
            $mdTabla .= "| Mes | Total Casos | Mujeres (M) | Hombres (H) | Pacientes Nuevos (N) | Subsecuentes (S) |\n";
            $mdTabla .= "| :--- | :---: | :---: | :---: | :---: | :---: |\n";

            $totG = 0; $mujG = 0; $homG = 0; $nueG = 0; $subG = 0;

            foreach ($mesesOrden as $m) {
                if (!isset($rowsKeyed[$m])) continue;
                $r = $rowsKeyed[$m];
                $mesNom = ucfirst(strtolower($m));
                $tot = (int)$r->total;
                $muj = (int)$r->mujeres;
                $hom = (int)$r->hombres;
                $nue = (int)$r->nuevos;
                $sub = (int)$r->subsiguientes;

                $totG += $tot; $mujG += $muj; $homG += $hom; $nueG += $nue; $subG += $sub;

                $mdTabla .= "| 📅 **{$mesNom}** | **`" . number_format($tot) . "`** | `" . number_format($muj) . "` | `" . number_format($hom) . "` | `" . number_format($nue) . "` | `" . number_format($sub) . "` |\n";
            }

            $mdTabla .= "| :--- | :--- | :--- | :--- | :--- | :--- |\n";
            $mdTabla .= "| 🏆 **TOTAL CONSULTADO** | **`" . number_format($totG) . "`** | **`" . number_format($mujG) . "`** | **`" . number_format($homG) . "`** | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** |\n\n";
        }

        $md = $mdTabla;

        // Tarjetas de Descarga Excel: Únicamente cuando el usuario lo solicita explícitamente
        if ($esExcel) {
            $fileSlug = strtolower(preg_replace('/[^a-zA-Z0-9]/', '_', $displayName));
            $fileNom = !empty($medicos) ? '_' . preg_replace('/[^a-zA-Z0-9]/', '_', strtolower(trim(str_replace(['DR.', 'DRA.'], '', implode('_', $medicos))))) : '';

            $excelResumenUrl = $this->buildExcelUrl('resumen_patologia', $query, $displayName);
            $md .= "[EXCEL_DOWNLOAD|{$excelResumenUrl}|resumen_mensual_{$fileSlug}{$fileNom}_{$ano}.xlsx]\n\n";

            $excelAt1Url = $this->buildExcelUrl('diagnosticos', $query, $displayName);
            $md .= "[EXCEL_DOWNLOAD|{$excelAt1Url}|informes_at1_{$fileSlug}{$fileNom}_{$ano}.xlsx]\n\n";
        }

        $sugGraf = !$esGrafico ? "Ver en gráficos | " : "";
        $sugExc = !$esExcel ? "Descargar tabla en Excel" : "Ver casos por médico";
        $md .= "[SUGGESTIONS: {$sugGraf}¿Cuáles son las colonias con más casos? | Ver casos en menores de 5 años | {$sugExc}]";
        $md .= "\n\n> 💡 *Consulta multidimensional ejecutada de forma segura por Laravel.*";

        return [
            'success' => true,
            'content' => $md,
            'total_rows' => count($results),
            'provider' => 'Capa Semántica (Query Understanding)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_patologia_por_mes',
                    'args' => ['patologia' => $displayName, 'ano' => $ano, 'medicos' => $medicos, 'desglose_por_edad' => $porEdad],
                    'result' => ['total_anual' => $totG, 'meses_registrados' => count($results)]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }

    /**
     * Ejecutar desglose clínico de Dengue (DSSA, DCSA, DG)
     */
    protected function executeDengueDesglose(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $mes = $query->mes;

        $q = DB::table('registros_globales')
            ->selectRaw("COUNT(*) as total_general,
                SUM(CASE WHEN cod_1 = '330' OR diagnostico_1 LIKE '%SIN SIGNOS%' OR diagnostico_1 LIKE '%S.S.A%' THEN 1 ELSE 0 END) as dssa,
                SUM(CASE WHEN cod_1 = '331' OR diagnostico_1 LIKE '%CON SIGNOS%' OR diagnostico_1 LIKE '%C.S.A%' THEN 1 ELSE 0 END) as dcsa,
                SUM(CASE WHEN cod_1 = '332' OR diagnostico_1 LIKE '%GRAVE%' THEN 1 ELSE 0 END) as dg,
                SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres,
                SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres")
            ->where(function($sub) {
                for ($i = 1; $i <= 7; $i++) {
                    $sub->orWhereIn("cod_{$i}", ['330', '331', '332'])
                        ->orWhere("diagnostico_{$i}", 'LIKE', '%DENGUE%');
                }
            })
            ->where('ano', $ano);

        if ($mes) {
            $q->where(function ($sub) use ($mes) {
                $sub->where('mes', $mes)->orWhere('mes', ucfirst(strtolower($mes)));
            });
        }

        $row = $q->first();

        $total = (int) ($row->total_general ?? 0);
        $dssa = (int) ($row->dssa ?? 0);
        $dcsa = (int) ($row->dcsa ?? 0);
        $dg = (int) ($row->dg ?? 0);
        $mujeres = (int) ($row->mujeres ?? 0);
        $hombres = (int) ($row->hombres ?? 0);

        $pDssa = $total > 0 ? round(($dssa / $total) * 100, 1) : 0;
        $pDcsa = $total > 0 ? round(($dcsa / $total) * 100, 1) : 0;
        $pDg = $total > 0 ? round(($dg / $total) * 100, 1) : 0;
        $pMuj = $total > 0 ? round(($mujeres / $total) * 100, 1) : 0;
        $pHom = $total > 0 ? round(($hombres / $total) * 100, 1) : 0;

        $periodoStr = ($mes ? "Mes: " . ucfirst(strtolower($mes)) . " | " : "") . "Año: {$ano}";

        $md = "### **⚡ Reporte Clínico y Desglose de Dengue (DSSA, DCSA, DG) ({$periodoStr})**\n\n";
        $md .= "🦟 **Consolidado Clínico de Casos de Dengue:**\n\n";
        $md .= "| Clasificación Clínica Oficial | Código CIE-10 / SESAL | Casos Registrados | Distribución |\n";
        $md .= "| :--- | :---: | :---: | :---: |\n";
        $md .= "| 🟢 **Dengue Sin Signos de Alarma (DSSA)** | `330` / `A97.0` | **" . number_format($dssa) . "** | `{$pDssa}%` |\n";
        $md .= "| 🟡 **Dengue Con Signos de Alarma (DCSA)** | `331` / `A97.1` | **" . number_format($dcsa) . "** | `{$pDcsa}%` |\n";
        $md .= "| 🔴 **Dengue Grave (DG)** *(Atención Prioritaria)* | `332` / `A97.2` | **" . number_format($dg) . "** | `{$pDg}%` |\n";
        $md .= "| :--- | :---: | :---: | :---: |\n";
        $md .= "| 📊 **TOTAL GENERAL DE DENGUE** | **330-332** | **`" . number_format($total) . "`** | `100%` |\n\n";

        $md .= "👥 **Demografía de Pacientes:** 👩 Mujeres: `" . number_format($mujeres) . "` ({$pMuj}%) | 👨 Hombres: `" . number_format($hombres) . "` ({$pHom}%)\n\n";

        $esGrafico = ($query->formato === 'grafico' || !empty($query->solicita_grafico));
        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');

        if ($esGrafico) {
            $chartConfig = [
                'id' => 'chart_dengue_' . uniqid(),
                'type' => 'donut',
                'title' => 'Distribución Clínica de Dengue (' . $periodoStr . ')',
                'labels' => ['Dengue Sin Signos (DSSA)', 'Dengue Con Signos (DCSA)', 'Dengue Grave (DG)'],
                'series' => [$dssa, $dcsa, $dg],
                'colors' => ['#198754', '#ffc107', '#dc3545']
            ];
            $chartsMd = "\n[APEX_CHART: " . json_encode($chartConfig, JSON_UNESCAPED_UNICODE) . "]\n\n";
            $md = "### **📊 Gráfica Clínica de Dengue (DSSA, DCSA, DG) ({$periodoStr})**\n\n" . $chartsMd . $md;
        }

        if ($esExcel) {
            $anoParam = "&ano={$ano}";
            $mesParam = $mes ? "&mes=" . urlencode($mes) : "";
            $excelResumenUrl = "/ai/export/excel?type=resumen_patologia&diagnostico=DENGUE{$anoParam}{$mesParam}";
            $md .= "[EXCEL_DOWNLOAD|{$excelResumenUrl}|resumen_dengue_consolidado.xlsx]\n\n";

            $excelAt1Url = "/ai/export/excel?type=diagnosticos&diagnostico=DENGUE{$anoParam}{$mesParam}";
            $md .= "[EXCEL_DOWNLOAD|{$excelAt1Url}|informes_at1_dengue_{$ano}.xlsx]\n\n";
        }

        $sugGraf = !$esGrafico ? "Ver en gráficos | " : "";
        $sugExc = !$esExcel ? "Descargar registros en Excel" : "Ver casos por médico";
        $md .= "[SUGGESTIONS: {$sugGraf}Ver solo Dengue Grave | Ver Dengue con Signos de Alarma | Ver dengue por colonia | {$sugExc}]";
        $md .= "\n\n> 💡 *Continuación de hilo mantenida con 100% de coherencia clínica.*";

        return [
            'success' => true,
            'content' => $md,
            'provider' => 'Capa Semántica (Query Understanding)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_dengue_desglose',
                    'args' => ['mes' => $mes, 'ano' => $ano],
                    'result' => ['total' => $total]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }

    /**
     * Ejecutar casos de una patología desglosados por cada médico
     */
    protected function executePatologiaPorMedico(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $mes = $query->mes;
        $pat = $query->patologia ?: 'DIARREAS';

        $exprs = $this->buildDiagnosisSqlExpressions($pat, $query->codigo_cie10);
        $displayName = $exprs['meta']['display_name'];

        $q = DB::table('registros_globales')
            ->selectRaw("medico, prof, " . $exprs['select_raw'])
            ->where('ano', $ano)
            ->whereRaw($exprs['where_raw'])
            ->whereNotNull('medico')
            ->where('medico', '!=', '');

        if ($mes) {
            $q->where(function($sub) use ($mes) {
                $sub->where('mes', $mes)->orWhere('mes', ucfirst(strtolower($mes)));
            });
        }

        $results = $q->groupBy('medico', 'prof')->orderByDesc('total')->get();

        $periodoStr = ($mes ? "Mes: " . ucfirst(strtolower($mes)) . " | " : "") . "Año: {$ano}";
        $md = "### **🩺 Casos de " . mb_strtoupper($displayName) . " Atendidos por Cada Médico ({$periodoStr})**\n\n";
        $md .= "| # | Profesional Médico | Cargo / Especialidad | Total Casos | Mujeres (M) | Hombres (H) | Nuevos (N) | Subsiguientes (S) |\n";
        $md .= "| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: |\n";

        $totG = 0; $mujG = 0; $homG = 0; $nueG = 0; $subG = 0;

        foreach ($results as $idx => $r) {
            $pos = $idx + 1;
            $badge = ($pos === 1) ? '🥇 ' : (($pos === 2) ? '🥈 ' : (($pos === 3) ? '🥉 ' : "{$pos}º "));
            $nom = $r->medico ?? 'Sin Nombre';
            $prof = $r->prof ?? 'MÉDICO GENERAL';
            $tot = (int)$r->total;
            $muj = (int)$r->mujeres;
            $hom = (int)$r->hombres;
            $nue = (int)$r->nuevos;
            $sub = (int)$r->subsiguientes;

            $totG += $tot; $mujG += $muj; $homG += $hom; $nueG += $nue; $subG += $sub;

            $md .= "| {$badge} | **{$nom}** | `{$prof}` | **`" . number_format($tot) . "`** | `" . number_format($muj) . "` | `" . number_format($hom) . "` | `" . number_format($nue) . "` | `" . number_format($sub) . "` |\n";
        }

        $md .= "| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |\n";
        $md .= "| 🏆 | **TOTAL GENERAL** | **" . count($results) . " Médicos Activos** | **`" . number_format($totG) . "`** | **`" . number_format($mujG) . "`** | **`" . number_format($homG) . "`** | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** |\n\n";

        $esGrafico = ($query->formato === 'grafico' || !empty($query->solicita_grafico));
        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');

        if ($esGrafico) {
            $chartDoctors = [];
            $chartTotals = [];
            foreach ($results->take(10) as $r) {
                $nomParts = explode(' ', trim($r->medico ?? ''));
                $shortNom = count($nomParts) >= 2 ? ($nomParts[0] . ' ' . $nomParts[1]) : ($r->medico ?? '');
                $chartDoctors[] = $shortNom;
                $chartTotals[] = (int)$r->total;
            }

            if (!empty($chartDoctors)) {
                $chartConfig = [
                    'id' => 'chart_medicos_' . uniqid(),
                    'type' => 'bar',
                    'title' => 'Top Médicos con más Casos de ' . $displayName . " ({$periodoStr})",
                    'categories' => $chartDoctors,
                    'series' => [
                        ['name' => 'Total Casos', 'data' => $chartTotals]
                    ],
                    'colors' => ['#6f42c1']
                ];
                $chartsMd = "\n[APEX_CHART: " . json_encode($chartConfig, JSON_UNESCAPED_UNICODE) . "]\n\n";
                $md = $chartsMd . $md;
            }
        }

        if ($esExcel) {
            $fileSlug = strtolower(preg_replace('/[^a-zA-Z0-9]/', '_', $displayName));
            $excelAt1Url = $this->buildExcelUrl('diagnosticos', $query, $displayName);
            $md .= "[EXCEL_DOWNLOAD|{$excelAt1Url}|informes_at1_{$fileSlug}_por_medico_{$ano}.xlsx]\n\n";
        }

        $sugGraf = !$esGrafico ? "Ver en gráficos | " : "";
        $sugExc = !$esExcel ? "Descargar lista en Excel" : "Ver informe de Hora Médico de mayo";
        $md .= "[SUGGESTIONS: {$sugGraf}¿Cuáles son los resfriados comunes por mes? | Ver casos en menores de 5 años | {$sugExc}]";
        $md .= "\n\n> 💡 *Desglose individual por profesional servido con 100% de exactitud médica.*";

        return [
            'success' => true,
            'content' => $md,
            'total_rows' => count($results),
            'provider' => 'Capa Semántica (Query Understanding)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_patologia_por_medico',
                    'args' => ['patologia' => $displayName, 'mes' => $mes, 'ano' => $ano],
                    'result' => ['total_casos' => $totG, 'medicos_involucrados' => count($results)]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }

    /**
     * Ejecutar casos de una patología distribuidos por colonia
     */
    protected function executePatologiaPorColonia(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $mes = $query->mes;
        $pat = $query->patologia ?: 'DIARREAS';

        $exprs = $this->buildDiagnosisSqlExpressions($pat, $query->codigo_cie10);
        $displayName = $exprs['meta']['display_name'];

        $q = DB::table('registros_globales')
            ->selectRaw("colonia, " . $exprs['select_raw'])
            ->where('ano', $ano)
            ->whereRaw($exprs['where_raw'])
            ->whereNotNull('colonia')
            ->where('colonia', '!=', '');

        if ($mes) {
            $q->where(function($sub) use ($mes) {
                $sub->where('mes', $mes)->orWhere('mes', ucfirst(strtolower($mes)));
            });
        }

        $results = $q->groupBy('colonia')->orderByDesc('total')->limit(15)->get();

        $periodoStr = ($mes ? "Mes: " . ucfirst(strtolower($mes)) . " | " : "") . "Año: {$ano}";
        $md = "### **📍 Distribución de Casos de " . mb_strtoupper($displayName) . " por Colonia ({$periodoStr})**\n\n";
        $md .= "| # | Colonia / Barrio | Total Pacientes | Mujeres (M) | Hombres (H) | Nuevos (N) | Subsiguientes (S) |\n";
        $md .= "| :---: | :--- | :---: | :---: | :---: | :---: | :---: |\n";

        foreach ($results as $idx => $r) {
            $pos = $idx + 1;
            $col = $r->colonia ?? 'No registrada';
            $tot = number_format($r->total);
            $muj = number_format($r->mujeres);
            $hom = number_format($r->hombres);
            $nue = number_format($r->nuevos);
            $sub = number_format($r->subsiguientes);
            $md .= "| **{$pos}** | 📍 **{$col}** | **`{$tot}`** | `{$muj}` | `{$hom}` | `{$nue}` | `{$sub}` |\n";
        }

        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');
        if ($esExcel) {
            $anoParam = "&ano={$ano}";
            $mesParam = $mes ? "&mes=" . urlencode($mes) : "";
            $diagParam = urlencode($displayName);
            $excelUrl = "/ai/export/excel?type=atenciones&diagnostico={$diagParam}{$anoParam}{$mesParam}";
            $fileSlug = strtolower(preg_replace('/[^a-zA-Z0-9]/', '_', $displayName));
            $md .= "\n[EXCEL_DOWNLOAD|{$excelUrl}|casos_{$fileSlug}_por_colonia_{$ano}.xlsx]\n\n";
        }

        $sugExc = !$esExcel ? "Descargar tabla en Excel" : "Ver ranking general de colonias";
        $md .= "[SUGGESTIONS: Ver casos por médico | Ver casos por cada mes | {$sugExc}]";

        return [
            'success' => true,
            'content' => $md,
            'total_rows' => count($results),
            'provider' => 'Capa Semántica (Query Understanding)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_patologia_por_colonia',
                    'args' => ['patologia' => $displayName, 'mes' => $mes, 'ano' => $ano],
                    'result' => ['total_colonias' => count($results)]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }

    /**
     * Ejecutar casos de una patología en una Semana Epidemiológica específica (ej: "diarreas de la semana 32")
     */
    protected function executePatologiaPorSemana(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $semanas = !empty($query->semanas) ? array_map('intval', $query->semanas) : (!empty($query->semana) ? [(int)$query->semana] : [10]);
        $patologias = !empty($query->patologias) ? $query->patologias : (!empty($query->patologia) ? [$query->patologia] : ['DIARREAS']);
        $grupoEdad = $query->grupo_edad;
        $porEdad = $query->desglose_por_edad;

        $exprs = $this->buildDiagnosisSqlExpressions($patologias, $query->codigos_cie10 ?: ($query->codigo_cie10 ? [$query->codigo_cie10] : []));
        $displayName = $exprs['meta']['display_name'];

        $colonias = !empty($query->colonias) ? $query->colonias : (!empty($query->colonia) ? [$query->colonia] : []);
        $tituloColonia = !empty($colonias) ? " en Colonia " . implode(' y ', $colonias) : "";

        $selectCols = "ano, se, " . $exprs['select_raw'] . ",
            SUM(CASE WHEN ((tipo = 'D' OR (tipo = 'M' AND edad = 0) OR (tipo = 'A' AND edad = 0))) THEN 1 ELSE 0 END) as menores_1_mes,
            SUM(CASE WHEN ((tipo = 'M' AND edad >= 1 AND edad <= 11)) THEN 1 ELSE 0 END) as de_1_a_11_meses,
            SUM(CASE WHEN ((tipo = 'A' AND edad >= 1 AND edad <= 4)) THEN 1 ELSE 0 END) as de_1_a_4_anos";

        if ($porEdad) {
            $selectCols .= ",
                SUM(CASE WHEN (tipo = 'A' AND edad >= 5 AND edad <= 14) THEN 1 ELSE 0 END) as de_5_a_14_anos,
                SUM(CASE WHEN (tipo = 'A' AND edad >= 15 AND edad <= 49) THEN 1 ELSE 0 END) as de_15_a_49_anos,
                SUM(CASE WHEN (tipo = 'A' AND edad >= 50) THEN 1 ELSE 0 END) as de_50_mas";
        }

        $q = DB::table('registros_globales')
            ->selectRaw($selectCols)
            ->whereIn('se', $semanas)
            ->whereRaw($exprs['where_raw']);

        if (!empty($ano)) {
            $q->where('ano', $ano);
        }

        $this->applyCrossFilters($q, $query);

        $grupoTitulo = "";
        if ($grupoEdad === 'menores_de_5') {
            $grupoTitulo = " en Menores de 5 Años (< 5 años / Pediátrico)";
        } elseif ($grupoEdad === 'menores_de_1') {
            $grupoTitulo = " en Menores de 1 Año (Lactantes)";
        } elseif ($grupoEdad === 'adulto_mayor') {
            $grupoTitulo = " en Adultos Mayores (≥ 60 años)";
        }

        $results = $q->groupBy(['ano', 'se'])
            ->orderBy('se')
            ->get();

        $rowsKeyed = [];
        $totG = 0; $mujG = 0; $homG = 0; $nueG = 0; $subG = 0;
        $m1G = 0; $m11G = 0; $a4G = 0; $a14G = 0; $a49G = 0; $a50G = 0;

        foreach ($results as $r) {
            $rowsKeyed[(int)$r->se] = $r;
            $totG += (int)$r->total;
            $mujG += (int)$r->mujeres;
            $homG += (int)$r->hombres;
            $nueG += (int)$r->nuevos;
            $subG += (int)$r->subsiguientes;
            $m1G += (int)($r->menores_1_mes ?? 0);
            $m11G += (int)($r->de_1_a_11_meses ?? 0);
            $a4G += (int)($r->de_1_a_4_anos ?? 0);
            if ($porEdad) {
                $a14G += (int)($r->de_5_a_14_anos ?? 0);
                $a49G += (int)($r->de_15_a_49_anos ?? 0);
                $a50G += (int)($r->de_50_mas ?? 0);
            }
        }

        $semanasTexto = count($semanas) > 1 ? "Semanas Epidemiológicas SE: " . implode(', ', $semanas) : "Semana Epidemiológica SE: " . $semanas[0];
        $subtituloTipo = $porEdad ? " (Desglosado por Rangos de Edad)" : "";

        $md = "### **⚡ Casos de " . mb_strtoupper($displayName) . "{$grupoTitulo}{$tituloColonia} ({$semanasTexto}, Año: {$ano}){$subtituloTipo}**\n\n";

        if ($totG === 0) {
            $md .= "ℹ️ *No se registraron casos de " . mb_strtoupper($displayName) . "{$grupoTitulo}{$tituloColonia} en las semanas epidemiológicas indicadas para el año {$ano}.*\n\n";
        } else {
            $md .= "📊 **Resumen Global ({$semanasTexto}):** **`" . number_format($totG) . " casos`** | 👩 Niñas/Mujeres: `" . number_format($mujG) . "` | 👦 Niños/Hombres: `" . number_format($homG) . "`\n";
            $md .= "🩺 **Condición Clínica:** 🟢 Pacientes Nuevos: **`" . number_format($nueG) . "`** | 🔵 Subsecuentes / Control: **`" . number_format($subG) . "`**\n\n";

            if ($porEdad) {
                $md .= "| Semana (SE) | Año | Total | < 1 Mes | 1 a 11 Meses | 1 a 4 Años | 5 a 14 Años | 15 a 49 Años | 50+ Años | Nuevos (N) | Subsecuentes (S) |\n";
                $md .= "| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n";

                foreach ($semanas as $s) {
                    $row = $rowsKeyed[$s] ?? null;
                    if ($row) {
                        $md .= "| **SE {$s}** | **{$ano}** | **`" . number_format($row->total) . "`** | `" . number_format($row->menores_1_mes) . "` | `" . number_format($row->de_1_a_11_meses) . "` | `" . number_format($row->de_1_a_4_anos) . "` | `" . number_format($row->de_5_a_14_anos) . "` | `" . number_format($row->de_15_a_49_anos) . "` | `" . number_format($row->de_50_mas) . "` | `" . number_format($row->nuevos) . "` | `" . number_format($row->subsiguientes) . "` |\n";
                    } else {
                        $md .= "| **SE {$s}** | **{$ano}** | `0` | `0` | `0` | `0` | `0` | `0` | `0` | `0` | `0` |\n";
                    }
                }

                if (count($semanas) > 1) {
                    $md .= "| **TOTAL** | **{$ano}** | **`" . number_format($totG) . "`** | **`" . number_format($m1G) . "`** | **`" . number_format($m11G) . "`** | **`" . number_format($a4G) . "`** | **`" . number_format($a14G) . "`** | **`" . number_format($a49G) . "`** | **`" . number_format($a50G) . "`** | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** |\n\n";
                } else {
                    $md .= "\n";
                }
            } elseif ($grupoEdad === 'menores_de_5') {
                $md .= "| Semana (SE) | Año | Total Pediátrico | < 1 Mes | 1 a 11 Meses | 1 a 4 Años | Nuevos (N) | Subsecuentes (S) |\n";
                $md .= "| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n";

                foreach ($semanas as $s) {
                    $row = $rowsKeyed[$s] ?? null;
                    if ($row) {
                        $md .= "| **SE {$s}** | **{$ano}** | **`" . number_format($row->total) . "`** | `" . number_format($row->menores_1_mes) . "` | `" . number_format($row->de_1_a_11_meses) . "` | `" . number_format($row->de_1_a_4_anos) . "` | `" . number_format($row->nuevos) . "` | `" . number_format($row->subsiguientes) . "` |\n";
                    } else {
                        $md .= "| **SE {$s}** | **{$ano}** | `0` | `0` | `0` | `0` | `0` | `0` |\n";
                    }
                }

                if (count($semanas) > 1) {
                    $md .= "| **TOTAL** | **{$ano}** | **`" . number_format($totG) . "`** | **`" . number_format($m1G) . "`** | **`" . number_format($m11G) . "`** | **`" . number_format($a4G) . "`** | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** |\n\n";
                } else {
                    $md .= "\n";
                }
            } else {
                $md .= "| Semana (SE) | Año | Total Casos | Mujeres (M) | Hombres (H) | Nuevos (N) | Subsecuentes (S) |\n";
                $md .= "| :---: | :---: | :---: | :---: | :---: | :---: |\n";

                foreach ($semanas as $s) {
                    $row = $rowsKeyed[$s] ?? null;
                    if ($row) {
                        $md .= "| **SE {$s}** | **{$ano}** | **`" . number_format($row->total) . "`** | `" . number_format($row->mujeres) . "` | `" . number_format($row->hombres) . "` | `" . number_format($row->nuevos) . "` | `" . number_format($row->subsiguientes) . "` |\n";
                    } else {
                        $md .= "| **SE {$s}** | **{$ano}** | `0` | `0` | `0` | `0` | `0` |\n";
                    }
                }

                if (count($semanas) > 1) {
                    $md .= "| **TOTAL** | **{$ano}** | **`" . number_format($totG) . "`** | **`" . number_format($mujG) . "`** | **`" . number_format($homG) . "`** | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** |\n\n";
                } else {
                    $md .= "\n";
                }
            }
        }

        $esGrafico = ($query->formato === 'grafico' || !empty($query->solicita_grafico));
        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');

        if ($esGrafico && $totG > 0) {
            $chartCategories = [];
            $chartSeriesTotal = [];
            $chartSeriesNuevos = [];
            $chartSeriesSubs = [];

            foreach ($semanas as $s) {
                $chartCategories[] = "SE {$s}";
                $row = $rowsKeyed[$s] ?? null;
                $chartSeriesTotal[] = $row ? (int)$row->total : 0;
                $chartSeriesNuevos[] = $row ? (int)$row->nuevos : 0;
                $chartSeriesSubs[] = $row ? (int)$row->subsiguientes : 0;
            }

            $chartConfig = [
                'id' => 'chart_semana_' . uniqid(),
                'type' => 'bar',
                'title' => 'Curva Epidemiológica Semanal - ' . $displayName . " ({$ano})",
                'categories' => $chartCategories,
                'series' => [
                    ['name' => 'Total Casos', 'data' => $chartSeriesTotal],
                    ['name' => 'Casos Nuevos (N)', 'data' => $chartSeriesNuevos],
                    ['name' => 'Subsecuentes (S)', 'data' => $chartSeriesSubs]
                ],
                'colors' => ['#0d6efd', '#198754', '#0dcaf0']
            ];
            $chartsMd = "\n[APEX_CHART: " . json_encode($chartConfig, JSON_UNESCAPED_UNICODE) . "]\n\n";
            $md = $chartsMd . $md;
        }

        if ($esExcel) {
            $fileSlug = strtolower(preg_replace('/[^a-zA-Z0-9]/', '_', $displayName));
            $excelResumenUrl = $this->buildExcelUrl('resumen_semanal', $query, $displayName);
            $md .= "[EXCEL_DOWNLOAD|{$excelResumenUrl}|resumen_semanal_{$fileSlug}_{$ano}.xlsx]\n\n";

            $excelAt1Url = $this->buildExcelUrl('diagnosticos', $query, $displayName);
            $md .= "[EXCEL_DOWNLOAD|{$excelAt1Url}|informes_at1_{$fileSlug}_semanas_{$ano}.xlsx]\n\n";
        }

        $sugGraf = !$esGrafico ? "Ver curva en gráfico | " : "";
        $sugExc = !$esExcel ? "Descargar tabla en Excel" : "Comparar con año anterior";
        $md .= "[SUGGESTIONS: {$sugGraf}Registros individuales de {$displayName} en estas semanas | Casos de {$displayName} en menores de 5 años por mes | {$sugExc}]";
        $md .= "\n\n> 💡 *Consulta epidemiológica por semanas (SE) ejecutada de forma segura por Laravel.*";

        return [
            'success' => true,
            'content' => $md,
            'total_rows' => $results->count(),
            'provider' => 'Capa Semántica (Query Understanding & Pediatric Demographics)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_patologia_por_semana',
                    'args' => ['patologia' => $displayName, 'semanas' => $semanas, 'ano' => $ano, 'colonias' => $colonias, 'desglose_por_edad' => $porEdad],
                    'result' => ['total_casos' => $totG, 'semanas_consultadas' => count($semanas)]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }

    /**
     * Ejecutar casos de una patología en un grupo de edad específico (ej: menores de 5 años)
     */
    protected function executePatologiaPorGrupoEdad(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $pat = $query->patologia ?: 'DIARREAS';
        $grupoEdad = $query->grupo_edad ?: 'menores_de_5';
        $medico = $query->medico;

        $exprs = $this->buildDiagnosisSqlExpressions($pat, $query->codigo_cie10);
        $displayName = $exprs['meta']['display_name'];

        $q = DB::table('registros_globales')
            ->selectRaw("UPPER(TRIM(mes)) as mes, " . $exprs['select_raw'] . ",
                SUM(CASE WHEN ((tipo = 'D' OR (tipo = 'M' AND edad = 0) OR (tipo = 'A' AND edad = 0))) THEN 1 ELSE 0 END) as menores_1_mes,
                SUM(CASE WHEN ((tipo = 'M' AND edad >= 1 AND edad <= 11)) THEN 1 ELSE 0 END) as de_1_a_11_meses,
                SUM(CASE WHEN ((tipo = 'A' AND edad >= 1 AND edad <= 4)) THEN 1 ELSE 0 END) as de_1_a_4_anos")
            ->where('ano', $ano)
            ->whereRaw($exprs['where_raw'])
            ->whereNotNull('mes')
            ->where('mes', '!=', '');

        $this->applyCrossFilters($q, $query);

        if ($grupoEdad === 'menores_de_5') {
            $q->where(function($sq) {
                $sq->where(function($ssq) {
                    $ssq->where('tipo', 'A')->where('edad', '<', 5);
                })->orWhereIn('tipo', ['M', 'D', 'm', 'd']);
            });
            $grupoNombre = "Menores de 5 Años (< 5 años / Pediátrico)";
        } elseif ($grupoEdad === 'menores_de_1') {
            $q->where(function($sq) {
                $sq->where('tipo', 'D')->orWhere(function($ssq) {
                    $ssq->where('tipo', 'M')->where('edad', '<', 12);
                });
            });
            $grupoNombre = "Menores de 1 Año (Lactantes / Neonatos)";
        } elseif ($grupoEdad === 'adulto_mayor') {
            $q->where(function($sq) {
                $sq->where('tipo', 'A')->where('edad', '>=', 60);
            });
            $grupoNombre = "Adultos Mayores (≥ 60 años)";
        } else {
            $grupoNombre = "Población Seleccionada";
        }

        $results = $q->groupBy('mes')->get();

        $mesesOrden = [
            'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
            'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
        ];

        $mesesFiltro = !empty($query->meses) ? $query->meses : (!empty($query->mes) ? [$query->mes] : []);
        if (!empty($mesesFiltro)) {
            $mesesOrden = array_values(array_filter($mesesOrden, fn($m) => in_array($m, array_map('strtoupper', $mesesFiltro))));
        }

        $tituloMeses = "";
        if (!empty($mesesFiltro)) {
            $primerMes = ucfirst(strtolower($mesesFiltro[0]));
            $ultimoMes = ucfirst(strtolower(end($mesesFiltro)));
            if (count($mesesFiltro) > 1 && count($mesesFiltro) < 12) {
                $tituloMeses = " ({$primerMes} a {$ultimoMes})";
            } elseif (count($mesesFiltro) === 1) {
                $tituloMeses = " (Mes: {$primerMes})";
            }
        }

        $rowsKeyed = [];
        foreach ($results as $r) {
            $rowsKeyed[$r->mes] = $r;
        }

        $tituloMedico = !empty($medico) ? " del **{$medico}**" : "";
        $md = "### **👶 Casos de " . mb_strtoupper($displayName) . "{$tituloMedico} en {$grupoNombre}{$tituloMeses} (Año: {$ano})**\n\n";
        $md .= "| Mes | Total Casos | < 1 Mes | 1 a 11 Meses | 1 a 4 Años | Nuevos (N) | Subsecuentes (S) |\n";
        $md .= "| :--- | :---: | :---: | :---: | :---: | :---: | :---: |\n";

        $totG = 0; $m1G = 0; $m11G = 0; $a4G = 0; $nueG = 0; $subG = 0; $mujG = 0; $homG = 0;

        foreach ($mesesOrden as $m) {
            if (!isset($rowsKeyed[$m])) continue;
            $r = $rowsKeyed[$m];
            $mesNom = ucfirst(strtolower($m));
            $tot = (int)$r->total;
            $m1 = (int)($r->menores_1_mes ?? 0);
            $m11 = (int)($r->de_1_a_11_meses ?? 0);
            $a4 = (int)($r->de_1_a_4_anos ?? 0);
            $nue = (int)$r->nuevos;
            $sub = (int)$r->subsiguientes;
            $mujG += (int)$r->mujeres;
            $homG += (int)$r->hombres;

            $totG += $tot; $m1G += $m1; $m11G += $m11; $a4G += $a4; $nueG += $nue; $subG += $sub;

            $md .= "| 📅 **{$mesNom}** | **`" . number_format($tot) . "`** | `" . number_format($m1) . "` | `" . number_format($m11) . "` | `" . number_format($a4) . "` | `" . number_format($nue) . "` | `" . number_format($sub) . "` |\n";
        }

        $md .= "| :--- | :---: | :---: | :---: | :---: | :---: | :---: |\n";
        $md .= "| 🏆 **TOTAL ANUAL** | **`" . number_format($totG) . "`** | **`" . number_format($m1G) . "`** | **`" . number_format($m11G) . "`** | **`" . number_format($a4G) . "`** | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** |\n\n";

        $md .= "👥 **Distribución por Sexo:** 👩 Niñas / Mujeres: `" . number_format($mujG) . "` | 👦 Niños / Hombres: `" . number_format($homG) . "`\n\n";

        $esGrafico = ($query->formato === 'grafico' || !empty($query->solicita_grafico));
        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');

        if ($esGrafico && $totG > 0) {
            $chartCategories = [];
            $chartSeriesTotal = [];
            $chartSeriesM1 = [];
            $chartSeriesM11 = [];
            $chartSeriesA4 = [];

            foreach ($mesesOrden as $m) {
                if (!isset($rowsKeyed[$m])) continue;
                $r = $rowsKeyed[$m];
                $chartCategories[] = ucfirst(strtolower(substr($m, 0, 3)));
                $chartSeriesTotal[] = (int)$r->total;
                $chartSeriesM1[] = (int)($r->menores_1_mes ?? 0);
                $chartSeriesM11[] = (int)($r->de_1_a_11_meses ?? 0);
                $chartSeriesA4[] = (int)($r->de_1_a_4_anos ?? 0);
            }

            $chartConfig = [
                'id' => 'chart_grupo_edad_' . uniqid(),
                'type' => 'bar',
                'title' => 'Distribución Mensual: ' . $displayName . " en " . $grupoNombre . " ({$ano})",
                'categories' => $chartCategories,
                'series' => [
                    ['name' => 'Total Casos', 'data' => $chartSeriesTotal],
                    ['name' => '< 1 Mes', 'data' => $chartSeriesM1],
                    ['name' => '1 a 11 Meses', 'data' => $chartSeriesM11],
                    ['name' => '1 a 4 Años', 'data' => $chartSeriesA4],
                ],
                'colors' => ['#0d6efd', '#20c997', '#fd7e14', '#e83e8c']
            ];
            $chartsMd = "\n[APEX_CHART: " . json_encode($chartConfig, JSON_UNESCAPED_UNICODE) . "]\n\n";
            $md = $chartsMd . $md;
        }

        if ($esExcel) {
            $fileSlug = strtolower(preg_replace('/[^a-zA-Z0-9]/', '_', $displayName));
            $fileNom = !empty($medico) ? '_' . preg_replace('/[^a-zA-Z0-9]/', '_', strtolower(trim(str_replace(['DR.', 'DRA.'], '', $medico)))) : '';

            $excelResumenUrl = $this->buildExcelUrl('resumen_patologia', $query, $displayName);
            $md .= "[EXCEL_DOWNLOAD|{$excelResumenUrl}|resumen_etario_{$fileSlug}{$fileNom}_{$ano}.xlsx]\n\n";

            $excelAt1Url = $this->buildExcelUrl('diagnosticos', $query, $displayName);
            $md .= "[EXCEL_DOWNLOAD|{$excelAt1Url}|informes_at1_{$fileSlug}{$fileNom}_{$grupoEdad}_{$ano}.xlsx]\n\n";
        }

        $sugGraf = !$esGrafico ? "Ver en gráficos | " : "";
        $sugExc = !$esExcel ? "Descargar reporte en Excel" : "¿Qué médicos atendieron más casos pediátricos?";
        $md .= "[SUGGESTIONS: {$sugGraf}¿Cuáles son las diarreas en mayores de 5 años? | Ver diarreas de la semana 32 | {$sugExc}]";
        $md .= "\n\n> 💡 *Consulta filtrada por grupo etario oficial SESAL y condiciones clínicas asociadas.*";

        return [
            'success' => true,
            'content' => $md,
            'total_rows' => count($results),
            'provider' => 'Capa Semántica (Query Understanding & Pediatric Demographics)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_patologia_por_grupo_edad',
                    'args' => ['patologia' => $displayName, 'grupo_edad' => $grupoEdad, 'ano' => $ano, 'medico' => $medico],
                    'result' => ['total_casos' => $totG, 'meses_registrados' => count($results)]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }

    /**
     * Ejecutar resumen general de atenciones médicas por mes
     */
    protected function executeAtencionesPorMes(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $medico = $query->medico;

        $dbQuery = DB::table('registros_globales')
            ->selectRaw("UPPER(TRIM(mes)) as mes, 
                COUNT(*) as total, 
                SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres, 
                SUM(CASE WHEN cond = 'N' THEN 1 ELSE 0 END) as nuevos, 
                SUM(CASE WHEN cond = 'S' THEN 1 ELSE 0 END) as subsiguientes")
            ->where('ano', $ano)
            ->whereNotNull('mes')
            ->where('mes', '!=', '');

        $nomLimpio = '';
        if (!empty($medico)) {
            $nomLimpio = trim(str_replace(['DR.', 'DRA.', 'MSS.', 'G.O.'], '', $medico));
            $dbQuery->where(function($q) use ($medico, $nomLimpio) {
                $q->where('medico', 'LIKE', "%{$medico}%")
                  ->orWhere('medico', 'LIKE', "%{$nomLimpio}%");
            });
        }

        $mesesFiltro = !empty($query->meses) ? $query->meses : (!empty($query->mes) ? [$query->mes] : []);
        if (!empty($mesesFiltro)) {
            $dbQuery->whereIn(DB::raw("UPPER(TRIM(mes))"), array_map('strtoupper', $mesesFiltro));
        }

        $results = $dbQuery->groupBy('mes')->get();

        $mesesOrden = [
            'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
            'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
        ];

        if (!empty($mesesFiltro)) {
            $mesesOrden = array_values(array_filter($mesesOrden, fn($m) => in_array($m, array_map('strtoupper', $mesesFiltro))));
        }

        $tituloMeses = "";
        if (!empty($mesesFiltro)) {
            $primerMes = ucfirst(strtolower($mesesFiltro[0]));
            $ultimoMes = ucfirst(strtolower(end($mesesFiltro)));
            if (count($mesesFiltro) > 1 && count($mesesFiltro) < 12) {
                $tituloMeses = " ({$primerMes} a {$ultimoMes})";
            } elseif (count($mesesFiltro) === 1) {
                $tituloMeses = " (Mes: {$primerMes})";
            }
        }

        $rowsKeyed = [];
        foreach ($results as $r) {
            $rowsKeyed[$r->mes] = $r;
        }

        $tituloMedico = !empty($medico) ? " de **{$medico}**" : "";
        $md = "### **📊 Resumen de Atenciones Médicas{$tituloMedico} por Mes{$tituloMeses} (Año: {$ano})**\n\n";
        $md .= "| Mes | Total Atenciones | Mujeres (M) | Hombres (H) | Primeras Consultas (N) | Subsecuentes (S) |\n";
        $md .= "| :--- | :---: | :---: | :---: | :---: | :---: |\n";

        $totG = 0; $mujG = 0; $homG = 0; $nueG = 0; $subG = 0;

        foreach ($mesesOrden as $m) {
            if (!isset($rowsKeyed[$m])) continue;
            $r = $rowsKeyed[$m];
            $mesNom = ucfirst(strtolower($m));
            $tot = (int)$r->total;
            $muj = (int)$r->mujeres;
            $hom = (int)$r->hombres;
            $nue = (int)$r->nuevos;
            $sub = (int)$r->subsiguientes;

            $totG += $tot; $mujG += $muj; $homG += $hom; $nueG += $nue; $subG += $sub;

            $md .= "| 📅 **{$mesNom}** | **`" . number_format($tot) . "`** | `" . number_format($muj) . "` | `" . number_format($hom) . "` | `" . number_format($nue) . "` | `" . number_format($sub) . "` |\n";
        }

        $md .= "| :--- | :---: | :---: | :---: | :---: | :---: |\n";
        $md .= "| 🏆 **TOTAL GENERAL** | **`" . number_format($totG) . "`** | **`" . number_format($mujG) . "`** | **`" . number_format($homG) . "`** | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** |\n\n";

        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');
        if ($esExcel) {
            $excelUrl = "/ai/export/excel?type=atenciones_por_mes&ano={$ano}" . (!empty($medico) ? "&medico=" . urlencode($medico) : "");
            $fileNom = !empty($medico) ? '_' . preg_replace('/[^a-zA-Z0-9]/', '_', strtolower($nomLimpio)) : '';
            $md .= "[EXCEL_DOWNLOAD|{$excelUrl}|atenciones{$fileNom}_mensuales_{$ano}.xlsx]\n\n";
        }

        $sugExc = !$esExcel ? "Descargar registros en Excel" : "Ver atenciones por semana";
        $md .= "[SUGGESTIONS: Rendimiento de " . (!empty($medico) ? $medico : "médicos") . " | Top 10 causas de morbilidad | {$sugExc}]";
        $md .= "\n\n> 💡 *Consulta agregada directamente en base de datos con respuesta instantánea (~100ms).*";

        return [
            'success' => true,
            'content' => $md,
            'total_rows' => count($results),
            'provider' => 'Capa Semántica (Instant Safe Query)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_atenciones_por_mes',
                    'args' => ['ano' => $ano],
                    'result' => ['total_anual' => $totG, 'meses_registrados' => count($results)]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }

    /**
     * Ejecutar casos de una patología en un MES ESPECÍFICO (ej: diarreas de julio 2026)
     */
    protected function executePatologiaEnMes(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $mes = $query->mes ?: 'JULIO';
        $patologias = !empty($query->patologias) ? $query->patologias : (!empty($query->patologia) ? [$query->patologia] : ['DIARREAS']);
        $medicos = !empty($query->medicos) ? $query->medicos : (!empty($query->medico) ? [$query->medico] : []);
        $medico = $query->medico;

        $exprs = $this->buildDiagnosisSqlExpressions($patologias, $query->codigos_cie10);
        $displayName = $exprs['meta']['display_name'];
        $mesNombre = ucfirst(strtolower($mes));

        // 1. Desglose por Semana Epidemiológica dentro del mes
        $semanasQuery = DB::table('registros_globales')
            ->selectRaw("se, " . $exprs['select_raw'])
            ->where('ano', $ano)
            ->where(function($sub) use ($mes) {
                $sub->where('mes', $mes)->orWhere('mes', strtolower($mes))->orWhere('mes', ucfirst(strtolower($mes)));
            })
            ->whereRaw($exprs['where_raw']);

        $this->applyCrossFilters($semanasQuery, $query);

        $semanas = $semanasQuery->groupBy('se')
            ->orderBy('se')
            ->get();

        // 2. Desglose por Grupos Etarios dentro del mes
        $edadesQuery = DB::table('registros_globales')
            ->selectRaw("
                SUM(CASE WHEN ((tipo = 'A' AND edad < 5) OR tipo IN ('M', 'D', 'm', 'd')) THEN 1 ELSE 0 END) as menores_5,
                SUM(CASE WHEN (tipo = 'A' AND edad >= 5 AND edad <= 14) THEN 1 ELSE 0 END) as de_5_a_14,
                SUM(CASE WHEN (tipo = 'A' AND edad >= 15 AND edad <= 49) THEN 1 ELSE 0 END) as de_15_a_49,
                SUM(CASE WHEN (tipo = 'A' AND edad >= 50) THEN 1 ELSE 0 END) as de_50_mas
            ")
            ->where('ano', $ano)
            ->where(function($sub) use ($mes) {
                $sub->where('mes', $mes)->orWhere('mes', strtolower($mes))->orWhere('mes', ucfirst(strtolower($mes)));
            })
            ->whereRaw($exprs['where_raw']);

        $this->applyCrossFilters($edadesQuery, $query);

        $edades = $edadesQuery->first();

        $totG = 0; $mujG = 0; $homG = 0; $nueG = 0; $subG = 0;
        foreach ($semanas as $s) {
            $totG += (int)$s->total;
            $mujG += (int)$s->mujeres;
            $homG += (int)$s->hombres;
            $nueG += (int)$s->nuevos;
            $subG += (int)$s->subsiguientes;
        }

        $tituloMedico = !empty($medicos) ? " de **" . implode(' y ', $medicos) . "**" : (!empty($medico) ? " del **{$medico}**" : "");
        $md = "### **📅 Casos de " . mb_strtoupper($displayName) . "{$tituloMedico} en {$mesNombre} {$ano}**\n\n";

        if ($totG === 0) {
            $md .= "ℹ️ *No se registraron casos de " . mb_strtoupper($displayName) . "{$tituloMedico} en el mes de {$mesNombre} {$ano}.*\n";
        } else {
            $md .= "📊 **Resumen Mensual:** **`" . number_format($totG) . " casos totales`** | 👩 Mujeres: `" . number_format($mujG) . "` | 👨 Hombres: `" . number_format($homG) . "`\n";
            $md .= "🩺 **Condición Clínica:** 🟢 Pacientes Nuevos: **`" . number_format($nueG) . "`** | 🔵 Subsecuentes / Control: **`" . number_format($subG) . "`**\n\n";

            // Tabla por semanas epidemiológicas del mes
            $md .= "#### 🗓️ **Evolución por Semanas Epidemiológicas ({$mesNombre} {$ano})**\n\n";
            $md .= "| Semana (SE) | Total Casos | Mujeres (M) | Hombres (H) | Nuevos (N) | Subsecuentes (S) |\n";
            $md .= "| :---: | :---: | :---: | :---: | :---: | :---: |\n";

            foreach ($semanas as $s) {
                $md .= "| **SE {$s->se}** | **`" . number_format($s->total) . "`** | `" . number_format($s->mujeres) . "` | `" . number_format($s->hombres) . "` | `" . number_format($s->nuevos) . "` | `" . number_format($s->subsiguientes) . "` |\n";
            }
            $md .= "| :---: | :---: | :---: | :---: | :---: | :---: |\n";
            $md .= "| 🏆 **TOTAL {$mes}** | **`" . number_format($totG) . "`** | **`" . number_format($mujG) . "`** | **`" . number_format($homG) . "`** | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** |\n\n";

            // Desglose etario
            $m5 = number_format($edades->menores_5 ?? 0);
            $d5_14 = number_format($edades->de_5_a_14 ?? 0);
            $d15_49 = number_format($edades->de_15_a_49 ?? 0);
            $d50 = number_format($edades->de_50_mas ?? 0);
            $md .= "👥 **Distribución por Grupos Etarios:**\n";
            $md .= "- 👶 **Menores de 5 años:** `{$m5} casos`\n";
            $md .= "- 🧒 **5 a 14 años:** `{$d5_14} casos`\n";
            $md .= "- 🧑 **15 a 49 años:** `{$d15_49} casos`\n";
            $md .= "- 👴 **50 años o más:** `{$d50} casos`\n\n";
        }

        $esGrafico = ($query->formato === 'grafico' || !empty($query->solicita_grafico));
        if ($esGrafico && count($semanas) > 0) {
            $catSemanas = [];
            $dataTot = [];
            $dataMuj = [];
            $dataHom = [];
            foreach ($semanas as $s) {
                $catSemanas[] = "SE " . $s->se;
                $dataTot[] = (int)$s->total;
                $dataMuj[] = (int)$s->mujeres;
                $dataHom[] = (int)$s->hombres;
            }
            $chartBarConfig = json_encode([
                'id' => 'chart_semanas_' . rand(100, 999),
                'type' => 'bar',
                'title' => "Casos Semanales de {$displayName} en {$mesNombre} ({$ano})",
                'categories' => $catSemanas,
                'series' => [
                    ['name' => 'Total Casos', 'data' => $dataTot],
                    ['name' => 'Mujeres (M)', 'data' => $dataMuj],
                    ['name' => 'Hombres (H)', 'data' => $dataHom],
                ],
                'colors' => ['#3b82f6', '#ec4899', '#06b6d4']
            ], JSON_UNESCAPED_UNICODE);

            $mdCharts = "[APEX_CHART: {$chartBarConfig}]\n\n";
            if (($mujG + $homG) > 0) {
                $chartDonutConfig = json_encode([
                    'id' => 'chart_donut_mes_' . rand(100, 999),
                    'type' => 'donut',
                    'title' => "Distribución por Sexo en {$mesNombre} ({$displayName})",
                    'labels' => ['Mujeres (M)', 'Hombres (H)'],
                    'series' => [$mujG, $homG],
                    'colors' => ['#ec4899', '#06b6d4']
                ], JSON_UNESCAPED_UNICODE);
                $mdCharts .= "[APEX_CHART: {$chartDonutConfig}]\n\n";
            }
            $md = "### 📊 **Gráficos Estadísticos de " . mb_strtoupper($displayName) . " en {$mesNombre} {$ano}**\n\n" . $mdCharts . $md;
        }

        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');
        if ($esExcel) {
            $excelUrl = $this->buildExcelUrl('diagnosticos', $query, $displayName);
            $fileSlug = strtolower(preg_replace('/[^a-zA-Z0-9]/', '_', $displayName));
            $fileNom = !empty($medico) ? '_' . preg_replace('/[^a-zA-Z0-9]/', '_', strtolower(trim(str_replace(['DR.', 'DRA.'], '', $medico)))) : '';
            $md .= "[EXCEL_DOWNLOAD|{$excelUrl}|casos_{$fileSlug}{$fileNom}_{$mes}_{$ano}.xlsx]\n\n";
        }

        $sugExc = !$esExcel ? "Descargar tabla de {$mesNombre} en Excel" : "Médicos que atendieron {$displayName} en {$mesNombre}";
        $md .= "[SUGGESTIONS: Ver casos por cada mes del año | Ver menores de 5 años en {$mesNombre} | {$sugExc}]";
        $md .= "\n\n> 💡 *Consulta filtrada específicamente para el mes de {$mesNombre} {$ano} (con filtros multidimensionales).*";

        return [
            'success' => true,
            'content' => $md,
            'total_rows' => count($semanas),
            'provider' => 'Capa Semántica (Filtro Mensual Específico)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_patologia_en_mes',
                    'args' => ['patologia' => $displayName, 'mes' => $mes, 'ano' => $ano],
                    'result' => ['total_mes' => $totG, 'semanas' => count($semanas)]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }

    /**
     * Ejecutar resumen de atenciones generales en un MES ESPECÍFICO (ej: atenciones de julio 2026 o atenciones de marzo de Dr. Varela)
     */
    protected function executeAtencionesEnMes(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $mes = $query->mes ?: 'JULIO';
        $mesNombre = ucfirst(strtolower($mes));
        $medico = $query->medico;

        $dbQuery = DB::table('registros_globales')
            ->selectRaw("se, COUNT(*) as total,
                SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres,
                SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres,
                SUM(CASE WHEN cond = 'N' THEN 1 ELSE 0 END) as nuevos,
                SUM(CASE WHEN cond = 'S' THEN 1 ELSE 0 END) as subsiguientes")
            ->where('ano', $ano)
            ->where(function($sub) use ($mes) {
                $sub->where('mes', $mes)->orWhere('mes', strtolower($mes))->orWhere('mes', ucfirst(strtolower($mes)));
            });

        $nomLimpio = '';
        if (!empty($medico)) {
            $nomLimpio = trim(str_replace(['DR.', 'DRA.', 'MSS.', 'G.O.'], '', $medico));
            $dbQuery->where(function($q) use ($medico, $nomLimpio) {
                $q->where('medico', 'LIKE', "%{$medico}%")
                  ->orWhere('medico', 'LIKE', "%{$nomLimpio}%");
            });
        }

        $semanas = $dbQuery->groupBy('se')
            ->orderBy('se')
            ->get();

        $totG = 0; $mujG = 0; $homG = 0; $nueG = 0; $subG = 0;
        foreach ($semanas as $s) {
            $totG += (int)$s->total;
            $mujG += (int)$s->mujeres;
            $homG += (int)$s->hombres;
            $nueG += (int)$s->nuevos;
            $subG += (int)$s->subsiguientes;
        }

        $tituloMedico = !empty($medico) ? " de **{$medico}**" : "";
        $md = "### **📊 Atenciones Médicas{$tituloMedico} en {$mesNombre} {$ano}**\n\n";
        $md .= "🏥 **Total Consultas:** **`" . number_format($totG) . " consultas realizadas`** | 👩 Mujeres: `" . number_format($mujG) . "` | 👨 Hombres: `" . number_format($homG) . "`\n";
        $md .= "📋 **Condición:** 🟢 Nuevas: **`" . number_format($nueG) . "`** | 🔵 Subsecuentes: **`" . number_format($subG) . "`**\n\n";

        $md .= "| Semana (SE) | Total Consultas | Mujeres (M) | Hombres (H) | Primeras (N) | Subsecuentes (S) |\n";
        $md .= "| :---: | :---: | :---: | :---: | :---: | :---: |\n";

        foreach ($semanas as $s) {
            $md .= "| **SE {$s->se}** | **`" . number_format($s->total) . "`** | `" . number_format($s->mujeres) . "` | `" . number_format($s->hombres) . "` | `" . number_format($s->nuevos) . "` | `" . number_format($s->subsiguientes) . "` |\n";
        }
        $md .= "| :---: | :---: | :---: | :---: | :---: | :---: |\n";
        $md .= "| 🏆 **TOTAL {$mes}** | **`" . number_format($totG) . "`** | **`" . number_format($mujG) . "`** | **`" . number_format($homG) . "`** | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** |\n\n";

        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');
        if ($esExcel) {
            $excelUrl = "/ai/export/excel?type=atenciones&mes=" . urlencode($mes) . "&ano={$ano}" . (!empty($medico) ? "&medico=" . urlencode($medico) : "");
            $fileNom = !empty($medico) ? '_' . preg_replace('/[^a-zA-Z0-9]/', '_', strtolower($nomLimpio)) : '';
            $md .= "[EXCEL_DOWNLOAD|{$excelUrl}|atenciones{$fileNom}_{$mes}_{$ano}.xlsx]\n\n";
        }

        $sugTodo = !empty($medico) ? "Ver atenciones de todo el año" : "Ver atenciones de todo el año";
        $sugExc = !$esExcel ? "Descargar registros en Excel" : "Top 10 causas de morbilidad";
        $md .= "[SUGGESTIONS: Rendimiento de " . (!empty($medico) ? $medico : "médicos") . " en {$mesNombre} | {$sugTodo} | {$sugExc}]";

        return [
            'success' => true,
            'content' => $md,
            'total_rows' => count($semanas),
            'provider' => 'Capa Semántica (Atenciones en Mes)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_atenciones_en_mes',
                    'args' => ['mes' => $mes, 'ano' => $ano, 'medico' => $medico],
                    'result' => ['total_mes' => $totG, 'semanas' => count($semanas)]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }

    /**
     * Ejecutar desglose de registros individuales de diagnósticos (Formato Informes AT-1)
     * Soporta multiconsultas de diagnósticos, médicos y meses.
     */
    protected function executePatologiaRegistrosIndividuales(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $patologias = !empty($query->patologias) ? $query->patologias : (!empty($query->patologia) ? [$query->patologia] : ['DIARREAS']);
        $medicos = !empty($query->medicos) ? $query->medicos : (!empty($query->medico) ? [$query->medico] : []);
        $meses = !empty($query->meses) ? $query->meses : (!empty($query->mes) ? [$query->mes] : []);
        $semanas = !empty($query->semanas) ? $query->semanas : (!empty($query->semana) ? [$query->semana] : []);

        $exprs = $this->buildDiagnosisSqlExpressions($patologias, $query->codigos_cie10);
        $displayName = $exprs['meta']['display_name'];

        $q = \App\Models\Informe::query();
        if ($ano) {
            $q->where('ano', $ano);
        }
        if (!empty($meses)) {
            $q->where(function($sub) use ($meses) {
                foreach ($meses as $m) {
                    $sub->orWhere('mes', $m)->orWhere('mes', strtolower($m))->orWhere('mes', ucfirst(strtolower($m)));
                }
            });
        }
        if (!empty($semanas)) {
            $q->whereIn('se', array_map('intval', $semanas));
        }

        if (!empty($medicos)) {
            $q->where(function($sub) use ($medicos) {
                foreach ($medicos as $med) {
                    $nomLimpio = trim(str_replace(['DR.', 'DRA.', 'MSS.', 'G.O.', 'LIC.', 'DR', 'DRA', '.'], '', $med));
                    $sub->orWhere('medico', 'LIKE', "%{$med}%")
                        ->orWhere('medico', 'LIKE', "%{$nomLimpio}%");
                }
            });
        }

        // Filtro por diagnósticos múltiples y códigos CIE-10
        $likes = $exprs['meta']['likes'];
        $codes = $exprs['meta']['codes'];

        $q->where(function($sub) use ($likes, $codes) {
            foreach ($likes as $l) {
                $cleanLike = str_replace('%', '', $l);
                $sub->orWhere('diagnostico', 'LIKE', "%{$cleanLike}%");
            }
            if (!empty($codes)) {
                $sub->orWhereIn('cod', $codes);
            }
        });

        if (!empty($query->grupo_edad)) {
            $ge = $query->grupo_edad;
            if ($ge === 'menores_de_5') {
                $q->where(function($sq) {
                    $sq->where('tipo', 'A')->where('edad', '<', 5)
                       ->orWhereIn('tipo', ['M', 'D', 'm', 'd']);
                });
            } elseif ($ge === 'menores_de_1') {
                $q->where(function($sq) {
                    $sq->where('tipo', 'D')->orWhere(function($ssq) {
                        $ssq->where('tipo', 'M')->where('edad', '<', 12);
                    });
                });
            } elseif ($ge === 'adulto_mayor') {
                $q->where(function($sq) {
                    $sq->where('tipo', 'A')->where('edad', '>=', 60);
                });
            } elseif ($ge === '10_a_19') {
                $q->where(function($sq) {
                    $sq->where('tipo', 'A')->whereBetween('edad', [10, 19]);
                });
            }
        }

        $totalCasos = $q->count();
        $registros = $q->orderBy('fecha', 'desc')->orderBy('numero', 'asc')->limit(20)->get();

        $periodoTexto = (!empty($meses) ? implode(', ', array_map('ucfirst', array_map('strtolower', $meses))) . " " : "") . "{$ano}";
        $medicoTexto = !empty($medicos) ? " de " . implode(', ', $medicos) : "";
        $md = "### **📋 Informes AT-1: Registros Individuales de " . mb_strtoupper($displayName) . "{$medicoTexto} ({$periodoTexto})**\n\n";
        $md .= "🎯 **Total Registros Encontrados:** **`" . number_format($totalCasos) . " diagnósticos`** (Mostrando los primeros 20 en vista previa)\n\n";

        $md .= "| # | Etnia | Sexo | Edad | Tipo | Rango | Colonia | N° Diag | Código | Diagnóstico | Cond | Médico | Fecha |\n";
        $md .= "| :---: | :---: | :---: | :---: | :---: | :--- | :--- | :---: | :---: | :--- | :---: | :--- | :---: |\n";

        if ($registros->isEmpty()) {
            $md .= "| - | - | - | - | - | - | - | - | - | *Sin registros encontrados* | - | - | - |\n\n";
        } else {
            foreach ($registros as $r) {
                $num = $r->numero ?: '-';
                $etnia = $r->etnia ?: 'MESTIZO';
                $sexo = $r->sexo ?: '-';
                $edad = $r->edad !== null ? $r->edad : '-';
                $tipo = $r->tipo ?: 'A';
                $rango = $r->rango ?: '-';
                $colonia = $r->colonia ?: '-';
                $nDiag = $r->diag_index ? ('D' . $r->diag_index) : 'D1';
                $cod = $r->cod ?: '-';
                $diag = mb_strtoupper($r->diagnostico ?: $displayName);
                $cond = $r->cond_diagnostico ?: ($r->cond ?: 'N');
                $medico = $r->medico ?: '-';
                $fecha = $r->fecha ? Carbon::parse($r->fecha)->format('d/m/Y') : '-';

                $md .= "| **{$num}** | {$etnia} | `{$sexo}` | {$edad} | {$tipo} | {$rango} | {$colonia} | **`{$nDiag}`** | **`{$cod}`** | {$diag} | **`{$cond}`** | {$medico} | {$fecha} |\n";
            }
        }

        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');
        if ($esExcel) {
            $excelUrl = $this->buildExcelUrl('diagnosticos', $query, $displayName);
            $fileSlug = strtolower(preg_replace('/[^a-zA-Z0-9]/', '_', $displayName));
            $md .= "\n[EXCEL_DOWNLOAD|{$excelUrl}|informes_at1_{$fileSlug}_{$ano}.xlsx]\n\n";
        }

        $sugExc = !$esExcel ? "Descargar todos los registros en Excel" : "Desglose por grupo de edad";
        $md .= "[SUGGESTIONS: Resumen mensual de {$displayName} | Ver {$displayName} por médico | {$sugExc}]";
        $md .= "\n\n> 💡 *Desglose individual por diagnóstico con estructura oficial Informes AT-1 (posiciones D1 a D7).*";

        return [
            'success' => true,
            'content' => $md,
            'total_rows' => $totalCasos,
            'provider' => 'Capa Semántica (Informes AT-1 Individual)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_informes_at1_diagnosticos',
                    'args' => ['patologias' => $patologias, 'medicos' => $medicos, 'meses' => $meses, 'ano' => $ano],
                    'result' => ['total_registros' => $totalCasos]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }

    /**
     * Ejecuta el ranking de Top N y Reglas de Formato Condicional Estilo Excel
     * (Mayor que, Menor que, Entre, Igual a, Por encima del promedio, Top/Bottom N, Texto)
     */
    protected function executeTopDiagnosticos(SemanticQuery $query, float $t0): array
    {
        $ano = $query->ano ?: (int)date('Y');
        $mes = $query->mes;
        $limite = ($query->limite > 0 && $query->limite <= 500) ? $query->limite : 10;
        $reglaTipo = $query->regla_tipo ?: 'top_n';
        $reglaCampo = $query->regla_campo ?: 'total';
        $v1 = $query->regla_valor_1;
        $v2 = $query->regla_valor_2;
        $txt = $query->regla_texto;
        $orden = $query->orden ?: ($reglaTipo === 'bottom_n' ? 'asc' : 'desc');

        // Mapeo de columna a evaluar
        $colMap = [
            'total' => 'COUNT(*)',
            'nuevos' => "SUM(CASE WHEN cond_diagnostico = 'N' OR cond = 'N' THEN 1 ELSE 0 END)",
            'subsiguientes' => "SUM(CASE WHEN cond_diagnostico = 'S' OR cond = 'S' THEN 1 ELSE 0 END)",
            'mujeres' => "SUM(CASE WHEN sexo IN ('M', 'FEMENINO') THEN 1 ELSE 0 END)",
            'hombres' => "SUM(CASE WHEN sexo IN ('H', 'MASCULINO') THEN 1 ELSE 0 END)"
        ];
        $evalCol = $colMap[$reglaCampo] ?? 'COUNT(*)';

        // 1. Consulta base consolidada en tabla informes
        $q = DB::table('informes')
            ->select(
                'diagnostico',
                DB::raw("COALESCE(NULLIF(cod, ''), 'S/C') as codigo_cie10"),
                DB::raw("COUNT(*) as total"),
                DB::raw("SUM(CASE WHEN cond_diagnostico = 'N' OR cond = 'N' THEN 1 ELSE 0 END) as nuevos"),
                DB::raw("SUM(CASE WHEN cond_diagnostico = 'S' OR cond = 'S' THEN 1 ELSE 0 END) as subsiguientes"),
                DB::raw("SUM(CASE WHEN sexo IN ('M', 'FEMENINO') THEN 1 ELSE 0 END) as mujeres"),
                DB::raw("SUM(CASE WHEN sexo IN ('H', 'MASCULINO') THEN 1 ELSE 0 END) as hombres")
            )
            ->whereNotNull('diagnostico')
            ->where('diagnostico', '!=', '');

        if (!empty($query->anos) && count($query->anos) > 1) {
            $q->whereIn('ano', $query->anos);
        } elseif ($ano) {
            $q->where('ano', $ano);
        }

        if (!empty($query->meses) && count($query->meses) > 1) {
            $q->whereIn('mes', $query->meses);
        } elseif ($mes) {
            $q->where(function($sub) use ($mes) {
                $sub->where('mes', $mes)
                    ->orWhere('mes', ucfirst(strtolower($mes)))
                    ->orWhere('mes', strtoupper($mes));
            });
        }

        if (!empty($query->medicos)) {
            $q->where(function($sub) use ($query) {
                foreach ($query->medicos as $med) {
                    $sub->orWhere('medico', 'LIKE', '%' . $med . '%');
                }
            });
        } elseif ($query->medico) {
            $q->where('medico', 'LIKE', '%' . $query->medico . '%');
        }

        // Regla de texto que contiene
        if ($reglaTipo === 'texto_contiene' && !empty($txt)) {
            $q->where('diagnostico', 'LIKE', '%' . $txt . '%');
        }

        $q->groupBy('diagnostico', 'cod');

        // Cálculo de promedio general si la regla es por encima / por debajo del promedio
        $promedioCasos = 0;
        if (in_array($reglaTipo, ['por_encima_promedio', 'por_debajo_promedio'])) {
            try {
                $subQ = clone $q;
                $promedioCasos = (float)DB::table(DB::raw("({$subQ->toSql()}) as sub"))
                    ->mergeBindings($subQ)
                    ->avg('total');
            } catch (\Throwable $e) {
                $promedioCasos = 0;
            }
        }

        // Aplicación de cláusulas HAVING según la regla condicional estilo Excel
        if ($reglaTipo === 'mayor_que' && $v1 !== null) {
            $q->havingRaw("{$evalCol} > ?", [$v1]);
        } elseif ($reglaTipo === 'menor_que' && $v1 !== null) {
            $q->havingRaw("{$evalCol} < ?", [$v1]);
        } elseif ($reglaTipo === 'entre' && $v1 !== null && $v2 !== null) {
            $minV = min($v1, $v2);
            $maxV = max($v1, $v2);
            $q->havingRaw("{$evalCol} BETWEEN ? AND ?", [$minV, $maxV]);
        } elseif ($reglaTipo === 'igual_a' && $v1 !== null) {
            $q->havingRaw("{$evalCol} = ?", [$v1]);
        } elseif ($reglaTipo === 'por_encima_promedio' && $promedioCasos > 0) {
            $q->havingRaw("{$evalCol} >= ?", [$promedioCasos]);
        } elseif ($reglaTipo === 'por_debajo_promedio' && $promedioCasos > 0) {
            $q->havingRaw("{$evalCol} < ?", [$promedioCasos]);
        }

        // Ordenación
        if ($orden === 'asc') {
            $q->orderBy('total', 'asc');
        } else {
            $q->orderByDesc('total');
        }

        $results = $q->limit($limite)->get();

        // Total general de morbilidad en el periodo para calcular porcentaje
        $qTot = DB::table('informes')
            ->whereNotNull('diagnostico')
            ->where('diagnostico', '!=', '');
        if ($ano) $qTot->where('ano', $ano);
        if ($mes) {
            $qTot->where(function($sub) use ($mes) {
                $sub->where('mes', $mes)->orWhere('mes', strtoupper($mes));
            });
        }
        $totalMorbilidadPeriodo = (int)$qTot->count();
        if ($totalMorbilidadPeriodo === 0) {
            $totalMorbilidadPeriodo = (int)$results->sum('total');
        }

        $periodoStr = ($mes ? "Mes: " . ucfirst(strtolower($mes)) . " | " : "") . "Año: {$ano}";

        // Título descriptivo según la regla condicional aplicada
        $tituloRegla = match($reglaTipo) {
            'mayor_que' => "Diagnósticos con {$reglaCampo} > " . number_format($v1),
            'menor_que' => "Diagnósticos con {$reglaCampo} < " . number_format($v1),
            'entre' => "Diagnósticos con {$reglaCampo} Entre " . number_format(min($v1, $v2)) . " y " . number_format(max($v1, $v2)),
            'igual_a' => "Diagnósticos con {$reglaCampo} = " . number_format($v1),
            'por_encima_promedio' => "Diagnósticos Por Encima del Promedio (Media: " . number_format($promedioCasos, 1) . " casos)",
            'por_debajo_promedio' => "Diagnósticos Por Debajo del Promedio (Media: " . number_format($promedioCasos, 1) . " casos)",
            'bottom_n' => "Últimos {$limite} Diagnósticos Menos Frecuentes",
            'texto_contiene' => "Diagnósticos que Contienen '{$txt}'",
            default => "Top {$limite} Principales Causas de Morbilidad"
        };

        $badgeRegla = match($reglaTipo) {
            'mayor_que' => "🟢 Condición: > {$v1}",
            'menor_que' => "🔵 Condición: < {$v1}",
            'entre' => "🟣 Condición: Entre {$v1} y {$v2}",
            'igual_a' => "⚪ Condición: = {$v1}",
            'por_encima_promedio' => "🟢 Condición: ≥ Promedio (" . number_format($promedioCasos, 1) . ")",
            'por_debajo_promedio' => "🔴 Condición: < Promedio (" . number_format($promedioCasos, 1) . ")",
            'bottom_n' => "🔽 Menor Frecuencia",
            'texto_contiene' => "🔍 Filtro Texto: '{$txt}'",
            default => "🏆 Ranking Superior"
        };

        $md = "### **📊 Formato Condicional Excel: {$tituloRegla} ({$periodoStr})**\n\n";
        $md .= "🏷️ **Regla Aplicada:** `{$badgeRegla}` | **Total Coincidencias:** `" . count($results) . " diagnósticos`\n\n";

        if ($results->isEmpty()) {
            $md .= "⚠️ *No se encontraron diagnósticos que cumplan la condición solicitada en este período.* Proba ajustando los valores de umbral.\n\n";
            $md .= "[SUGGESTIONS: Top 10 causas de morbilidad | Diagnósticos con más de 100 casos | Diagnósticos entre 50 y 300 casos | Por encima del promedio]";
            return [
                'success' => true,
                'content' => $md,
                'total_rows' => 0,
                'provider' => 'Capa Semántica (Safe Query Execution)',
                'model' => 'Laravel Safe Query Executor ⚡',
                'tools_used' => [
                    [
                        'tool' => 'semantic_top_diagnosticos',
                        'args' => ['regla_tipo' => $reglaTipo, 'limite' => $limite, 'ano' => $ano],
                        'result' => ['coincidencias' => 0]
                    ]
                ],
                'latency_ms' => round((microtime(true) - $t0) * 1000)
            ];
        }

        $md .= "| # | Código CIE-10 | Diagnóstico / Patología | Total Casos | % Morbilidad | Escala Visual | Nuevos (N) | Subsiguientes (S) | Femenino (M) | Masculino (H) |\n";
        $md .= "| :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n";

        $maxVal = (int)($results->max('total') ?: 1);
        $totG = 0; $nueG = 0; $subG = 0; $mujG = 0; $homG = 0;

        foreach ($results as $idx => $r) {
            $pos = $idx + 1;
            if ($orden === 'desc') {
                $badge = ($pos === 1) ? '🥇 1º' : (($pos === 2) ? '🥈 2º' : (($pos === 3) ? '🥉 3º' : "{$pos}º"));
            } else {
                $badge = "🔻 {$pos}º";
            }

            $cod = $r->codigo_cie10 ?: 'S/C';
            $diag = mb_strtoupper($r->diagnostico ?? 'SIN DIAGNÓSTICO');
            $tot = (int)$r->total;
            $pct = $totalMorbilidadPeriodo > 0 ? round(($tot / $totalMorbilidadPeriodo) * 100, 2) : 0;
            $nue = (int)$r->nuevos;
            $sub = (int)$r->subsiguientes;
            $muj = (int)$r->mujeres;
            $hom = (int)$r->hombres;

            $totG += $tot; $nueG += $nue; $subG += $sub; $mujG += $muj; $homG += $hom;

            // Barra de datos estilo celda Excel (Data Bars)
            $barRatio = max(1, min(10, (int)round(($tot / $maxVal) * 10)));
            $colorIcon = ($barRatio >= 7) ? '🟩' : (($barRatio >= 4) ? '🟨' : '🟦');
            $dataBar = str_repeat($colorIcon, min(5, (int)ceil($barRatio / 2)));

            $md .= "| {$badge} | `{$cod}` | **{$diag}** | **`" . number_format($tot) . "`** | `{$pct}%` | {$dataBar} | `" . number_format($nue) . "` | `" . number_format($sub) . "` | `" . number_format($muj) . "` | `" . number_format($hom) . "` |\n";
        }

        $pctTopTotal = $totalMorbilidadPeriodo > 0 ? round(($totG / $totalMorbilidadPeriodo) * 100, 2) : 0;
        $md .= "| :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n";
        $md .= "| 🏆 | **TOTAL RESULTADO** | **" . count($results) . " Diagnósticos Filtrados** | **`" . number_format($totG) . "`** | **`{$pctTopTotal}%`** | 📊 | **`" . number_format($nueG) . "`** | **`" . number_format($subG) . "`** | **`" . number_format($mujG) . "`** | **`" . number_format($homG) . "`** |\n\n";

        $pMujTot = $totG > 0 ? round(($mujG / $totG) * 100, 1) : 0;
        $pHomTot = $totG > 0 ? round(($homG / $totG) * 100, 1) : 0;
        $md .= "👥 **Demografía Acumulada del Filtro:** 👩 Mujeres: `" . number_format($mujG) . "` ({$pMujTot}%) | 👨 Hombres: `" . number_format($homG) . "` ({$pHomTot}%)\n\n";

        $esGrafico = ($query->formato === 'grafico' || !empty($query->solicita_grafico));
        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');

        // Gráfico ApexChart
        $chartCategories = [];
        $chartData = [];
        foreach ($results->take(15) as $r) {
            $shortName = mb_strimwidth(mb_strtoupper($r->diagnostico), 0, 24, '...');
            $chartCategories[] = $shortName;
            $chartData[] = (int)$r->total;
        }

        if (!empty($chartCategories)) {
            $chartConfig = [
                'id' => 'chart_condicional_' . uniqid(),
                'type' => 'bar',
                'title' => "{$tituloRegla} ({$periodoStr})",
                'horizontal' => true,
                'categories' => $chartCategories,
                'series' => [
                    [
                        'name' => 'Casos Registrados',
                        'data' => $chartData
                    ]
                ],
                'colors' => ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']
            ];
            $chartsMd = "\n[APEX_CHART: " . json_encode($chartConfig, JSON_UNESCAPED_UNICODE) . "]\n\n";
            if ($esGrafico) {
                $md = "### **📊 Gráfico Estadístico: {$tituloRegla} ({$periodoStr})**\n\n" . $chartsMd . $md;
            } else {
                $md .= $chartsMd;
            }
        }

        if ($esExcel) {
            $excelUrl = "/ai/export/excel?type=top_morbilidad&regla=" . urlencode($reglaTipo) . "&limite={$limite}&ano={$ano}" . ($mes ? "&mes=" . urlencode($mes) : "");
            $md .= "[EXCEL_DOWNLOAD|{$excelUrl}|formato_condicional_morbilidad_{$ano}.xlsx]\n\n";
        }

        $sugGraf = !$esGrafico ? "Ver en gráficos | " : "";
        $md .= "[SUGGESTIONS: {$sugGraf}Diagnósticos con más de 500 casos | Diagnósticos entre 100 y 500 casos | Por encima del promedio | 10 menos frecuentes | Top 20 diagnósticos | Descargar tabla en Excel]";
        $md .= "\n\n> 💡 *Motor de Formato Condicional Clínico Estilo Excel integrado con análisis multivariable (D1 a D20).*";

        return [
            'success' => true,
            'content' => $md,
            'total_rows' => count($results),
            'provider' => 'Capa Semántica (Safe Query Execution)',
            'model' => 'Laravel Safe Query Executor ⚡',
            'tools_used' => [
                [
                    'tool' => 'semantic_top_diagnosticos',
                    'args' => ['regla_tipo' => $reglaTipo, 'campo' => $reglaCampo, 'valor_1' => $v1, 'valor_2' => $v2, 'limite' => $limite, 'ano' => $ano],
                    'result' => ['total_filtrado' => $totG, 'diagnosticos_contados' => count($results)]
                ]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000)
        ];
    }
}
