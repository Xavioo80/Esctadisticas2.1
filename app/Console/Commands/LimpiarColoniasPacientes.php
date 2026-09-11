<?php

namespace App\Console\Commands;

use App\Models\Paciente;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class LimpiarColoniasPacientes extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'pacientes:limpiar-colonias {--dry-run : Ejecutar simulación sin guardar cambios}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Limpia y estandariza los nombres de colonia en la tabla pacientes eliminando direcciones largas y prefijos';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $dryRun = (bool)$this->option('dry-run');

        if ($dryRun) {
            $this->warn("MODO SIMULACIÓN (dry-run): No se guardarán cambios en la base de datos.");
        }

        $this->info("Cargando catálogo oficial de colonias...");
        $oficiales = DB::table('colonias')->pluck('COLONIA')->toArray();
        $catalogoMap = [];
        foreach ($oficiales as $col) {
            $norm = mb_strtoupper(trim($col), 'UTF-8');
            $catalogoMap[$norm] = mb_strtoupper($col, 'UTF-8');
        }

        $pacientes = Paciente::all();
        $total = $pacientes->count();
        $this->info("Analizando {$total} pacientes...");

        $actualizados = 0;
        $bar = $this->output->createProgressBar($total);
        $bar->start();

        $cambiosEjemplo = [];

        DB::beginTransaction();

        try {
            foreach ($pacientes as $p) {
                $original = $p->colonia;
                $limpio = self::limpiarColonia($original, $catalogoMap);

                if ($limpio !== $original) {
                    $actualizados++;
                    if (count($cambiosEjemplo) < 25) {
                        $cambiosEjemplo[] = [
                            'id' => $p->id,
                            'original' => $original,
                            'limpio' => $limpio,
                        ];
                    }

                    if (!$dryRun) {
                        $p->colonia = $limpio;
                        $p->save();
                    }
                }

                $bar->advance();
            }

            if (!$dryRun) {
                DB::commit();
            } else {
                DB::rollBack();
            }

            $bar->finish();
            $this->newLine(2);

            $this->info("¡Proceso completado!");
            $this->info("Total pacientes analizados: {$total}");
            $this->info("Total colonias limpiadas y actualizadas: {$actualizados}");

            if (!empty($cambiosEjemplo)) {
                $this->newLine();
                $this->info("Ejemplos de normalización aplicada:");
                $headers = ['ID', 'Colonia Anterior (Dirección)', 'Colonia Normalizada'];
                $rows = array_map(function ($item) {
                    return [
                        $item['id'],
                        mb_substr($item['original'] ?? '(vacío)', 0, 50),
                        $item['limpio'] ?? '(vacío)'
                    ];
                }, $cambiosEjemplo);
                $this->table($headers, $rows);
            }

            return Command::SUCCESS;
        } catch (\Throwable $e) {
            DB::rollBack();
            $this->error("Error al limpiar colonias: " . $e->getMessage());
            return Command::FAILURE;
        }
    }

    /**
     * Función pura para limpiar nombres de colonias y extraer solo la colonia
     */
    public static function limpiarColonia(?string $raw, array $catalogoMap = []): ?string
    {
        if ($raw === null || trim($raw) === '' || trim($raw) === '-') {
            return $raw;
        }

        $str = mb_strtoupper(trim($raw), 'UTF-8');
        $str = trim(preg_replace('/\s+/', ' ', str_replace(['"', "'"], '', $str)));

        // 1. Si viene estructurado con comas como "DEPTO, MPIO, COLONIA/ALDEA, DETALLE"
        if (str_contains($str, ',')) {
            $partes = array_map('trim', explode(',', $str));
            $numPartes = count($partes);

            if ($numPartes >= 3) {
                $aldeaCol = $partes[2];
                $detalle = $partes[3] ?? '';

                // Si la parte 2 contiene un nombre real y no es "0" ni un número
                if ($aldeaCol !== '0' && $aldeaCol !== '' && strlen($aldeaCol) >= 3 && !is_numeric($aldeaCol)) {
                    $str = $aldeaCol;
                } elseif (!empty($detalle) && $detalle !== '0') {
                    $encontrado = false;
                    foreach ($catalogoMap as $normCol => $oficialCol) {
                        if (strlen($normCol) >= 4 && str_contains($detalle, $normCol)) {
                            $str = $oficialCol;
                            $encontrado = true;
                            break;
                        }
                    }
                    if (!$encontrado) {
                        $posMololoa = mb_strpos($detalle, 'MOLOLO');
                        $posQuebrachito = mb_strpos($detalle, 'QUEBRACHIT');
                        if ($posMololoa !== false && $posQuebrachito !== false) {
                            $str = ($posMololoa < $posQuebrachito) ? 'MOLOLOA' : 'QUEBRACHITOS';
                        } elseif ($posMololoa !== false) {
                            $str = 'MOLOLOA';
                        } elseif ($posQuebrachito !== false) {
                            $str = 'QUEBRACHITOS';
                        } elseif (str_contains($detalle, 'BUENOS AIRES') || str_contains($detalle, 'BAO')) {
                            $str = 'BAO';
                        } elseif (str_contains($detalle, 'BETANIA')) {
                            $str = 'BETANIA';
                        } elseif (str_contains($detalle, 'ORLICA')) {
                            $str = 'ORLICA';
                        } else {
                            $cleanedDetalle = preg_replace('/(\bDOS\b|\bUNA\b|\b1\b|\b2\b)?\s*\b(CUADRA|CUADRAS|CASA|CASA-|SECTOR|BLOQUE|PULPERIA|IGLESIA|FRENTE|CONTIGUO|AL SUR|AL NORTE|POR BAJO|KM|CARRETERA)\b.*/i', '', $detalle);
                            $cleanedDetalle = trim(preg_replace('/[^A-ZÁÉÍÓÚÑ0-9\s]/', '', $cleanedDetalle));
                            if (strlen($cleanedDetalle) >= 3) {
                                $str = $cleanedDetalle;
                            } else {
                                $str = $partes[1] ?: $partes[0];
                            }
                        }
                    }
                } else {
                    $str = $partes[1] ?: $partes[0];
                }
            } elseif ($numPartes === 2) {
                if ($partes[1] !== '0' && $partes[1] !== '' && !is_numeric($partes[1])) {
                    $str = $partes[1];
                } else {
                    $str = $partes[0];
                }
            }
        }

        // 2. Quitar prefijos comunes ("COLONIA ", "COL. ", "COL ", "COLONI ", "COLON IA ", "BARRIO ", "BO. ", "B° ", "RESIDENCIAL ", "RES. ", "ALDEA ")
        $str = preg_replace('/^(COLONIA|COLONI|COLON\s+IA|COL\.|COL\,|COL|BARRIO|BO\.|B\°|RESIDENCIAL|RES\.|ALDEA)\s+/i', '', $str);
        $str = trim(preg_replace('/\s+/', ' ', $str));

        // 3. Mapeos y correcciones directas conocidas
        $mapeosDirectos = [
            'BUENOS AIRES DE ORIENTE' => 'BAO',
            'BUENOS AIRES ORIENTE' => 'BAO',
            'BUENOS AIRES' => 'BAO',
            'B.A.O.' => 'BAO',
            'B.A.O' => 'BAO',
            'BAO' => 'BAO',
            'LA SOSA' => 'SOSA',
            'LA TRAVESIA' => 'TRAVESIA',
            'LA ESPERANZA' => 'ESPERANZA',
            'LA TRINIDAD' => 'TRINIDAD',
            'ERA NO. 1' => 'LA ERA',
            'ERA NO 1' => 'LA ERA',
            'LA ERA NO. 1' => 'LA ERA',
            'LA ERA NO 1' => 'LA ERA',
            'LA ERA ORIENTAL' => 'LA ERA',
            'LOS QUEBRACHITOS' => 'QUEBRACHITOS',
            'QUEBRACHITO' => 'QUEBRACHITOS',
            'MOLOLO' => 'MOLOLOA',
            'STA. MARIA' => 'STA. MARIA',
            'SANTA MARIA' => 'STA. MARIA',
            'EL SITIO' => 'SITIO',
            'EL MANCHEN' => 'EL MANCHEN',
            'EEUU' => 'ESTADOS UNIDOS',
            'VILLA CENTROAMERICANA' => 'CENTROAMERICANA',
            'CENTRO AMERICANA' => 'CENTROAMERICANA',
            'RES. CENTROAMERICANA' => 'CENTROAMERICANA',
            'RES. MAYA' => 'RES MAYA',
            'MODESTO RODAS' => 'MODESTO RODAS ALVARADO',
            'MODESTO RODAS ALVARADO' => 'MODESTO RODAS ALVARADO',
            'SAN MIGUEL FRENTE' => 'SAN MIGUEL',
            'ALTOS DE LA SAN MIGUEL' => 'SAN MIGUEL',
            'ANEXO DE LA FRATERNIDAD' => 'COL. ANEXO DE LA FRATERNIDAD',
            'SANTA ISABEL' => 'COL. SANTA ISABEL',
            '30 DE NOVIEMBRE' => '30 DE NOVIEMBRE',
            '28 DE MARZO' => '28 DE MARZO',
            '13 DE JULIO' => '13 DE JULIO',
            'BRISAS DEL VALLE' => 'BRISAS DEL VALLE',
            'ALTOS DE LA SOSA' => 'ALTOS DE LA SOSA',
            'NUEVA ERA' => 'NUEVA ERA',
            'AGUA BLANCA' => 'AGUA BLANCA',
            'LAS TABLAS' => 'LAS TABLAS',
            'ZARAHEMLA' => 'RES ZARAHEMLA',
            'RES. ZARAHEMLA' => 'RES ZARAHEMLA',
            'OTROS' => 'OTROS',
            'HATO DE ENMEDIO SECT VIII' => 'HATO DE ENMEDIO',
            'BUENO AIRES DE ORIENTE' => 'BUENOS AIRES DE ORIENTE',
            'SANTA ANITA O QUEBRACH' => 'QUEBRACHITOS',
        ];

        foreach ($mapeosDirectos as $key => $target) {
            if ($str === $key || str_starts_with($str, $key . ' ')) {
                $str = $target;
                break;
            }
        }

        // 4. Coincidencias con catálogo oficial
        foreach ($catalogoMap as $normCol => $oficialCol) {
            if ($str === $normCol) {
                return $oficialCol;
            }
        }

        foreach ($catalogoMap as $normCol => $oficialCol) {
            if (strlen($normCol) >= 5 && (str_contains($str, $normCol) || str_contains($normCol, $str))) {
                return $oficialCol;
            }
        }

        // 5. Limpieza de sufijos detallados de casa, bloque, etc.
        $str = preg_replace('/\s+(CASA\s*\d+|BLOQUE\s*[A-Z0-9]+|SECTOR\s*[A-Z0-9]+|CALLE\s+PRINCIPAL|FTE|FRENTE|PULPERIA|DOS CUADRAS|1 CUADRA|MEDIA CUADRA).*/i', '', $str);
        $str = trim(preg_replace('/[^A-ZÁÉÍÓÚÑ0-9\s\.\-]/', '', $str));

        return $str ?: null;
    }
}
