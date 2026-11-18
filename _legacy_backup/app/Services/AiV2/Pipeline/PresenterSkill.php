<?php

namespace App\Services\AiV2\Pipeline;

use App\DTO\SemanticQuery;

/**
 * SKILL 3: PRESENTADOR Y FORMATEADOR DE SALIDA (EXECUTIVE PRESENTER SKILL)
 *
 * Se encarga ÚNICAMENTE de recibir los datos limpios y filtrados de la BD
 * y generar una presentación ejecutiva de alto impacto visual adaptada a Dark/Light Mode.
 * Si la consulta es INDIVIDUAL, produce una Ficha Ejecutiva del médico.
 * Si es GLOBAL, produce una tabla comparativa con ranking y medallas.
 */
class PresenterSkill
{
    public function present(SemanticQuery $query, array $data, float $t0): array
    {
        $scope = $data['scope'] ?? 'GLOBAL';
        $ano = $data['ano'] ?? 2026;
        $mes = $data['mes'] ?? 'MAYO';
        $items = $data['items'] ?? [];

        if (empty($items)) {
            $medicoFiltro = $query->medico ? " para el médico **{$query->medico}**" : "";
            $content = "ℹ️ **No se encontraron registros de rendimiento{$medicoFiltro} en {$mes} {$ano}.**\n\n" .
                       "Verifica que existan atenciones u horas registradas para este periodo.\n\n" .
                       "[SUGGESTIONS: Ver rendimiento de todos los médicos en Mayo | Ver horas sin consulta (HSC) de Mayo | Consultar atenciones de Mayo 2026]";

            return [
                'success' => true,
                'content' => $content,
                'agent' => 'Skill Presentador Clínico',
                'provider' => 'Pipeline Local (3-Stage Skill)',
                'model' => 'PresenterSkill 📊',
                'tools_used' => [
                    ['tool' => 'presentar_rendimiento', 'args' => ['scope' => $scope, 'medico' => $query->medico, 'encontrados' => 0]]
                ],
                'latency_ms' => round((microtime(true) - $t0) * 1000),
                'boost_cache_hit' => false
            ];
        }

        $esGrafico = ($query->formato === 'grafico' || !empty($query->solicita_grafico));
        $esExcel = (!empty($query->solicita_excel) || $query->formato === 'excel');
        if ($scope === 'INDIVIDUAL') {
            $content = $this->presentIndividualDoctor($items[0], $ano, $mes, $esGrafico, $esExcel);
        } else {
            $content = $this->presentGlobalDoctors($items, $ano, $mes, $esGrafico, $esExcel);
        }

        return [
            'success' => true,
            'content' => $content,
            'agent' => 'Skill Presentador Clínico',
            'provider' => 'Pipeline Local (3-Stage Skill)',
            'model' => 'PresenterSkill 📊',
            'tools_used' => [
                ['tool' => 'presentar_rendimiento', 'args' => ['scope' => $scope, 'medico' => $query->medico, 'total_items' => count($items)]]
            ],
            'latency_ms' => round((microtime(true) - $t0) * 1000),
            'boost_cache_hit' => false
        ];
    }

    /**
     * Formatea la Ficha Ejecutiva Individual del Reporte Oficial de Hora Médico
     */
    protected function presentIndividualDoctor(array $m, int $ano, ?string $mes, bool $esGrafico = false, bool $esExcel = false): string
    {
        $mesStr = $mes ?: 'AÑO ' . $ano;
        $nom = $m['medico'];
        $cod = $m['codigo'];
        $jornada = $m['jornada'];
        $esp = $m['especialidad'];
        $modalidad = $m['modalidad'] ?? 'ACUERDO';
        $diasCont = (int)($m['dias_contratados'] ?? 21);
        $diasCump = (float)($m['dias_cumplidos'] ?? 0);
        $rend = (float)$m['rendimiento'];
        $aten = (int)$m['atenciones'];
        $repr = (int)$m['repr'];
        $prog = (int)$m['prog'];
        $hCont = (float)$m['horas_contratadas'];
        $hCump = (float)$m['horas_cumplidas'];
        $hDesc = (float)$m['horas_descontadas'];
        $obs = $m['observaciones'] ?? '';
        $hscDetalles = $m['detalles_hsc'] ?? [];

        // Estado del rendimiento
        if ($rend >= 100.0) {
            $badge = "🟢 **" . round($rend) . "%** *(Meta Superada)*";
            $diagnostico = "El médico cumplió y superó su meta reprogramada en **+" . ($aten - $repr) . " pacientes**.";
        } elseif ($rend >= 80.0) {
            $badge = "🟡 **" . round($rend) . "%** *(Cumplimiento Aceptable)*";
            $diagnostico = "El médico alcanzó el **" . round($rend) . "%** de su meta ajustada, faltando **" . ($repr - $aten) . " consultas** para el 100%.";
        } else {
            $badge = "🔴 **" . round($rend) . "%** *(Por Debajo de Meta)*";
            $diagnostico = "El rendimiento estuvo por debajo del estándar esperado (déficit de **" . ($repr - $aten) . " consultas**).";
        }

        $md = "### 📋 **Reporte Oficial de Hora Médico (Ficha Individual)**\n\n";
        $md .= "**Médico:** **{$nom}** &nbsp;|&nbsp; **Código:** `{$cod}` &nbsp;|&nbsp; **Modalidad:** `{$modalidad}`\n";
        $md .= "**Especialidad:** {$esp} &nbsp;|&nbsp; **Jornada:** {$jornada}\n";
        $md .= "**Periodo:** **{$mesStr} {$ano}**\n\n";
        $md .= "---\n\n";
        $md .= "#### 🎯 **Rendimiento Oficial Registrado:** {$badge}\n\n";

        $md .= "| Métrica Oficial (Hora Médico) | Valor Registrado | Detalle Técnico en el Sistema |\n";
        $md .= "| :--- | :---: | :--- |\n";
        $md .= "| **Días del Mes** | **{$diasCont} contratados** / **{$diasCump} cumplidos** | Días hábiles laborables del mes |\n";
        $md .= "| **Horas del Mes** | **" . number_format($hCont, 0) . " contratadas** / **" . number_format($hCump, 0) . " cumplidas** | 6 hrs/día según contrato de salud |\n";
        $md .= "| **Horas Sin Consulta (HSC)** | **" . number_format($hDesc, 0) . " hrs oficiales** | Justificadas (Campo: {$hscDetalles['trabajo_campo']}h, Feriados: {$hscDetalles['compensatorio']}h) |\n";
        $md .= "| **Atenciones Programadas (PROG)** | **{$prog}** consultas | Meta nominal base ({$diasCont} días × 6h × 6 pac/h) |\n";
        $md .= "| **Atenciones Reprogramadas (REPR)** | **{$repr}** consultas | Meta neta descontando las {$hDesc}h sin consulta |\n";
        $md .= "| **Atenciones Reales Realizadas** | **{$aten}** consultas | Consultas médicas efectivas en consultorio |\n";
        $md .= "| **% de Rendimiento** | **" . round($rend) . "%** | `(Atenciones {$aten} / Meta REPR {$repr}) × 100` |\n\n";

        if (!empty($obs)) {
            $md .= "> 📝 **Observaciones Oficiales Registradas:** {$obs}\n\n";
        }

        if ($esGrafico) {
            // Gráficos Interactivos de ApexCharts (Barras de Metas + Donut de Horas)
            $chartMeta = json_encode([
                'id' => 'chart_meta_' . $cod . '_' . rand(100, 999),
                'type' => 'bar',
                'title' => "Hora Médico - Metas vs Atenciones: {$nom}",
                'categories' => ["Meta PROG ({$prog})", "Meta REPR ({$repr})", "Atendidas ({$aten})"],
                'series' => [
                    ['name' => 'Consultas', 'data' => [$prog, $repr, $aten]]
                ],
                'colors' => ['#64748b', '#f59e0b', '#10b981']
            ]);

            $chartHoras = json_encode([
                'id' => 'chart_horas_' . $cod . '_' . rand(100, 999),
                'type' => 'donut',
                'title' => "Distribución Horaria Mensual (" . number_format($hCont, 0) . " hrs)",
                'labels' => ['Horas Cumplidas', 'Horas Sin Consulta (HSC)'],
                'series' => [round($hCump, 0), round($hDesc, 0)],
                'colors' => ['#10b981', '#ef4444']
            ]);

            $md .= "[APEX_CHART: {$chartMeta}]\n\n";
            $md .= "[APEX_CHART: {$chartHoras}]\n\n";
        }

        // Acciones Rápidas Directas: 1. Hora Médico Oficial | 2. Observaciones
        $urlHoraMedico = url("/informes/hora-medico?ano={$ano}&mes=" . urlencode($mesStr) . "&jornada=" . urlencode($jornada));
        $urlObservaciones = url("/informes/hora-medico/consolidado?ano={$ano}&mes=" . urlencode($mesStr) . "&jornada=" . urlencode($jornada));
        $actions = json_encode([
            [
                'label' => '📋 Abrir Reporte Oficial de Hora Médico',
                'url' => $urlHoraMedico,
                'icon' => 'bi-file-earmark-spreadsheet-fill',
                'target' => '_blank'
            ],
            [
                'label' => '📝 Ver Reporte de Observaciones',
                'url' => $urlObservaciones,
                'icon' => 'bi-journal-text',
                'target' => '_blank'
            ]
        ]);
        $md .= "[QUICK_ACTIONS: {$actions}]\n\n";

        if ($esExcel) {
            $nombreCorto = trim(str_replace(['DR.', 'DRA.', 'MSS.', 'G.O.'], '', $nom));
            $fileNom = preg_replace('/[^a-zA-Z0-9]/', '_', strtolower($nombreCorto));
            $fileMes = strtolower($mesStr);
            $excelUrl = "/ai/export/excel?type=hora_medico&ano={$ano}&mes=" . urlencode($mesStr) . "&medico=" . urlencode($nom);
            $md .= "[EXCEL_DOWNLOAD|{$excelUrl}|rendimiento_{$fileNom}_{$fileMes}_{$ano}.xlsx]\n\n";
        }

        $sugExc = !$esExcel ? "Descargar reporte completo de {$mesStr} en Excel" : "Ver atenciones por día de {$nom}";
        $md .= "[SUGGESTIONS: Ver desglose de HSC de {$nom} en {$mesStr} | Ver ranking general de todos los médicos en {$mesStr} | {$sugExc}]";

        return $md;
    }

    /**
     * Formatea la Tabla Comparativa de Todos los Médicos
     */
    protected function presentGlobalDoctors(array $items, int $ano, ?string $mes, bool $esGrafico = false, bool $esExcel = false): string
    {
        $mesStr = $mes ?: 'AÑO ' . $ano;

        // Ordenar por rendimiento descendente para crear el ranking
        usort($items, function($a, $b) {
            return $b['rendimiento'] <=> $a['rendimiento'];
        });

        $totalAtenciones = 0;
        $totalProg = 0;
        $totalRepr = 0;

        foreach ($items as $it) {
            $totalAtenciones += (int)$it['atenciones'];
            $totalProg += (int)$it['prog'];
            $totalRepr += (int)$it['repr'];
        }

        $rendimientoGlobal = ($totalRepr > 0) ? round(($totalAtenciones / $totalRepr) * 100, 1) : 100;

        $md = "### ⚡ **Ranking General de Rendimiento y Cumplimiento Médico ({$mesStr} {$ano})**\n\n";
        $md .= "**Total Médicos Evaluados:** " . count($items) . " &nbsp;|&nbsp; **Atenciones Globales:** " . number_format($totalAtenciones) . " &nbsp;|&nbsp; **Rendimiento Promedio:** **{$rendimientoGlobal}%**\n\n";

        // Gráfico Comparativo Top 6 Médicos
        $top6 = array_slice($items, 0, 6);
        $topNombres = [];
        $topRendimientos = [];
        foreach ($top6 as $t) {
            $nomLimpio = trim(str_replace(['DR.', 'DRA.', 'MSS.', 'G.O.'], '', $t['medico']));
            $partes = explode(' ', $nomLimpio);
            $topNombres[] = ($partes[0] ?? '') . ' ' . (end($partes) ?? '');
            $topRendimientos[] = (float)$t['rendimiento'];
        }

        $chartRanking = json_encode([
            'id' => 'chart_ranking_' . rand(100, 999),
            'type' => 'bar',
            'title' => "Top 6 Médicos con Mayor Rendimiento % ({$mesStr} {$ano})",
            'categories' => $topNombres,
            'series' => [
                ['name' => 'Rendimiento %', 'data' => $topRendimientos]
            ],
            'colors' => ['#2563eb']
        ]);
        $md .= "[APEX_CHART: {$chartRanking}]\n\n";

        $md .= "| # | Médico | Cód | Jornada | Especialidad | Horas Cont. | Horas Cump. | Total HSC | Meta PROG | Meta REPR | Atenciones | Rendimiento |\n";
        $md .= "| :-: | :--- | :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n";

        foreach ($items as $idx => $m) {
            $rank = $idx + 1;
            $medal = match($rank) {
                1 => '🥇 ',
                2 => '🥈 ',
                3 => '🥉 ',
                default => ''
            };

            $rend = (float)$m['rendimiento'];
            $rendIcon = match(true) {
                $rend >= 100.0 => '🟢 ',
                $rend >= 85.0 => '🟡 ',
                default => '🔴 '
            };

            $nom = $m['medico'];
            $cod = $m['codigo'];
            $jornada = $m['jornada'];
            $esp = $m['especialidad'];
            $hCont = number_format((float)$m['horas_contratadas'], 0);
            $hCump = number_format((float)$m['horas_cumplidas'], 0);
            $hDesc = number_format((float)$m['horas_descontadas'], 0);
            $prog = (int)$m['prog'];
            $repr = (int)$m['repr'];
            $aten = (int)$m['atenciones'];

            $md .= "| {$medal}{$rank} | **{$nom}** | {$cod} | {$jornada} | {$esp} | {$hCont} | {$hCump} | {$hDesc} | {$prog} | {$repr} | **{$aten}** | {$rendIcon}**{$rend}%** |\n";
        }

        $md .= "\n> 💡 **Leyenda de Rendimiento:** 🟢 Superó o igualó la meta (≥100%) | 🟡 Cumplimiento aceptable (85% - 99%) | 🔴 Por debajo de la meta (<85%).\n\n";

        // Acciones Rápidas
        $urlConsolidado = url("/informes/hora-medico/consolidado?ano={$ano}&mes=" . urlencode($mesStr));
        $actionsGlobal = json_encode([
            [
                'label' => '🖨️ Abrir Consolidado Oficial Imprimible',
                'url' => $urlConsolidado,
                'icon' => 'bi-printer-fill',
                'target' => '_blank'
            ]
        ]);
        $md .= "[QUICK_ACTIONS: {$actionsGlobal}]\n\n";

        if ($esExcel) {
            $fileMes = strtolower($mesStr);
            $excelUrl = "/ai/export/excel?type=hora_medico&ano={$ano}&mes=" . urlencode($mesStr);
            $md .= "[EXCEL_DOWNLOAD|{$excelUrl}|rendimiento_consolidado_{$fileMes}_{$ano}.xlsx]\n\n";
        }

        $primerMedico = $items[0]['medico'] ?? 'Dr. Varela';
        $sugExc = !$esExcel ? "Descargar reporte consolidado en Excel" : "Ver desglose de HSC de Mayo";
        $md .= "[SUGGESTIONS: Ver rendimiento individual de {$primerMedico} | Médicos con más del 100% de cumplimiento | {$sugExc}]";

        return $md;
    }
}
