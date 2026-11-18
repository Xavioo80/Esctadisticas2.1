<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\RegistroGlobal;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class SyncInformes extends Command
{
    protected $signature = 'informes:sync {--ano= : Año específico a sincronizar (opcional)} {--mes= : Mes específico a sincronizar (opcional)}';
    protected $description = 'Sincroniza la tabla informes desde registros_globales asegurando total paridad diagnóstica';

    public function handle()
    {
        $ano = $this->option('ano');
        $mes = $this->option('mes');

        $this->info('Iniciando sincronización de informes...');

        $query = RegistroGlobal::query()->where('ano', '>', 0);
        if ($ano) {
            $query->where('ano', $ano);
        }
        if ($mes) {
            $query->where('mes', $mes);
        }

        $totalRegistros = $query->count();
        $this->info("Total de registros a procesar: {$totalRegistros}");

        if ($ano && $mes) {
            DB::table('informes')->where('ano', $ano)->where('mes', $mes)->delete();
            $this->info("Registros previos de {$mes} {$ano} eliminados de la tabla informes.");
        } elseif ($ano) {
            DB::table('informes')->where('ano', $ano)->delete();
            $this->info("Registros previos del año {$ano} eliminados de la tabla informes.");
        } else {
            DB::table('informes')->truncate();
            $this->info("Tabla informes truncada y limpia.");
        }

        $bar = $this->output->createProgressBar($totalRegistros);
        $bar->start();

        $processed = 0;
        $inserted = 0;
        $now = Carbon::now();

        $query->chunk(500, function ($registros) use (&$bar, &$processed, &$inserted, $now) {
            $dataToInsert = [];
            $mesesMap = [
                1 => 'ENERO', 2 => 'FEBRERO', 3 => 'MARZO', 4 => 'ABRIL',
                5 => 'MAYO', 6 => 'JUNIO', 7 => 'JULIO', 8 => 'AGOSTO',
                9 => 'SEPTIEMBRE', 10 => 'OCTUBRE', 11 => 'NOVIEMBRE', 12 => 'DICIEMBRE'
            ];

            foreach ($registros as $registro) {
                $hasValidDx = false;

                $anoVal = (int)$registro->ano;
                $mesVal = $registro->mes ? strtoupper(trim((string)$registro->mes)) : '';

                if (empty($mesVal) && !empty($registro->fecha)) {
                    $mNum = (int)date('n', strtotime($registro->fecha));
                    $mesVal = $mesesMap[$mNum] ?? 'ENERO';
                }
                if (!$anoVal && !empty($registro->fecha)) {
                    $anoVal = (int)date('Y', strtotime($registro->fecha));
                }
                $anoVal = $anoVal ?: 2026;
                $mesVal = $mesVal ?: 'ENERO';

                // Iterar diagnósticos 1 a 20
                for ($i = 1; $i <= 20; $i++) {
                    $diagVal = $registro->{"diagnostico_$i"};
                    $codVal = $registro->{"cod_$i"};
                    
                    if ((!empty($diagVal) && $diagVal !== '0') || (!empty($codVal) && $codVal !== '0')) {
                        $condVal = $registro->{"cond_$i"};
                        $hasValidDx = true;
                        
                        $dataToInsert[] = [
                            'id' => $registro->id . '_' . $i,
                            'registro_id' => $registro->id,
                            'diag_index' => $i,
                            'ano' => $anoVal,
                            'mes' => $mesVal,
                            'numero' => $registro->numero,
                            'cm' => $registro->cm,
                            'medico' => $registro->medico,
                            'prof' => $registro->prof,
                            'fecha' => $registro->fecha,
                            'se' => $registro->se,
                            'exp' => $registro->exp,
                            'identidad' => $registro->identidad,
                            'nombre_paciente' => $registro->nombre_paciente,
                            'telefono' => $registro->telefono,
                            'fecha_nacimiento' => $registro->fecha_nacimiento,
                            'etnia' => $registro->etnia,
                            'sexo' => $registro->sexo,
                            'edad' => $registro->edad,
                            'tipo' => $registro->tipo,
                            'rango' => $registro->rango,
                            'rango_2' => $registro->rango_2,
                            'rango_3' => $registro->rango_3,
                            'rango_4' => $registro->rango_4,
                            'rango_5' => $registro->rango_5,
                            'cond' => $registro->cond ?: 'N',
                            'cod_col' => $registro->cod_col,
                            'colonia' => $registro->colonia,
                            'cod' => $codVal,
                            'diagnostico' => $diagVal,
                            'cond_diagnostico' => $condVal,
                            'sg' => $registro->sg,
                            'referido_a' => $registro->referido_a,
                            'referido_de' => $registro->referido_de,
                            'pg_emb' => $registro->pg_emb,
                            'jornada' => $registro->jornada,
                            'sm' => $registro->sm,
                            'sg2' => $registro->sg2,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ];
                    }
                }

                // Si por alguna razón no tiene dx 1..7, creamos registro base para conteo de atenciones
                if (!$hasValidDx) {
                    $dataToInsert[] = [
                        'id' => $registro->id . '_1',
                        'registro_id' => $registro->id,
                        'diag_index' => 1,
                        'ano' => $anoVal,
                        'mes' => $mesVal,
                        'numero' => $registro->numero,
                        'cm' => $registro->cm,
                        'medico' => $registro->medico,
                        'prof' => $registro->prof,
                        'fecha' => $registro->fecha,
                        'se' => $registro->se,
                        'exp' => $registro->exp,
                        'identidad' => $registro->identidad,
                        'nombre_paciente' => $registro->nombre_paciente,
                        'telefono' => $registro->telefono,
                        'fecha_nacimiento' => $registro->fecha_nacimiento,
                        'etnia' => $registro->etnia,
                        'sexo' => $registro->sexo,
                        'edad' => $registro->edad,
                        'tipo' => $registro->tipo,
                        'rango' => $registro->rango,
                        'rango_2' => $registro->rango_2,
                        'rango_3' => $registro->rango_3,
                        'rango_4' => $registro->rango_4,
                        'rango_5' => $registro->rango_5,
                        'cond' => $registro->cond ?: 'N',
                        'cod_col' => $registro->cod_col,
                        'colonia' => $registro->colonia,
                        'cod' => null,
                        'diagnostico' => null,
                        'cond_diagnostico' => null,
                        'sg' => $registro->sg,
                        'referido_a' => $registro->referido_a,
                        'referido_de' => $registro->referido_de,
                        'pg_emb' => $registro->pg_emb,
                        'jornada' => $registro->jornada,
                        'sm' => $registro->sm,
                        'sg2' => $registro->sg2,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }

                $processed++;
            }

            if (!empty($dataToInsert)) {
                // Inserción en sub-lotes para evitar límites de placeholders
                foreach (array_chunk($dataToInsert, 250) as $chunk) {
                    DB::table('informes')->insert($chunk);
                    $inserted += count($chunk);
                }
            }

            $bar->advance(count($registros));
        });

        $bar->finish();
        $this->info(PHP_EOL . "Sincronización completada exitosamente. Total registros procesados: {$processed}, filas generadas en informes: {$inserted}");
    }
}
