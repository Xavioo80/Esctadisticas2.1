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
     * Get AI engine status (Ollama + Google Gemini) and available models
     */
    public function status(): JsonResponse
    {
        $ollamaStatus = $this->ollamaClient->getStatus();
        $geminiConfigured = $this->geminiClient->isConfigured();
        $geminiModels = $this->geminiClient->getAvailableModels();

        $allModels = [];

        // 1. Modelos Gemini (Google Cloud)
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

        // 2. Modelos Ollama (Local)
        foreach ($ollamaStatus['models'] ?? [] as $om) {
            $allModels[] = [
                'name' => $om['name'],
                'label' => '🦙 ' . $om['name'] . ($om['size'] ? " ({$om['size']})" : ''),
                'provider' => 'ollama',
                'size' => $om['size'] ?? '',
            ];
        }

        $isOnline = $ollamaStatus['online'] || $geminiConfigured;
        $defaultModel = !empty($allModels) ? $allModels[0]['name'] : 'llama3.2:3b';

        return response()->json([
            'online' => $isOnline,
            'ollama_online' => $ollamaStatus['online'],
            'gemini_online' => $geminiConfigured,
            'gemini_configured' => $geminiConfigured,
            'currentModel' => $defaultModel,
            'models' => $allModels,
            'error' => $isOnline ? null : 'Ni Ollama ni la clave de Gemini API están activos.',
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
        $semana = $request->input('semana');
        $diagnostico = $request->input('diagnostico');

        $filters = [];
        if (!empty($fecha)) {
            $filters['fecha'] = $fecha;
        }
        if (!empty($medico)) {
            // Resolver médico difuso (ej: isis -> DRA. ISSIS NOHEMY RIVAS ARTILES, motiño -> DR. EDGAR FRANCISCO MOTIÑO)
            $fuzzy = app(\App\Services\Ai\AiToolsService::class)->buscarMedicosFuzzy($medico, 1);
            if (!empty($fuzzy)) {
                $filters['medico'] = $fuzzy[0]['nombre'];
            } else {
                $filters['medico'] = $medico;
            }
        }
        if (!empty($semana)) {
            $filters['semana'] = $semana;
            $filters['se'] = $semana;
        }
        if (!empty($diagnostico)) {
            $filters['diagnosticos'] = [$diagnostico];
            $filters['diagnostico'] = $diagnostico;
            $filters['global_search'] = $diagnostico;
        }

        $anos = !empty($ano) ? (array)$ano : null;

        $mesesMap = [
            1 => 'ENERO', 2 => 'FEBRERO', 3 => 'MARZO', 4 => 'ABRIL',
            5 => 'MAYO', 6 => 'JUNIO', 7 => 'JULIO', 8 => 'AGOSTO',
            9 => 'SEPTIEMBRE', 10 => 'OCTUBRE', 11 => 'NOVIEMBRE', 12 => 'DICIEMBRE'
        ];

        $meses = null;
        if (!empty($mes)) {
            $mesesArr = (array)$mes;
            $expandedMeses = [];
            foreach ($mesesArr as $m) {
                $mTrim = trim($m);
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

        if ($tipo === 'diagnosticos' || $tipo === 'informes') {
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
}
