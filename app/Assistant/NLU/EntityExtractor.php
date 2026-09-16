<?php

namespace App\Assistant\NLU;

use App\Assistant\Contracts\EntityExtractorInterface;
use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\EntityCollection;
use Illuminate\Support\Facades\DB;

class EntityExtractor implements EntityExtractorInterface
{
    protected array $medicosCache = [];
    protected array $coloniasCache = [];
    protected array $referenciasCache = [];
    protected array $diagnosticosCache = [];

    public function __construct()
    {
        $this->loadCatalogs();
    }

    protected function loadCatalogs(): void
    {
        // 1. Médicos
        try {
            $medicos = DB::table('medicos')->select('id', 'COD_MED', 'NOM_MED', 'JORNADA', 'ESPECIALIDAD')->get();
            foreach ($medicos as $m) {
                $this->medicosCache[] = [
                    'id' => $m->id,
                    'codigo' => $m->COD_MED,
                    'nombre' => trim($m->NOM_MED),
                    'jornada' => $m->JORNADA,
                    'especialidad' => $m->ESPECIALIDAD ?: 'MEDICO GENERAL'
                ];
            }
        } catch (\Throwable $e) {
            $this->medicosCache = [];
        }

        // 2. Colonias
        try {
            $colonias = DB::table('colonias')->select('COD_COL', 'COLONIA')->get();
            foreach ($colonias as $c) {
                $this->coloniasCache[] = [
                    'codigo' => (string)$c->COD_COL,
                    'nombre' => trim($c->COLONIA)
                ];
            }
        } catch (\Throwable $e) {
            $this->coloniasCache = [];
        }

        // 3. Referencias
        try {
            $refs = DB::table('referencias')->select('id', 'nombre', 'tipo')->get();
            foreach ($refs as $r) {
                $this->referenciasCache[] = [
                    'id' => $r->id,
                    'nombre' => trim($r->nombre),
                    'tipo' => $r->tipo
                ];
            }
        } catch (\Throwable $e) {
            $this->referenciasCache = [];
        }

        // 4. Diagnósticos / Patologías (Todas las patologías de la base de datos)
        try {
            $diags = DB::table('diagnosticos')
                ->select('codigo', 'patologia')
                ->whereNotNull('patologia')
                ->where('patologia', '!=', '')
                ->orderBy('patologia')
                ->get();
            foreach ($diags as $d) {
                $nom = trim($d->patologia);
                if (!empty($nom)) {
                    $this->diagnosticosCache[] = [
                        'codigo' => (string)$d->codigo,
                        'nombre' => $nom,
                    ];
                }
            }
        } catch (\Throwable $e) {
            $this->diagnosticosCache = [];
        }
    }

    public function extract(UserMessage $message): EntityCollection
    {
        $clean = $message->cleanText;
        $entities = new EntityCollection();

        // 0. Comprobar si existe una regla semántica entrenada específicamente
        try {
            $trained = app(\App\Assistant\Services\SemanticTrainingService::class)->findTrainedMatch($clean);
            if ($trained) {
                if (!empty($trained['patologia'])) {
                    $entities->set('diagnostico', $trained['patologia'], null, 1.0, [
                        'codigo_cie10' => $trained['codigo_cie10'] ?? null,
                        'display_name' => $trained['patologia']
                    ]);
                }
                if (!empty($trained['patologias']) && is_array($trained['patologias'])) {
                    $entities->set('diagnosticos', $trained['patologias'], null, 1.0);
                }
                if (!empty($trained['medico'])) {
                    $entities->set('medico', $trained['medico'], null, 1.0);
                }
                if (!empty($trained['medicos']) && is_array($trained['medicos'])) {
                    $entities->set('medicos', $trained['medicos'], null, 1.0);
                }
                if (!empty($trained['mes'])) {
                    $entities->set('mes', strtoupper($trained['mes']), null, 1.0);
                }
                if (!empty($trained['meses']) && is_array($trained['meses'])) {
                    $entities->set('meses', array_map('strtoupper', $trained['meses']), null, 1.0);
                }
                if (!empty($trained['ano'])) {
                    $entities->set('ano', (int)$trained['ano'], null, 1.0);
                }
                if (!empty($trained['anos']) && is_array($trained['anos'])) {
                    $entities->set('anos', array_map('intval', $trained['anos']), null, 1.0);
                }
                if (!empty($trained['semana'])) {
                    $entities->set('semana', (int)$trained['semana'], null, 1.0);
                }
                if (!empty($trained['semanas']) && is_array($trained['semanas'])) {
                    $entities->set('semanas', array_map('intval', $trained['semanas']), null, 1.0);
                }
                if (!empty($trained['grupo_edad'])) {
                    $entities->set('grupo_edad', $trained['grupo_edad'], null, 1.0);
                }
                if (!empty($trained['grupos_edad']) && is_array($trained['grupos_edad'])) {
                    $entities->set('grupos_edad', $trained['grupos_edad'], null, 1.0);
                }
                if (isset($trained['desglose_por_edad'])) {
                    $entities->set('desglose_por_edad', (bool)$trained['desglose_por_edad'], null, 1.0);
                }
                if (!empty($trained['condicion'])) {
                    $entities->set('condicion', $trained['condicion'], null, 1.0);
                }
                if (!empty($trained['condiciones']) && is_array($trained['condiciones'])) {
                    $entities->set('condiciones', $trained['condiciones'], null, 1.0);
                }
                if (!empty($trained['sexo'])) {
                    $entities->set('sexo', $trained['sexo'], null, 1.0);
                }
                if (!empty($trained['sexos']) && is_array($trained['sexos'])) {
                    $entities->set('sexos', $trained['sexos'], null, 1.0);
                }
                if (!empty($trained['colonia'])) {
                    $entities->set('colonia', $trained['colonia'], null, 1.0);
                }
                if (!empty($trained['colonias']) && is_array($trained['colonias'])) {
                    $entities->set('colonias', $trained['colonias'], null, 1.0);
                }
                if (!empty($trained['formato'])) {
                    $entities->set('formato_presentacion', $trained['formato'], null, 1.0);
                }
                if (!empty($trained['referencia_anterior']) || !empty($trained['es_seguimiento_hilo'])) {
                    $entities->set('referencia_anterior', true, null, 1.0);
                }
                return $entities;
            }
        } catch (\Throwable $e) {}

        // 1. Normalización de Tiempo (Meses y Años múltiples, Rangos de Meses)
        $mesesCanonicos = [
            1 => 'ENERO', 2 => 'FEBRERO', 3 => 'MARZO', 4 => 'ABRIL',
            5 => 'MAYO', 6 => 'JUNIO', 7 => 'JULIO', 8 => 'AGOSTO',
            9 => 'SEPTIEMBRE', 10 => 'OCTUBRE', 11 => 'NOVIEMBRE', 12 => 'DICIEMBRE'
        ];
        $mesesAliases = [
            'enero' => 1, 'febrero' => 2, 'marzo' => 3, 'abril' => 4,
            'mayo' => 5, 'junio' => 6, 'julio' => 7, 'agosto' => 8,
            'septiembre' => 9, 'setiembre' => 9, 'octubre' => 10, 'noviembre' => 11, 'diciembre' => 12
        ];
        $mesesPattern = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre';
        $rangoPattern = '/\b(?:(?:(?:en\s+el\s+)?(?:periodo|rango)(?:\s+de\s+meses|\s+de)?|desde|del?|de|entre|meses\s+de)\s+)?(?:(?:el\s+|los\s+)?mes(?:es)?\s+de\s+)?(' . $mesesPattern . ')\s*(?:hasta|al?|a|y|-|\/)\s*(?:(?:el\s+|los\s+)?mes(?:es)?\s+de\s+)?(' . $mesesPattern . ')\b/iu';

        $matchedMeses = [];
        $matchedMesesNums = [];
        $esRangoMeses = false;
        $rangoTexto = null;

        $esTodoElAno = (bool)preg_match('/\b(?:(?:ver\s+)?(?:atenciones|consultas|casos|rendimiento|informes?)?\s*(?:de\s+|en\s+|para\s+)?(?:todo\s+el\s+a[ñn]o|a[ñn]o\s+completo|todos\s+los\s+meses|por\s+cada\s+mes\s+del\s+a[ñn]o|durante\s+el\s+a[ñn]o|a\s+lo\s+largo\s+del\s+a[ñn]o)|todo\s+el\s+a[ñn]o|a[ñn]o\s+completo|anual(?:es)?|todos\s+los\s+meses|por\s+cada\s+mes\s+del\s+a[ñn]o)\b/iu', $clean);

        if ($esTodoElAno) {
            $matchedMeses = array_values($mesesCanonicos);
            $matchedMesesNums = array_keys($mesesCanonicos);
            $esRangoMeses = true;
            $rangoTexto = "Todo el Año";
        } elseif (preg_match($rangoPattern, $clean, $mRange)) {
            $m1Nom = strtolower(trim($mRange[1]));
            $m2Nom = strtolower(trim($mRange[2]));
            if (isset($mesesAliases[$m1Nom], $mesesAliases[$m2Nom])) {
                $numInicio = $mesesAliases[$m1Nom];
                $numFin = $mesesAliases[$m2Nom];
                $esRangoMeses = true;

                if ($numInicio <= $numFin) {
                    for ($i = $numInicio; $i <= $numFin; $i++) {
                        $matchedMeses[] = $mesesCanonicos[$i];
                        $matchedMesesNums[] = $i;
                    }
                } else {
                    // Rango interanual (ej: de noviembre a febrero)
                    for ($i = $numInicio; $i <= 12; $i++) {
                        $matchedMeses[] = $mesesCanonicos[$i];
                        $matchedMesesNums[] = $i;
                    }
                    for ($i = 1; $i <= $numFin; $i++) {
                        $matchedMeses[] = $mesesCanonicos[$i];
                        $matchedMesesNums[] = $i;
                    }
                }
                $rangoTexto = "De {$mesesCanonicos[$numInicio]} a {$mesesCanonicos[$numFin]}";
            }
        }

        // Si no fue rango ni todo el año, detectar meses individuales mencionados
        if (empty($matchedMeses)) {
            foreach ($mesesAliases as $mNom => $mNum) {
                if ($mNom === 'setiembre') continue; // evitar duplicar
                if (preg_match('/\b' . $mNom . '\b/iu', $clean) || ($mNom === 'septiembre' && preg_match('/\bsetiembre\b/iu', $clean))) {
                    $matchedMeses[] = $mesesCanonicos[$mNum];
                    $matchedMesesNums[] = $mNum;
                }
            }
        }

        if (!empty($matchedMeses)) {
            if ($esTodoElAno) {
                $entities->set('todo_el_ano', true, 'Todo el Año', 1.0);
                $entities->set('periodo_anual', true, 'Anual', 1.0);
                $entities->set('meses', $matchedMeses, 'Todo el Año', 1.0, [
                    'numeros' => $matchedMesesNums,
                    'es_rango' => true,
                    'es_todo_el_ano' => true,
                    'rango_texto' => 'Todo el Año'
                ]);
            } else {
                $entities->set('mes', $matchedMeses[0], implode(', ', $matchedMeses), 1.0, [
                    'numero_mes' => $matchedMesesNums[0],
                    'meses' => $matchedMeses,
                    'numeros_meses' => $matchedMesesNums,
                    'es_rango' => $esRangoMeses,
                    'rango_texto' => $rangoTexto
                ]);
                $entities->set('meses', $matchedMeses, null, 1.0, [
                    'numeros' => $matchedMesesNums,
                    'es_rango' => $esRangoMeses,
                    'rango_texto' => $rangoTexto
                ]);
                if ($esRangoMeses) {
                    $entities->set('rango_meses', [
                        'inicio' => $matchedMeses[0],
                        'fin' => end($matchedMeses),
                        'meses' => $matchedMeses,
                        'texto' => $rangoTexto
                    ], $rangoTexto, 1.0);
                }
            }
        }

        if (preg_match_all('/\b(202[0-9])\b/', $clean, $ymMatches)) {
            $anos = array_map('intval', array_unique($ymMatches[1]));
            $entities->set('ano', $anos[0], (string)$anos[0], 1.0);
            $entities->set('anos', $anos, null, 1.0);
        }

        // 2. Normalización de Semana Epidemiológica (Múltiple o Simple)
        if (preg_match_all('/\b(?:semanas?|se)\s*(\d+(?:\s*(?:y|,|-|a)\s*\d+)*)\b/iu', $clean, $mSeGroup)) {
            $semanas = [];
            foreach ($mSeGroup[0] as $seChunk) {
                if (preg_match_all('/\d+/', $seChunk, $allNums)) {
                    foreach ($allNums[0] as $n) {
                        $semanas[] = (int)$n;
                    }
                }
            }
            $semanas = array_values(array_unique($semanas));
            if (!empty($semanas)) {
                $entities->set('semana', $semanas[0], (string)$semanas[0], 1.0);
                $entities->set('semanas', $semanas, null, 1.0);
            }
        }

        // 3. Normalización de Grupo de Edad y Desglose Etario
        if (preg_match('/(?:por\s+(?:rangos?|grupos?)(?:\s+de\s+edad)?|con\s+(?:rangos?|grupos?)\s+de\s+edad|desglosad[oa]\s+por\s+edad|rangos?\s+de\s+edad|grupos?\s+etarios?|por\s+edad(?:es)?)/iu', $clean)) {
            $entities->set('desglose_por_edad', true, null, 1.0);
        }

        if (preg_match('/(?:menores?\s+de\s+5(?:\s*a[ñn]os)?|< ?5|ni[ñn]os?\s+menores?|pedi[aá]tric)/iu', $clean, $mGe)) {
            $entities->set('grupo_edad', 'menores_de_5', $mGe[0], 1.0, ['edad_max' => 4, 'label' => 'Menores de 5 Años']);
        } elseif (preg_match('/(?:menores?\s+de\s+(?:1|un)(?:\s*a[ñn]o)?|lactantes?|< ?1)/iu', $clean, $mGe)) {
            $entities->set('grupo_edad', 'menores_de_1', $mGe[0], 1.0, ['edad_max' => 0, 'label' => 'Menores de 1 Año']);
        } elseif (preg_match('/(?:adultos?\s+mayores?|ancianos?|tercera\s+edad|mayores?\s+de\s+60|>= ?60)/iu', $clean, $mGe)) {
            $entities->set('grupo_edad', 'adulto_mayor', $mGe[0], 1.0, ['edad_min' => 60, 'label' => 'Adultos Mayores (≥60)']);
        } elseif (preg_match('/(?:adolescentes?|j[oó]venes?|de\s+10\s+a\s+19)/iu', $clean, $mGe)) {
            $entities->set('grupo_edad', '10_a_19', $mGe[0], 1.0, ['edad_min' => 10, 'edad_max' => 19, 'label' => 'Adolescentes (10-19)']);
        }

        // 4. Normalización de Diagnósticos Múltiples y Códigos CIE-10 (Multiconsultas)
        $diags = $this->resolveAllDiagnoses($clean);
        if (!empty($diags)) {
            $nombresDiags = array_column($diags, 'nombre');
            $codigosDiags = array_column($diags, 'codigo');
            $displayNames = array_column($diags, 'display_name');

            $entities->set('diagnostico', $diags[0]['nombre'], implode(' y ', array_column($diags, 'matched')), 1.0, [
                'codigo_cie10' => $diags[0]['codigo'],
                'display_name' => implode(' Y ', array_unique($displayNames)),
                'diagnosticos' => $nombresDiags,
                'codigos_cie10' => $codigosDiags,
            ]);
            $entities->set('diagnosticos', $nombresDiags, null, 1.0, [
                'codigos_cie10' => $codigosDiags,
                'display_names' => $displayNames,
                'list' => $diags
            ]);
        }

        // 5. Normalización de Médicos Múltiples con Scoring y Desambiguación de Homónimos
        $medicos = $this->resolveAllDoctors($clean);
        if (!empty($medicos)) {
            $nombresMed = array_column($medicos, 'nombre');
            $entities->set('medico', $medicos[0]['nombre'], implode(', ', array_column($medicos, 'matched')), 1.0, [
                'medico_id' => $medicos[0]['id'],
                'codigo_med' => $medicos[0]['codigo'],
                'jornada' => $medicos[0]['jornada'],
                'especialidad' => $medicos[0]['especialidad'],
                'medicos' => $nombresMed,
            ]);
            $entities->set('medicos', $nombresMed, null, 1.0, [
                'list' => $medicos
            ]);
        }

        // 6. Normalización de Colonias (Procedencia - Simple o Múltiple)
        $colonias = $this->resolveAllColonias($clean);
        if (!empty($colonias)) {
            $nombresCol = array_column($colonias, 'nombre');
            $entities->set('colonia', $colonias[0]['nombre'], implode(' y ', array_column($colonias, 'matched')), 1.0, [
                'codigo_col' => $colonias[0]['codigo'],
                'colonias' => $nombresCol
            ]);
            $entities->set('colonias', $nombresCol, null, 1.0, [
                'list' => $colonias
            ]);
        }

        // 7. Normalización de Referencias
        $referencia = $this->resolveReferencia($clean);
        if ($referencia) {
            $entities->set('referencia', $referencia['nombre'], $referencia['matched'], 1.0, [
                'referencia_id' => $referencia['id'],
                'tipo' => $referencia['tipo']
            ]);
        }

        // 8. Normalización de Identidad / DNI / Expediente
        if (preg_match('/\b(\d{4}[- ]?\d{4}[- ]?\d{5})\b/', $clean, $mDni)) {
            $cleanDni = preg_replace('/[^0-9]/', '', $mDni[1]);
            $entities->set('identidad', $cleanDni, $mDni[0], 1.0);
        }
        if (preg_match('/\b(?:exp|expediente|exp\.)\s*#?\s*([a-zA-Z0-9\-]+)\b/iu', $clean, $mExp)) {
            $entities->set('expediente', trim($mExp[1]), $mExp[0], 1.0);
        }

        // 9. Normalización de Modo de Presentación (Individual AT-1 vs Tabla Resumen vs Gráfico vs Excel)
        if (preg_match('/(?:individual(?:es)?|detalle|registros\s+individuales|lista\s+individual|informes?\s*at-?1|tabla\s+at-?1)/iu', $clean)) {
            $entities->set('formato_presentacion', 'informes_at1', null, 1.0);
        } elseif (preg_match('/(?:(?:mostrarl[oa]s?|verl[oa]s?|ponl[oa]s?|p[aá]sal[oa]s?|d[aá]mel[oa]s?|cambial[oa]s?\s+a|en)\s+tabla|tabla\s+(?:resumen|agrupada)|en\s+resumen|^tabla$)/iu', $clean)) {
            $entities->set('formato_presentacion', 'tabla', null, 1.0);
        } elseif (preg_match('/(?:(?:mostrar(?:los|las)?|ver(?:los|las)?|hacer|en|generar|sacar|dame|presentar|dibujar|crear)\s+)?(?:los\s+|las\s+)?gr[aá]fic[ao]s?(?:\s+estad[ií]stic[ao]s?)?|^gr[aá]fic[ao]s?$/iu', $clean)) {
            $entities->set('formato_presentacion', 'grafico', null, 1.0);
            $entities->set('solicita_grafico', true, null, 1.0);
        }

        if (preg_match('/(?:excel|descargar|descarga|b[aá]jame|bajar|exportar|exporta|xls|xlsx)/iu', $clean)) {
            $entities->set('solicita_exportacion', true, null, 1.0);
            $entities->set('solicita_excel', true, null, 1.0);
            if (preg_match('/(?:en\s+excel|solo\s+excel|descargar\s+(?:en\s+)?excel|a\s+excel|tabla\s+(?:de\s+)?excel)/iu', $clean)) {
                $entities->set('formato_presentacion', 'excel', null, 1.0);
            }
        }

        // 10. Detección de Referencia Anafórica (Seguimiento de Hilo)
        if (preg_match('/(?:mostrarl[oa]s?|verl[oa]s?|ponl[oa]s?|d[aá]mel[oa]s?|de\s+(?:es[oa]|ell[oa]s|est[oa]s|lo\s+anterior|esas?\s+patolog[ií]as?|esos?\s+diagn[oó]sticos?))/iu', $clean)) {
            $entities->set('referencia_anterior', true, null, 1.0);
        }

        // 11. Normalización de Límite / Top N y Bottom N
        if (preg_match('/\b(?:[uú]ltim[oa]s?|bottom|(?:menos|menor)\s+frecuentes?)\s*(\d+)?\b/iu', $clean, $mBot)) {
            $lim = !empty($mBot[1]) ? (int)$mBot[1] : 10;
            $entities->set('limite', $lim, (string)$lim, 1.0);
            $entities->set('regla_tipo', 'bottom_n', 'Últimos ' . $lim, 1.0);
            $entities->set('orden', 'asc', 'asc', 1.0);
        } elseif (preg_match('/\b(?:top|primeras?|\d+\s*primeras?|primeros?|\d+\s*primeros?|ranking)\s*(\d+)\b/iu', $clean, $mLim)) {
            $entities->set('limite', (int)$mLim[1], $mLim[0], 1.0);
            $entities->set('regla_tipo', 'top_n', 'Top ' . (int)$mLim[1], 1.0);
            $entities->set('orden', 'desc', 'desc', 1.0);
        } elseif (preg_match('/\b(\d+)\s*(?:primeras?|primeros?|principales|causas?|patolog[ií]as?|diagn[oó]sticos?)\b/iu', $clean, $mLim)) {
            $entities->set('limite', (int)$mLim[1], $mLim[0], 1.0);
            $entities->set('regla_tipo', 'top_n', 'Top ' . (int)$mLim[1], 1.0);
            $entities->set('orden', 'desc', 'desc', 1.0);
        } elseif (preg_match('/\b(?:top|primeras?|primeros?|ranking|principales)\b/iu', $clean)) {
            $entities->set('limite', 10, '10', 1.0);
            $entities->set('regla_tipo', 'top_n', 'Top 10', 1.0);
            $entities->set('orden', 'desc', 'desc', 1.0);
        }

        // 12. Reglas Condicionales Estilo Excel (Mayor que, Menor que, Entre, Igual a, Promedio, Texto)
        $campoEval = 'total';
        if (preg_match('/(?:casos?\s+nuevos?|nuevos?)/iu', $clean)) {
            $campoEval = 'nuevos';
        } elseif (preg_match('/(?:subsiguientes?|casos?\s+subsiguientes?)/iu', $clean)) {
            $campoEval = 'subsiguientes';
        } elseif (preg_match('/(?:mujeres?|femenin[oa]s?)/iu', $clean)) {
            $campoEval = 'mujeres';
        } elseif (preg_match('/(?:hombres?|masculin[oa]s?)/iu', $clean)) {
            $campoEval = 'hombres';
        }
        $entities->set('regla_campo', $campoEval, $campoEval, 1.0);

        if (preg_match('/\b(?:entre|de)\s+(\d+(?:\.\d+)?)\s*(?:y|a|-)\s*(\d+(?:\.\d+)?)\b/iu', $clean, $mRange)) {
            $v1 = (float)$mRange[1];
            $v2 = (float)$mRange[2];
            $entities->set('regla_tipo', 'entre', "Entre {$v1} y {$v2}", 1.0);
            $entities->set('regla_valor_1', $v1, (string)$v1, 1.0);
            $entities->set('regla_valor_2', $v2, (string)$v2, 1.0);
        } elseif (preg_match('/\b(?:mayor(?:es)?\s+(?:que|a)|m[aá]s\s+de|superiores?\s+a|>\s*)\s*(\d+(?:\.\d+)?)\b/iu', $clean, $mGt)) {
            $v1 = (float)$mGt[1];
            $entities->set('regla_tipo', 'mayor_que', "Mayor que {$v1}", 1.0);
            $entities->set('regla_valor_1', $v1, (string)$v1, 1.0);
        } elseif (preg_match('/\b(?:menor(?:es)?\s+(?:que|a)|menos\s+de|inferiores?\s+a|<\s*)\s*(\d+(?:\.\d+)?)\b/iu', $clean, $mLt)) {
            $v1 = (float)$mLt[1];
            $entities->set('regla_tipo', 'menor_que', "Menor que {$v1}", 1.0);
            $entities->set('regla_valor_1', $v1, (string)$v1, 1.0);
        } elseif (preg_match('/\b(?:igual\s+(?:a|=)|exactamente)\s*(\d+(?:\.\d+)?)\b/iu', $clean, $mEq)) {
            $v1 = (float)$mEq[1];
            $entities->set('regla_tipo', 'igual_a', "Igual a {$v1}", 1.0);
            $entities->set('regla_valor_1', $v1, (string)$v1, 1.0);
        } elseif (preg_match('/\b(?:por\s+encima\s+del?\s+(?:promedio|media)|superiores?\s+al?\s+promedio)\b/iu', $clean)) {
            $entities->set('regla_tipo', 'por_encima_promedio', 'Por Encima del Promedio', 1.0);
        } elseif (preg_match('/\b(?:por\s+debajo\s+del?\s+(?:promedio|media)|inferiores?\s+al?\s+promedio)\b/iu', $clean)) {
            $entities->set('regla_tipo', 'por_debajo_promedio', 'Por Debajo del Promedio', 1.0);
        } elseif (preg_match('/\b(?:que\s+contengan?|con\s+palabra|que\s+tengan?)\s+[\'"]?([a-záéíóúñ\s]+)[\'"]?/iu', $clean, $mTxt)) {
            $txt = trim($mTxt[1]);
            if (!empty($txt)) {
                $entities->set('regla_tipo', 'texto_contiene', "Contiene '{$txt}'", 1.0);
                $entities->set('regla_texto', $txt, $txt, 1.0);
            }
        }

        return $entities;
    }

    /**
     * Resuelve todos los diagnósticos presentes en el mensaje del usuario
     */
    public function resolveAllDiagnoses(string $text): array
    {
        $catalogo = [
            'diarrea' => ['nombre' => 'DIARREAS', 'codigo' => '4', 'display' => 'Diarreas'],
            'diarreas' => ['nombre' => 'DIARREAS', 'codigo' => '4', 'display' => 'Diarreas'],
            'gastroenterit' => ['nombre' => 'DIARREAS', 'codigo' => '4', 'display' => 'Diarreas'],
            'resfrio' => ['nombre' => 'RESFRIO COMUN', 'codigo' => '52', 'display' => 'Resfrío Común'],
            'resfriado' => ['nombre' => 'RESFRIO COMUN', 'codigo' => '52', 'display' => 'Resfrío Común'],
            'gripe' => ['nombre' => 'RESFRIO COMUN', 'codigo' => '52', 'display' => 'Resfrío Común'],
            'catarro' => ['nombre' => 'RESFRIO COMUN', 'codigo' => '52', 'display' => 'Resfrío Común'],
            'dengue' => ['nombre' => 'DENGUE', 'codigo' => '330', 'display' => 'Dengue'],
            'hipertens' => ['nombre' => 'HIPERTENSION ARTERIAL', 'codigo' => '55', 'display' => 'Hipertensión Arterial'],
            'presion alta' => ['nombre' => 'HIPERTENSION ARTERIAL', 'codigo' => '55', 'display' => 'Hipertensión Arterial'],
            'diabet' => ['nombre' => 'DIABETES', 'codigo' => '30', 'display' => 'Diabetes Mellitus'],
            'azucar' => ['nombre' => 'DIABETES', 'codigo' => '30', 'display' => 'Diabetes Mellitus'],
            'asucar' => ['nombre' => 'DIABETES', 'codigo' => '30', 'display' => 'Diabetes Mellitus'],
            'neumon' => ['nombre' => 'NEUMONIAS', 'codigo' => '47', 'display' => 'Neumonías'],
            'neumonia' => ['nombre' => 'NEUMONIAS', 'codigo' => '47', 'display' => 'Neumonías'],
            'neumonias' => ['nombre' => 'NEUMONIAS', 'codigo' => '47', 'display' => 'Neumonías'],
            'asma' => ['nombre' => 'ASMA BRONQUIAL', 'codigo' => '49', 'display' => 'Asma Bronquial'],
            'parasit' => ['nombre' => 'PARASITOSIS INTESTINAL', 'codigo' => '127', 'display' => 'Parasitosis Intestinal'],
            'faringit' => ['nombre' => 'FARINGITIS', 'codigo' => '51', 'display' => 'Faringitis'],
            'amigdalit' => ['nombre' => 'FARINGOAMIGDALITIS', 'codigo' => '48', 'display' => 'Faringoamigdalitis'],
            'gastritis' => ['nombre' => 'GASTRITIS', 'codigo' => '73', 'display' => 'Gastritis'],
            'lumbalgia' => ['nombre' => 'LUMBALGIA', 'codigo' => '17', 'display' => 'Lumbalgia'],
            'otitis' => ['nombre' => 'OTITIS MEDIA', 'codigo' => '71', 'display' => 'Otitis Media'],
            'dermatitis' => ['nombre' => 'DERMATITIS', 'codigo' => '64', 'display' => 'Dermatitis'],
            'rinitis' => ['nombre' => 'RINITIS ALERGICA', 'codigo' => '282', 'display' => 'Rinitis Alérgica'],
            'infeccion urinaria' => ['nombre' => 'ITU', 'codigo' => '53', 'display' => 'Infección Urinaria (ITU)'],
            'itu' => ['nombre' => 'ITU', 'codigo' => '53', 'display' => 'Infección Urinaria (ITU)'],
            'prenatal' => ['nombre' => 'ATENCION PRENATAL', 'codigo' => '104', 'display' => 'Atención Prenatal'],
            'embarazo' => ['nombre' => 'ATENCION PRENATAL', 'codigo' => '104', 'display' => 'Atención Prenatal'],
            'embarazada' => ['nombre' => 'ATENCION PRENATAL', 'codigo' => '104', 'display' => 'Atención Prenatal'],
        ];

        $matched = [];
        $addedNames = [];

        // 1. Coincidencia por substring
        foreach ($catalogo as $trigger => $info) {
            if (str_contains($text, $trigger)) {
                if (!in_array($info['nombre'], $addedNames)) {
                    $matched[] = [
                        'nombre' => $info['nombre'],
                        'codigo' => $info['codigo'],
                        'display_name' => $info['display'],
                        'matched' => $trigger
                    ];
                    $addedNames[] = $info['nombre'];
                }
            }
        }

        // 2. Coincidencia por distancia de Levenshtein para errores tipográficos
        if (empty($matched)) {
            $palabras = preg_split('/[^\p{L}\p{N}]+/u', $text);
            foreach ($palabras as $p) {
                if (mb_strlen($p) < 4) continue;
                foreach ($catalogo as $trigger => $info) {
                    if (levenshtein($p, $trigger) <= 2) {
                        if (!in_array($info['nombre'], $addedNames)) {
                            $matched[] = [
                                'nombre' => $info['nombre'],
                                'codigo' => $info['codigo'],
                                'display_name' => $info['display'],
                                'matched' => $p
                            ];
                            $addedNames[] = $info['nombre'];
                        }
                    }
                }
            }
        }

        // 3. Coincidencia directa con TODAS las patologías oficiales de la base de datos
        foreach ($this->diagnosticosCache as $d) {
            $nomDiag = mb_strtolower($d['nombre']);
            if (mb_strlen($nomDiag) < 4) continue;
            if (str_contains($text, $nomDiag)) {
                if (!in_array($d['nombre'], $addedNames)) {
                    $matched[] = [
                        'nombre' => $d['nombre'],
                        'codigo' => $d['codigo'],
                        'display_name' => $d['nombre'],
                        'matched' => $d['nombre']
                    ];
                    $addedNames[] = $d['nombre'];
                }
            }
        }

        return $matched;
    }

    /**
     * Resuelve todos los médicos mencionados en el texto aplicando scoring ponderado y desambiguación de homónimos
     */
    public function resolveAllDoctors(string $text): array
    {
        $stopWords = [
            'dr', 'dr.', 'dra', 'dra.', 'doctor', 'doctora', 'medico', 'médico',
            'mss', 'mss.', 'lic', 'lic.', 'licenciada', 'licenciado', 'general',
            'servicio', 'social', 'atenciones', 'consultas', 'del', 'de', 'la', 'el', 'los', 'las', 'con', 'en'
        ];

        // Nombres muy comunes en la base de datos que por sí solos no deben identificar un médico exclusivo
        $commonNames = ['enrique', 'jose', 'maria', 'luis', 'ana', 'carlos', 'pedro', 'francisco', 'rene', 'sofia', 'lucia'];

        // Extraer palabras significativas del usuario
        $rawTokens = preg_split('/[^\p{L}\p{N}]+/u', mb_strtolower($text));
        $userTokens = [];
        foreach ($rawTokens as $t) {
            if (mb_strlen($t) >= 3 && !in_array($t, $stopWords)) {
                $userTokens[] = $t;
            }
        }

        if (empty($userTokens) && !empty($this->medicosCache)) {
            return [];
        }

        $candidates = [];

        foreach ($this->medicosCache as $m) {
            $rawNombre = mb_strtolower($m['nombre']);
            // Limpiar prefijos de títulos del nombre del médico
            $cleanNombre = preg_replace('/^(?:dr\.?|dra\.?|mss\.?|lic\.?|doctora?|m[eé]dico)\s+/iu', '', $rawNombre);
            $cleanNombre = trim($cleanNombre);

            $partes = array_filter(
                preg_split('/[^\p{L}\p{N}]+/u', $cleanNombre),
                fn($p) => mb_strlen($p) >= 3 && !in_array($p, $stopWords)
            );
            $partes = array_values($partes);

            if (empty($partes)) continue;

            $score = 0;
            $matchedParts = [];
            $matchedUserTokens = [];

            // A. Coincidencia de frase exacta / nombre completo
            if (str_contains(mb_strtolower($text), $cleanNombre)) {
                $score += 100;
                $matchedParts[] = $cleanNombre;
                $matchedUserTokens = array_merge($matchedUserTokens, $partes);
            } else {
                // B. Scoring ponderado por tokens
                foreach ($partes as $idx => $p) {
                    $isSurname = ($idx >= 1); // Apellidos suelen estar al final
                    $isCommon = in_array($p, $commonNames);

                    // Si el token es solo una palabra compartida y en el texto dice "colonia [palabra]", no asignarle peso de médico
                    if (preg_match('/\b(?:colonia|col\.|barrio|sector|res\.|aldea)\s+' . preg_quote($p, '/') . '\b/iu', $text)) {
                        continue;
                    }

                    // Peso base del token
                    $tokenWeight = $isSurname ? 12 : ($isCommon ? 2 : 8);

                    // 1. Coincidencia exacta con token del usuario
                    if (in_array($p, $userTokens)) {
                        $score += $tokenWeight;
                        $matchedParts[] = $p;
                        $matchedUserTokens[] = $p;
                    } else {
                        // 2. Coincidencia difusa (Levenshtein / similar)
                        foreach ($userTokens as $ut) {
                            if (mb_strlen($ut) >= 4 && (levenshtein($ut, $p) <= 1 || (similar_text($ut, $p, $pct) && $pct >= 82))) {
                                $score += ($tokenWeight * 0.85);
                                $matchedParts[] = $p;
                                $matchedUserTokens[] = $ut;
                                break;
                            }
                        }
                    }
                }
            }

            if ($score >= 8) {
                $candidates[] = [
                    'id' => $m['id'],
                    'codigo' => $m['codigo'],
                    'nombre' => $m['nombre'],
                    'jornada' => $m['jornada'],
                    'especialidad' => $m['especialidad'],
                    'score' => $score,
                    'matched_tokens' => array_unique($matchedUserTokens),
                    'matched' => implode(' ', array_unique($matchedParts))
                ];
            }
        }

        if (empty($candidates)) {
            return [];
        }

        // Ordenar candidatos por puntuación descendente
        usort($candidates, fn($a, $b) => $b['score'] <=> $a['score']);

        $topScore = $candidates[0]['score'];
        $selected = [];

        // Caso 1: Hay coincidencia exacta de nombre completo (score >= 50)
        if ($topScore >= 50) {
            foreach ($candidates as $c) {
                if ($c['score'] >= 50) {
                    $selected[] = $c;
                }
            }
        } elseif ($topScore >= 16) {
            // Caso 2: Puntuación alta por nombre + apellido (ej. Lenin Pacheco)
            foreach ($candidates as $c) {
                if ($c['score'] >= ($topScore * 0.80)) {
                    $selected[] = $c;
                }
            }
        } else {
            // Caso 3: Búsqueda por apellido compartido (ej. "Rodas" o "Manzanares" o "Cruz")
            // Los que compartan el apellido tendrán una puntuación idéntica o muy cercana
            foreach ($candidates as $c) {
                if ($c['score'] >= ($topScore * 0.85)) {
                    $selected[] = $c;
                }
            }
        }

        // Caso 4: Si el usuario solicitó múltiples médicos diferentes conectados (ej. "dra sosa y dr varela")
        // Buscar candidatos adicionales que hayan hecho match con otros tokens completamente distintos
        $usedTokens = [];
        foreach ($selected as $s) {
            $usedTokens = array_merge($usedTokens, $s['matched_tokens']);
        }
        $usedTokens = array_unique($usedTokens);

        foreach ($candidates as $c) {
            $remainingTokens = array_diff($c['matched_tokens'], $usedTokens);
            // Debe tener al menos 1 token independiente fuerte (score >= 10)
            if (!empty($remainingTokens) && $c['score'] >= 10) {
                if (!in_array($c['id'], array_column($selected, 'id'))) {
                    $selected[] = $c;
                    $usedTokens = array_merge($usedTokens, $c['matched_tokens']);
                }
            }
        }

        return $selected;
    }

    /**
     * Resuelve todas las colonias coincidentes desde la base de datos (Soporta múltiples procedencias)
     */
    public function resolveAllColonias(string $text): array
    {
        $clean = mb_strtolower($text);
        $matched = [];
        $matchedCodes = [];

        // 1. Coincidencias exactas o de nombre completo primero (prioridad a nombres compuestos)
        foreach ($this->coloniasCache as $c) {
            $nomCol = mb_strtolower($c['nombre']);
            if (empty($nomCol) || mb_strlen($nomCol) < 3) continue;

            if (str_contains($clean, $nomCol)) {
                if (!in_array($c['codigo'], $matchedCodes)) {
                    $matched[] = [
                        'codigo' => $c['codigo'],
                        'nombre' => $c['nombre'],
                        'matched' => $c['nombre']
                    ];
                    $matchedCodes[] = $c['codigo'];
                }
            }
        }

        // 2. Si no hubo coincidencia completa o para detectar adicionales, probar por palabras distintivas
        if (empty($matched)) {
            foreach ($this->coloniasCache as $c) {
                $nomCol = mb_strtolower($c['nombre']);
                if (empty($nomCol) || mb_strlen($nomCol) < 3) continue;

                $partes = array_filter(explode(' ', $nomCol), fn($p) => mb_strlen($p) >= 4 && !in_array($p, ['colonia', 'col.', 'res.', 'villa', 'altos', 'del', 'los', 'las']));
                foreach ($partes as $p) {
                    if (preg_match('/\b' . preg_quote($p, '/') . '\b/iu', $clean)) {
                        if (!in_array($c['codigo'], $matchedCodes)) {
                            $matched[] = [
                                'codigo' => $c['codigo'],
                                'nombre' => $c['nombre'],
                                'matched' => $p
                            ];
                            $matchedCodes[] = $c['codigo'];
                            break;
                        }
                    }
                }
            }
        }

        return $matched;
    }

    /**
     * Resuelve colonias desde la base de datos (primera coincidencia)
     */
    public function resolveColonia(string $text): ?array
    {
        $all = $this->resolveAllColonias($text);
        return !empty($all) ? $all[0] : null;
    }

    /**
     * Resuelve instituciones de referencia desde la base de datos
     */
    public function resolveReferencia(string $text): ?array
    {
        $clean = mb_strtolower($text);

        foreach ($this->referenciasCache as $r) {
            $nomRef = mb_strtolower($r['nombre']);
            if (empty($nomRef) || mb_strlen($nomRef) < 3) continue;

            // 1. Substring completo
            if (str_contains($clean, $nomRef)) {
                return [
                    'id' => $r['id'],
                    'nombre' => $r['nombre'],
                    'tipo' => $r['tipo'],
                    'matched' => $r['nombre']
                ];
            }

            // 2. Palabras clave de hospitales conocidos
            $keywords = ['san felipe', 'hospital escuela', 'mario mendoza', 'santa rosita', 'cliper', 'materno infantil', 'ihss', 'diabetico'];
            foreach ($keywords as $kw) {
                if (str_contains($nomRef, $kw) && str_contains($clean, $kw)) {
                    return [
                        'id' => $r['id'],
                        'nombre' => $r['nombre'],
                        'tipo' => $r['tipo'],
                        'matched' => $kw
                    ];
                }
            }
        }

        return null;
    }

    /**
     * Resuelve un médico individual para compatibilidad con código anterior.
     */
    public function resolveDoctor(string $text): ?array
    {
        $all = $this->resolveAllDoctors($text);
        return !empty($all) ? $all[0] : null;
    }
}
