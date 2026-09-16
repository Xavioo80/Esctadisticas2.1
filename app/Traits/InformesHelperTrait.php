<?php

namespace App\Traits;

use App\Models\Informe;
use App\Models\RegistroGlobal;

trait InformesHelperTrait
{
    /**
     * Normaliza una cadena para comparaciones: mayúsculas, sin tildes, sin espacios, sin símbolos innecesarios
     */
    private function normalizeForMatch($string): string
    {
        if (empty($string))
            return '';
        
        // Convertir a mayúsculas
        $string = mb_strtoupper((string)$string, 'UTF-8');
        
        // Quitar acentos
        $string = str_replace(
            ['Á', 'É', 'Í', 'Ó', 'Ú', 'Ü', 'Ñ'],
            ['A', 'E', 'I', 'O', 'U', 'U', 'N'],
            $string
        );
        
        // Quitar espacios y algunos símbolos de puntuación (.,;()[])
        // Pero mantenemos + y - para casos como TAMIZAJE (+) o rangos X60-X69
        $string = preg_replace('/[\s\.,;\(\)\[\]]/', '', $string);
        
        return $string;
    }

    /**
     * Helper para obtener años/meses disponibles en la tabla de informes
     */
    private function getAnosMesesDisponiblesInformes(): array
    {
        $currentYear = (int)date('Y');
        $anos = $this->getAnosDisponibles();
        $anoDefault = $anos->contains($currentYear) ? $currentYear : ($anos->first() ?? $currentYear);

        $mesMap = [
            1 => 'ENERO', 2 => 'FEBRERO', 3 => 'MARZO',
            4 => 'ABRIL', 5 => 'MAYO', 6 => 'JUNIO',
            7 => 'JULIO', 8 => 'AGOSTO', 9 => 'SEPTIEMBRE',
            10 => 'OCTUBRE', 11 => 'NOVIEMBRE', 12 => 'DICIEMBRE',
        ];

        $meses = $this->getMesesDisponibles($anoDefault)->toArray();
        if (empty($meses) && $anoDefault == $currentYear) {
            $meses = [$mesMap[(int)date('n')]];
        }

        $mesDefault = !empty($meses)
            ? end($meses)
            : ($anoDefault == $currentYear ? $mesMap[(int)date('n')] : 'ENERO');
        reset($meses);

        return compact('anos', 'anoDefault', 'meses', 'mesDefault');
    }

    public function getJornadasDisponibles(): \Illuminate\Support\Collection
    {
        return \Illuminate\Support\Facades\Cache::remember('rg_distinct_jornadas', 1800, function() {
            return RegistroGlobal::distinct()
                ->whereNotNull('jornada')
                ->where('jornada', '!=', '')
                ->orderBy('jornada')
                ->pluck('jornada');
        });
    }

    public function getProfesionesDisponibles(): \Illuminate\Support\Collection
    {
        return \Illuminate\Support\Facades\Cache::remember('rg_distinct_profesiones', 1800, function() {
            return RegistroGlobal::distinct()
                ->whereNotNull('prof')
                ->where('prof', '!=', '')
                ->orderBy('prof')
                ->pluck('prof');
        });
    }

    public function getAnosDisponibles(): \Illuminate\Support\Collection
    {
        return \Illuminate\Support\Facades\Cache::remember('rg_distinct_anos', 1800, function() {
            $currentYear = (int)date('Y');
            $dbAnos = RegistroGlobal::distinct()
                ->whereNotNull('ano')
                ->where('ano', '>', 1900)
                ->orderBy('ano', 'desc')
                ->pluck('ano')
                ->toArray();
            
            $rangeAnos = range($currentYear - 4, $currentYear + 5);
            $anos = collect(array_unique(array_merge($dbAnos, $rangeAnos)))->sortDesc()->values();
            return $anos->isEmpty() ? collect([$currentYear]) : $anos;
        });
    }

    public function getMesesDisponibles($ano): \Illuminate\Support\Collection
    {
        $mesMap = [
            'ENERO' => 1, 'FEBRERO' => 2, 'MARZO' => 3, 'ABRIL' => 4, 'MAYO' => 5, 'JUNIO' => 6,
            'JULIO' => 7, 'AGOSTO' => 8, 'SEPTIEMBRE' => 9, 'OCTUBRE' => 10, 'NOVIEMBRE' => 11, 'DICIEMBRE' => 12
        ];
        return \Illuminate\Support\Facades\Cache::remember("rg_distinct_meses_{$ano}", 1800, function() use ($ano, $mesMap) {
            $raw = RegistroGlobal::where('ano', $ano)
                ->whereNotNull('mes')
                ->where('mes', '!=', '')
                ->distinct()
                ->pluck('mes')
                ->toArray();
            return collect($raw)->filter()->map(fn($m) => strtoupper(trim($m ?? '')))
                ->unique()
                ->sort(fn($a, $b) => ($mesMap[$a] ?? 0) <=> ($mesMap[$b] ?? 0))
                ->values();
        });
    }

    public function resolverUltimoAnoConDatos(): int
    {
        return \Illuminate\Support\Facades\Cache::remember('rg_latest_ano_with_data', 1800, function() {
            $dbAno = RegistroGlobal::whereNotNull('ano')
                ->where('ano', '>', 1900)
                ->whereNotNull('mes')
                ->where('mes', '!=', '')
                ->max('ano');

            return (int)($dbAno ?: date('Y'));
        });
    }

    /**
     * Resuelve el mes por defecto cuando no se recibe ninguno (último mes con datos para el año).
     *
     * @param  string $ano   Año a resolver
     * @param  bool   $useRG Si true, usa RegistroGlobal en lugar de Informe
     */
    public function resolverMesPorDefecto(string $ano, bool $useRG = true): string
    {
        $mesMap = [
            1 => 'ENERO', 2 => 'FEBRERO', 3 => 'MARZO',
            4 => 'ABRIL', 5 => 'MAYO', 6 => 'JUNIO',
            7 => 'JULIO', 8 => 'AGOSTO', 9 => 'SEPTIEMBRE',
            10 => 'OCTUBRE', 11 => 'NOVIEMBRE', 12 => 'DICIEMBRE',
        ];
        $mesOrder = [
            'DICIEMBRE' => 12, 'NOVIEMBRE' => 11, 'OCTUBRE' => 10,
            'SEPTIEMBRE' => 9, 'AGOSTO' => 8, 'JULIO' => 7,
            'JUNIO' => 6, 'MAYO' => 5, 'ABRIL' => 4,
            'MARZO' => 3, 'FEBRERO' => 2, 'ENERO' => 1
        ];
        $currentMonth = $mesMap[(int)date('n')];

        /** @var \Illuminate\Database\Eloquent\Model $modelClass */
        $modelClass = $useRG ? RegistroGlobal::class : Informe::class;

        // Obtener meses únicos con datos para el año (Ultra rápido vía distinct)
        $meses = $modelClass::where('ano', $ano)
            ->whereNotNull('mes')
            ->where('mes', '!=', '')
            ->distinct()
            ->pluck('mes')
            ->toArray();

        if (empty($meses) && !$useRG) {
            $meses = RegistroGlobal::where('ano', $ano)
                ->whereNotNull('mes')
                ->where('mes', '!=', '')
                ->distinct()
                ->pluck('mes')
                ->toArray();
        }

        if (!empty($meses)) {
            $latestMonth = null;
            $maxScore = -1;
            foreach ($meses as $m) {
                $upper = strtoupper(trim($m));
                $score = $mesOrder[$upper] ?? -1;
                if ($score > $maxScore) {
                    $maxScore = $score;
                    $latestMonth = $upper;
                }
            }
            if ($latestMonth) {
                return $latestMonth;
            }
        }

        return $currentMonth;
    }

    public function resolveColumnaProfesion($prof, $medico = '', bool $force = false): ?int
    {
        $prof = strtoupper(trim((string)$prof));
        $medico = strtoupper(trim((string)$medico));

        $mapping = [
            'ENFERMERAS AUXILIARES' => 1,
            'ENFERMERA AUXILIAR' => 1,
            'AUXILIAR DE ENFERMERIA' => 1,
            'AUXILIAR DE ENFERMERÍA' => 1,
            'LICENCIADA EN ENFERMERIA' => 2,
            'LICENCIADAS EN ENFERMERIA' => 2,
            'LICENCIADA EN ENFERMERÍA' => 2,
            'LICENCIADAS EN ENFERMERÍA' => 2,
            'ENFERMERA PROFESIONAL' => 2,
            'NUTRICION' => 2,
            'NUTRICIÓN' => 2,
            'LICENCIADA EN NUTRICION' => 2,
            'LICENCIADAS EN NUTRICION' => 2,
            'LICENCIADA EN NUTRICIÓN' => 2,
            'LICENCIADAS EN NUTRICIÓN' => 2,
            'NUTRICIONISTA' => 2,
            'PSICOLOGIA' => 2,
            'PSICOLOGÍA' => 2,
            'PSICOLOGO' => 2,
            'PSICÓLOGO' => 2,
            'SALUD MENTAL' => 2,
            'MEDICO GENERAL' => 3,
            'MÉDICO GENERAL' => 3,
            'MEDICO ASISTENCIAL' => 3,
            'MÉDICO ASISTENCIAL' => 3,
            'MEDICO EN SERVICIO SOCIAL' => 3,
            'MÉDICO EN SERVICIO SOCIAL' => 3,
            'MEDICO SERVICIO SOCIAL' => 3,
            'MÉDICO SERVICIO SOCIAL' => 3,
            'MEDICO GENERAL.' => 3,
            'MÉDICO GENERAL.' => 3,
            'MEDICO ESPECIALISTA' => 4,
            'MÉDICO ESPECIALISTA' => 4,
            'PSIQUIATRA' => 4,
            'PSIQUIATRIA' => 4,
            'PSIQUIATRÍA' => 4,
            'PEDIATRA' => 4,
            'PEDIATRIA' => 4,
            'PEDIATRÍA' => 4,
            'GINECOLOGIA' => 4,
            'GINECOLOGÍA' => 4,
            'GINECOLOGO' => 4,
            'GINECÓLOGO' => 4,
            'GINECOOBSTETRA' => 4,
            'GINECO OBSTETRA' => 4,
            'GINECO-OBSTETRA' => 4,
            'G.O.' => 4,
        ];
        $omitir = [
            'TRABAJO SOCIAL', 'ODONTOLOGIA', 'ODONTOLOGÍA',
            'CONSEJERIA', 'CONSEJERÍA', 'CONSEJERIAS', 'CONSEJERÍAS',
            'PSICOLOGIA', 'PSICOLOGÍA', 'PSICOLOGO', 'PSICÓLOGO',
            'NUTRICION', 'NUTRICIÓN', 'LICENCIADA EN NUTRICION', 'LICENCIADAS EN NUTRICION', 'LICENCIADA EN NUTRICIÓN', 'LICENCIADAS EN NUTRICIÓN', 'NUTRICIONISTA',
            'FARMACIA', 'LABORATORIO'
        ];

        if (!$force && in_array($prof, $omitir)) {
            return null;
        }

        if (isset($mapping[$prof])) {
            return $mapping[$prof];
        }

        // Si el nombre del médico contiene prefijo de especialista
        if (str_contains($medico, 'GINECOL') || str_contains($medico, 'PEDIATR') || str_contains($medico, 'PSIQUIAT') || str_contains($medico, 'ESPECIALISTA') || str_starts_with($medico, 'G.O.')) {
            return 4;
        }

        // Chequeos por subcadena en la profesión
        if (str_contains($prof, 'AUXILIAR')) return 1;
        if (str_contains($prof, 'ENFERMER') || str_contains($prof, 'LICENCIAD')) return 2;
        if ($prof === 'MEDICO GENERAL' || $prof === 'MÉDICO GENERAL' || str_contains($prof, 'GENERAL') || str_contains($prof, 'ASISTENCIAL') || str_contains($prof, 'SERVICIO SOCIAL')) return 3;
        if (str_contains($prof, 'ESPECIALISTA') || str_contains($prof, 'PSIQUIATR') || str_contains($prof, 'GINECOL') || str_contains($prof, 'PEDIATR') || str_contains($prof, 'OBSTETR')) return 4;

        if (!$force && in_array($prof, $omitir)) return null;

        return 3;
    }

    public function aplicarFiltroProfesion($query, ?string $profFilter)
    {
        if (empty($profFilter) || $profFilter === 'TODAS') {
            return $query;
        }

        $profUpper = strtoupper(trim($profFilter));

        // 0. Conjunto AT2-R N (Solo Médicos Generales, Licenciadas en Enfermería, Auxiliares de Enfermería y Especialistas - Omitiendo Consejerías, Psicología y Nutrición)
        if (in_array($profUpper, ['SOLO_AT2RN', 'CONJUNTO_AT2R', 'CLINICOS', 'MEDICOS_Y_ENFERMERIA', 'PERSONAL_AT2R', 'GENERALES_LICENCIADAS_AUXILIARES_ESPECIALISTAS'])) {
            return $query->where(function($q) {
                $q->whereIn('prof', [
                    // Col 1: Auxiliares de Enfermería
                    'ENFERMERAS AUXILIARES', 'ENFERMERA AUXILIAR', 'AUXILIAR DE ENFERMERIA', 'AUXILIAR DE ENFERMERÍA',
                    // Col 2: Licenciadas en Enfermería (solo enfermería profesional)
                    'LICENCIADA EN ENFERMERIA', 'LICENCIADAS EN ENFERMERIA', 'LICENCIADA EN ENFERMERÍA', 'LICENCIADAS EN ENFERMERÍA',
                    'ENFERMERA PROFESIONAL',
                    // Col 3: Médicos Generales
                    'MEDICO GENERAL', 'MÉDICO GENERAL', 'MEDICO ASISTENCIAL', 'MÉDICO ASISTENCIAL',
                    'MEDICO EN SERVICIO SOCIAL', 'MÉDICO EN SERVICIO SOCIAL', 'MEDICO SERVICIO SOCIAL', 'MÉDICO SERVICIO SOCIAL',
                    'MEDICO GENERAL.', 'MÉDICO GENERAL.',
                    // Col 4: Especialistas
                    'MEDICO ESPECIALISTA', 'MÉDICO ESPECIALISTA', 'PSIQUIATRA', 'PSIQUIATRIA', 'PSIQUIATRÍA',
                    'PEDIATRA', 'PEDIATRIA', 'PEDIATRÍA', 'GINECOLOGIA', 'GINECOLOGÍA', 'GINECOLOGO', 'GINECÓLOGO',
                    'GINECOOBSTETRA', 'GINECO OBSTETRA', 'GINECO-OBSTETRA', 'G.O.'
                ])->orWhere(function($subQ) {
                    $subQ->where(function($sq) {
                        $sq->where('prof', 'like', '%MEDIC%')
                           ->orWhere('prof', 'like', '%MÉDIC%')
                           ->orWhere('prof', 'like', '%ENFERMER%')
                           ->orWhere('prof', 'like', '%AUXILIAR%')
                           ->orWhere('prof', 'like', '%LICENCIAD%')
                           ->orWhere('prof', 'like', '%PEDIATR%')
                           ->orWhere('prof', 'like', '%GINECOL%')
                           ->orWhere('prof', 'like', '%PSIQUIAT%');
                    })->where('prof', 'not like', '%NUTRICI%')
                      ->where('prof', 'not like', '%PSICOLOG%')
                      ->where('prof', 'not like', '%CONSEJER%');
                });
            })->whereNotIn('prof', [
                'CONSEJERIA', 'CONSEJERÍA', 'CONSEJERIAS', 'CONSEJERÍAS',
                'PSICOLOGIA', 'PSICOLOGÍA', 'PSICOLOGO', 'PSICÓLOGO',
                'NUTRICION', 'NUTRICIÓN', 'LICENCIADA EN NUTRICION', 'LICENCIADAS EN NUTRICION', 'LICENCIADA EN NUTRICIÓN', 'LICENCIADAS EN NUTRICIÓN', 'NUTRICIONISTA',
                'TRABAJO SOCIAL', 'ODONTOLOGIA', 'ODONTOLOGÍA', 'FARMACIA', 'LABORATORIO'
            ]);
        }

        // 1. Grupos / Columnas individuales del AT2-R
        if (in_array($profUpper, ['COL_1', 'AUXILIARES', 'GRUPO_AUXILIARES', 'ENFERMERAS_AUXILIARES', 'ENFERMERIA_AUXILIAR'])) {
            return $query->where(function($q) {
                $q->whereIn('prof', [
                    'ENFERMERAS AUXILIARES', 'ENFERMERA AUXILIAR', 'AUXILIAR DE ENFERMERIA', 'AUXILIAR DE ENFERMERÍA'
                ])->orWhere('prof', 'like', '%AUXILIAR%');
            });
        }

        if (in_array($profUpper, ['COL_2', 'LICENCIADAS', 'GRUPO_LICENCIADAS', 'ENFERMERIA_PROFESIONAL', 'PROFESIONAL'])) {
            return $query->where(function($q) {
                $q->whereIn('prof', [
                    'LICENCIADA EN ENFERMERIA', 'LICENCIADAS EN ENFERMERIA', 'LICENCIADA EN ENFERMERÍA', 'LICENCIADAS EN ENFERMERÍA',
                    'ENFERMERA PROFESIONAL', 'NUTRICION', 'NUTRICIÓN', 'LICENCIADA EN NUTRICION', 'LICENCIADAS EN NUTRICION',
                    'LICENCIADA EN NUTRICIÓN', 'LICENCIADAS EN NUTRICIÓN', 'NUTRICIONISTA', 'PSICOLOGIA', 'PSICOLOGÍA',
                    'PSICOLOGO', 'PSICÓLOGO', 'CONSEJERIA', 'CONSEJERÍA', 'SALUD MENTAL'
                ])->orWhere('prof', 'like', '%LICENCIAD%')
                  ->orWhere('prof', 'like', '%NUTRICI%')
                  ->orWhere('prof', 'like', '%PSICOLOG%')
                  ->orWhere('prof', 'like', '%CONSEJER%');
            });
        }

        if (in_array($profUpper, ['COL_3', 'GENERALES', 'MEDICOS_GENERALES', 'GRUPO_GENERALES', 'MEDICO_GENERAL'])) {
            return $query->where(function($q) {
                $q->whereIn('prof', [
                    'MEDICO GENERAL', 'MÉDICO GENERAL', 'MEDICO ASISTENCIAL', 'MÉDICO ASISTENCIAL',
                    'MEDICO EN SERVICIO SOCIAL', 'MÉDICO EN SERVICIO SOCIAL', 'MEDICO SERVICIO SOCIAL', 'MÉDICO SERVICIO SOCIAL',
                    'MEDICO GENERAL.', 'MÉDICO GENERAL.'
                ])->orWhere('prof', 'like', '%GENERAL%')
                  ->orWhere('prof', 'like', '%ASISTENCIAL%')
                  ->orWhere('prof', 'like', '%SERVICIO SOCIAL%');
            });
        }

        if (in_array($profUpper, ['COL_4', 'ESPECIALISTAS', 'MEDICOS_ESPECIALISTAS', 'GRUPO_ESPECIALISTAS'])) {
            $col123 = [
                'ENFERMERAS AUXILIARES', 'ENFERMERA AUXILIAR', 'AUXILIAR DE ENFERMERIA', 'AUXILIAR DE ENFERMERÍA',
                'LICENCIADA EN ENFERMERIA', 'LICENCIADAS EN ENFERMERIA', 'LICENCIADA EN ENFERMERÍA', 'LICENCIADAS EN ENFERMERÍA',
                'ENFERMERA PROFESIONAL', 'NUTRICION', 'NUTRICIÓN', 'LICENCIADA EN NUTRICION', 'LICENCIADAS EN NUTRICION',
                'LICENCIADA EN NUTRICIÓN', 'LICENCIADAS EN NUTRICIÓN', 'NUTRICIONISTA', 'PSICOLOGIA', 'PSICOLOGÍA',
                'PSICOLOGO', 'PSICÓLOGO', 'CONSEJERIA', 'CONSEJERÍA', 'SALUD MENTAL',
                'MEDICO GENERAL', 'MÉDICO GENERAL', 'MEDICO ASISTENCIAL', 'MÉDICO ASISTENCIAL',
                'MEDICO EN SERVICIO SOCIAL', 'MÉDICO EN SERVICIO SOCIAL', 'MEDICO SERVICIO SOCIAL', 'MÉDICO SERVICIO SOCIAL',
                'MEDICO GENERAL.', 'MÉDICO GENERAL.',
                'TRABAJO SOCIAL', 'ODONTOLOGIA', 'ODONTOLOGÍA'
            ];
            return $query->whereNotIn('prof', $col123);
        }

        // 2. Profesión individual específica
        return $query->where('prof', $profFilter);
    }

    public function cleanDiag($str): string
    {
        $s = strtoupper(trim((string)$str));
        return str_replace(['Á','É','Í','Ó','Ú','Ñ','Ü'], ['A','E','I','O','U','N','U'], $s);
    }

    /**
     * Resuelve los años y meses seleccionados a partir de los inputs de request.
     * Soporta selección de años múltiples, períodos/meses por separado y rangos de fechas personalizadas.
     */
    public function resolverFiltrosPeriodoYAnos(\Illuminate\Http\Request $request, $anosDisponibles = [], $defaultAno = null, $defaultMes = 'ENERO'): array
    {
        $defaultAno = $defaultAno ?: date('Y');
        $anosDisponiblesArray = is_array($anosDisponibles) ? $anosDisponibles : (is_object($anosDisponibles) && method_exists($anosDisponibles, 'toArray') ? $anosDisponibles->toArray() : (array)$anosDisponibles);

        // 0. Resolver Fechas Personalizadas (fecha_inicio y fecha_fin)
        $fechaInicio = $request->input('fecha_inicio');
        $fechaFin = $request->input('fecha_fin');
        $fechaInicio = !empty($fechaInicio) ? trim((string)$fechaInicio) : null;
        $fechaFin = !empty($fechaFin) ? trim((string)$fechaFin) : null;
        $isFecha = (!empty($fechaInicio) || !empty($fechaFin));

        // 1. Resolver Años (soporta anos[], ano[], ano, years[])
        $anoInput = $request->input('anos', $request->input('ano', $request->input('years')));
        $anosSeleccionados = [];

        if (is_array($anoInput)) {
            $anosSeleccionados = array_values(array_filter($anoInput));
        } elseif (!empty($anoInput)) {
            if (strtoupper($anoInput) === 'TODOS') {
                $anosSeleccionados = $anosDisponiblesArray;
            } elseif (str_contains($anoInput, ',')) {
                $anosSeleccionados = array_values(array_filter(array_map('trim', explode(',', $anoInput))));
            } else {
                $anosSeleccionados = [trim($anoInput)];
            }
        }

        if ($isFecha && empty($anosSeleccionados)) {
            $anosFromDates = [];
            if ($fechaInicio) $anosFromDates[] = (int)date('Y', strtotime($fechaInicio));
            if ($fechaFin) $anosFromDates[] = (int)date('Y', strtotime($fechaFin));
            $anosSeleccionados = array_values(array_unique($anosFromDates));
        }

        if (empty($anosSeleccionados)) {
            $anosSeleccionados = [$defaultAno];
        } else {
            $anosSeleccionados = array_values(array_unique($anosSeleccionados));
        }

        // 2. Resolver Período / Rango / Mes
        $rangoInput = strtoupper(trim((string)$request->input('rango', '')));
        $mesInput = strtoupper(trim((string)$request->input('mes', '')));
        $periodoInput = strtoupper(trim((string)$request->input('periodo', '')));

        if (!empty($rangoInput)) {
            $periodoFinal = $rangoInput;
        } elseif (!empty($mesInput)) {
            $periodoFinal = $mesInput;
        } elseif (!empty($periodoInput)) {
            $periodoFinal = $periodoInput;
        } else {
            $periodoFinal = strtoupper(trim((string)$defaultMes));
        }

        $mesesMap = [
            'ANUAL' => ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
            'TODO_ANO' => ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
            'ANIO' => ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
            'S1' => ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO'],
            'I_SEMESTRE' => ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO'],
            'SEMESTRE_1' => ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO'],
            'S2' => ['JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
            'II_SEMESTRE' => ['JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
            'SEMESTRE_2' => ['JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
            'T1' => ['ENERO', 'FEBRERO', 'MARZO'],
            'I_TRIMESTRE' => ['ENERO', 'FEBRERO', 'MARZO'],
            'TRIMESTRE_1' => ['ENERO', 'FEBRERO', 'MARZO'],
            'T2' => ['ABRIL', 'MAYO', 'JUNIO'],
            'II_TRIMESTRE' => ['ABRIL', 'MAYO', 'JUNIO'],
            'TRIMESTRE_2' => ['ABRIL', 'MAYO', 'JUNIO'],
            'T3' => ['JULIO', 'AGOSTO', 'SEPTIEMBRE'],
            'III_TRIMESTRE' => ['JULIO', 'AGOSTO', 'SEPTIEMBRE'],
            'TRIMESTRE_3' => ['JULIO', 'AGOSTO', 'SEPTIEMBRE'],
            'T4' => ['OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
            'IV_TRIMESTRE' => ['OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
            'TRIMESTRE_4' => ['OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'],
        ];

        $isRango = isset($mesesMap[$periodoFinal]);
        $rangoSeleccionado = $isRango ? $periodoFinal : '';
        $mesSeleccionado = !$isRango ? $periodoFinal : '';

        if (isset($mesesMap[$periodoFinal])) {
            $mesesSeleccionados = $mesesMap[$periodoFinal];
        } else {
            $mesesSeleccionados = [$periodoFinal];
        }

        // Generar todas las variantes de mayúsculas/minúsculas para el whereIn
        $mesesVariantes = [];
        foreach ($mesesSeleccionados as $m) {
            $mesesVariantes[] = strtoupper($m);
            $mesesVariantes[] = strtolower($m);
            $mesesVariantes[] = ucfirst(strtolower($m));
        }
        $mesesVariantes = array_values(array_unique($mesesVariantes));

        // Texto descriptivo del período para el título/subtítulo
        $periodoLabelMap = [
            'ANUAL' => 'Anual (Todo el Año)',
            'S1' => 'I Semestre (Enero - Junio)',
            'S2' => 'II Semestre (Julio - Diciembre)',
            'T1' => 'I Trimestre (Enero - Marzo)',
            'T2' => 'II Trimestre (Abril - Junio)',
            'T3' => 'III Trimestre (Julio - Septiembre)',
            'T4' => 'IV Trimestre (Octubre - Diciembre)',
        ];

        if ($isFecha) {
            if ($fechaInicio && $fechaFin) {
                if ($fechaInicio === $fechaFin) {
                    $periodoLabel = "Fecha: " . date('d/m/Y', strtotime($fechaInicio));
                } else {
                    $periodoLabel = "Del " . date('d/m/Y', strtotime($fechaInicio)) . " al " . date('d/m/Y', strtotime($fechaFin));
                }
            } elseif ($fechaInicio) {
                $periodoLabel = "Desde " . date('d/m/Y', strtotime($fechaInicio));
            } else {
                $periodoLabel = "Hasta " . date('d/m/Y', strtotime($fechaFin));
            }
            $rangoSeleccionado = '';
            $mesSeleccionado = '';
            $isRango = false;
        } else {
            $periodoLabel = $periodoLabelMap[$periodoFinal] ?? ucfirst(strtolower($periodoFinal));
        }

        return [
            'anos' => $anosSeleccionados,
            'meses' => $mesesSeleccionados,
            'mesesVariantes' => $mesesVariantes,
            'periodoInput' => $periodoFinal,
            'periodoLabel' => $periodoLabel,
            'rangoSeleccionado' => $rangoSeleccionado,
            'mesSeleccionado' => $mesSeleccionado,
            'isRango' => $isRango,
            'fechaInicio' => $fechaInicio,
            'fechaFin' => $fechaFin,
            'isFecha' => $isFecha,
        ];
    }
}
