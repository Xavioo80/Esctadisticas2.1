<?php

namespace App\Assistant\NLU;

use App\Assistant\Contracts\IntentClassifierInterface;
use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\IntentResult;
use App\Assistant\DTO\ConversationContext;
use App\Assistant\Enums\IntentType;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class OllamaIntentClassifier implements IntentClassifierInterface
{
    protected string $baseUrl;
    protected string $model;

    public function __construct(?string $baseUrl = null, ?string $model = null)
    {
        $this->baseUrl = $baseUrl ?: (config('ai.ollama.base_url') ?: 'http://127.0.0.1:11434');
        $this->model = $model ?: (config('ai.ollama.model') ?: 'llama3.2');
    }

    public function classify(UserMessage $message, ?ConversationContext $context = null): IntentResult
    {
        try {
            $prompt = <<<EOT
Eres un clasificador NLU de intenciones para un centro de salud.
Clasifica el mensaje del usuario en EXACTAMENTE UNA de las siguientes intenciones:
- consultar_morbilidad (casos de enfermedades, diarreas, dengue, resfriados, grupos de edad)
- consultar_rendimiento (productividad de médicos, consultas/hora, cumplimiento)
- consultar_hora_medico (reporte hora médico, días contratados)
- consultar_hsc (horas sin consulta, vacaciones, permisos)
- consultar_informes_at1 (registros individuales, lista de diagnósticos)
- consultar_atenciones (total de atenciones generales)
- consultar_paciente (expediente, paciente)
- saludo (hola, gracias, adiós)
- ayuda (qué puedes hacer)
- desconocido

Responde ÚNICAMENTE un objeto JSON:
{"intent": "nombre_intencion", "confidence": 0.95, "reason": "breve explicacion"}

Mensaje: "{$message->cleanText}"
EOT;

            $res = Http::timeout(5)->post("{$this->baseUrl}/api/generate", [
                'model' => $this->model,
                'prompt' => $prompt,
                'stream' => false,
                'format' => 'json'
            ]);

            if ($res->successful()) {
                $body = $res->json();
                $data = json_decode($body['response'] ?? '{}', true);

                $intentStr = $data['intent'] ?? 'desconocido';
                $intentEnum = IntentType::tryFrom($intentStr) ?: IntentType::DESCONOCIDO;
                $conf = (float)($data['confidence'] ?? 0.80);
                $reason = (string)($data['reason'] ?? 'Clasificado por LLM');

                return new IntentResult($intentEnum, $conf, $reason, 'Ollama');
            }
        } catch (\Throwable $e) {
            Log::warning('OllamaIntentClassifier error: ' . $e->getMessage());
        }

        return new IntentResult(IntentType::DESCONOCIDO, 0.0, 'Ollama no disponible', 'Ollama');
    }
}
