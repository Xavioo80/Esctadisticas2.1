    <div class="filter-container no-print" style="padding: 0.45rem 0.85rem; background: var(--bg-surface); border-bottom: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; gap: 0.65rem; flex-wrap: nowrap; flex-shrink: 0;">
        <!-- 1. Título e Ícono Oficial (Sin subtítulo) -->
        <div style="display: flex; align-items: center; gap: 0.45rem; flex-shrink: 0; margin-right: 0.25rem;">
            <i class="bi bi-clipboard2-pulse text-primary tb9-header-icon" style="font-size: 1.15rem;"></i>
            <span class="tb9-header-title" style="font-size: 0.95rem; font-weight: 800; color: var(--text-primary); margin: 0; white-space: nowrap; letter-spacing: -0.01em;">
                Informe TB9
            </span>
        </div>

        <div style="height: 20px; width: 1px; background: var(--border-color); flex-shrink: 0; margin: 0 2px;"></div>

        <form id="filter-form" action="{{ route('informes.tb9') }}" method="GET" class="flex flex-1 items-center gap-2 mb-0" style="margin: 0; flex: 1 1 0%; min-width: 0; flex-wrap: nowrap;">
            <div class="flex items-center gap-1.5 flex-1">
                <div class="tb9-filter-ano" style="width: 82px; flex-shrink: 0;">
                    <select name="ano" class="filter-select w-full ajax-filter">
                        @foreach($anos as $a)
                            <option value="{{ $a }}" {{ $a == $ano ? 'selected' : '' }}>{{ $a }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="tb9-filter-mes" style="width: 120px; flex-shrink: 0;">
                    <select name="mes" class="filter-select w-full ajax-filter">
                        @foreach($meses as $m)
                            <option value="{{ $m }}" {{ $m == $mes ? 'selected' : '' }}>{{ $m }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="tb9-filter-jornada" style="width: 120px; flex-shrink: 0;">
                    <select name="jornada" class="filter-select w-full ajax-filter">
                        <option value="TODAS">JORNADA</option>
                        @foreach($jornadas as $j)
                            <option value="{{ $j }}" {{ $j == $jornada ? 'selected' : '' }}>{{ $j }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="tb9-filter-prof" style="width: 250px; flex-shrink: 0;">
                    <select name="profesiones[]" id="filter-profesiones" class="filter-select w-full ajax-filter select2-multiple" multiple="multiple" data-placeholder="PROFESIONES">
                        @foreach($profesiones as $p)
                            <option value="{{ $p }}" {{ in_array($p, $selectedProfs) ? 'selected' : '' }}>{{ $p }}</option>
                        @endforeach
                    </select>
                </div>
            </div>

            <div class="flex items-center gap-1.5 ml-auto">
                <button type="button" id="btn-refresh-report" class="btn-action-fullscreen" title="Actualizar datos"><i class="bi bi-arrow-clockwise"></i></button>
                <button type="button" id="toggle-fullscreen" class="btn-action-fullscreen" title="Pantalla Completa"><i class="bi bi-arrows-fullscreen" id="fullScreenIcon"></i></button>
                <button type="button" onclick="const qs = $('#filter-form').serialize(); window.open('{{ route('informes.tb9.imprimir') }}' + (qs ? '?' + qs : ''), '_blank');" class="btn-action-print" title="Imprimir"><i class="bi bi-printer"></i></button>
                <a id="btn-export-tb9" href="{{ route('informes.tb9.export', request()->all()) }}" class="btn-action-excel" title="Exportar Excel">
                    <i class="bi bi-file-earmark-excel-fill"></i>
                </a>
            </div>
        </form>
    </div>

<style>
    /* ==========================================================================
       CALIBRACIÓN ESPECÍFICA TB9:
       - Pantalla Grande: 1920x1080 (Tamaño equilibrado, legible y estilizado)
       - Pantalla Pequeña: 1366x768 (Tamaño compacto adaptado)
       ========================================================================== */

    #tb9Table {
        table-layout: fixed !important;
        width: 100% !important;
    }

    /* ══════════════════════════════════════════════════════════════
       1. PANTALLA GRANDE (1920x1080)
       ══════════════════════════════════════════════════════════════ */
    
    /* Encabezado fijo columna Rango de Edad */
    #tb9Table thead th.sticky-col-first {
        position: sticky !important;
        left: 0 !important;
        top: 0 !important;
        z-index: 40 !important;
        background-color: var(--bg-surface) !important;
        color: var(--text-primary) !important;
        box-shadow: 2px 0 6px rgba(0, 0, 0, 0.12) !important;
        width: 180px !important;
        min-width: 170px !important;
    }

    .tb9-col-rango-title {
        font-size: 0.90rem !important;
        font-weight: 700 !important;
        padding: 6px 10px !important;
    }

    /* Encabezados de días (número y letra) */
    .tb9-day-num {
        font-size: 0.95rem !important;
        font-weight: 700 !important;
        display: block;
    }
    .tb9-day-name {
        font-size: 0.80rem !important;
        font-weight: 600 !important;
        display: block;
    }
    .tb9-mes-num {
        font-size: 0.95rem !important;
        font-weight: 800 !important;
    }
    .tb9-mes-total-lbl {
        font-size: 0.65rem !important;
        font-weight: 700 !important;
    }
    .tb9-col-mes-total {
        width: 62px !important;
        min-width: 58px !important;
    }

    /* Celdas de datos con tamaño óptimo y altura moderada */
    #tb9Table tbody td,
    #tb9Table tbody th {
        font-size: 0.98rem !important;
        font-weight: 500 !important;
        padding: 8px 3px !important;
        font-variant-numeric: tabular-nums;
        line-height: 1.25 !important;
        text-align: center !important;
        vertical-align: middle !important;
    }

    /* Columna Rango de Edad en el cuerpo */
    #tb9Table tbody td.sticky-col-first,
    #tb9Table tbody tr.total-row td.sticky-col-first {
        position: sticky !important;
        left: 0 !important;
        z-index: 25 !important;
        background-color: var(--bg-surface) !important;
        color: var(--text-primary) !important;
        font-size: 0.92rem !important;
        font-weight: 600 !important;
        padding: 8px 12px !important;
        width: 180px !important;
        min-width: 170px !important;
        box-shadow: 2px 0 6px rgba(0, 0, 0, 0.08) !important;
        white-space: nowrap;
        text-align: left !important;
    }

    /* Fila de Totales General */
    #tb9Table tbody tr.total-row td {
        font-size: 1.02rem !important;
        font-weight: 700 !important;
        padding: 9px 3px !important;
        font-variant-numeric: tabular-nums;
        text-align: center !important;
        vertical-align: middle !important;
    }

    /* Columna de Mes Total */
    #tb9Table tbody td.border-thick-vertical {
        font-size: 1.02rem !important;
        font-weight: 700 !important;
        padding: 8px 5px !important;
        text-align: center !important;
        vertical-align: middle !important;
    }

    /* Barra de filtros superior */
    .filter-container {
        padding: 0.55rem 0.9rem !important;
        gap: 0.65rem !important;
    }
    .tb9-header-title {
        font-size: 1.10rem !important;
    }
    .tb9-header-icon {
        font-size: 1.28rem !important;
    }
    .filter-select {
        height: 36px !important;
        font-size: 0.84rem !important;
        padding: 0 28px 0 12px !important;
    }
    .tb9-filter-ano { width: 95px !important; }
    .tb9-filter-mes { width: 140px !important; }
    .tb9-filter-jornada { width: 140px !important; }
    .tb9-filter-prof { width: 300px !important; }

    .btn-action-fullscreen,
    .btn-action-print,
    .btn-action-excel,
    .btn-action-audit {
        width: 36px !important;
        height: 36px !important;
        font-size: 0.98rem !important;
        border-radius: 8px !important;
    }

    /* ══════════════════════════════════════════════════════════════
       2. PANTALLA PEQUEÑA (1366x768 y menores)
       ══════════════════════════════════════════════════════════════ */
    @media (max-width: 1400px) {
        .filter-container {
            padding: 0.45rem 0.75rem !important;
            gap: 0.5rem !important;
        }
        .tb9-header-title { font-size: 0.92rem !important; }
        .tb9-header-icon { font-size: 1.1rem !important; }
        .filter-select {
            height: 32px !important;
            font-size: 0.75rem !important;
            padding: 0 26px 0 10px !important;
        }
        .tb9-filter-ano { width: 82px !important; }
        .tb9-filter-mes { width: 120px !important; }
        .tb9-filter-jornada { width: 120px !important; }
        .tb9-filter-prof { width: 250px !important; }

        .btn-action-fullscreen,
        .btn-action-print,
        .btn-action-excel,
        .btn-action-audit {
            width: 32px !important;
            height: 32px !important;
            font-size: 0.88rem !important;
            border-radius: 8px !important;
        }

        #tb9Table thead th.sticky-col-first {
            width: 140px !important;
            min-width: 135px !important;
        }
        .tb9-col-rango-title {
            font-size: 0.75rem !important;
            padding: 4px 6px !important;
        }
        .tb9-day-num { font-size: 0.75rem !important; }
        .tb9-day-name { font-size: 0.70rem !important; }
        .tb9-mes-num { font-size: 0.75rem !important; }
        .tb9-mes-total-lbl { font-size: 0.55rem !important; }
        .tb9-col-mes-total {
            width: 45px !important;
            min-width: 45px !important;
        }

        #tb9Table tbody td,
        #tb9Table tbody th {
            font-size: 0.78rem !important;
            font-weight: 400 !important;
            padding: 4px 1px !important;
            line-height: 1.2 !important;
        }
        #tb9Table tbody td.sticky-col-first,
        #tb9Table tbody tr.total-row td.sticky-col-first {
            width: 140px !important;
            min-width: 135px !important;
            font-size: 0.81rem !important;
            font-weight: 600 !important;
            padding: 4px 8px !important;
        }
        #tb9Table tbody tr.total-row td {
            font-size: 0.78rem !important;
            font-weight: 500 !important;
            padding: 4px 1px !important;
        }
        #tb9Table tbody td.border-thick-vertical {
            font-size: 0.80rem !important;
            font-weight: 600 !important;
            padding: 4px 2px !important;
        }
    }
</style>

    <div class="flex-1 p-0 overflow-hidden relative">
        <div class="table-responsive h-full overflow-auto">
            <table class="table table-bordered table-sm text-center mb-0 w-full" id="tb9Table">
                    <thead class="thead-premium sticky-top">
                        <tr>
                            <th class="sticky-col-first align-middle shadow-sm">
                                <div class="p-1 text-uppercase letter-spacing-1 tb9-col-rango-title" style="font-size: 0.75rem;">Rango de Edad (TB9)</div>
                            </th>
                            
                            @php
                                \Carbon\Carbon::setLocale('es');
                                $weekMap = [];
                                $currentWeek = null;
                                $weeks = [];
                                foreach($fechasObjs as $fo) {
                                    $w = $fo['obj']->weekOfYear;
                                    if(!isset($weeks[$w])) $weeks[$w] = [];
                                    $weeks[$w][] = $fo;
                                }
                                
                                // Colores para semanas cíclicos
                                $weekColors = [
                                    'bg-primary-soft', 'bg-success-soft', 'bg-warning-soft', 'bg-info-soft', 'bg-danger-soft'
                                ];
                                $i = 0;
                            @endphp

                            @foreach($weeks as $weekNum => $days)
                                @php 
                                    $colorClass = $weekColors[$i % count($weekColors)];
                                    $i++;
                                @endphp
                                @foreach($days as $day)
                                    @php
                                        $parsedDay = $day['obj'];
                                        $initial = strtoupper(substr($parsedDay->locale('es')->isoFormat('dddd'), 0, 1));
                                        $isWeekend = in_array($parsedDay->dayOfWeek, [0, 6]);
                                        $textColor = $isWeekend ? 'color: #0d5f30 !important;' : '';
                                    @endphp
                                    <th class="vertical-col align-middle" style="width: 26px; min-width: 26px; padding: 1px !important; {{ $textColor }}">
                                        <div class="vertical-text-wrapper">
                                            <span class="day-num tb9-day-num">{{ $parsedDay->day }}</span>
                                            <span class="day-name font-weight-bold tb9-day-name">{{ $initial }}</span>
                                        </div>
                                    </th>
                                @endforeach
                                {{-- Weekly total removed per request --}}
                            @endforeach
                            
                            <th class="align-middle bg-primary-light border-thick-vertical tb9-col-mes-total" style="width: 45px; min-width: 45px; z-index: 10;">
                                <div class="vertical-text-wrapper">
                                    <span class="day-num tb9-mes-num">MES</span>
                                    <small class="sem-label tb9-mes-total-lbl" style="font-size: 0.55rem;">TOTAL</small>
                                </div>
                            </th>
                        </tr>

                    </thead>
                    <tbody>
                        @php 
                            $grandTotals = []; 
                            $weekGrandTotals = [];
                            $monthGrandTotal = 0;
                        @endphp
                        
                        @forelse($data as $rango => $rD)
                            <tr class="data-row">
                                <td class="sticky-col-first text-left px-2" style="color: var(--text-primary); font-weight: 500;">
                                    {{ $rango }}
                                </td>
                                
                                @php $rowTotal = 0; @endphp
                                @foreach($weeks as $weekNum => $days)
                                    @php $weekTotal = 0; @endphp
                                    @foreach($days as $day)
                                        @php
                                            $val = $rD['dates'][$day['fecha']] ?? 0;
                                            $rowTotal += $val;
                                            $weekTotal += $val;
                                            
                                            // Acumular totales por fecha
                                            if(!isset($grandTotals[$day['fecha']])) $grandTotals[$day['fecha']] = 0;
                                            $grandTotals[$day['fecha']] += $val;
                                            
                                            // Acumular total general de la semana
                                            if(!isset($weekGrandTotals[$weekNum])) $weekGrandTotals[$weekNum] = 0;
                                            $weekGrandTotals[$weekNum] += $val;
                                            
                                            $isW = $day['obj']->isWeekend();
                                            $cellClass = $val > 0 ? 'text-body' : 'text-muted-light';
                                            if($isW) $cellClass .= ' cell-weekend';
                                        @endphp
                                        <td class="{{ $cellClass }}">{{ $val > 0 ? $val : '·' }}</td>
                                    @endforeach
                                    {{-- Weekly total removed --}}
                                @endforeach
                                
                                <td class="border-thick-vertical" style="background-color: var(--bg-subtle, #cbd5e1); color: var(--text-primary); font-weight: 600;">{{ $rowTotal }}</td>
                                @php $monthGrandTotal += $rowTotal; @endphp
                            </tr>
                        @empty
                            <tr>
                                <td colspan="100%" class="text-center py-5">
                                    <div class="text-muted">
                                        <i class="fas fa-search fa-3x mb-3 text-gray-300"></i>
                                        <h4>No se encontraron resultados</h4>
                                        <p>Intente con otro término de búsqueda o filtros</p>
                                    </div>
                                </td>
                            </tr>
                        @endforelse
                        
                        <!-- FILA DE TOTALES -->
                        @if(!empty($data))
                        <tr class="total-row shadow">
                            <td class="sticky-col-first py-1 text-right pr-2" style="position: sticky !important; left: 0 !important; z-index: 25 !important; background-color: var(--bg-surface) !important; color: var(--text-primary) !important; font-weight: 600;">TOTAL GENERAL</td>
                            @foreach($weeks as $weekNum => $days)
                                @foreach($days as $day)
                                    <td class="align-middle">{{ $grandTotals[$day['fecha']] ?? 0 }}</td>
                                @endforeach
                                {{-- Weekly total removed --}}
                            @endforeach
                            <td class="align-middle m-0 border-thick-vertical" style="background-color: var(--bg-subtle, #cbd5e1); color: var(--text-primary); font-weight: 600;">{{ $monthGrandTotal }}</td>
                        </tr>
                        @endif
                    </tbody>
                </table>
            </div>
        </div>
    
