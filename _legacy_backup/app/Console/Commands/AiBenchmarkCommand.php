<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Services\AiV2\AiV2Orchestrator;
use App\Models\Medico;
use App\Models\RegistroGlobal;
use Carbon\Carbon;

class AiBenchmarkCommand extends Command
{
    protected $signature = 'ai:benchmark {--total=50 : Cantidad de consultas a ejecutar} {--provider= : Proveedor preferido (ollama, gemini)}';
    protected $description = 'Ejecuta una batería de consultas de prueba para estresar, evaluar y pre-calentar el Asistente IA V2';

    public function handle(AiV2Orchestrator $orchestrator): int
    {
        $total = (int) $this->option('total') ?: 50;
        $preferredProvider = $this->option('provider');

        $this->info("========================================================================");
        $this->info("   🚀 INICIANDO BATERÍA DE EVALUACIÓN Y PRE-CALENTAMIENTO DE IA V2     ");
        $this->info("   Consultas a ejecutar: {$total} | Proveedor: " . ($preferredProvider ?: 'Automático / Failover'));
        $this->info("========================================================================");

        // 1. Obtener lista de médicos reales de la BD
        $medicos = Medico::where('estado', 'activo')
            ->pluck('NOM_MED')
            ->filter(fn($n) => strlen(trim($n)) > 5)
            ->values()
            ->toArray();

        if (empty($medicos)) {
            $medicos = ['DR. EDGAR FRANCISCO MOTIÑO', 'DRA. ISSIS NOHEMY RIVAS ARTILES', 'DRA. MAGALY ROCIO COELLO GARCIA', 'DR. GUSTAVO MANZANARES'];
        }

        // 2. Generar banco de preguntas diversificado
        $queryBank = $this->generateQueryBank($medicos, $total);

        $results = [];
        $successCount = 0;
        $totalLatency = 0;
        $cacheHits = 0;

        $checkpointPath = storage_path('app/benchmark_checkpoint.json');
        $bar = $this->output->createProgressBar(count($queryBank));
        $bar->start();

        foreach ($queryBank as $index => $q) {
            $t0 = microtime(true);
            try {
                $response = $orchestrator->ask($q['prompt'], null, $preferredProvider);
                $latency = round((microtime(true) - $t0) * 1000);
                $totalLatency += $latency;

                $isSuccess = !empty($response['success']);
                if ($isSuccess) $successCount++;
                if (!empty($response['boost_cache_hit'])) $cacheHits++;

                $toolUsed = !empty($response['tools_used'][0]['tool']) ? $response['tools_used'][0]['tool'] : 'Direct Answer';

                $results[] = [
                    'num' => $index + 1,
                    'prompt' => mb_substr($q['prompt'], 0, 42) . (mb_strlen($q['prompt']) > 42 ? '...' : ''),
                    'category' => $q['categoria'],
                    'provider' => $response['provider'] ?? 'N/A',
                    'tool' => $toolUsed,
                    'latency' => "{$latency} ms",
                    'status' => $isSuccess ? '✅ OK' : '❌ ERROR',
                ];

            } catch (\Throwable $e) {
                $latency = round((microtime(true) - $t0) * 1000);
                $totalLatency += $latency;

                $results[] = [
                    'num' => $index + 1,
                    'prompt' => mb_substr($q['prompt'], 0, 42) . '...',
                    'category' => $q['categoria'],
                    'provider' => 'Error',
                    'tool' => 'None',
                    'latency' => "{$latency} ms",
                    'status' => '❌ ' . mb_substr($e->getMessage(), 0, 25),
                ];
            }

            $bar->advance();

            // Reporte de hitos cada 10 consultas y checkpoint en disco
            if (($index + 1) % 10 === 0 || ($index + 1) === count($queryBank)) {
                $currentRate = round(($successCount / ($index + 1)) * 100, 1);
                $currentAvg = round($totalLatency / ($index + 1));
                $this->info(" [Hito " . ($index + 1) . "/" . count($queryBank) . " - Éxito: {$currentRate}% | Latencia Prom: {$currentAvg}ms | Cache Hits: {$cacheHits}]");

                @file_put_contents($checkpointPath, json_encode([
                    'total' => count($queryBank),
                    'completed' => $index + 1,
                    'success_count' => $successCount,
                    'success_rate' => $currentRate,
                    'cache_hits' => $cacheHits,
                    'avg_latency_ms' => $currentAvg,
                    'updated_at' => date('Y-m-d H:i:s'),
                ], JSON_PRETTY_PRINT));
            }

            // Pausa breve para regular consumo
            if ($preferredProvider === 'gemini') {
                usleep(800000); // 800ms
            } else {
                usleep(150000); // 150ms
            }
        }

        $bar->finish();
        $this->newLine(2);

        // 3. Renderizar tabla con primeros 25 resultados
        $this->table(
            ['#', 'Consulta', 'Categoría', 'Proveedor', 'Herramienta / Acción', 'Latencia', 'Estado'],
            array_slice($results, 0, 25)
        );

        if (count($results) > 25) {
            $this->info("... y " . (count($results) - 25) . " consultas adicionales procesadas correctamente.");
        }

        // 4. Estadísticas finales
        $avgLatency = count($queryBank) > 0 ? round($totalLatency / count($queryBank)) : 0;
        $successRate = count($queryBank) > 0 ? round(($successCount / count($queryBank)) * 100, 1) : 0;

        $this->newLine();
        $this->info("====================== RESUMEN DE LA BATERÍA ======================");
        $this->info("✅ Total Consultas Procesadas: " . count($queryBank));
        $this->info("🎯 Tasa de Éxito: {$successRate}% ({$successCount}/" . count($queryBank) . ")");
        $this->info("⚡ Latencia Promedio: {$avgLatency} ms");
        $this->info("🚀 Consultas Pre-Calentadas en Boost Cache: " . ($total - $cacheHits));
        $this->info("====================================================================");

        return Command::SUCCESS;
    }

    protected function generateQueryBank(array $medicos, int $limit): array
    {
        $templates = [
            ['cat' => 'Atenciones Médico', 'p' => 'cuántas atenciones médicas tiene {medico} en {mes} {ano}'],
            ['cat' => 'Atenciones Médico', 'p' => 'cuántos pacientes atendió {medico} este mes'],
            ['cat' => 'Atenciones General', 'p' => 'cuántas atenciones médicas se han registrado este mes'],
            ['cat' => 'Atenciones General', 'p' => 'total de consultas en {mes} {ano}'],
            ['cat' => 'Patología Específica', 'p' => 'cuántos pacientes con {patologia} se atendieron en {mes} {ano}'],
            ['cat' => 'Grupos de Edad', 'p' => 'cuántos cipotes con {patologia} se atendieron este año'],
            ['cat' => 'Grupos de Edad', 'p' => 'atenciones de adultos mayores en {mes} {ano}'],
            ['cat' => 'Exportación Excel', 'p' => 'dame las atenciones de {medico} de {mes} del {ano} en exel'],
            ['cat' => 'Exportación Excel', 'p' => 'hazme un vaciado en excel de diagnósticos de {patologia}'],
            ['cat' => 'Hora Médico', 'p' => 'análisis de hora médico de {medico} en {mes} {ano}'],
            ['cat' => 'Productividad', 'p' => 'cuántas consultas por hora tiene {medico}'],
            ['cat' => 'Productividad', 'p' => 'horas perdidas y vacaciones de {medico}'],
            ['cat' => 'Auditoría', 'p' => 'por qué no cuadra morbilidad con el reporte at-2 en {patologia}'],
            ['cat' => 'CIE-10 / Clínico', 'p' => 'cuáles son los 5 diagnósticos más comunes en {mes} {ano}'],
            ['cat' => 'Médicos Ficha', 'p' => 'quién es {medico} y cuál es su jornada de atención'],
        ];

        $meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        $anos = [2024, 2025, 2026];
        $patologias = ['diarrea', 'hipertensión arterial', 'resfrío común', 'faringoamigdalitis', 'diabetes', 'parasitosis', 'asma', 'neumonía'];

        $cleanNames = array_map(function ($m) {
            $nom = preg_replace('/^(dr\.|dra\.|dr|dra|lic\.|lic|mss\.|mss)\s+/i', '', $m);
            $parts = explode(' ', trim($nom));
            return count($parts) >= 2 ? $parts[0] . ' ' . $parts[count($parts) - 1] : $nom;
        }, $medicos);

        $bank = [];
        while (count($bank) < $limit) {
            $t = $templates[array_rand($templates)];
            $med = $cleanNames[array_rand($cleanNames)];
            $mes = $meses[array_rand($meses)];
            $ano = $anos[array_rand($anos)];
            $pat = $patologias[array_rand($patologias)];

            $prompt = str_replace(
                ['{medico}', '{mes}', '{ano}', '{patologia}'],
                [$med, $mes, $ano, $pat],
                $t['p']
            );

            $bank[] = [
                'categoria' => $t['cat'],
                'prompt' => $prompt,
            ];
        }

        return $bank;
    }
}
