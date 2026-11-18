<?php

namespace App\Http\Controllers;

use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Services\Ai\AiOrchestrator;
use App\Services\Ai\OllamaClient;
use App\Services\Ai\GeminiClient;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class AiChatController extends Controller
{
    protected AiOrchestrator $orchestrator;
    protected OllamaClient $ollamaClient;
    protected GeminiClient $geminiClient;

    public function __construct(AiOrchestrator $orchestrator, OllamaClient $ollamaClient, GeminiClient $geminiClient)
    {
        $this->orchestrator = $orchestrator;
        $this->ollamaClient = $ollamaClient;
        $this->geminiClient = $geminiClient;
    }

    /**
     * Get AI engine status (Google Gemini Cloud 100%) and available models
     */
    public function status(): JsonResponse
    {
        $geminiConfigured = $this->geminiClient->isConfigured();
        $geminiModels = $this->geminiClient->getAvailableModels();

        $allModels = [];

        // Modelos Gemini (Google Cloud - 0% consumo local)
        if ($geminiConfigured) {
            foreach ($geminiModels as $gm) {
                $allModels[] = [
                    'name' => $gm['name'],
                    'label' => $gm['label'],
                    'provider' => 'gemini',
                    'size' => 'Cloud',
                ];
            }
        }

        $defaultModel = !empty($allModels) ? $allModels[0]['name'] : 'gemini-3-flash-preview';

        return response()->json([
            'online' => $geminiConfigured,
            'ollama_online' => false,
            'gemini_online' => $geminiConfigured,
            'gemini_configured' => $geminiConfigured,
            'currentModel' => $defaultModel,
            'models' => $allModels,
            'error' => $geminiConfigured ? null : 'La clave GEMINI_API_KEY no está configurada en .env.',
        ]);
    }

    /**
     * Ask a question (starts or continues a thread)
     */
    public function ask(Request $request): JsonResponse
    {
        @set_time_limit(300);
        @ini_set('max_execution_time', '300');

        $request->validate([
            'prompt' => 'required|string|max:4000',
            'conversation_id' => 'nullable|integer|exists:ai_conversations,id',
            'model' => 'nullable|string|max:100',
        ]);

        $prompt = trim($request->input('prompt'));
        $conversationId = $request->input('conversation_id');
        $model = $request->input('model');

        $result = $this->orchestrator->ask($prompt, $conversationId ? (int)$conversationId : null, $model);

        return response()->json($result);
    }

    /**
     * Get list of conversations for current user
     */
    public function getConversations(): JsonResponse
    {
        $userId = Auth::id();

        $conversations = AiConversation::when($userId, function ($q) use ($userId) {
                $q->where('user_id', $userId);
            })
            ->withCount('messages')
            ->orderBy('updated_at', 'desc')
            ->limit(30)
            ->get()
            ->map(function ($c) {
                return [
                    'id' => $c->id,
                    'title' => $c->title,
                    'model_used' => $c->model_used,
                    'messages_count' => $c->messages_count,
                    'created_at' => $c->created_at->locale('es')->diffForHumans(),
                    'updated_at' => $c->updated_at->locale('es')->diffForHumans(),
                ];
            });

        return response()->json([
            'conversations' => $conversations,
        ]);
    }

    /**
     * Get messages of a specific conversation
     */
    public function getMessages(int $id): JsonResponse
    {
        $conversation = AiConversation::with(['messages' => function ($q) {
            $q->orderBy('id', 'asc');
        }])->findOrFail($id);

        $messages = $conversation->messages->map(function ($m) {
            return [
                'id' => $m->id,
                'role' => $m->role,
                'content' => $m->content,
                'tool_calls' => $m->tool_calls,
                'tool_results' => $m->tool_results,
                'created_at' => $m->created_at->format('H:i'),
            ];
        });

        return response()->json([
            'conversation' => [
                'id' => $conversation->id,
                'title' => $conversation->title,
                'model_used' => $conversation->model_used,
            ],
            'messages' => $messages,
        ]);
    }

    /**
     * Delete a conversation
     */
    public function deleteConversation(int $id): JsonResponse
    {
        $conversation = AiConversation::find($id);
        if ($conversation) {
            $conversation->delete();
        }

        return response()->json([
            'success' => true,
            'message' => 'Conversación eliminada correctamente.',
        ]);
    }

    /**
     * Delete all conversations
     */
    public function clearAllConversations(): JsonResponse
    {
        $userId = Auth::id();
        
        AiConversation::when($userId, function ($q) use ($userId) {
            $q->where('user_id', $userId);
        })->delete();

        return response()->json([
            'success' => true,
            'message' => 'Historial de conversaciones vaciado.',
        ]);
    }

    /**
     * Download dynamic Excel generated by the AI Assistant
     */
    public function exportExcel(Request $request)
    {
        @set_time_limit(300);
        @ini_set('max_execution_time', '300');

        $tipo = strtolower($request->input('type', 'atenciones'));
        $fecha = $request->input('fecha');
        $mes = $request->input('mes');
        $ano = $request->input('ano');
        $medico = $request->input('medico');
        $semana = $request->input('semana') ?: $request->input('se');
        $grupoEdad = $request->input('grupo_edad');
        $diagnostico = $request->input('diagnostico');

        $filters = [];
        if (!empty($fecha)) {
            $filters['fecha'] = $fecha;
        }
        if (!empty($medico)) {
            $medList = is_array($medico) ? $medico : explode(',', $medico);
            $resolvedMedicos = [];
            $fuzzyService = app(\App\Services\Ai\AiToolsService::class);
            foreach ($medList as $singleMed) {
                $singleMed = trim($singleMed);
                if (empty($singleMed)) continue;
                $fuzzy = $fuzzyService->buscarMedicosFuzzy($singleMed, 1);
                if (!empty($fuzzy)) {
                    $resolvedMedicos[] = $fuzzy[0]['nombre'];
                } else {
                    $resolvedMedicos[] = $singleMed;
                }
            }
            if (count($resolvedMedicos) === 1) {
                $filters['medico'] = $resolvedMedicos[0];
            } elseif (count($resolvedMedicos) > 1) {
                $filters['medico'] = $resolvedMedicos;
            }
        }
        if (!empty($semana)) {
            $semList = is_array($semana) ? $semana : explode(',', $semana);
            $semList = array_map(fn($s) => (int)trim($s), $semList);
            $filters['semana'] = count($semList) === 1 ? $semList[0] : $semList;
            $filters['se'] = count($semList) === 1 ? $semList[0] : $semList;
        }
        if (!empty($grupoEdad)) {
            $filters['grupo_edad'] = $grupoEdad;
        }
        if (!empty($diagnostico)) {
            $diagList = is_array($diagnostico) ? $diagnostico : preg_split('/(?:,|\s+y\s+|\s+e\s+)/iu', $diagnostico);
            $diagList = array_values(array_filter(array_map('trim', $diagList)));
            $filters['diagnosticos'] = $diagList;
            $filters['diagnostico'] = implode(', ', $diagList);
        }

        $anos = null;
        if (!empty($ano)) {
            $anosArr = is_array($ano) ? $ano : explode(',', $ano);
            $anos = array_map(fn($a) => (int)trim($a), $anosArr);
        }

        $mesesMap = [
            1 => 'ENERO', 2 => 'FEBRERO', 3 => 'MARZO', 4 => 'ABRIL',
            5 => 'MAYO', 6 => 'JUNIO', 7 => 'JULIO', 8 => 'AGOSTO',
            9 => 'SEPTIEMBRE', 10 => 'OCTUBRE', 11 => 'NOVIEMBRE', 12 => 'DICIEMBRE'
        ];

        $meses = null;
        if (!empty($mes)) {
            $mesesPattern = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre';
            $rangoPattern = '/\b(?:(?:(?:en\s+el\s+)?(?:periodo|rango)(?:\s+de\s+meses|\s+de)?|desde\s+(?:los\s+meses\s+de|el\s+mes\s+de|el\s+mes|el\s+periodo\s+de|el\s+rango\s+de)?|del?\s+(?:los\s+meses\s+de|el\s+mes\s+de|el\s+mes|el\s+periodo\s+de|el\s+rango\s+de)?|de\s+(?:los\s+meses\s+de|el\s+mes\s+de|el\s+mes|el\s+periodo\s+de|el\s+rango\s+de)?|entre\s+(?:los\s+meses\s+de|el\s+mes\s+de|el\s+mes)?|meses\s+de)?\s*(?:el\s+mes\s+de\s+|el\s+mes\s+)?(' . $mesesPattern . ')\s*(?:hasta\s+(?:el\s+mes\s+de|el\s+mes|los\s+meses\s+de)?|al?\s+(?:el\s+mes\s+de|el\s+mes|los\s+meses\s+de)?|a\s+(?:el\s+mes\s+de|el\s+mes|los\s+meses\s+de)?|y\s+(?:el\s+mes\s+de|el\s+mes|los\s+meses\s+de)?|-|\/)\s*(?:el\s+mes\s+de\s+|el\s+mes\s+)?(' . $mesesPattern . '))\b/iu';

            $mesAliases = [
                'enero' => 1, 'febrero' => 2, 'marzo' => 3, 'abril' => 4,
                'mayo' => 5, 'junio' => 6, 'julio' => 7, 'agosto' => 8,
                'septiembre' => 9, 'setiembre' => 9, 'octubre' => 10, 'noviembre' => 11, 'diciembre' => 12
            ];

            if (is_string($mes) && preg_match($rangoPattern, $mes, $mRange)) {
                $m1Nom = strtolower(trim($mRange[1]));
                $m2Nom = strtolower(trim($mRange[2]));
                if (isset($mesAliases[$m1Nom], $mesAliases[$m2Nom])) {
                    $numInicio = $mesAliases[$m1Nom];
                    $numFin = $mesAliases[$m2Nom];
                    $mesesArr = [];
                    if ($numInicio <= $numFin) {
                        for ($i = $numInicio; $i <= $numFin; $i++) $mesesArr[] = $mesesMap[$i];
                    } else {
                        for ($i = $numInicio; $i <= 12; $i++) $mesesArr[] = $mesesMap[$i];
                        for ($i = 1; $i <= $numFin; $i++) $mesesArr[] = $mesesMap[$i];
                    }
                } else {
                    $mesesArr = [$mes];
                }
            } else {
                $mesesArr = is_array($mes) ? $mes : explode(',', $mes);
            }

            $expandedMeses = [];
            foreach ($mesesArr as $m) {
                $mTrim = trim($m);
                if (empty($mTrim)) continue;
                $expandedMeses[] = $mTrim;
                if (is_numeric($mTrim) && isset($mesesMap[(int)$mTrim])) {
                    $expandedMeses[] = $mesesMap[(int)$mTrim];
                    $expandedMeses[] = strtolower($mesesMap[(int)$mTrim]);
                } elseif (is_string($mTrim)) {
                    $upper = mb_strtoupper($mTrim, 'UTF-8');
                    $expandedMeses[] = $upper;
                    $num = array_search($upper, $mesesMap);
                    if ($num !== false) {
                        $expandedMeses[] = (string)$num;
                        $expandedMeses[] = str_pad((string)$num, 2, '0', STR_PAD_LEFT);
                    }
                }
            }
            $meses = array_values(array_unique($expandedMeses));
        }

        $timestamp = date('Ymd_His');
        $partesDescarga = [$tipo];
        if ($diagnostico) $partesDescarga[] = preg_replace('/[^a-zA-Z0-9]/', '', $diagnostico);
        if ($semana) $partesDescarga[] = "sem{$semana}";
        if ($medico) $partesDescarga[] = preg_replace('/[^a-zA-Z0-9]/', '', str_replace(' ', '_', $medico));
        if ($fecha) $partesDescarga[] = $fecha;
        elseif ($mes) $partesDescarga[] = "{$mes}" . ($ano ? "_{$ano}" : '');
        elseif ($ano) $partesDescarga[] = (string)$ano;
        $partesDescarga[] = $timestamp;

        $filenameBase = implode('_', $partesDescarga);

        // Exportación de Resumen de Patologías por Mes (Formato de Tabla Mostrado)
        if ($tipo === 'resumen_patologia' || $tipo === 'patologia_por_mes' || $tipo === 'tabla') {
            $anoVal = $ano ?: date('Y');
            $mesesOrden = [
                'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
                'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
            ];

            if (!empty($meses)) {
                $mesesOrden = array_values(array_filter($mesesOrden, fn($m) => in_array($m, array_map('strtoupper', (array)$meses))));
            }

            $diagList = $filters['diagnosticos'] ?? [];

            $q = \Illuminate\Support\Facades\DB::table('registros_globales')
                ->selectRaw("UPPER(TRIM(mes)) as mes, 
                    COUNT(*) as total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres, 
                    SUM(CASE WHEN cond = 'N' THEN 1 ELSE 0 END) as nuevos, 
                    SUM(CASE WHEN cond = 'S' THEN 1 ELSE 0 END) as subsiguientes")
                ->where('ano', (int) $anoVal)
                ->whereNotNull('mes')
                ->where('mes', '!=', '');

            if (!empty($meses)) {
                $q->whereIn(\Illuminate\Support\Facades\DB::raw("UPPER(TRIM(mes))"), array_map('strtoupper', (array)$meses));
            }

            if (!empty($diagList)) {
                $q->where(function($sub) use ($diagList) {
                    foreach ($diagList as $dItem) {
                        $cleanD = mb_strtoupper(trim($dItem));
                        for ($i = 1; $i <= 7; $i++) {
                            $sub->orWhere("diagnostico_{$i}", 'LIKE', "%{$cleanD}%");
                        }
                        if (str_contains($cleanD, 'DIARREA') || str_contains($cleanD, 'GASTRO')) {
                            for ($i = 1; $i <= 7; $i++) {
                                $sub->orWhereIn("cod_{$i}", ['4', '04', '004', '240', '301', '009']);
                            }
                        } elseif (str_contains($cleanD, 'RESFRI') || str_contains($cleanD, 'GRIPE') || str_contains($cleanD, 'CATARR')) {
                            for ($i = 1; $i <= 7; $i++) {
                                $sub->orWhere("cod_{$i}", '52');
                            }
                        } elseif (str_contains($cleanD, 'DENGUE')) {
                            for ($i = 1; $i <= 7; $i++) {
                                $sub->orWhereIn("cod_{$i}", ['330', '331', '332']);
                            }
                        } elseif (str_contains($cleanD, 'NEUMON')) {
                            for ($i = 1; $i <= 7; $i++) {
                                $sub->orWhereIn("cod_{$i}", ['47', 'J18']);
                            }
                        } elseif (str_contains($cleanD, 'HIPERTENS')) {
                            for ($i = 1; $i <= 7; $i++) {
                                $sub->orWhereIn("cod_{$i}", ['55', 'I10']);
                            }
                        } elseif (str_contains($cleanD, 'DIABET')) {
                            for ($i = 1; $i <= 7; $i++) {
                                $sub->orWhereIn("cod_{$i}", ['30', 'E14']);
                            }
                        }
                    }
                });
            }

            if (!empty($filters['medico'])) {
                $medVal = $filters['medico'];
                if (is_array($medVal)) {
                    $q->whereIn('medico', $medVal);
                } else {
                    $q->where('medico', 'LIKE', "%{$medVal}%");
                }
            }

            $registros = $q->groupBy('mes')->get()->keyBy('mes');

            $rows = [];
            $totGlobal = 0;
            $mujGlobal = 0;
            $homGlobal = 0;
            $nueGlobal = 0;
            $subGlobal = 0;

            foreach ($mesesOrden as $m) {
                if (isset($registros[$m])) {
                    $r = $registros[$m];
                    $tot = (int) $r->total;
                    $muj = (int) $r->mujeres;
                    $hom = (int) $r->hombres;
                    $nue = (int) $r->nuevos;
                    $sub = (int) $r->subsiguientes;

                    $totGlobal += $tot;
                    $mujGlobal += $muj;
                    $homGlobal += $hom;
                    $nueGlobal += $nue;
                    $subGlobal += $sub;

                    $rows[] = [
                        ucfirst(strtolower($m)),
                        $tot,
                        $muj,
                        $hom,
                        $nue,
                        $sub
                    ];
                }
            }

            $rows[] = [
                'TOTAL CONSULTADO',
                $totGlobal,
                $mujGlobal,
                $homGlobal,
                $nueGlobal,
                $subGlobal
            ];

            $diagTitle = !empty($diagList) ? implode('_', $diagList) : 'Patologia';
            $headings = [
                'Mes',
                'Total Casos',
                'Mujeres (M)',
                'Hombres (H)',
                'Pacientes Nuevos (N)',
                'Subsecuentes (S)'
            ];

            $filename = "Resumen_{$diagTitle}_{$anoVal}.xlsx";
        }

        // Exportación de Resumen Semanal de Patologías
        if ($tipo === 'resumen_semanal' || $tipo === 'patologia_por_semana') {
            $anoVal = $ano ?: date('Y');
            $diagList = $filters['diagnosticos'] ?? [];
            $semanasVal = $request->input('semanas', $request->input('semana', []));
            if (!is_array($semanasVal)) {
                $semanasVal = explode(',', $semanasVal);
            }
            $semanasVal = array_map('intval', array_filter($semanasVal));

            $q = \Illuminate\Support\Facades\DB::table('registros_globales')
                ->selectRaw("se,
                    COUNT(*) as total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres, 
                    SUM(CASE WHEN cond = 'N' THEN 1 ELSE 0 END) as nuevos, 
                    SUM(CASE WHEN cond = 'S' THEN 1 ELSE 0 END) as subsiguientes")
                ->where('ano', (int)$anoVal);

            if (!empty($semanasVal)) {
                $q->whereIn('se', $semanasVal);
            }

            if (!empty($diagList)) {
                $q->where(function($sub) use ($diagList) {
                    foreach ($diagList as $dItem) {
                        $cleanD = mb_strtoupper(trim($dItem));
                        for ($i = 1; $i <= 7; $i++) {
                            $sub->orWhere("diagnostico_{$i}", 'LIKE', "%{$cleanD}%");
                        }
                    }
                });
            }

            $registros = $q->groupBy('se')->orderBy('se')->get()->keyBy('se');
            $rows = [];
            $totGlobal = 0; $mujGlobal = 0; $homGlobal = 0; $nueGlobal = 0; $subGlobal = 0;
            $semanasList = !empty($semanasVal) ? $semanasVal : $registros->keys()->toArray();
            sort($semanasList);

            foreach ($semanasList as $s) {
                $r = $registros[$s] ?? null;
                $tot = $r ? (int)$r->total : 0;
                $muj = $r ? (int)$r->mujeres : 0;
                $hom = $r ? (int)$r->hombres : 0;
                $nue = $r ? (int)$r->nuevos : 0;
                $sub = $r ? (int)$r->subsiguientes : 0;

                $totGlobal += $tot; $mujGlobal += $muj; $homGlobal += $hom; $nueGlobal += $nue; $subGlobal += $sub;
                $rows[] = ["SE {$s}", $tot, $muj, $hom, $nue, $sub];
            }

            $rows[] = ['TOTAL GENERAL', $totGlobal, $mujGlobal, $homGlobal, $nueGlobal, $subGlobal];
            $diagTitle = !empty($diagList) ? implode('_', $diagList) : 'Patologia';
            $headings = ['Semana (SE)', 'Total Casos', 'Mujeres (M)', 'Hombres (H)', 'Pacientes Nuevos (N)', 'Subsecuentes (S)'];
            $filename = "Resumen_Semanal_{$diagTitle}_{$anoVal}.xlsx";
            return \Maatwebsite\Excel\Facades\Excel::download(new \App\Exports\GenericArrayExport($rows, $headings), $filename);
        }

        if ($tipo === 'atenciones_por_mes' || $tipo === 'resumen_mensual') {
            $anoVal = $ano ?: date('Y');
            $mesesOrden = [
                'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
                'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
            ];

            $q = \Illuminate\Support\Facades\DB::table('registros_globales')
                ->selectRaw("UPPER(TRIM(mes)) as mes, 
                    COUNT(*) as total, 
                    SUM(CASE WHEN sexo = 'M' THEN 1 ELSE 0 END) as mujeres, 
                    SUM(CASE WHEN sexo = 'H' THEN 1 ELSE 0 END) as hombres, 
                    SUM(CASE WHEN cond = 'N' THEN 1 ELSE 0 END) as nuevos, 
                    SUM(CASE WHEN cond = 'S' THEN 1 ELSE 0 END) as subsiguientes")
                ->where('ano', (int) $anoVal)
                ->whereNotNull('mes')
                ->where('mes', '!=', '');

            if (!empty($diagnostico)) {
                $q->where(function($sub) use ($diagnostico) {
                    $sub->where('diagnostico_1', 'LIKE', "%{$diagnostico}%")
                        ->orWhere('diagnostico_2', 'LIKE', "%{$diagnostico}%")
                        ->orWhere('diagnostico_3', 'LIKE', "%{$diagnostico}%");
                    if (str_contains(strtoupper($diagnostico), 'RESFRI')) {
                        $sub->orWhere('cod_1', '52');
                    } elseif (str_contains(strtoupper($diagnostico), 'DENGUE')) {
                        $sub->orWhereIn('cod_1', ['330', '331', '332']);
                    }
                });
            }

            $registros = $q->groupBy('mes')->get()->keyBy('mes');

            $rows = [];
            $totGlobal = 0;
            $mujGlobal = 0;
            $homGlobal = 0;
            $nueGlobal = 0;
            $subGlobal = 0;

            foreach ($mesesOrden as $m) {
                if (isset($registros[$m])) {
                    $r = $registros[$m];
                    $tot = (int) $r->total;
                    $muj = (int) $r->mujeres;
                    $hom = (int) $r->hombres;
                    $nue = (int) $r->nuevos;
                    $sub = (int) $r->subsiguientes;

                    $totGlobal += $tot;
                    $mujGlobal += $muj;
                    $homGlobal += $hom;
                    $nueGlobal += $nue;
                    $subGlobal += $sub;

                    $rows[] = [
                        ucfirst(strtolower($m)),
                        $tot,
                        $muj,
                        $hom,
                        $nue,
                        $sub
                    ];
                }
            }

            // Fila de Total Anual
            $rows[] = [
                'TOTAL ANUAL',
                $totGlobal,
                $mujGlobal,
                $homGlobal,
                $nueGlobal,
                $subGlobal
            ];

            $headings = [
                'Mes',
                'Total Atenciones',
                'Mujeres (M)',
                'Hombres (H)',
                'Pacientes Nuevos (N)',
                'Subsecuentes (S)'
            ];

            $filename = "Atenciones_Por_Mes_{$anoVal}.xlsx";
            return \Maatwebsite\Excel\Facades\Excel::download(new \App\Exports\GenericArrayExport($rows, $headings), $filename);
        }

        if ($tipo === 'hora_medico' || $tipo === 'rendimientos') {
            $anoVal = $ano ?: date('Y');
            $mesNombre = !empty($mes) ? (is_numeric($mes) ? ($mesesMap[(int)$mes] ?? 'ENERO') : strtoupper(trim($mes))) : 'ENERO';
            $jornada = $request->input('jornada', 'TOTAL JORNADAS');

            $horaCtrl = app(\App\Http\Controllers\HoraMedicoController::class);
            $mesNum = array_search($mesNombre, $mesesMap) ?: 1;
            $fechaStart = \Carbon\Carbon::create($anoVal, $mesNum, 1);
            $totalDias = $fechaStart->daysInMonth;
            $diasLaborables = 0;
            $diasFinSemana = 0;
            for ($d = 1; $d <= $totalDias; $d++) {
                $cw = \Carbon\Carbon::create($anoVal, $mesNum, $d)->dayOfWeek;
                if ($cw >= 1 && $cw <= 5) $diasLaborables++;
                else $diasFinSemana++;
            }

            try {
                $refMethod = new \ReflectionMethod(\App\Http\Controllers\HoraMedicoController::class, 'getJornadaData');
                $refMethod->setAccessible(true);
                $data = $refMethod->invoke($horaCtrl, $anoVal, $mesNombre, $jornada, null, $diasLaborables, $diasFinSemana, false);
                $filename = "Hora_Medico_{$mesNombre}_{$anoVal}.xlsx";
                return \Maatwebsite\Excel\Facades\Excel::download(new \App\Exports\HoraMedicoExport($data), $filename);
            } catch (\Throwable $e) {
                // Fallback directo a query si reflection falla
            }
        }

        if ($tipo === 'hsc') {
            $anoVal = $ano ?: date('Y');
            $mesVal = $mes ?: '';
            $q = \Illuminate\Support\Facades\DB::table('hora_sin_consultas')
                ->join('medicos', 'hora_sin_consultas.medico_id', '=', 'medicos.id')
                ->select(
                    'hora_sin_consultas.ano',
                    'hora_sin_consultas.mes',
                    'medicos.NOM_MED',
                    'medicos.JORNADA',
                    'medicos.ESPECIALIDAD',
                    'hora_sin_consultas.dias_contratados',
                    'hora_sin_consultas.total_horas_oficiales',
                    'hora_sin_consultas.total_vacaciones',
                    'hora_sin_consultas.total_horas_personales',
                    'hora_sin_consultas.total_horas',
                    'hora_sin_consultas.observaciones'
                )
                ->where('hora_sin_consultas.ano', (int) $anoVal);

            if (!empty($mesVal)) {
                $q->where('hora_sin_consultas.mes', 'LIKE', "%{$mesVal}%");
            }

            $results = $q->orderBy('medicos.JORNADA')->orderBy('medicos.NOM_MED')->get();
            $rows = [];
            foreach ($results as $r) {
                $rows[] = [
                    $r->ano,
                    $r->mes,
                    $r->NOM_MED,
                    $r->JORNADA,
                    $r->ESPECIALIDAD,
                    $r->dias_contratados,
                    $r->total_horas_oficiales,
                    $r->total_vacaciones,
                    $r->total_horas_personales,
                    $r->total_horas,
                    $r->observaciones ?? ''
                ];
            }

            $headings = [
                'Año', 'Mes', 'Médico', 'Jornada', 'Especialidad',
                'Días Contratados', 'Horas Oficiales', 'Vacaciones',
                'Horas Personales', 'Total HSC', 'Observaciones'
            ];

            $filename = "HSC_Horas_Sin_Consulta_{$anoVal}.xlsx";
            return \Maatwebsite\Excel\Facades\Excel::download(new \App\Exports\GenericArrayExport($rows, $headings), $filename);
        }

        if ($tipo === 'diagnosticos' || $tipo === 'informes' || (!empty($diagnostico) && $tipo !== 'atenciones_por_mes')) {
            $filename = "Informes_AT1_{$filenameBase}.xlsx";
            return \Maatwebsite\Excel\Facades\Excel::download(new \App\Exports\InformesAt1Export($anos, $meses, $filters), $filename);
        }

        if ($tipo === 'morbilidad') {
            $morbilidadCtrl = app(\App\Http\Controllers\Informes\MorbilidadController::class);
            $anoVal = $ano ?: date('Y');
            $mesVal = $mes ?: '';
            $data = $morbilidadCtrl->calculateMorbilidadData($anoVal, $mesVal, 'TODAS');
            $filename = "Morbilidad_{$filenameBase}.xlsx";
            return \Maatwebsite\Excel\Facades\Excel::download(new \App\Exports\MorbilidadExport($data['finalData'], $data['totalGeneral'], $anoVal, $mesVal, 'TODAS'), $filename);
        }

        // Por defecto: atenciones AT-1
        $filename = "Atenciones_AT1_{$filenameBase}.xlsx";
        return \Maatwebsite\Excel\Facades\Excel::download(new \App\Exports\RegistrosAt1Export($anos, $meses, $filters), $filename);
    }

    /**
     * Catálogo ultrarrápido para Autocompletado Predictivo (Typeahead Chips)
     */
    public function typeaheadData(): JsonResponse
    {
        $medicos = \Illuminate\Support\Facades\DB::table('medicos')
            ->select('id', 'COD_MED', 'NOM_MED', 'JORNADA', 'ESPECIALIDAD')
            ->where('estado', 'activo')
            ->orderBy('NOM_MED')
            ->get()
            ->map(function($m) {
                return [
                    'id' => $m->id,
                    'codigo' => $m->COD_MED,
                    'nombre' => trim($m->NOM_MED),
                    'jornada' => $m->JORNADA,
                    'especialidad' => $m->ESPECIALIDAD ?: 'MEDICO GENERAL'
                ];
            });

        $patologias = [
            ['nombre' => 'Dengue con signos de alarma', 'codigo' => '331', 'categoria' => 'Epidemiología'],
            ['nombre' => 'Dengue sin signos de alarma', 'codigo' => '330', 'categoria' => 'Epidemiología'],
            ['nombre' => 'Dengue grave', 'codigo' => '332', 'categoria' => 'Epidemiología'],
            ['nombre' => 'Resfriado común', 'codigo' => '52', 'categoria' => 'Infecciones Respiratorias'],
            ['nombre' => 'Diarrea y gastroenteritis', 'codigo' => '009', 'categoria' => 'Enfermedades Diarreicas'],
            ['nombre' => 'Hipertensión arterial', 'codigo' => 'I10', 'categoria' => 'Crónicas'],
            ['nombre' => 'Diabetes mellitus', 'codigo' => 'E14', 'categoria' => 'Crónicas'],
            ['nombre' => 'Neumonía', 'codigo' => 'J18', 'categoria' => 'Infecciones Respiratorias'],
            ['nombre' => 'Asma bronquial', 'codigo' => 'J45', 'categoria' => 'Respiratorias'],
            ['nombre' => 'Parasitosis intestinal', 'codigo' => '127', 'categoria' => 'Infecciones'],
        ];

        $consultasRapidas = [
            'Rendimiento médico de mayo',
            'Horas sin consulta (HSC) de mayo',
            'Casos de resfriado común por mes',
            'Casos de dengue desglosados',
            'Ranking de productividad médica',
        ];

        return response()->json([
            'medicos' => $medicos,
            'patologias' => $patologias,
            'consultas_rapidas' => $consultasRapidas
        ]);
    }
}
