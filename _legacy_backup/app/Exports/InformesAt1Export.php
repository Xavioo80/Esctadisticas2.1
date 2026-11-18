<?php

namespace App\Exports;

use App\Models\Informe;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Alignment;

class InformesAt1Export implements FromQuery, WithHeadings, WithMapping, WithChunkReading
{
    protected $anos;
    protected $meses;
    protected $filters;
    protected $selectedColumns;

    public function __construct($anos = null, $meses = null, $filters = [], $selectedColumns = [])
    {
        $this->anos = $anos;
        $this->meses = $meses;
        $this->filters = $filters;
        $this->selectedColumns = $selectedColumns;
    }

    public function query()
    {
        $query = Informe::query();

        if (!empty($this->anos)) {
            $query->whereIn('ano', (array)$this->anos);
        }
        if (!empty($this->meses)) {
            $query->whereIn('mes', (array)$this->meses);
        }

        $filters = $this->filters;

        // Diagnósticos múltiples: OR LIKE por cada keyword y códigos CIE-10 asociados
        if (!empty($filters['diagnosticos'])) {
            $keywords = (array)$filters['diagnosticos'];
            $query->where(function ($q) use ($keywords) {
                foreach ($keywords as $kw) {
                    $kwUpper = mb_strtoupper(trim($kw));
                    $q->orWhere('diagnostico', 'LIKE', "%{$kw}%");

                    if (str_contains($kwUpper, 'DIARREA') || str_contains($kwUpper, 'GASTRO')) {
                        $q->orWhere('diagnostico', 'LIKE', '%DIARREA%')
                          ->orWhere('diagnostico', 'LIKE', '%GASTROENTERITIS%')
                          ->orWhereIn('cod', ['4', '04', '004']);
                    } elseif (str_contains($kwUpper, 'RESFRI') || str_contains($kwUpper, 'GRIPE') || str_contains($kwUpper, 'CATARRO')) {
                        $q->orWhere('diagnostico', 'LIKE', '%RESFRIO%')
                          ->orWhere('diagnostico', 'LIKE', '%GRIPE%')
                          ->orWhere('cod', '52');
                    } elseif (str_contains($kwUpper, 'DENGUE')) {
                        $q->orWhere('diagnostico', 'LIKE', '%DENGUE%')
                          ->orWhereIn('cod', ['330', '331', '332']);
                    } elseif (str_contains($kwUpper, 'HIPERTENS') || str_contains($kwUpper, 'PRESION')) {
                        $q->orWhere('diagnostico', 'LIKE', '%HIPERTENSION%')
                          ->orWhere('cod', '55');
                    } elseif (str_contains($kwUpper, 'DIABET') || str_contains($kwUpper, 'AZUCAR')) {
                        $q->orWhere('diagnostico', 'LIKE', '%DIABETES%')
                          ->orWhere('cod', '30');
                    } elseif (str_contains($kwUpper, 'NEUMON')) {
                        $q->orWhere('diagnostico', 'LIKE', '%NEUMONIA%')
                          ->orWhere('cod', '47');
                    } elseif (str_contains($kwUpper, 'ASMA')) {
                        $q->orWhere('diagnostico', 'LIKE', '%ASMA%')
                          ->orWhere('cod', '49');
                    } elseif (str_contains($kwUpper, 'PARASIT')) {
                        $q->orWhere('diagnostico', 'LIKE', '%PARASIT%')
                          ->orWhere('cod', '127');
                    } elseif (str_contains($kwUpper, 'FARINGIT')) {
                        $q->orWhere('diagnostico', 'LIKE', '%FARINGITIS%')
                          ->orWhere('cod', '51');
                    } elseif (str_contains($kwUpper, 'AMIGDALIT')) {
                        $q->orWhere('diagnostico', 'LIKE', '%AMIGDALITIS%')
                          ->orWhere('cod', '48');
                    }
                }
            });
            unset($filters['diagnosticos']);
        }

        // Búsqueda global
        if (!empty($filters['global_search'])) {
            $search = $filters['global_search'];
            $query->where(function ($q) use ($search) {
                $q->where('medico', 'LIKE', "%{$search}%")
                    ->orWhere('diagnostico', 'LIKE', "%{$search}%")
                    ->orWhere('colonia', 'LIKE', "%{$search}%")
                    ->orWhere('exp', 'LIKE', "%{$search}%");
            });
            unset($filters['global_search']);
        }

        // Filtro de Semana Epidemiológica
        if (!empty($filters['semana'])) {
            $filters['se'] = $filters['semana'];
            unset($filters['semana']);
        }

        // Filtro de Grupo de Edad
        if (!empty($filters['grupo_edad'])) {
            $ge = $filters['grupo_edad'];
            if ($ge === 'menores_de_5') {
                $query->where(function($sq) {
                    $sq->where('tipo', 'A')->where('edad', '<', 5)
                       ->orWhereIn('tipo', ['M', 'D', 'm', 'd']);
                });
            } elseif ($ge === 'menores_de_1') {
                $query->where(function($sq) {
                    $sq->where('tipo', 'D')->orWhere(function($ssq) {
                        $ssq->where('tipo', 'M')->where('edad', '<', 12);
                    });
                });
            } elseif ($ge === 'adulto_mayor') {
                $query->where(function($sq) {
                    $sq->where('tipo', 'A')->where('edad', '>=', 60);
                });
            }
            unset($filters['grupo_edad']);
        }

        // Filtro de Médico(s) con OR LIKE para mayor flexibilidad
        if (!empty($filters['medico'])) {
            $medicos = (array)$filters['medico'];
            $query->where(function ($q) use ($medicos) {
                foreach ($medicos as $m) {
                    $m = trim($m);
                    if (!empty($m)) {
                        $q->orWhere('medico', 'LIKE', "%{$m}%");
                    }
                }
            });
            unset($filters['medico']);
        }

        // Filtros de columna (whereIn para arrays, LIKE para texto)
        $allowedColumns = [
            'id','numero','medico','cm','ano','mes','prof','fecha','se','exp','identidad','nombre_paciente','telefono','etnia','sexo','edad','tipo',
            'rango','rango_2','rango_3','rango_4','rango_5','cond','colonia',
            'diag_index','cod','diagnostico','cond_diagnostico','sg','referido_a','referido_de','pg_emb','jornada','sm'
        ];
        foreach ($filters as $column => $value) {
            if (!empty($value) && in_array($column, $allowedColumns)) {
                $query->whereIn($column, (array)$value);
            }
        }

        return $query->orderBy('fecha', 'desc')->orderBy('numero', 'asc');
    }

    protected function getColumnMap()
    {
        return [
            'numero' => 'NÚMERO',
            'cm' => 'ESTABLECIMIENTO',
            'etnia' => 'ETNIA',
            'sexo' => 'SEXO',
            'edad' => 'EDAD',
            'tipo' => 'TIPO',
            'rango' => 'RANGO',
            'colonia' => 'COLONIA',
            'diag_index' => 'N° DIAG',
            'cod' => 'CÓDIGO',
            'diagnostico' => 'DIAGNÓSTICO',
            'cond_diagnostico' => 'COND',
            'medico' => 'MÉDICO',
            'prof' => 'PROFESIÓN',
            'fecha' => 'FECHA',
            'se' => 'SE',
            'exp' => 'EXPEDIENTE',
            'ano' => 'AÑO',
            'mes' => 'MES',
            'id' => 'ID',
            'rango_2' => 'RANGO 2',
            'rango_3' => 'RANGO 3',
            'rango_4' => 'RANGO 4',
            'rango_5' => 'RANGO 5',
            'cond' => 'CONDICIÓN',
            'sg' => 'SG',
            'referido_a' => 'REFERIDO A',
            'referido_de' => 'REFERIDO DE',
            'pg_emb' => 'PG EMB',
            'jornada' => 'JORNADA',
            'sm' => 'SM',
        ];
    }

    public function headings(): array
    {
        $map = $this->getColumnMap();
        if (empty($this->selectedColumns)) {
            return array_values($map);
        }

        return array_map(fn($col) => $map[$col] ?? strtoupper($col), $this->selectedColumns);
    }

    public function map($informe): array
    {
        $map = $this->getColumnMap();
        $cols = empty($this->selectedColumns) ? array_keys($map) : $this->selectedColumns;

        $row = [];
        foreach ($cols as $col) {
            $val = $informe->{$col};
            if ($col === 'diag_index') {
                $val = $val ? ('D' . $val) : 'D1';
            } elseif ($col === 'fecha' && $val) {
                if (is_string($val) && strlen($val) >= 10 && $val[4] === '-' && $val[7] === '-') {
                    $val = substr($val, 0, 10);
                } else {
                    try {
                        $val = date('Y-m-d', strtotime($val));
                    } catch (\Throwable $e) {
                    }
                }
            }
            $row[] = $val;
        }

        return $row;
    }

    public function chunkSize(): int
    {
        return 1000;
    }
}
