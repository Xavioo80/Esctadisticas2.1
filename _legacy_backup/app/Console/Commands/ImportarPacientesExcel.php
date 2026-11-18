<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use PhpOffice\PhpSpreadsheet\IOFactory;
use App\Models\Paciente;
use App\Models\NotificacionSvs;
use App\Services\ExcelImportService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class ImportarPacientesExcel extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'pacientes:importar-excel {archivo : Ruta absoluta al archivo Excel (.xlsx)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Importa y sincroniza pacientes desde un archivo Excel de atenciones a la base de datos de pacientes';

    /**
     * Execute the console command.
     */
    public function handle(ExcelImportService $importService): int
    {
        $archivo = $this->argument('archivo');

        if (!file_exists($archivo)) {
            $this->error("El archivo no existe: {$archivo}");
            return Command::FAILURE;
        }

        $this->info("Cargando archivo: {$archivo}");

        try {
            Paciente::ensureTableExists();

            $reader = IOFactory::createReaderForFile($archivo);
            $reader->setReadDataOnly(true);
            $spreadsheet = $reader->load($archivo);
            $sheet = $spreadsheet->getActiveSheet();
            $highestRow = $sheet->getHighestRow();

            $this->info("Total de filas en la hoja: {$highestRow}");

            $nuevos = 0;
            $actualizados = 0;
            $omitidos = 0;

            $oficiales = DB::table('colonias')->pluck('COLONIA')->toArray();
            $catalogoMap = [];
            foreach ($oficiales as $col) {
                $norm = mb_strtoupper(trim($col), 'UTF-8');
                $catalogoMap[$norm] = mb_strtoupper($col, 'UTF-8');
            }

            DB::beginTransaction();

            for ($row = 11; $row <= $highestRow; $row++) {
                $nombreRaw = trim((string)$sheet->getCell("H{$row}")->getValue());
                $dniRaw = trim((string)$sheet->getCell("I{$row}")->getValue());
                $expRaw = trim((string)$sheet->getCell("J{$row}")->getValue());
                $sexoRaw = trim((string)$sheet->getCell("K{$row}")->getValue());
                $fecNacRaw = trim((string)$sheet->getCell("L{$row}")->getValue());
                $edadRaw = trim((string)$sheet->getCell("M{$row}")->getValue());
                $deptoRaw = trim((string)$sheet->getCell("Q{$row}")->getValue());
                $mpioRaw = trim((string)$sheet->getCell("R{$row}")->getValue());
                $locRaw = trim((string)$sheet->getCell("S{$row}")->getValue());

                // Omitir filas vacías
                if (empty($nombreRaw) && empty($dniRaw)) {
                    $omitidos++;
                    continue;
                }

                $dniLimpio = preg_replace('/\D/', '', $dniRaw);
                if (empty($dniLimpio)) {
                    $omitidos++;
                    continue;
                }

                // Formatear DNI (####-####-#####)
                $dniFmt = '';
                if (strlen($dniLimpio) === 13) {
                    $dniFmt = substr($dniLimpio, 0, 4) . '-' . substr($dniLimpio, 4, 4) . '-' . substr($dniLimpio, 8, 5);
                } elseif (strlen($dniLimpio) >= 8) {
                    $dniFmt = substr($dniLimpio, 0, 4) . '-' . substr($dniLimpio, 4, 4) . '-' . substr($dniLimpio, 8);
                } else {
                    $dniFmt = $dniRaw;
                }

                $nombreCompleto = mb_strtoupper(preg_replace('/\s+/', ' ', $nombreRaw), 'UTF-8');

                // Normalizar Fecha Nacimiento en d/m/Y
                $fecNac = null;
                $edadCalculada = null;
                if (!empty($fecNacRaw)) {
                    try {
                        if (is_numeric($fecNacRaw)) {
                            // Fecha serial de Excel
                            $dt = \PhpOffice\PhpSpreadsheet\Shared\Date::excelToDateTimeObject($fecNacRaw);
                            $fecNac = $dt->format('d/m/Y');
                            $edadCalculada = Carbon::instance($dt)->age;
                        } elseif (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/', $fecNacRaw, $m)) {
                            $fecNac = sprintf('%02d/%02d/%04d', $m[1], $m[2], $m[3]);
                            $cDate = Carbon::createFromFormat('d/m/Y', $fecNac);
                            $edadCalculada = $cDate->age;
                        } elseif (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})/', $fecNacRaw, $m)) {
                            $fecNac = sprintf('%02d/%02d/%04d', $m[3], $m[2], $m[1]);
                            $cDate = Carbon::createFromFormat('d/m/Y', $fecNac);
                            $edadCalculada = $cDate->age;
                        } else {
                            $fecNac = $fecNacRaw;
                        }
                    } catch (\Throwable $e) {
                        $fecNac = $fecNacRaw;
                    }
                }

                $edad = is_numeric($edadRaw) ? (int)$edadRaw : $edadCalculada;

                // Colonia / Dirección Limpia
                $colonia = null;
                if (!empty($locRaw)) {
                    $colonia = LimpiarColoniasPacientes::limpiarColonia($locRaw, $catalogoMap);
                    if (empty($colonia) || $colonia === 'NO ESPECIFICADA') {
                        $colRes = $importService->extraerYNormalizarColonia($locRaw);
                        $cNorm = $colRes['colonia_normalizada'] ?? '';
                        $colonia = ($cNorm && $cNorm !== 'NO ESPECIFICADA') ? $cNorm : null;
                    }
                }

                $depto = !empty($deptoRaw) ? mb_strtoupper(trim($deptoRaw), 'UTF-8') : 'FRANCISCO MORAZAN';
                $mpio = !empty($mpioRaw) ? mb_strtoupper(trim($mpioRaw), 'UTF-8') : 'DISTRITO CENTRAL';
                $codMun = '0801';
                $sexo = !empty($sexoRaw) ? mb_strtoupper(trim($sexoRaw), 'UTF-8') : null;
                $exp = !empty($expRaw) ? trim($expRaw) : null;

                // Buscar si ya existe en la base de datos de pacientes
                $paciente = Paciente::where('dni_limpio', $dniLimpio)
                    ->orWhere('dni', $dniFmt)
                    ->first();

                if (!$paciente) {
                    // Buscar teléfono de respaldo en NotificacionSvs si estuviera registrado
                    $telFallback = NotificacionSvs::where('no_documento', $dniLimpio)
                        ->orWhere('no_documento', $dniFmt)
                        ->whereNotNull('telefono')
                        ->where('telefono', '!=', '')
                        ->value('telefono');

                    $paciente = Paciente::create([
                        'nombre_completo' => $nombreCompleto,
                        'dni' => $dniFmt,
                        'dni_limpio' => $dniLimpio,
                        'expediente' => $exp,
                        'fecha_nacimiento' => $fecNac,
                        'colonia' => $colonia,
                        'telefono' => $telFallback ?: null,
                        'edad' => $edad,
                        'sexo' => $sexo,
                        'departamento' => $depto,
                        'municipio' => $mpio,
                        'cod_municipio' => $codMun,
                    ]);

                    $nuevos++;
                } else {
                    $modificado = false;

                    // Si el DNI formateado local no tiene guiones pero sí 13 dígitos
                    if ((empty($paciente->dni) || !str_contains($paciente->dni, '-')) && !empty($dniFmt)) {
                        $paciente->dni = $dniFmt;
                        $modificado = true;
                    }
                    if (empty($paciente->dni_limpio) && !empty($dniLimpio)) {
                        $paciente->dni_limpio = $dniLimpio;
                        $modificado = true;
                    }
                    if ((empty($paciente->nombre_completo) || $paciente->nombre_completo === 'PACIENTE S/N') && !empty($nombreCompleto)) {
                        $paciente->nombre_completo = $nombreCompleto;
                        $modificado = true;
                    }
                    if (empty($paciente->expediente) && !empty($exp)) {
                        $paciente->expediente = $exp;
                        $modificado = true;
                    }
                    if (empty($paciente->fecha_nacimiento) && !empty($fecNac)) {
                        $paciente->fecha_nacimiento = $fecNac;
                        $modificado = true;
                    }
                    if (empty($paciente->colonia) && !empty($colonia)) {
                        $paciente->colonia = $colonia;
                        $modificado = true;
                    }
                    if ((empty($paciente->edad) || $paciente->edad == 0) && !empty($edad)) {
                        $paciente->edad = $edad;
                        $modificado = true;
                    }
                    if (empty($paciente->sexo) && !empty($sexo)) {
                        $paciente->sexo = $sexo;
                        $modificado = true;
                    }
                    if (empty($paciente->departamento) && !empty($depto)) {
                        $paciente->departamento = $depto;
                        $modificado = true;
                    }
                    if (empty($paciente->municipio) && !empty($mpio)) {
                        $paciente->municipio = $mpio;
                        $modificado = true;
                    }
                    if (empty($paciente->cod_municipio)) {
                        $paciente->cod_municipio = $codMun;
                        $modificado = true;
                    }

                    if ($modificado) {
                        $paciente->save();
                    }
                    $actualizados++;
                }
            }

            DB::commit();

            $this->info("Importación finalizada con éxito.");
            $this->table(
                ['Métrica', 'Total'],
                [
                    ['Nuevos pacientes creados', $nuevos],
                    ['Pacientes existentes actualizados', $actualizados],
                    ['Filas omitidas (sin datos)', $omitidos],
                    ['Total pacientes actuales en BD', Paciente::count()]
                ]
            );

            return Command::SUCCESS;
        } catch (\Throwable $e) {
            DB::rollBack();
            $this->error("Ocurrió un error al importar: " . $e->getMessage());
            $this->error($e->getTraceAsString());
            return Command::FAILURE;
        }
    }
}
