<?php

namespace App\Exports;

use App\Models\RegistroGlobal;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use Maatwebsite\Excel\Concerns\Exportable;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Alignment;

class RegistrosAt1Export implements FromQuery, WithHeadings, WithMapping, WithChunkReading
{
    protected $anos;
    protected $meses;
    protected $filters;

    public function __construct($anos = null, $meses = null, $filters = [])
    {
        $this->anos = $anos;
        $this->meses = $meses;
        $this->filters = $filters;
    }

    public function query()
    {
        $query = RegistroGlobal::query();

        if (!empty($this->anos)) {
            $query->whereIn('ano', (array)$this->anos);
        }

        if (!empty($this->meses)) {
            $query->whereIn('mes', (array)$this->meses);
        }

        // Búsqueda global - buscar en TODOS los campos
        if (!empty($this->filters['global_search'])) {
            $search = $this->filters['global_search'];
            $searchableColumns = [
                'id', 'ano', 'mes', 'numero', 'cm', 'medico', 'prof', 'fecha', 'se', 'exp',
                'sexo', 'edad', 'tipo', 'rango', 'rango_2', 'rango_3', 'rango_4', 'rango_5', 'cond',
                'cod_col', 'colonia', 'sg', 'referido_a', 'referido_de', 'pg_emb', 'jornada', 'sm', 'sg2'
            ];
            for ($k = 1; $k <= 20; $k++) {
                $searchableColumns[] = "cod_{$k}";
                $searchableColumns[] = "diagnostico_{$k}";
                $searchableColumns[] = "cond_{$k}";
            }

            $query->where(function ($q) use ($search, $searchableColumns) {
                foreach ($searchableColumns as $column) {
                    $q->orWhere($column, 'LIKE', "%{$search}%");
                }
            });
            unset($this->filters['global_search']);
        }

        // Aplicar filtros adicionales por columna
        if (!empty($this->filters)) {
            $allowedColumns = [
                'id', 'ano', 'mes', 'numero', 'cm', 'medico', 'prof', 'fecha', 'se', 'exp',
                'sexo', 'edad', 'tipo', 'rango', 'rango_2', 'rango_3', 'rango_4', 'rango_5', 'cond',
                'cod_col', 'colonia', 'sg', 'referido_a', 'referido_de', 'pg_emb', 'jornada', 'sm', 'sg2'
            ];
            for ($k = 1; $k <= 20; $k++) {
                $allowedColumns[] = "cod_{$k}";
                $allowedColumns[] = "diagnostico_{$k}";
                $allowedColumns[] = "cond_{$k}";
            }

            foreach ($this->filters as $column => $value) {
                if (!empty($value) && in_array($column, $allowedColumns)) {
                    if (is_array($value)) {
                        $query->whereIn($column, (array)$value);
                    }
                    else {
                        $query->where($column, 'LIKE', "%{$value}%");
                    }
                }
            }
        }

        return $query->orderBy('fecha', 'desc')->orderBy('medico', 'asc')->orderByRaw('CAST(numero AS UNSIGNED) ASC');
    }

    public function headings(): array
    {
        $h = [
            'ID',
            'AÑO',
            'MES',
            'NÚMERO',
            'CM',
            'MÉDICO',
            'PROFESIÓN',
            'FECHA',
            'SE',
            'EXPEDIENTE',
            'SEXO',
            'EDAD',
            'TIPO',
            'RANGO',
            'RANGO 2',
            'RANGO 3',
            'RANGO 4',
            'RANGO 5',
            'CONDICIÓN',
            'CÓD. COLONIA',
            'COLONIA',
            'CÓDIGO 1',
            'DIAGNÓSTICO 1',
            'COND. 1',
            'SG',
        ];

        for ($k = 2; $k <= 20; $k++) {
            $h[] = "CÓDIGO {$k}";
            $h[] = "DIAGNÓSTICO {$k}";
            $h[] = "COND. {$k}";
        }

        $h[] = 'REFERIDO A';
        $h[] = 'REFERIDO DE';
        $h[] = 'PG EMB';
        $h[] = 'JORNADA';
        $h[] = 'SM';

        return $h;
    }

    public function map($registro): array
    {
        $m = [
            $registro->id,
            $registro->ano,
            $registro->mes,
            $registro->numero,
            $registro->cm,
            $registro->medico,
            $registro->prof,
            $registro->fecha ? (\Carbon\Carbon::parse($registro->fecha)->format('Y-m-d')) : '',
            $registro->se,
            $registro->exp,
            $registro->sexo,
            $registro->edad,
            $registro->tipo,
            $registro->rango,
            $registro->rango_2,
            $registro->rango_3,
            $registro->rango_4,
            $registro->rango_5,
            $registro->cond,
            $registro->cod_col,
            $registro->colonia,
            $registro->cod_1,
            $registro->diagnostico_1,
            $registro->cond_1,
            $registro->sg,
        ];

        for ($k = 2; $k <= 20; $k++) {
            $m[] = $registro->{"cod_{$k}"};
            $m[] = $registro->{"diagnostico_{$k}"};
            $m[] = $registro->{"cond_{$k}"};
        }

        $m[] = $registro->referido_a;
        $m[] = $registro->referido_de;
        $m[] = $registro->pg_emb;
        $m[] = $registro->jornada;
        $m[] = $registro->sm;

        return $m;
    }

    /**
     * Chunk size for processing large datasets
     */
    public function chunkSize(): int
    {
        return 1000;
    }

}
