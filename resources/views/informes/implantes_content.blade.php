    <!-- Barra de Filtros en Una Sola Fila Horizontal Estricta (Título + Filtros + Botones) -->
    <div class="filter-container no-print mb-2"
        style="background: var(--bg-surface) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-md, 10px) !important; padding: 0.45rem 0.85rem !important; display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 8px !important; box-shadow: var(--shadow-sm) !important; width: 100% !important; overflow-x: auto !important;">
        
        <!-- 1. Título e Ícono Oficial (Sin subtítulo) -->
        <div style="display: flex !important; align-items: center !important; gap: 0.45rem !important; flex-shrink: 0 !important; margin-right: 0.25rem !important;">
            <i class="bi bi-bandaid text-primary" style="font-size: 1.15rem;"></i>
            <span style="font-size: 0.95rem; font-weight: 800; color: var(--text-primary); margin: 0; white-space: nowrap; letter-spacing: -0.01em;">
                Informe de Implantes
            </span>
        </div>

        <div style="height: 20px !important; width: 1px !important; background: var(--border-color) !important; flex-shrink: 0 !important; margin: 0 2px !important;"></div>

        <form id="filter-form" action="{{ route('informes.implantes') }}" method="GET"
            style="display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 8px !important; margin: 0 !important; width: 100% !important; min-width: 0 !important;">
            
            <div style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 8px !important; flex-shrink: 0 !important;">
                <!-- Año -->
                <div style="width: 85px !important; min-width: 85px !important; flex-shrink: 0 !important;">
                    <select name="ano" class="filter-select ajax-filter"
                        style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                        @foreach($anos as $a)
                            <option value="{{ $a }}" {{ $a == $ano ? 'selected' : '' }}>{{ $a }}</option>
                        @endforeach
                    </select>
                </div>

                <!-- Mes -->
                <div style="width: 120px !important; min-width: 120px !important; flex-shrink: 0 !important;">
                    <select name="mes" class="filter-select ajax-filter"
                        style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                        @foreach($meses as $m)
                            <option value="{{ $m }}" {{ $m == $mes ? 'selected' : '' }}>{{ $m }}</option>
                        @endforeach
                    </select>
                </div>

                <!-- Separador vertical -->
                <div style="height: 22px !important; width: 1px !important; background: var(--border-color) !important; flex-shrink: 0 !important; margin: 0 2px !important;"></div>

                <!-- Médico / Profesional (Acortado) -->
                <div style="width: 220px !important; min-width: 200px !important; flex-shrink: 0 !important;">
                    <select name="search" class="filter-select ajax-filter" title="Médico / Profesional"
                        style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                        <option value="TODOS">TODOS LOS PROFESIONALES</option>
                        @foreach($nombresMedicos as $nm)
                            <option value="{{ $nm }}" {{ $nm == $search ? 'selected' : '' }}>{{ $nm }}</option>
                        @endforeach
                    </select>
                </div>

                <!-- Profesión (Alargado) -->
                <div style="width: 180px !important; min-width: 160px !important; flex-shrink: 0 !important;">
                    <select name="prof" class="filter-select ajax-filter" title="Profesión"
                        style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                        <option value="TODAS">TODAS LAS PROFESIONES</option>
                        @foreach($profesiones as $p)
                            <option value="{{ $p }}" {{ $p == $profFilter ? 'selected' : '' }}>{{ $p }}</option>
                        @endforeach
                    </select>
                </div>

                <!-- Jornada (Alargado) -->
                <div style="width: 165px !important; min-width: 150px !important; flex-shrink: 0 !important;">
                    <select name="jornada" class="filter-select ajax-filter" title="Jornada"
                        style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                        <option value="TODAS">TODAS LAS JORNADAS</option>
                        @foreach($jornadas as $j)
                            <option value="{{ $j }}" {{ $j == $jornada ? 'selected' : '' }}>{{ $j }}</option>
                        @endforeach
                    </select>
                </div>
            </div>

            <!-- Acciones a la derecha -->
            <div style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 6px !important; flex-shrink: 0 !important; margin-left: auto !important;">
                <button type="button" id="btn-refresh-report" class="btn-action-fullscreen" title="Actualizar datos"><i class="bi bi-arrow-clockwise"></i></button>
                <button type="button" onclick="toggleFullScreen()" class="btn-action-fullscreen" title="Pantalla Completa"><i class="bi bi-arrows-fullscreen" id="fullScreenIcon"></i></button>
                <button type="button" onclick="const qs = $('#filter-form').serialize(); window.open('{{ route('informes.implantes.imprimir') }}' + (qs ? '?' + qs : ''), '_blank');" class="btn-action-print" title="Imprimir"><i class="bi bi-printer"></i></button>
                <a id="btn-export-implantes" href="{{ route('informes.implantes.export', request()->all()) }}" class="btn-action-excel" title="Exportar Excel">
                    <i class="bi bi-file-earmark-excel-fill"></i>
                </a>
            </div>
        </form>
    </div>

    <style>
        :root {
            --impl-border-internal: #cbd5e1;
            --impl-border-accent: #0284c7;
            --impl-hdr-bg: #e0f2fe;
        }
        [data-theme="dark"] {
            --impl-border-internal: rgba(255, 255, 255, 0.12);
            --impl-border-accent: #38bdf8;
            --impl-hdr-bg: #0f2b48;
        }

        #implantesTable {
            border-collapse: separate !important;
            border-spacing: 0 !important;
            background-color: var(--bg-surface, #ffffff);
            width: 100%;
        }

        #implantesTable th,
        #implantesTable td {
            border: 1px solid var(--impl-border-internal) !important;
            background-clip: padding-box !important;
            box-sizing: border-box;
        }

        #implantesTable thead {
            position: sticky;
            top: 0;
            z-index: 50;
        }

        #implantesTable thead th {
            background-color: var(--bg-surface, #f8fafc) !important;
            color: var(--text-primary) !important;
            border-bottom: 2px solid var(--impl-border-accent) !important;
            vertical-align: middle !important;
        }
        [data-theme="dark"] #implantesTable thead th {
            background-color: #0f172a !important;
            color: #f8fafc !important;
        }

        #implantesTable thead th.sticky-col-first {
            position: sticky !important;
            left: 0 !important;
            top: 0 !important;
            z-index: 55 !important;
            background-color: var(--bg-surface, #f1f5f9) !important;
            color: var(--text-primary) !important;
            text-align: left !important;
            padding: 2px 8px !important;
            font-size: 0.74rem !important;
            font-weight: 800 !important;
            border-right: 2px solid var(--impl-border-accent) !important;
            border-bottom: 2px solid var(--impl-border-accent) !important;
        }
        [data-theme="dark"] #implantesTable thead th.sticky-col-first {
            background-color: #172338 !important;
        }

        #implantesTable tbody td.sticky-col-first {
            position: sticky !important;
            left: 0 !important;
            z-index: 25 !important;
            background-color: #ffffff !important;
            color: var(--text-primary) !important;
            font-size: 0.92rem !important;
            font-weight: 600 !important;
            padding: 0 10px !important;
            height: 26px !important;
            line-height: 26px !important;
            text-align: left !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            border-right: 2px solid var(--impl-border-accent) !important;
            box-shadow: 2px 0 6px rgba(0, 0, 0, 0.08) !important;
        }
        [data-theme="dark"] #implantesTable tbody td.sticky-col-first {
            background-color: #0b1320 !important;
            color: #f8fafc !important;
        }

        #implantesTable tbody tr:hover > td.sticky-col-first {
            background-color: #e2e8f0 !important;
        }
        [data-theme="dark"] #implantesTable tbody tr:hover > td.sticky-col-first {
            background-color: #17253b !important;
        }

        #implantesTable tbody td {
            background-color: var(--bg-surface, #ffffff);
            color: var(--text-primary, #1e293b);
            font-size: 0.98rem !important;
            font-weight: 400 !important;
            height: 26px !important;
            line-height: 26px !important;
            padding: 0 !important;
            text-align: center !important;
            vertical-align: middle !important;
            font-variant-numeric: tabular-nums;
        }
        [data-theme="dark"] #implantesTable tbody td {
            background-color: #0b1120;
            color: #f8fafc;
        }

        #implantesTable td.border-thick-vertical,
        #implantesTable th.border-thick-vertical {
            border-left: 2px solid var(--impl-border-accent) !important;
        }

        #implantesTable tfoot {
            position: sticky;
            bottom: 0;
            z-index: 60;
        }

        #implantesTable tfoot td {
            border-top: 2px solid var(--impl-border-accent) !important;
            border-bottom: 2.5px solid var(--impl-border-accent) !important;
            background-color: #0f172a !important;
            color: #ffffff !important;
            font-size: 1.02rem !important;
            font-weight: 700 !important;
            height: 28px !important;
            line-height: 28px !important;
            padding: 0 !important;
            text-align: center !important;
            vertical-align: middle !important;
            font-variant-numeric: tabular-nums;
        }

        @media (max-width: 1400px) {
            #implantesTable thead th.sticky-col-first {
                font-size: 0.74rem !important;
                padding: 2px 8px !important;
            }
            #implantesTable tbody td.sticky-col-first {
                font-size: 0.81rem !important;
                padding: 0 8px !important;
                height: 22px !important;
                line-height: 22px !important;
            }
            #implantesTable tbody td {
                font-size: 0.88rem !important;
                height: 22px !important;
                line-height: 22px !important;
            }
            #implantesTable tfoot td {
                font-size: 0.90rem !important;
                height: 24px !important;
                line-height: 24px !important;
            }
        }
        [data-theme="dark"] #implantesTable tfoot td {
            background-color: #030712 !important;
        }

        #implantesTable tfoot td.sticky-col-first {
            position: sticky !important;
            left: 0 !important;
            z-index: 65 !important;
            background-color: #1e1b4b !important;
            color: #ffffff !important;
            text-align: left !important;
            padding-left: 8px !important;
            font-size: 0.81rem !important;
            font-weight: 700 !important;
            border-right: 2px solid var(--impl-border-accent) !important;
        }
        [data-theme="dark"] #implantesTable tfoot td.sticky-col-first {
            background-color: #0f172a !important;
        }
    </style>

    <div class="flex-1 p-0 overflow-hidden relative">
        <div class="table-responsive h-full overflow-auto">
            <table class="table table-sm text-center mb-0" id="implantesTable" style="table-layout: fixed; min-width: 1400px;">
                    <thead class="thead-premium sticky-top">
                        <tr>
                            <th class="sticky-col-first align-middle" style="width: 250px; min-width: 240px; z-index: 50;">
                                <div class="px-2 text-uppercase letter-spacing-1">Médico / Profesional</div>
                            </th>
                            
                            @foreach($fechasObjs as $day)
                                @php $initial = strtoupper(substr(\Carbon\Carbon::parse($day['obj'])->locale('es')->isoFormat('dddd'), 0, 1)); @endphp
                                <th class="vertical-col" style="width: 40px; min-width: 40px; padding: 2px 1px;">
                                    <div class="vertical-text-wrapper" style="display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1;">
                                        <span class="day-num font-weight-bold" style="font-size: 0.78rem;">{{ \Carbon\Carbon::parse($day['obj'])->day }}</span>
                                        <span class="day-name font-weight-bold text-muted" style="font-size: 0.65rem; margin-top: 2px;">{{ $initial }}</span>
                                    </div>
                                </th>
                            @endforeach
                            
                            <th class="align-middle border-thick-vertical" style="width: 70px; min-width: 70px; z-index: 10;">
                                <div style="font-size: 0.65rem; font-weight: 700;">TOTAL</div>
                                <div style="font-size: 0.78rem; font-weight: 800;">MES</div>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        @php 
                            $grandTotals = []; 
                            $monthGrandTotal = 0;
                            $grandBreakdowns = []; 
                            $monthGrandBreakdown = [];
                        @endphp
                        
                        @forelse($data as $medico => $mD)
                            <tr>
                                <td class="sticky-col-first font-weight-bold" title="{{ $medico }}">
                                    {{ $medico }}
                                </td>
                                
                                @php 
                                    $rowTotal = 0; 
                                    $rowBreakdown = [];
                                @endphp
                                @foreach($fechasObjs as $day)
                                    @php
                                        $item = $mD['dates'][$day['fecha']] ?? null;
                                        $val = $item ? $item['total'] : 0;
                                        $breakdown = $item ? $item['breakdown'] : [];
                                        
                                        $rowTotal += $val;
                                        foreach($breakdown as $type => $count) {
                                            $rowBreakdown[$type] = ($rowBreakdown[$type] ?? 0) + $count;
                                            if(!isset($grandBreakdowns[$day['fecha']])) $grandBreakdowns[$day['fecha']] = [];
                                            $grandBreakdowns[$day['fecha']][$type] = ($grandBreakdowns[$day['fecha']][$type] ?? 0) + $count;
                                            $monthGrandBreakdown[$type] = ($monthGrandBreakdown[$type] ?? 0) + $count;
                                        }

                                        if(!isset($grandTotals[$day['fecha']])) $grandTotals[$day['fecha']] = 0;
                                        $grandTotals[$day['fecha']] += $val;
                                        $cellClass = $val > 0 ? 'font-weight-bold' : 'text-muted';

                                        $title = "";
                                        if (count($breakdown) > 0) {
                                            $title = "Breakdown: ";
                                            foreach($breakdown as $t => $c) $title .= "$t: $c | ";
                                            $title = rtrim($title, " | ");
                                        }
                                    @endphp
                                    <td class="{{ $cellClass }}" {!! $title ? 'data-toggle="tooltip" data-placement="top" title="'.$title.'"' : '' !!}>
                                        {{ $val > 0 ? $val : '0' }}
                                    </td>
                                @endforeach
                                @php
                                    $rowTitle = "";
                                    if (count($rowBreakdown) > 0) {
                                        $rowTitle = "Total Breakdown: ";
                                        foreach($rowBreakdown as $t => $c) $rowTitle .= "$t: $c | ";
                                        $rowTitle = rtrim($rowTitle, " | ");
                                    }
                                @endphp
                                <td class="font-weight-bold border-thick-vertical" style="background-color: var(--bg-subtle);" {!! $rowTitle ? 'data-toggle="tooltip" data-placement="top" title="'.$rowTitle.'"' : '' !!}>
                                    {{ $rowTotal }}
                                </td>
                                @php $monthGrandTotal += $rowTotal; @endphp
                            </tr>
                        @empty
                            <tr>
                                <td colspan="100%" class="text-center py-5">
                                    <div class="text-muted">
                                        <i class="bi bi-search fa-2x mb-2 text-muted"></i>
                                        <p class="mb-0 font-weight-bold">No se encontraron resultados</p>
                                    </div>
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                    @if(!empty($data))
                    <tfoot>
                        <tr class="total-row">
                            <td class="sticky-col-first">TOTAL GENERAL</td>
                            @foreach($fechasObjs as $day)
                                @php
                                    $gb = $grandBreakdowns[$day['fecha']] ?? [];
                                    $gTitle = "";
                                    if (count($gb) > 0) {
                                        $gTitle = "Daily Total Breakdown: ";
                                        foreach($gb as $t => $c) $gTitle .= "$t: $c | ";
                                        $gTitle = rtrim($gTitle, " | ");
                                    }
                                @endphp
                                <td class="align-middle" {!! $gTitle ? 'data-toggle="tooltip" data-placement="top" title="'.$gTitle.'"' : '' !!}>
                                    {{ $grandTotals[$day['fecha']] ?? 0 }}
                                </td>
                            @endforeach
                            @php
                                $mTitle = "";
                                if (count($monthGrandBreakdown) > 0) {
                                    $mTitle = "Monthly Grand Total Breakdown: ";
                                    foreach($monthGrandBreakdown as $t => $c) $mTitle .= "$t: $c | ";
                                    $mTitle = rtrim($mTitle, " | ");
                                }
                            @endphp
                            <td class="align-middle font-weight-bold border-thick-vertical" {!! $mTitle ? 'data-toggle="tooltip" data-placement="top" title="'.$mTitle.'"' : '' !!}>
                                {{ $monthGrandTotal }}
                            </td>
                        </tr>
                    </tfoot>
                    @endif
                </table>
            </div>
        </div>
    
