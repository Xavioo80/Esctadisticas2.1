<?php

namespace App\Services\AiV2\Pipeline;

use App\DTO\SemanticQuery;
use App\Http\Controllers\HoraMedicoController;
use Carbon\Carbon;

/**
 * SKILL 2: BUSCADOR Y EJECUTOR OFICIAL (HORA MÉDICO Y REGISTROS CLÍNICOS)
 *
 * Utiliza exactamente las mismas reglas, fuentes de datos y cálculos
 * del controlador oficial de Hora Médico (`HoraMedicoController`).
 */
class QuerySkill
{
    private array $mesMap = [
        'ENERO' => 1, 'FEBRERO' => 2, 'MARZO' => 3, 'ABRIL' => 4,
        'MAYO' => 5, 'JUNIO' => 6, 'JULIO' => 7, 'AGOSTO' => 8,
        'SEPTIEMBRE' => 9, 'OCTUBRE' => 10, 'NOVIEMBRE' => 11, 'DICIEMBRE' => 12
    ];

    public function execute(SemanticQuery $query): array
    {
        $ano = $query->ano ?: 2026;
        $mes = $query->mes ?: 'MAYO';

        // 1. Consulta de Rendimiento / Hora Médico / HSC
        if (in_array($query->intencion, ['rendimiento', 'hora_medico', 'hsc'])) {
            return $this->queryRendimientoOHoraMedico($query, $ano, $mes);
        }

        return ['scope' => 'UNKNOWN', 'data' => []];
    }

    /**
     * Consulta el reporte oficial de Hora Médico usando las fórmulas del controlador del sistema
     */
    protected function queryRendimientoOHoraMedico(SemanticQuery $query, int $ano, string $mes): array
    {
        $mesNum = $this->mesMap[strtoupper($mes)] ?? 5;
        $fechaStart = Carbon::create($ano, $mesNum, 1);
        $totalDias = $fechaStart->daysInMonth;

        $diasLaborables = 0;
        $diasFinSemana = 0;
        for ($d = 1; $d <= $totalDias; $d++) {
            $cw = Carbon::create($ano, $mesNum, $d)->dayOfWeek;
            if ($cw >= 1 && $cw <= 5) $diasLaborables++;
            else $diasFinSemana++;
        }

        $ctrl = app(HoraMedicoController::class);
        $rawItems = $ctrl->getJornadaData($ano, $mes, 'TOTAL JORNADAS', null, $diasLaborables, $diasFinSemana, false);

        $items = [];
        $filtroMedico = $query->medico ? mb_strtolower($query->medico) : null;

        foreach ($rawItems as $row) {
            $m = $row['medico'];
            $nomMedico = trim($m->NOM_MED);

            if ($filtroMedico !== null) {
                $nomLimpio = mb_strtolower($nomMedico);
                $filtroLimpio = trim(str_replace(['dr.', 'dra.', 'dr', 'dra', 'mss.', 'g.o.'], '', $filtroMedico));
                if (!str_contains($nomLimpio, $filtroLimpio) && !str_contains($filtroMedico, mb_strtolower($nomMedico))) {
                    continue;
                }
            }

            // Unificar observaciones del médico y de la hoja de HSC (Observaciones oficiales)
            $obsArr = [];
            if (!empty($m->observaciones)) {
                $obsArr[] = trim($m->observaciones);
            }
            if (!empty($row['hsc']?->observaciones)) {
                $obsArr[] = trim($row['hsc']->observaciones);
            }
            $observacionesTexto = implode(' | ', array_unique(array_filter($obsArr)));

            $hCont = (float)($row['horasContratadasMes'] ?? 126);
            $hCump = (float)($row['horasCumplidas'] ?? 0);
            $hDesc = (float)(($row['totalOfic'] ?? 0) + ($row['totalVac'] ?? 0));
            $rend = round((float)($row['rendimiento'] ?? 0), 1);

            $items[] = [
                'medico' => $nomMedico,
                'codigo' => $m->COD_MED,
                'jornada' => $row['jornada'] ?? $m->JORNADA,
                'especialidad' => $m->ESPECIALIDAD ?: 'MEDICO GENERAL',
                'modalidad' => $m->MODALIDAD ?: 'ACUERDO',
                'dias_contratados' => (int)($row['diasContratados'] ?? 21),
                'dias_cumplidos' => round((float)($row['diasCumplidos'] ?? 0), 1),
                'horas_contratadas' => $hCont,
                'horas_cumplidas' => $hCump,
                'horas_descontadas' => $hDesc,
                'prog' => (int)($row['prog'] ?? 0),
                'repr' => (int)($row['repr'] ?? 0),
                'atenciones' => (int)($row['atenciones'] ?? 0),
                'rendimiento' => $rend,
                'observaciones' => $observacionesTexto,
                'detalles_hsc' => [
                    'compensatorio' => (float)($row['hsc']?->compensatorio ?? 0),
                    'trabajo_campo' => (float)($row['hsc']?->trabajo_campo ?? 0),
                    'reuniones' => (float)($row['hsc']?->reuniones_trabajo ?? 0),
                    'charlas' => (float)($row['hsc']?->charlas_ambiente ?? 0),
                    'total_oficiales' => (float)($row['totalOfic'] ?? 0),
                    'total_vacaciones' => (float)($row['totalVac'] ?? 0),
                    'total_personales' => (float)($row['totalPers'] ?? 0),
                ]
            ];
        }

        return [
            'scope' => ($query->medico !== null) ? 'INDIVIDUAL' : 'GLOBAL',
            'medico_filtro' => $query->medico,
            'ano' => $ano,
            'mes' => $mes,
            'items' => $items
        ];
    }
}
