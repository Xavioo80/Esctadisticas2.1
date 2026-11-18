<?php

namespace App\Services\AiV2\Mcp\Tools;

use App\Services\AiV2\Contracts\McpToolInterface;
use App\Services\Ai\AiToolsService;

class ConsultarAtencionesMcp implements McpToolInterface
{
    protected AiToolsService $toolsService;

    public function __construct(AiToolsService $toolsService)
    {
        $this->toolsService = $toolsService;
    }

    public function getName(): string
    {
        return 'consultar_atenciones';
    }

    public function getDescription(): string
    {
        return 'Consulta el número y detalle de atenciones médicas y epidemiológicas con filtros por semana epidemiológica (se), mes, año, fecha, médico, diagnóstico/patología, sexo, edad o colonia.';
    }

    public function getSchema(): array
    {
        return [
            'type' => 'object',
            'properties' => [
                'diagnostico' => [
                    'type' => 'string',
                    'description' => 'Patología, enfermedad o código CIE-10 a buscar en los 7 diagnósticos (ej: "diarrea", "hipertension", "neumonia", "dengue").'
                ],
                'se' => [
                    'type' => 'integer',
                    'description' => 'Número de Semana Epidemiológica (1 al 53). Ej: 9 para semana 9.'
                ],
                'condicion_diagnostico' => [
                    'type' => 'string',
                    'enum' => ['N', 'S', 'todas'],
                    'description' => 'Condición del diagnóstico: "N" (solo casos nuevos), "S" (solo subsiguientes/controles), o "todas" (por defecto).'
                ],
                'fecha_especifica' => [
                    'type' => 'string',
                    'description' => 'Fecha exacta en formato YYYY-MM-DD (ej: 2026-08-27).'
                ],
                'fecha_inicio' => [
                    'type' => 'string',
                    'description' => 'Fecha inicial del rango YYYY-MM-DD.'
                ],
                'fecha_fin' => [
                    'type' => 'string',
                    'description' => 'Fecha final del rango YYYY-MM-DD.'
                ],
                'mes' => [
                    'type' => 'integer',
                    'description' => 'Número de mes (1 al 12) o nombre del mes.'
                ],
                'anio' => [
                    'type' => 'integer',
                    'description' => 'Año de consulta (ej: 2026).'
                ],
                'medico' => [
                    'type' => 'string',
                    'description' => 'Nombre, apellido o fragmento del médico a buscar.'
                ],
                'sexo' => [
                    'type' => 'string',
                    'enum' => ['H', 'M', 'hombre', 'mujer'],
                    'description' => 'Filtrar por sexo: "H" para Hombre/Masculino, "M" para Mujer/Femenino.'
                ],
                'cond_paciente' => [
                    'type' => 'string',
                    'enum' => ['N', 'S', 'todas'],
                    'description' => 'Condición del PACIENTE en la consulta: "N" para paciente Nuevo, "S" para paciente Subsiguiente/Control. (Difiere de condicion_diagnostico).'
                ],
                'grupo_etario' => [
                    'type' => 'string',
                    'enum' => ['menor_1_mes', 'menor_5', 'nino', 'adolescente', 'adulto', 'adulto_mayor'],
                    'description' => 'Filtro por grupo de edad.'
                ],
                'colonia' => [
                    'type' => 'string',
                    'description' => 'Colonia, barrio o comunidad de procedencia del paciente.'
                ],
                'referido' => [
                    'type' => 'string',
                    'enum' => ['enviada', 'recibida'],
                    'description' => 'Filtrar por referencias enviadas o recibidas.'
                ]
            ],
            'required' => []
        ];
    }

    public function execute(array $arguments): array
    {
        // ── PRE-PROCESADOR DE SINÓNIMOS Y CAMPOS EPIDEMIOLÓGICOS (PHP) ──────

        // 1. Semana epidemiológica (semana / se / semana_epidemiologica)
        if (!empty($arguments['semana']) && empty($arguments['se'])) {
            $arguments['se'] = (int) $arguments['semana'];
        }

        // 2. Rescatar grupo_etario mal puesto en campo 'medico' por el LLM
        if (!empty($arguments['medico'])) {
            $posibleEdad = $this->resolveGrupoEtario($arguments['medico']);
            $terminos = ['cipote','cipotes','nino','ninos','niño','niños','infante','bebe','bebes',
                         'adolescente','adolescentes','joven','jovenes','adulto mayor','adultos mayores',
                         'anciano','ancianos','tercera edad','menor','menores','muchacho','muchachos'];
            $med = mb_strtolower(trim($arguments['medico']));
            if (in_array($med, $terminos) || $posibleEdad !== $arguments['medico']) {
                $arguments['grupo_etario'] = $posibleEdad;
                unset($arguments['medico']);
            }
        }

        // 3. Grupo etario explícito
        if (!empty($arguments['grupo_etario'])) {
            $arguments['grupo_etario'] = $this->resolveGrupoEtario($arguments['grupo_etario']);
        }

        // 4. Sexo normalizado: H = Hombre, M = Mujer (Base de datos CIS San Miguel / AT-1)
        if (!empty($arguments['sexo'])) {
            $s = mb_strtolower(trim($arguments['sexo']));
            $arguments['sexo'] = match(true) {
                in_array($s, ['masculino', 'hombre', 'varon', 'varón', 'masc', 'h']) => 'H',
                in_array($s, ['femenino', 'mujer', 'dama', 'fem', 'm'])             => 'M',
                default => strtoupper($arguments['sexo']),
            };
        }

        // 5. Condición del paciente normalizada (N = Nuevo, S = Subsiguiente)
        if (!empty($arguments['cond_paciente']) && empty($arguments['cond'])) {
            $arguments['cond'] = $arguments['cond_paciente'];
        }

        // 6. Mes: nombre en español → número
        if (!empty($arguments['mes']) && is_string($arguments['mes'])) {
            $arguments['mes'] = $this->resolveMonthNumber($arguments['mes']);
        }

        return $this->toolsService->executeTool('consultar_atenciones', $arguments);
    }

    protected function resolveGrupoEtario(string $term): string
    {
        $t = mb_strtolower(trim($term));
        return match(true) {
            in_array($t, ['bebe','bebes','lactante','lactantes','recien nacido','neonato']) => 'menor_1_mes',
            (str_contains($t,'menor') && str_contains($t,'5')) || $t === 'menor_5' => 'menor_5',
            in_array($t, ['cipote','cipotes','nino','ninos','niño','niños','infante','infantes',
                          'pequeno','pequenos','chico','chicos']) => 'nino',
            in_array($t, ['adolescente','adolescentes','joven','jovenes','jóvenes',
                          'muchacho','muchachos','teen','teens']) => 'adolescente',
            str_contains($t,'mayor') || str_contains($t,'ancian') || str_contains($t,'abuel') ||
                in_array($t, ['vejez','tercera edad','adulto_mayor','viejito','viejitos']) => 'adulto_mayor',
            in_array($t, ['adulto','adultos','persona','personas','maduro']) => 'adulto',
            default => $term,
        };
    }

    protected function resolveMonthNumber(string $mes): int|string
    {
        $map = [
            'enero'=>1,'febrero'=>2,'marzo'=>3,'abril'=>4,'mayo'=>5,'junio'=>6,
            'julio'=>7,'agosto'=>8,'septiembre'=>9,'setiembre'=>9,'octubre'=>10,
            'noviembre'=>11,'diciembre'=>12,
        ];
        return $map[mb_strtolower(trim($mes))] ?? $mes;
    }

    public function formatMarkdown(array $result, array $args = []): string
    {
        if (isset($result['total_atenciones']) && $result['total_atenciones'] === 0) {
            return "### **📊 Atenciones y Diagnósticos**\n\n⚠️ " . ($result['mensaje'] ?? 'No se encontraron registros con los filtros indicados.');
        }

        $total = number_format($result['total_atenciones'] ?? 0);
        $fem = number_format($result['desglose_por_sexo']['femenino'] ?? 0);
        $mas = number_format($result['desglose_por_sexo']['masculino'] ?? 0);

        $periodo = [];
        if (!empty($args['diagnostico'])) {
            $periodo[] = "🦠 Patología: " . strtoupper($args['diagnostico']);
        }
        if (!empty($args['se']) || !empty($args['semana'])) {
            $periodo[] = "📅 SE " . ($args['se'] ?? $args['semana']);
        }
        if (!empty($args['medico'])) {
            $periodo[] = "🩺 " . ucwords(strtolower($args['medico']));
        }
        if (!empty($args['mes'])) {
            $mesesMap = [
                1 => 'Enero', 2 => 'Febrero', 3 => 'Marzo', 4 => 'Abril',
                5 => 'Mayo', 6 => 'Junio', 7 => 'Julio', 8 => 'Agosto',
                9 => 'Septiembre', 10 => 'Octubre', 11 => 'Noviembre', 12 => 'Diciembre'
            ];
            $mNom = $mesesMap[(int)$args['mes']] ?? (string)$args['mes'];
            $periodo[] = "Mes: {$mNom}";
        }
        if (!empty($args['ano']) || !empty($args['anio'])) {
            $periodo[] = "Año: " . ($args['ano'] ?? $args['anio']);
        }
        if (!empty($args['colonia'])) {
            $periodo[] = "📍 " . ucwords(strtolower($args['colonia']));
        }

        $tituloPeriodo = !empty($periodo) ? " (" . implode(' | ', $periodo) . ")" : "";

        $md = "### **📊 Atenciones Médicas Registradas{$tituloPeriodo}**\n\n";
        $md .= "- 📈 **Total de Casos / Consultas:** `{$total}`\n";
        $md .= "- 👩 **Mujeres:** `{$fem}` | 👨 **Hombres:** `{$mas}`\n";

        // Desglose de Condición de Pacientes y Diagnósticos (Nuevos vs Subsiguientes)
        if (isset($result['desglose_por_condicion_diagnostico'])) {
            $nuevos = number_format($result['desglose_por_condicion_diagnostico']['nuevos'] ?? 0);
            $subs = number_format($result['desglose_por_condicion_diagnostico']['subsiguientes'] ?? 0);
            $md .= "- 🆕 **Casos Nuevos (Condición 'N'):** `{$nuevos}`\n";
            $md .= "- 🔄 **Casos Subsiguientes / Controles (Condición 'S'):** `{$subs}`\n";
        } elseif (isset($result['desglose_por_condicion_paciente'])) {
            $pNuevos = number_format($result['desglose_por_condicion_paciente']['pacientes_nuevos'] ?? 0);
            $pSubs = number_format($result['desglose_por_condicion_paciente']['pacientes_subsecuentes'] ?? 0);
            $md .= "- 🆕 **Pacientes Nuevos (N):** `{$pNuevos}` | 🔄 **Subsecuentes (S):** `{$pSubs}`\n";
        }

        // Desglose Mensual si abarca varios meses o si fue solicitado por mes
        if (!empty($result['desglose_por_mes']) && count($result['desglose_por_mes']) > 1) {
            $md .= "\n#### 📅 **Desglose de Atenciones por Cada Mes:**\n\n";
            $md .= "| Mes | Atenciones Registradas |\n";
            $md .= "| :--- | :--- |\n";
            foreach ($result['desglose_por_mes'] as $dm) {
                $mNom = ucfirst(strtolower($dm['mes'] ?? 'Sin Mes'));
                $mTot = number_format($dm['atenciones'] ?? 0);
                $md .= "| 🗓️ **{$mNom}** | `{$mTot}` consultas |\n";
            }
        }

        // Principales Diagnósticos encontrados si no se filtró por uno específico
        if (!empty($result['principales_diagnosticos']) && empty($args['diagnostico'])) {
            $limite = !empty($args['limite']) ? (int)$args['limite'] : 10;
            $md .= "\n#### *Principales Diagnósticos:* \n";
            foreach (array_slice($result['principales_diagnosticos'], 0, $limite) as $idx => $d) {
                $pos = $idx + 1;
                $md .= "{$pos}. 🩺 **{$d['diagnostico']}:** " . number_format($d['cantidad']) . " casos\n";
            }
        }

        return $md;
    }
}
