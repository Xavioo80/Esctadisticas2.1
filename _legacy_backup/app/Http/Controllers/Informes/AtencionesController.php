<?php

namespace App\Http\Controllers\Informes;

use App\Http\Controllers\Controller;
use App\Models\Informe;
use App\Traits\InformesHelperTrait;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use App\Exports\AtencionesExport;
use Maatwebsite\Excel\Facades\Excel;

class AtencionesController extends Controller
{
    use InformesHelperTrait;

    public function __construct(private \App\Services\RegistroGlobalService $service)
    {
    }

    public function buildReportData(Request $request): array
    {
        $hash = md5(json_encode($request->all()));
        return Cache::remember("atenciones_report_v3_{$hash}", 300, function() use ($request) {
            return $this->computeReportData($request);
        });
    }

    public function index(Request $request)
    {
        if (!$request->ajax() && $request->getQueryString()) {
            return redirect()->route('informes.atenciones');
        }

        $reportData = $this->buildReportData($request);

        if ($request->ajax()) {
            return view('informes.atenciones_content', $reportData);
        }

        return view('informes.atenciones', $reportData);
    }

    private function computeReportData(Request $request): array
    {
        $helperData = $this->getAnosMesesDisponiblesInformes();
        $anos = $helperData['anos'];
        $meses = $helperData['meses'];

        $ano = $request->input('ano', $helperData['anoDefault']);
        $mes = $request->input('mes', '');

        if (empty($mes))
            $mes = $this->resolverMesPorDefecto($ano);

        $jornada = $request->input('jornada', 'TODAS') ?: 'TODAS';
        $profFilter = $request->input('prof', 'TODAS') ?: 'TODAS';
        $search = $request->input('search', 'TODOS') ?: 'TODOS';
        $personal = $request->input('personal', 'MEDICOS') ?: 'MEDICOS';

        $medicoProfs = ['MEDICO GENERAL', 'PEDIATRA', 'GINECOLOGIA', 'PSIQUIATRA', 'MÉDICO GENERAL', 'MEDICO ASISTENCIAL'];
        $otrosProfs = ['CONSEJERIA', 'PSICOLOGIA', 'ENFERMERAS AUXILIARES', 'LICENCIADAS EN ENFERMERIA'];

        $jornadas = Informe::distinct()->whereNotNull('jornada')->where('jornada', '!=', '')->pluck('jornada');
        $profesiones = Informe::distinct()->whereNotNull('prof')->where('prof', '!=', '')->orderBy('prof')->pluck('prof');

        // 1. Obtener medicos que registraron atenciones en el informe
        $nombresInformeQuery = Informe::distinct()
            ->where('ano', $ano)->where('mes', $mes)
            ->whereIn('cond', ['N', 'S'])
            ->whereNotNull('medico')->where('medico', '!=', '');

        if ($jornada && $jornada != 'TODAS') {
            $nombresInformeQuery->where('jornada', $jornada);
        }

        if ($profFilter && $profFilter != 'TODAS') {
            $nombresInformeQuery->where('prof', $profFilter);
        } else {
            $nombresInformeQuery->whereIn('prof', $personal == 'MEDICOS' ? $medicoProfs : $otrosProfs);
        }
        $nombresInforme = $nombresInformeQuery->pluck('medico')->toArray();

        if ($personal == 'MEDICOS') {
            // Incluir todos los médicos activos correspondientes a la jornada (o todos si es TODAS/TOTAL JORNADAS), incluso si no tienen atenciones en el mes
            $medicosMasterQuery = \App\Models\Medico::where('estado', 'activo');
            if ($jornada && $jornada !== 'TODAS' && $jornada !== 'TOTAL JORNADAS') {
                $medicosMasterQuery->where(function($q) use ($jornada, $nombresInforme) {
                    $q->where('JORNADA', $jornada)
                      ->orWhereIn('NOM_MED', $nombresInforme);
                });
            }

            // Excluir profesiones no médicas
            $medicosMasterQuery->where(function($q) {
                $q->where('ESPECIALIDAD', 'NOT LIKE', '%NUTRI%')
                  ->where('ESPECIALIDAD', 'NOT LIKE', '%PSICOL%')
                  ->where('ESPECIALIDAD', 'NOT LIKE', '%ENFERM%')
                  ->where('ESPECIALIDAD', 'NOT LIKE', '%AUXILIAR%')
                  ->where('ESPECIALIDAD', 'NOT LIKE', '%CONSEJ%')
                  ->where('NOMINA', 'NOT LIKE', '%NUTRI%')
                  ->where('NOMINA', 'NOT LIKE', '%PSICOL%')
                  ->where('NOMINA', 'NOT LIKE', '%ENFERM%')
                  ->where('NOMINA', 'NOT LIKE', '%AUXILIAR%')
                  ->where('NOMINA', 'NOT LIKE', '%CONSEJ%')
                  ->where('NOM_MED', 'NOT LIKE', '%NUTRI%')
                  ->where('NOM_MED', 'NOT LIKE', '%PSICOL%')
                  ->where('NOM_MED', 'NOT LIKE', '%ENFERM%')
                  ->where('NOM_MED', 'NOT LIKE', '%AUXILIAR%')
                  ->where('NOM_MED', 'NOT LIKE', '%CONSEJ%');
            });

            $nombresMedicos = $medicosMasterQuery->pluck('NOM_MED')->unique()->values();
        } else {
            $nombresMedicos = collect($nombresInforme)->unique()->sort()->values();
        }

        $query = Informe::query()->where('ano', $ano)->where('mes', $mes);
        if ($jornada && $jornada != 'TODAS')
            $query->where('jornada', $jornada);

        if ($profFilter && $profFilter != 'TODAS') {
            $query->where('prof', $profFilter);
        }
        else {
            $query->whereIn('prof', $personal == 'MEDICOS' ? $medicoProfs : $otrosProfs);
        }

        if (!empty($search) && $search != 'TODOS') {
            is_array($search) ? $query->whereIn('medico', $search) : $query->where('medico', 'LIKE', "%$search%");
        }

        $rawData = $query->whereIn('cond', ['N', 'S'])
            ->select('medico', 'prof', 'fecha', DB::raw('count(DISTINCT registro_id) as total'))
            ->groupBy('medico', 'prof', 'fecha')
            ->orderBy('medico')
            ->get();

        $data = [];
        foreach ($nombresMedicos as $mName) {
            if (!empty($search) && $search != 'TODOS' && $mName !== $search && (!is_array($search) || !in_array($mName, $search))) {
                continue;
            }
            $data[$mName] = ['prof' => 'MÉDICO GENERAL', 'dates' => []];
        }

        foreach ($rawData as $row) {
            $medico = $row->medico ?: 'SIN NOMBRE';
            if (!isset($data[$medico]))
                $data[$medico] = ['prof' => $row->prof, 'dates' => []];
            $f = \Carbon\Carbon::parse($row->fecha);
            $dateStr = $f->format('d/m/Y');
            $data[$medico]['prof'] = $row->prof;
            $data[$medico]['dates'][$dateStr] = $row->total;
        }

        $allMedicos = \App\Models\Medico::all();
        $allMedicosMap = $allMedicos->keyBy(function($m) {
            return trim(strtoupper($m->NOM_MED));
        });
        $monthlyDirectorId = \App\Models\Setting::where('key', "director_medico_id_{$ano}_{$mes}")->value('value')
            ?: \App\Models\Setting::where('key', 'director_medico_id')->value('value');

        $findMedicoObj = function($name) use ($allMedicosMap, $allMedicos) {
            $cleaned = trim(strtoupper($name));
            if ($allMedicosMap->has($cleaned)) {
                return $allMedicosMap->get($cleaned);
            }
            $normalized = preg_replace('/\s+/', ' ', $cleaned);
            foreach ($allMedicos as $m) {
                $mNorm = preg_replace('/\s+/', ' ', trim(strtoupper($m->NOM_MED)));
                if ($mNorm === $normalized || str_contains($mNorm, $normalized) || str_contains($normalized, $mNorm)) {
                    return $m;
                }
            }
            return null;
        };

        $jornadaOrder = [
            'MATUTINA' => 1,
            'VESPERTINA' => 2,
            'FIN DE SEMANA' => 3,
        ];

        $sortMedicosFunction = function ($nameA, $nameB) use ($findMedicoObj, $monthlyDirectorId, $jornadaOrder) {
            $medA = $findMedicoObj($nameA);
            $medB = $findMedicoObj($nameB);

            $pA = $medA ? $this->getDoctorPriority($medA, $monthlyDirectorId) : 90;
            $pB = $medB ? $this->getDoctorPriority($medB, $monthlyDirectorId) : 90;

            if ($pA !== $pB) {
                return $pA <=> $pB;
            }

            // Para Médicos Generales (Grupo 3), ordenar por Jornada (Matutina -> Vespertina -> Fin de Semana)
            if ($pA === 3) {
                $jornA = strtoupper(trim($medA->JORNADA ?? ''));
                $jornB = strtoupper(trim($medB->JORNADA ?? ''));
                $jOrdA = $jornadaOrder[$jornA] ?? 99;
                $jOrdB = $jornadaOrder[$jornB] ?? 99;

                if ($jOrdA !== $jOrdB) {
                    return $jOrdA <=> $jOrdB;
                }
            }

            // Mismo grupo/jornada: ordenar por correlativo COD_MED / id
            $codA = ($medA && is_numeric($medA->COD_MED)) ? (int)$medA->COD_MED : ($medA ? (int)$medA->id : 9999);
            $codB = ($medB && is_numeric($medB->COD_MED)) ? (int)$medB->COD_MED : ($medB ? (int)$medB->id : 9999);

            if ($codA !== $codB) {
                return $codA <=> $codB;
            }

            return strcmp($nameA, $nameB);
        };

        if ($personal == 'MEDICOS') {
            uksort($data, $sortMedicosFunction);
            $nombresMedicos = $nombresMedicos->sort($sortMedicosFunction)->values();
        }

        $mesesNumericos = [
            'ENERO' => 1, 'FEBRERO' => 2, 'MARZO' => 3, 'ABRIL' => 4,
            'MAYO' => 5, 'JUNIO' => 6, 'JULIO' => 7, 'AGOSTO' => 8,
            'SEPTIEMBRE' => 9, 'OCTUBRE' => 10, 'NOVIEMBRE' => 11, 'DICIEMBRE' => 12
        ];
        $mesNum = $mesesNumericos[strtoupper($mes)] ?? 1;
        $daysInMonth = \Carbon\Carbon::create($ano, $mesNum, 1)->daysInMonth;

        $headers = [];
        $fechasObjs = [];
        for ($d = 1; $d <= $daysInMonth; $d++) {
            $f = \Carbon\Carbon::create($ano, $mesNum, $d);
            $dateStr = $f->format('d/m/Y');
            $headers[] = $dateStr;
            $fechasObjs[] = ['fecha' => $dateStr, 'obj' => $f];
        }

        return compact(
            'anos', 'meses', 'jornadas', 'profesiones', 'nombresMedicos',
            'ano', 'mes', 'jornada', 'profFilter', 'search', 'personal',
            'data', 'headers', 'fechasObjs'
        );
    }

    public function export(Request $request)
    {
        $ano = $request->input('ano', date('Y'));
        $mes = $request->input('mes', '');
        if (empty($mes)) {
            $mes = $this->resolverMesPorDefecto($ano);
        }
        
        $jornada = $request->input('jornada', 'TODAS');
        $profFilter = $request->input('prof', 'TODAS');
        $search = $request->input('search', 'TODOS');
        $personal = $request->input('personal', 'MEDICOS');

        $medicoProfs = ['MEDICO GENERAL', 'PEDIATRA', 'GINECOLOGIA', 'PSIQUIATRA', 'MÉDICO GENERAL', 'MEDICO ASISTENCIAL'];
        $otrosProfs = ['CONSEJERIA', 'PSICOLOGIA', 'ENFERMERAS AUXILIARES', 'LICENCIADAS EN ENFERMERIA'];

        // 1. Obtener medicos que registraron atenciones en el informe
        $nombresInformeQuery = Informe::distinct()
            ->where('ano', $ano)->where('mes', $mes)
            ->whereIn('cond', ['N', 'S'])
            ->whereNotNull('medico')->where('medico', '!=', '');

        if ($jornada && $jornada != 'TODAS') {
            $nombresInformeQuery->where('jornada', $jornada);
        }

        if ($profFilter && $profFilter != 'TODAS') {
            $nombresInformeQuery->where('prof', $profFilter);
        } else {
            $nombresInformeQuery->whereIn('prof', $personal == 'MEDICOS' ? $medicoProfs : $otrosProfs);
        }
        $nombresInforme = $nombresInformeQuery->pluck('medico')->toArray();

        if ($personal == 'MEDICOS') {
            // Incluir todos los médicos activos correspondientes a la jornada (o todos si es TODAS/TOTAL JORNADAS), incluso si no tienen atenciones en el mes
            $medicosMasterQuery = \App\Models\Medico::where('estado', 'activo');
            if ($jornada && $jornada !== 'TODAS' && $jornada !== 'TOTAL JORNADAS') {
                $medicosMasterQuery->where(function($q) use ($jornada, $nombresInforme) {
                    $q->where('JORNADA', $jornada)
                      ->orWhereIn('NOM_MED', $nombresInforme);
                });
            }

            // Excluir profesiones no médicas
            $medicosMasterQuery->where(function($q) {
                $q->where('ESPECIALIDAD', 'NOT LIKE', '%NUTRI%')
                  ->where('ESPECIALIDAD', 'NOT LIKE', '%PSICOL%')
                  ->where('ESPECIALIDAD', 'NOT LIKE', '%ENFERM%')
                  ->where('ESPECIALIDAD', 'NOT LIKE', '%AUXILIAR%')
                  ->where('ESPECIALIDAD', 'NOT LIKE', '%CONSEJ%')
                  ->where('NOMINA', 'NOT LIKE', '%NUTRI%')
                  ->where('NOMINA', 'NOT LIKE', '%PSICOL%')
                  ->where('NOMINA', 'NOT LIKE', '%ENFERM%')
                  ->where('NOMINA', 'NOT LIKE', '%AUXILIAR%')
                  ->where('NOMINA', 'NOT LIKE', '%CONSEJ%')
                  ->where('NOM_MED', 'NOT LIKE', '%NUTRI%')
                  ->where('NOM_MED', 'NOT LIKE', '%PSICOL%')
                  ->where('NOM_MED', 'NOT LIKE', '%ENFERM%')
                  ->where('NOM_MED', 'NOT LIKE', '%AUXILIAR%')
                  ->where('NOM_MED', 'NOT LIKE', '%CONSEJ%');
            });

            $nombresMedicos = $medicosMasterQuery->pluck('NOM_MED')->unique()->values();
        } else {
            $nombresMedicos = collect($nombresInforme)->unique()->sort()->values();
        }

        $query = Informe::query()->where('ano', $ano);
        if ($mes)
            $query->where('mes', $mes);
        if ($jornada && $jornada != 'TODAS')
            $query->where('jornada', $jornada);
        if ($profFilter && $profFilter != 'TODAS') {
            $query->where('prof', $profFilter);
        }
        else {
            $query->whereIn('prof', $personal == 'MEDICOS' ? $medicoProfs : $otrosProfs);
        }
        if (!empty($search) && $search != 'TODOS') {
            is_array($search) ? $query->whereIn('medico', $search) : $query->where('medico', 'LIKE', "%$search%");
        }

        $rawData = $query->whereIn('cond', ['N', 'S'])
            ->select('medico', 'prof', 'fecha', DB::raw('count(DISTINCT registro_id) as total'))
            ->groupBy('medico', 'prof', 'fecha')
            ->orderBy('medico')
            ->get();

        $data = [];
        foreach ($nombresMedicos as $mName) {
            if (!empty($search) && $search != 'TODOS' && $mName !== $search && (!is_array($search) || !in_array($mName, $search))) {
                continue;
            }
            $data[$mName] = ['prof' => 'MÉDICO GENERAL', 'dates' => []];
        }

        foreach ($rawData as $row) {
            $medico = $row->medico ?: 'SIN NOMBRE';
            if (!isset($data[$medico]))
                $data[$medico] = ['prof' => $row->prof, 'dates' => []];
            $f = \Carbon\Carbon::parse($row->fecha);
            $dateStr = $f->format('d/m/Y');
            $data[$medico]['prof'] = $row->prof;
            $data[$medico]['dates'][$dateStr] = $row->total;
        }

        $allMedicos = \App\Models\Medico::all();
        $allMedicosMap = $allMedicos->keyBy(function($m) {
            return trim(strtoupper($m->NOM_MED));
        });
        $monthlyDirectorId = \App\Models\Setting::where('key', "director_medico_id_{$ano}_{$mes}")->value('value')
            ?: \App\Models\Setting::where('key', 'director_medico_id')->value('value');

        $findMedicoObj = function($name) use ($allMedicosMap, $allMedicos) {
            $cleaned = trim(strtoupper($name));
            if ($allMedicosMap->has($cleaned)) {
                return $allMedicosMap->get($cleaned);
            }
            $normalized = preg_replace('/\s+/', ' ', $cleaned);
            foreach ($allMedicos as $m) {
                $mNorm = preg_replace('/\s+/', ' ', trim(strtoupper($m->NOM_MED)));
                if ($mNorm === $normalized || str_contains($mNorm, $normalized) || str_contains($normalized, $mNorm)) {
                    return $m;
                }
            }
            return null;
        };

        $jornadaOrder = [
            'MATUTINA' => 1,
            'VESPERTINA' => 2,
            'FIN DE SEMANA' => 3,
        ];

        $sortMedicosFunction = function ($nameA, $nameB) use ($findMedicoObj, $monthlyDirectorId, $jornadaOrder) {
            $medA = $findMedicoObj($nameA);
            $medB = $findMedicoObj($nameB);

            $pA = $medA ? $this->getDoctorPriority($medA, $monthlyDirectorId) : 90;
            $pB = $medB ? $this->getDoctorPriority($medB, $monthlyDirectorId) : 90;

            if ($pA !== $pB) {
                return $pA <=> $pB;
            }

            // Para Médicos Generales (Grupo 3), ordenar por Jornada (Matutina -> Vespertina -> Fin de Semana)
            if ($pA === 3) {
                $jornA = strtoupper(trim($medA->JORNADA ?? ''));
                $jornB = strtoupper(trim($medB->JORNADA ?? ''));
                $jOrdA = $jornadaOrder[$jornA] ?? 99;
                $jOrdB = $jornadaOrder[$jornB] ?? 99;

                if ($jOrdA !== $jOrdB) {
                    return $jOrdA <=> $jOrdB;
                }
            }

            // Mismo grupo/jornada: ordenar por correlativo COD_MED / id
            $codA = ($medA && is_numeric($medA->COD_MED)) ? (int)$medA->COD_MED : ($medA ? (int)$medA->id : 9999);
            $codB = ($medB && is_numeric($medB->COD_MED)) ? (int)$medB->COD_MED : ($medB ? (int)$medB->id : 9999);

            if ($codA !== $codB) {
                return $codA <=> $codB;
            }

            return strcmp($nameA, $nameB);
        };

        if ($personal == 'MEDICOS') {
            uksort($data, $sortMedicosFunction);
        }

        $mesesNumericos = [
            'ENERO' => 1, 'FEBRERO' => 2, 'MARZO' => 3, 'ABRIL' => 4,
            'MAYO' => 5, 'JUNIO' => 6, 'JULIO' => 7, 'AGOSTO' => 8,
            'SEPTIEMBRE' => 9, 'OCTUBRE' => 10, 'NOVIEMBRE' => 11, 'DICIEMBRE' => 12
        ];
        $mesNum = $mesesNumericos[strtoupper($mes)] ?? 1;
        $daysInMonth = \Carbon\Carbon::create($ano, $mesNum, 1)->daysInMonth;

        $fechasObjs = [];
        for ($d = 1; $d <= $daysInMonth; $d++) {
            $f = \Carbon\Carbon::create($ano, $mesNum, $d);
            $dateStr = $f->format('d/m/Y');
            $fechasObjs[] = ['fecha' => $dateStr, 'obj' => $f];
        }

        return Excel::download(new AtencionesExport($data, $fechasObjs, $ano, $mes),
            'Reporte_Atenciones_' . $mes . '_' . $ano . '_' . date('His') . '.xlsx');
    }

    private function getDoctorPriority($medico, $monthlyDirectorId = null)
    {
        if (!$medico) return 90;

        // 1. Director permanente siempre primero (médico con el check es_director activo permanentemente en cada mes)
        if (!empty($medico->es_director)) {
            return 1;
        }
        if ($monthlyDirectorId && (int)$medico->id === (int)$monthlyDirectorId) {
            return 1;
        }

        $nomina       = strtoupper($medico->NOMINA ?? '');
        $modalidad    = strtoupper($medico->MODALIDAD ?? '');
        $especialidad = trim(strtoupper($medico->ESPECIALIDAD ?? ''));
        $nombre       = strtoupper($medico->NOM_MED ?? '');
        $obs          = strtoupper($medico->observaciones ?? '');

        // 5. Temporales y ONGs (UNITEC, Médicos Sin Fronteras, etc.) siempre al final
        $isONG = (!empty($medico->es_ong)
            || str_contains($modalidad, 'ONG')
            || str_contains($nomina, 'ONG')
            || str_contains($modalidad, 'TEMPORAL')
            || str_contains($nomina, 'TEMPORAL')
            || str_contains($nombre, 'MEDICOS SIN FRONTERAS')
            || str_contains($nombre, 'UNITEC')
            || str_contains($nombre, 'TEMPORAL')
            || str_contains($nombre, 'ONG')
            || str_contains($obs, 'MEDICOS SIN FRONTERAS')
            || str_contains($obs, 'UNITEC')
            || str_contains($obs, 'TEMPORAL'));

        if ($isONG) {
            return 5;
        }

        // 4. Servicio Social
        $isSS = (str_contains($nomina, 'SOCIAL') || str_contains($modalidad, 'SOCIAL') || str_contains($especialidad, 'SOCIAL') || str_starts_with($nombre, 'MSS.'));
        if ($isSS) {
            return 4;
        }

        // 2. Especialistas van después del director
        $isEspecialista = ($nomina === 'ESPECIALISTA' || ($especialidad !== '' && $especialidad !== 'MEDICO GENERAL' && $especialidad !== 'MÉDICO GENERAL'));
        if ($isEspecialista) {
            return 2;
        }

        // 3. Médicos Generales
        return 3;
    }
}
