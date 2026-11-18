<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\RegistroGlobal;
use App\Models\Paciente;
use App\Models\ImportacionRegistro;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class EnriquecerPacientesRegistros extends Command
{
    protected $signature = 'registros:enriquecer-pacientes {--ano= : Año específico a procesar (por defecto 2026)} {--todos : Procesar todos los años}';
    protected $description = 'Rellena automáticamente los nombres, identidades (DNI), teléfonos y fechas de nacimiento en blanco de registros_globales cruzando con el catálogo de pacientes e historial de importaciones.';

    public function handle()
    {
        $ano = $this->option('ano') ?: 2026;
        $todos = $this->option('todos');

        $this->info("Buscando registros con datos de paciente en blanco...");

        $query = RegistroGlobal::where(function($q) {
            $q->whereNull('nombre_paciente')->orWhere('nombre_paciente', '');
        })->whereNotNull('exp')->where('exp', '!=', '');

        if (!$todos) {
            $query->where('ano', $ano);
        }

        $total = $query->count();
        $this->info("Total de registros pendientes en registros_globales: {$total}");

        if ($total === 0) {
            $this->info("No hay registros pendientes.");
            return 0;
        }

        $enriched = 0;

        // Procesar en lotes de 200 para optimizar memoria
        $query->chunkById(200, function ($registros) use (&$enriched) {
            foreach ($registros as $row) {
                $cleanExp = trim((string)$row->exp);
                if (empty($cleanExp)) continue;

                // 1. Buscar en tabla Pacientes por expediente
                $p = Paciente::where('expediente', $cleanExp)
                    ->whereNotNull('nombre_completo')
                    ->where('nombre_completo', '!=', '')
                    ->first();

                // 2. Si no está en Pacientes, buscar en ImportacionRegistro
                $ir = null;
                if (!$p) {
                    $ir = ImportacionRegistro::where('expediente', $cleanExp)
                        ->whereNotNull('nombre_paciente')
                        ->where('nombre_paciente', '!=', '')
                        ->first();
                }

                $modificado = false;

                if ($p) {
                    $row->nombre_paciente = $p->nombre_completo;
                    if (empty($row->identidad) && !empty($p->dni)) $row->identidad = $p->dni;
                    if (empty($row->telefono) && !empty($p->telefono)) $row->telefono = $p->telefono;
                    if (empty($row->fecha_nacimiento) && !empty($p->fecha_nacimiento)) $row->fecha_nacimiento = $p->fecha_nacimiento;
                    if (empty($row->sexo) && !empty($p->sexo)) $row->sexo = $p->sexo;
                    if (empty($row->colonia) && !empty($p->colonia)) $row->colonia = $p->colonia;
                    $modificado = true;
                } elseif ($ir) {
                    $row->nombre_paciente = $ir->nombre_paciente;
                    if (empty($row->identidad) && !empty($ir->numero_identidad)) $row->identidad = $ir->numero_identidad;
                    if (empty($row->telefono) && !empty($ir->telefono)) $row->telefono = $ir->telefono;
                    if (empty($row->fecha_nacimiento) && !empty($ir->fecha_nacimiento)) $row->fecha_nacimiento = $ir->fecha_nacimiento;
                    if (empty($row->sexo) && !empty($ir->sexo)) $row->sexo = $ir->sexo;
                    if (empty($row->colonia) && !empty($ir->colonia_normalizada)) $row->colonia = $ir->colonia_normalizada;
                    $modificado = true;
                }

                if ($modificado) {
                    $row->save();
                    $enriched++;
                }
            }
        });

        $this->info("¡Completado! Se enriquecieron {$enriched} registros con éxito.");
        return 0;
    }
}
