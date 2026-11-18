<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class MorbilidadExport implements FromCollection, WithHeadings, WithStyles, WithTitle
{
    protected array $finalData;
    protected array $totalGeneral;
    protected $ano;
    protected $mes;
    protected $jornada;

    public function __construct(array $finalData, array $totalGeneral, $ano, $mes, $jornada = 'TODAS')
    {
        $this->finalData = $finalData;
        $this->totalGeneral = $totalGeneral;
        $this->ano = $ano;
        $this->mes = $mes;
        $this->jornada = $jornada;
    }

    public function title(): string
    {
        return 'Morbilidad ' . ($this->mes ? substr($this->mes, 0, 3) : '') . ' ' . $this->ano;
    }

    public function collection()
    {
        $collection = collect();

        foreach ($this->finalData as $row) {
            // Omitir separadores visuales de página web
            if (!empty($row['is_extra'])) {
                continue;
            }

            $exportRow = [
                'diagnostico' => $row['label'],
            ];

            for ($c = 1; $c <= 32; $c++) {
                $val = $row['cols'][$c] ?? 0;
                $exportRow['col_' . $c] = $val;
            }

            $exportRow['suma'] = $row['total'] ?? array_sum(array_slice($row['cols'] ?? [], 0, 28));

            $collection->push($exportRow);
        }

        // Fila de TOTAL GENERAL
        $totalsRow = [
            'diagnostico' => 'TOTAL GENERAL',
        ];

        for ($c = 1; $c <= 32; $c++) {
            $totalsRow['col_' . $c] = $this->totalGeneral[$c] ?? 0;
        }

        // Suma de los primeros 28 valores de totalGeneral
        $totalsRow['suma'] = array_sum(array_slice($this->totalGeneral, 0, 28));

        $collection->push($totalsRow);

        return $collection;
    }

    public function headings(): array
    {
        $ageRanges = [
            '< 1 AÑO',
            '1 A 4 A.',
            '5 A 14 A.',
            '15 A 19',
            '20 A 49',
            '50 A 59',
            '60 AÑOS Y MÁS',
            'TOTAL',
        ];

        // Fila 1: Rangos de edad
        $row1 = ['DIAGNÓSTICO'];
        foreach ($ageRanges as $range) {
            $row1[] = $range;
            $row1[] = '';
            $row1[] = '';
            $row1[] = '';
        }
        $row1[] = 'SUMA';

        // Fila 2: Sexo
        $row2 = [''];
        for ($i = 0; $i < 8; $i++) {
            $row2[] = 'HOM';
            $row2[] = '';
            $row2[] = 'MUJ';
            $row2[] = '';
        }
        $row2[] = '';

        // Fila 3: Condición N / S
        $row3 = [''];
        for ($i = 0; $i < 8; $i++) {
            $row3[] = 'N';
            $row3[] = 'S';
            $row3[] = 'N';
            $row3[] = 'S';
        }
        $row3[] = '';

        return [$row1, $row2, $row3];
    }

    public function styles(Worksheet $sheet)
    {
        // Total data rows (excluding is_extra) + 1 total row
        $realDataCount = 0;
        foreach ($this->finalData as $r) {
            if (empty($r['is_extra'])) {
                $realDataCount++;
            }
        }

        $lastRow = 3 + $realDataCount + 1; // 3 headers + data + total
        $lastColLetter = Coordinate::stringFromColumnIndex(34); // AH (34 columns)
        $fullRange = 'A1:' . $lastColLetter . $lastRow;

        // 1. Congelar paneles para mantener encabezados y primera columna visibles
        $sheet->freezePane('B4');

        // 2. Combinar celdas de encabezados
        $sheet->mergeCells('A1:A3');
        $sheet->mergeCells("{$lastColLetter}1:{$lastColLetter}3");

        for ($r = 0; $r < 8; $r++) {
            $startColIdx = 2 + ($r * 4);
            $c1 = Coordinate::stringFromColumnIndex($startColIdx);
            $c2 = Coordinate::stringFromColumnIndex($startColIdx + 1);
            $c3 = Coordinate::stringFromColumnIndex($startColIdx + 2);
            $c4 = Coordinate::stringFromColumnIndex($startColIdx + 3);

            // Nivel 1: Rango de edad (4 columnas)
            $sheet->mergeCells("{$c1}1:{$c4}1");
            // Nivel 2: HOM (2 columnas) y MUJ (2 columnas)
            $sheet->mergeCells("{$c1}2:{$c2}2");
            $sheet->mergeCells("{$c3}2:{$c4}2");
        }

        // 3. Estilo general: Bordes finos y alineación central
        $sheet->getStyle($fullRange)->applyFromArray([
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color' => ['rgb' => 'CBD5E1'],
                ],
            ],
            'alignment' => [
                'vertical' => Alignment::VERTICAL_CENTER,
                'horizontal' => Alignment::HORIZONTAL_CENTER,
            ],
        ]);

        // 4. Alinear columna de diagnósticos a la izquierda
        $sheet->getStyle('A1:A' . $lastRow)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_LEFT);

        // 5. Estilo de los encabezados (Filas 1 a 3)
        $sheet->getStyle('A1:' . $lastColLetter . '3')->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['rgb' => 'FFFFFF'],
                'size' => 9,
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '1E3A8A'], // Navy Blue
            ],
            'alignment' => [
                'vertical' => Alignment::VERTICAL_CENTER,
                'horizontal' => Alignment::HORIZONTAL_CENTER,
            ],
        ]);

        // Fondo alternado suave en encabezados de rangos impares
        for ($r = 0; $r < 8; $r++) {
            if ($r % 2 === 1) {
                $startColIdx = 2 + ($r * 4);
                $c1 = Coordinate::stringFromColumnIndex($startColIdx);
                $c4 = Coordinate::stringFromColumnIndex($startColIdx + 3);
                $sheet->getStyle("{$c1}1:{$c4}3")->getFill()->applyFromArray([
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '1E40AF'],
                ]);
            }
        }

        // Estilo específico para columna SUMA en encabezado
        $sheet->getStyle("{$lastColLetter}1:{$lastColLetter}3")->getFill()->applyFromArray([
            'fillType' => Fill::FILL_SOLID,
            'startColor' => ['rgb' => '0F172A'],
        ]);

        // 6. Bordes separadores más marcados al final de cada grupo de 4 columnas
        for ($r = 0; $r < 8; $r++) {
            $endColIdx = 2 + ($r * 4) + 3;
            $colLetter = Coordinate::stringFromColumnIndex($endColIdx);
            $sheet->getStyle("{$colLetter}1:{$colLetter}{$lastRow}")->getBorders()->getRight()->applyFromArray([
                'borderStyle' => Border::BORDER_MEDIUM,
                'color' => ['rgb' => '0284C7'],
            ]);
        }
        // Borde izquierdo en SUMA
        $sheet->getStyle("{$lastColLetter}1:{$lastColLetter}{$lastRow}")->getBorders()->getLeft()->applyFromArray([
            'borderStyle' => Border::BORDER_MEDIUM,
            'color' => ['rgb' => '0284C7'],
        ]);

        // 7. Altura de filas
        $sheet->getRowDimension(1)->setRowHeight(24);
        $sheet->getRowDimension(2)->setRowHeight(20);
        $sheet->getRowDimension(3)->setRowHeight(18);

        for ($rowIdx = 4; $rowIdx < $lastRow; $rowIdx++) {
            $sheet->getRowDimension($rowIdx)->setRowHeight(19);
            // Tamaño de fuente en filas de datos
            $sheet->getStyle("A{$rowIdx}:{$lastColLetter}{$rowIdx}")->getFont()->setSize(9);
        }

        // 8. Fila de TOTAL GENERAL (última fila)
        $totalsRange = "A{$lastRow}:{$lastColLetter}{$lastRow}";
        $sheet->getRowDimension($lastRow)->setRowHeight(24);
        $sheet->getStyle($totalsRange)->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['rgb' => 'FFFFFF'],
                'size' => 9.5,
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['rgb' => '0F172A'], // Dark Slate
            ],
            'borders' => [
                'top' => [
                    'borderStyle' => Border::BORDER_DOUBLE,
                    'color' => ['rgb' => '0284C7'],
                ],
                'bottom' => [
                    'borderStyle' => Border::BORDER_DOUBLE,
                    'color' => ['rgb' => '0284C7'],
                ],
            ],
        ]);

        // 9. Anchos de columnas
        $sheet->getColumnDimension('A')->setWidth(46);
        for ($c = 2; $c <= 33; $c++) {
            $colLetter = Coordinate::stringFromColumnIndex($c);
            $sheet->getColumnDimension($colLetter)->setWidth(6.5);
        }
        $sheet->getColumnDimension($lastColLetter)->setWidth(11);

        return [];
    }
}
