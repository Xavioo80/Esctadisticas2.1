<!-- Barra de Filtros en Una Sola Fila Horizontal Estricta -->
<div class="filter-container no-print mb-2"
    style="background: var(--bg-surface) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-md, 10px) !important; padding: 0.45rem 0.85rem !important; display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 8px !important; box-shadow: var(--shadow-sm) !important; width: 100% !important; overflow-x: auto !important;">
    
    <!-- Título e Ícono (Sin subtítulo) -->
    <div class="d-flex align-items-center gap-2 flex-shrink-0 mr-2" style="font-weight: 700; font-size: 1rem; color: var(--text-primary); white-space: nowrap;">
        <i class="bi bi-file-medical text-primary" style="font-size: 1.2rem;"></i>
        <span>Informe SM3-07: Salud Mental</span>
    </div>

    <form id="filter-form" action="{{ route('informes.sm307') }}" method="GET"
        style="display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 8px !important; margin: 0 !important; width: 100% !important; min-width: 0 !important;">
        <input type="hidden" name="lado" id="lado-input" value="{{ $lado }}">
        
        <div style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 8px !important; flex-shrink: 0 !important;">
            <!-- Alternador Anverso / Reverso Estilo Switch Moderno -->
            <div style="display: inline-flex !important; flex-direction: row !important; align-items: center !important; background: var(--bg-subtle) !important; padding: 2px !important; border-radius: 6px !important; border: 1px solid var(--border-color) !important; flex-shrink: 0 !important; gap: 2px !important;">
                <button type="button"
                        onclick="document.getElementById('lado-input').value='obverso'; updateReport();"
                        class="btn-toggle-side"
                        style="{{ $lado == 'obverso' ? 'background: var(--color-primary, #2563eb) !important; color: #ffffff !important;' : 'background: transparent !important; color: var(--text-secondary) !important;' }} height: 26px !important; font-size: 0.72rem !important; font-weight: 700 !important; padding: 0 10px !important; border-radius: 4px !important; border: none !important; cursor: pointer; transition: all 0.15s ease;">
                    ANVERSA
                </button>
                <button type="button"
                        onclick="document.getElementById('lado-input').value='reverso'; updateReport();"
                        class="btn-toggle-side"
                        style="{{ $lado == 'reverso' ? 'background: var(--color-primary, #2563eb) !important; color: #ffffff !important;' : 'background: transparent !important; color: var(--text-secondary) !important;' }} height: 26px !important; font-size: 0.72rem !important; font-weight: 700 !important; padding: 0 10px !important; border-radius: 4px !important; border: none !important; cursor: pointer; transition: all 0.15s ease;">
                    REVERSA
                </button>
            </div>

            <!-- Separador -->
            <div style="height: 22px !important; width: 1px !important; background: var(--border-color) !important; flex-shrink: 0 !important; margin: 0 2px !important;"></div>

            <!-- Año -->
            <div style="width: 85px !important; min-width: 85px !important; flex-shrink: 0 !important;">
                <select name="ano" class="filter-select ajax-filter"
                    style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                    @foreach($anos as $a)
                        <option value="{{ $a }}" {{ (int)$a == (int)$ano ? 'selected' : '' }}>{{ $a }}</option>
                    @endforeach
                </select>
            </div>

            <!-- Mes -->
            <div style="width: 130px !important; min-width: 130px !important; flex-shrink: 0 !important;">
                <select name="mes" class="filter-select ajax-filter"
                    style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                    @foreach($meses as $m)
                        <option value="{{ $m }}" {{ strtoupper(trim($m)) == strtoupper(trim($mes)) ? 'selected' : '' }}>
                            {{ strtoupper($m) }}
                        </option>
                    @endforeach
                </select>
            </div>

            <!-- Jornada -->
            <div style="width: 165px !important; min-width: 150px !important; flex-shrink: 0 !important;">
                <select name="jornada" class="filter-select ajax-filter" title="Jornada"
                    style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                    <option value="TODAS">TODAS LAS JORNADAS</option>
                    @foreach($jornadas as $j)
                        <option value="{{ $j }}" {{ $j == $jornada ? 'selected' : '' }}>{{ $j }}</option>
                    @endforeach
                </select>
            </div>

            <!-- Separador -->
            <div style="height: 22px !important; width: 1px !important; background: var(--border-color) !important; flex-shrink: 0 !important; margin: 0 2px !important;"></div>

            <span class="badge badge-subtle font-weight-bold" style="font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-secondary); white-space: nowrap;">
                SM3-07 ({{ $lado == 'obverso' ? 'ANVERSA' : 'REVERSA' }})
            </span>
        </div>

        <!-- Acciones a la derecha -->
        <div style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 6px !important; flex-shrink: 0 !important; margin-left: auto !important;">
            <button type="button" id="btn-refresh-report" class="btn-action-fullscreen" title="Actualizar datos">
                <i class="bi bi-arrow-clockwise"></i>
            </button>
            <button type="button" onclick="toggleFullScreen()" class="btn-action-fullscreen" title="Pantalla Completa">
                <i class="bi bi-arrows-fullscreen" id="fullScreenIcon"></i>
            </button>
            <button type="button" onclick="const qs = $('#filter-form').serialize(); window.open('{{ route('informes.sm307.imprimir') }}' + (qs ? '?' + qs : ''), '_blank');" class="btn-action-print" title="Imprimir">
                <i class="bi bi-printer"></i>
            </button>
            <a href="{{ route('informes.sm307.export', request()->all()) }}" class="btn-action-excel" title="Exportar Excel">
                <i class="bi bi-file-earmark-excel-fill"></i>
            </a>
        </div>
    </form>
</div>

<style>
    /* =====================================================
       SM307 — DISEÑO COMPACTO Y BORDES FINOS IDÉNTICO A ITS / MORBILIDAD
       Adaptable a Modo Claro y Modo Oscuro con Alto Contraste
       ===================================================== */
    :root {
        --sm307-border-internal: #cbd5e1;
        --sm307-rango-border: #0284c7; /* Azul / Cyan en Light Mode */
        --sm307-rango-hdr-bg: #e0f2fe; /* 100% Sólido en Light Mode */
        --sm307-diag-bg: #f8fafc;
        --sm307-diag-hdr-bg: #f1f5f9;
        --sm307-body-bg: #ffffff;
        --sm307-body-text: #1e293b;
        --sm307-val-pos: #0284c7;
        --sm307-val-zero: #94a3b8;
        --sm307-tfoot-bg: #f1f5f9;
        --sm307-hover-bg: rgba(99, 102, 241, 0.08);
        --sm307-sticky-hover: #e2e8f0;
    }
    [data-theme="dark"] {
        --sm307-border-internal: rgba(255, 255, 255, 0.12);
        --sm307-rango-border: #38bdf8; /* Cyan luminoso en Dark Mode */
        --sm307-rango-hdr-bg: #0f2b48; /* 100% Sólido Azul Petróleo en Dark Mode */
        --sm307-diag-bg: #0b1320;
        --sm307-diag-hdr-bg: #172338;
        --sm307-body-bg: #0b1120;
        --sm307-body-text: #f8fafc;
        --sm307-val-pos: #38bdf8;
        --sm307-val-zero: #64748b;
        --sm307-tfoot-bg: #0f1d30;
        --sm307-hover-bg: rgba(56, 189, 248, 0.12);
        --sm307-sticky-hover: #17253b;
    }

    #sm307-wrapper {
        overflow: auto;
        flex: 1 1 0%;
        min-height: 0;
        background: var(--bg-surface);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md, 10px);
        position: relative;
        box-shadow: var(--shadow-sm);
    }

    #sm307Table {
        border-collapse: separate !important;
        border-spacing: 0 !important;
        table-layout: fixed !important;
        width: 100% !important;
        min-width: 1260px !important;
        margin: 0 !important;
        background-color: var(--sm307-body-bg) !important;
        color: var(--sm307-body-text) !important;
    }

    #sm307Table th,
    #sm307Table td {
        border: 1px solid var(--sm307-border-internal) !important;
        background-clip: padding-box !important;
        box-sizing: border-box;
    }

    /* thead sticky completo */
    #sm307Table thead {
        position: sticky !important;
        top: 0 !important;
        z-index: 50 !important;
    }

    /* Fila 1: Rangos de Edad */
    #sm307Table thead tr:nth-child(1) th.th-age-hdr {
        border-top: 1px solid var(--sm307-rango-border) !important;
        border-bottom: 1px solid var(--sm307-rango-border) !important;
        border-right: 1px solid var(--sm307-rango-border) !important;
        border-left: none !important;
        background-color: var(--sm307-rango-hdr-bg) !important;
        color: var(--sm307-rango-border) !important;
        font-weight: 800 !important;
        font-size: 0.72rem !important;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        height: 24px !important;
        line-height: 24px !important;
        padding: 0 2px !important;
        text-align: center !important;
    }

    /* Fila 2: 1ra Vez / Subs */
    #sm307Table thead tr:nth-child(2) th {
        font-size: 8px !important; /* Letra reducida para ajuste perfecto en 1 sola línea */
        font-weight: 700 !important;
        height: 18px !important;
        line-height: 18px !important;
        padding: 0 1px !important;
        text-align: center !important;
        white-space: nowrap !important;
        letter-spacing: -0.02em !important;
        background: var(--bg-surface) !important;
        color: var(--text-secondary) !important;
        border-top: none !important;
        border-bottom: 1px solid var(--sm307-rango-border) !important;
    }
    #sm307Table thead tr:nth-child(2) th.th-sub-end {
        border-right: 1px solid var(--sm307-rango-border) !important;
    }

    /* Fila 3: H / M */
    #sm307Table thead tr:nth-child(3) th {
        font-size: 0.62rem !important;
        font-weight: 700 !important;
        height: 17px !important;
        line-height: 17px !important;
        padding: 0 1px !important;
        text-align: center !important;
        background: var(--bg-subtle) !important;
        color: var(--text-muted) !important;
        border-top: none !important;
        border-bottom: 1px solid var(--sm307-rango-border) !important;
    }
    #sm307Table thead tr:nth-child(3) th.th-sub-end {
        border-right: 1px solid var(--sm307-rango-border) !important;
    }

    /* Filas del cuerpo - celdas de datos estándar */
    #sm307Table tbody td {
        height: 24px !important;
        line-height: 24px !important;
        padding: 0 !important;
        background-color: var(--sm307-body-bg) !important;
        color: var(--sm307-body-text) !important;
        font-size: 0.90rem !important;
        font-weight: 400 !important; /* Números sin negrita */
        font-variant-numeric: tabular-nums;
        text-align: center;
        box-sizing: border-box;
    }

    /* Columnas fijas a la izquierda: CÓDIGO y DIAGNÓSTICO con ALTA ESPECIFICIDAD */
    #sm307Table .sc1,
    #sm307Table tbody td.sc1 {
        position: sticky !important;
        left: 0 !important;
        z-index: 30 !important;
        width: 50px !important;
        min-width: 50px !important;
        max-width: 50px !important;
        text-align: center !important;
        font-size: 0.70rem !important;
        font-weight: 600 !important;
        line-height: 1.1 !important;
        padding: 2px 2px !important;
        background-color: var(--sm307-diag-bg) !important;
        color: var(--sm307-body-text) !important;
    }

    #sm307Table .sc2,
    #sm307Table tbody td.sc2 {
        position: sticky !important;
        left: 50px !important;
        z-index: 30 !important;
        width: 210px !important;
        min-width: 200px !important;
        max-width: 220px !important;
        text-align: left !important;
        font-size: 8.5px !important; /* Letra compacta */
        font-weight: 400 !important; /* Sin negrita */
        line-height: 1.15 !important; /* Interlineado limpio */
        white-space: normal !important;
        word-break: break-word !important;
        padding: 2px 6px !important; /* Padding sutil y cómodo */
        background-color: var(--sm307-diag-bg) !important;
        color: var(--sm307-body-text) !important;
        border-right: 1px solid var(--sm307-rango-border) !important;
    }

    /* Header de columnas fijas */
    #sm307Table thead tr th.sc1,
    #sm307Table thead tr th.sc2 {
        z-index: 60 !important;
        background-color: var(--sm307-diag-hdr-bg) !important;
        color: var(--text-primary) !important;
        border-top: 1px solid var(--sm307-rango-border) !important;
        border-bottom: 1px solid var(--sm307-rango-border) !important;
        vertical-align: middle !important;
        text-transform: uppercase;
        font-weight: 800 !important;
    }
    #sm307Table thead tr th.sc2 {
        font-size: 0.60rem !important;
        padding: 2px 4px !important;
    }

    /* Borde vertical azul al final de cada rango (ALTA ESPECIFICIDAD) */
    #sm307Table th.td-rango-end,
    #sm307Table td.td-rango-end,
    #sm307Table tbody td.td-rango-end,
    #sm307Table tfoot td.td-rango-end {
        border-right: 1px solid var(--sm307-rango-border) !important;
    }

    /* Interacción Hover */
    #sm307Table tbody tr:hover td {
        background-color: var(--sm307-hover-bg) !important;
    }
    #sm307Table tbody tr:hover td.sc1,
    #sm307Table tbody tr:hover td.sc2 {
        background-color: var(--sm307-sticky-hover) !important;
        color: var(--text-primary) !important;
    }

    /* Valores positivos y cero con alto contraste */
    .val-positive {
        color: var(--sm307-val-pos) !important;
        font-weight: 500 !important;
        cursor: pointer;
    }
    .val-zero {
        color: var(--sm307-val-zero) !important;
        opacity: 0.65 !important;
        font-weight: 400 !important;
    }

    /* Total General Footer - 100% SÓLIDO Y OPACO */
    #sm307Table tfoot {
        position: sticky !important;
        bottom: 0 !important;
        z-index: 45 !important;
    }
    #sm307Table tfoot tr td {
        position: sticky !important;
        bottom: 0 !important;
        z-index: 45 !important;
        background-color: var(--sm307-tfoot-bg) !important;
        background: var(--sm307-tfoot-bg) !important;
        opacity: 1 !important;
        color: var(--text-primary) !important;
        font-weight: 700 !important;
        font-size: 0.90rem !important;
        height: 26px !important;
        line-height: 26px !important;
        padding: 0 1px !important;
        border-top: 1px solid var(--sm307-rango-border) !important;
        border-bottom: 1px solid var(--sm307-rango-border) !important;
        text-align: center;
        box-shadow: 0 -2px 6px rgba(0, 0, 0, 0.2) !important;
    }
    [data-theme="dark"] #sm307Table tfoot tr td {
        background-color: #0f1d30 !important;
        background: #0f1d30 !important;
        color: #f8fafc !important;
    }
    #sm307Table tfoot tr td.sc-total {
        position: sticky !important;
        left: 0 !important;
        bottom: 0 !important;
        z-index: 70 !important;
        width: 260px !important;
        min-width: 260px !important;
        max-width: 260px !important;
        border-top: 1px solid var(--sm307-rango-border) !important;
        border-bottom: 1px solid var(--sm307-rango-border) !important;
        border-right: 1px solid var(--sm307-rango-border) !important;
        background-color: var(--sm307-diag-hdr-bg) !important;
        background: var(--sm307-diag-hdr-bg) !important;
        opacity: 1 !important;
        text-align: left !important;
        padding-left: 10px !important;
        letter-spacing: 0.05em;
        font-size: 0.78rem !important;
        font-weight: 800 !important;
    }
    [data-theme="dark"] #sm307Table tfoot tr td.sc-total {
        background-color: #172338 !important;
        background: #172338 !important;
        color: #f8fafc !important;
    }

    /* Scrollbar */
    #sm307-wrapper::-webkit-scrollbar { width: 8px; height: 8px; }
    #sm307-wrapper::-webkit-scrollbar-track { background: var(--bg-subtle); }
    #sm307-wrapper::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px; }
    #sm307-wrapper::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }

    @media print {
        #sm307-wrapper { overflow: visible !important; height: auto !important; border: none !important; }
        #sm307Table    { width: 100% !important; min-width: auto !important; }
        .no-print, .informe-filters-card { display: none !important; }
        #sm307Table thead tr th,
        #sm307Table tfoot tr td { position: relative !important; top: auto !important; bottom: auto !important; }
        .sc1, .sc2, .sc-total { position: relative !important; left: 0 !important; }
        #sm307Table th, #sm307Table td { font-size: 7pt !important; padding: 1px 2px !important; color: #000 !important; border-color: #000 !important; }
    }
</style>

<div id="sm307-wrapper">
    <table id="sm307Table">
        <colgroup>
            <col style="width: 50px; min-width: 50px; max-width: 50px;">
            <col style="width: 210px; min-width: 200px; max-width: 220px;">
            @for($i = 1; $i <= 40; $i++)
                <col style="width: 25px; min-width: 24px;">
            @endfor
        </colgroup>

        @php
            $ageRanges = [
                'MENOR 1 AÑO', '1-4 AÑOS', '5-9 AÑOS', '10-14 AÑOS', '15-19 AÑOS',
                '20-24 AÑOS', '25-39 AÑOS', '40-59 AÑOS', '60 Y MÁS', 'TOTAL'
            ];
        @endphp

        <thead>
            <!-- Fila 1: Rangos de edad -->
            <tr>
                <th rowspan="3" class="sc1">CÓDIGO</th>
                <th rowspan="3" class="sc2">DIAGNÓSTICO / CLASIFICACIÓN CIE-10</th>
                @foreach($ageRanges as $index => $range)
                    <th colspan="4" class="th-age-hdr">{{ $range }}</th>
                @endforeach
            </tr>
            <!-- Fila 2: 1ra Vez / Subs -->
            <tr>
                @foreach($ageRanges as $index => $range)
                    <th colspan="2">1ERA. VEZ</th>
                    <th colspan="2" class="th-sub-end">SUBS.</th>
                @endforeach
            </tr>
            <!-- Fila 3: H / M -->
            <tr>
                @foreach($ageRanges as $index => $range)
                    <th>H</th>
                    <th>M</th>
                    <th>H</th>
                    <th class="th-sub-end">M</th>
                @endforeach
            </tr>
        </thead>

        <tbody>
            @foreach($finalData as $row)
                <tr>
                    <td class="sc1">{{ $row['code'] }}</td>
                    <td class="sc2" title="{{ $row['label'] }}">{{ $row['label'] }}</td>
                    @for($col = 1; $col <= 40; $col++)
                        @php 
                            $val = $row['cols'][$col] ?? 0;
                            $isEnd = ($col % 4 === 0);
                        @endphp
                        <td class="{{ $isEnd ? 'td-rango-end' : '' }} {{ $val > 0 ? 'val-positive cell-interactive' : 'val-zero' }}"
                            @if($val > 0)
                                onclick="showSm307CellDetails('{{ $row['id'] }}', {{ $col }})"
                                title="Haga clic para ver qué médico lo atendió y los días de atención ({{ $val }} atenciones)"
                            @endif>
                            {{ $val ?: '-' }}
                        </td>
                    @endfor
                </tr>
            @endforeach
        </tbody>

        <tfoot>
            <tr>
                <td colspan="2" class="sc-total">
                    TOTAL GENERAL
                </td>
                @for($col = 1; $col <= 40; $col++)
                    @php 
                        $totVal = $totalGeneral[$col] ?? 0;
                        $isEnd = ($col % 4 === 0);
                    @endphp
                    <td class="{{ $isEnd ? 'td-rango-end' : '' }} {{ $totVal > 0 ? 'val-positive cell-interactive' : 'val-zero' }}"
                        @if($totVal > 0)
                            onclick="showSm307CellDetails('TOTAL_ROW', {{ $col }})"
                            title="Ver médicos y días de atención del Total General ({{ $totVal }} atenciones)"
                        @endif>
                        {{ $totVal ?: '0' }}
                    </td>
                @endfor
            </tr>
        </tfoot>
    </table>
</div>

<!-- Modal Ultra-Compacto de Atenciones SM307 -->
<div class="modal fade" id="sm307CellModal" tabindex="-1" role="dialog" aria-labelledby="sm307ModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-xl modal-dialog-centered" role="document" style="margin: 1rem auto; max-width: 92%;">
        <div class="modal-content" style="background: var(--bg-surface); border: 1px solid var(--border-color); box-shadow: var(--shadow-lg);">
            <!-- Header -->
            <div class="modal-header d-flex align-items-center justify-content-between py-2 px-3" style="background: var(--bg-subtle); border-bottom: 1px solid var(--border-color);">
                <h5 class="modal-title font-weight-bold d-flex align-items-center gap-2 m-0" id="sm307ModalLabel" style="font-size: 0.92rem; color: var(--text-primary);">
                    <i class="bi bi-info-circle-fill text-primary"></i>
                    <span>Detalle de Pacientes Atendidos</span>
                </h5>
                <button type="button" class="close text-muted" data-dismiss="modal" aria-label="Close" style="opacity: 0.8; outline: none;">
                    <span aria-hidden="true">&times;</span>
                </button>
            </div>

            <!-- Body -->
            <div class="modal-body p-3">
                <!-- Info Header -->
                <div class="d-flex flex-wrap align-items-center justify-content-between mb-3 p-2 rounded" style="background: var(--bg-subtle); border: 1px solid var(--border-color); font-size: 0.82rem; gap: 8px;">
                    <div>
                        <span class="text-muted">Diagnóstico:</span>
                        <strong id="modal-diag-label" class="text-primary ml-1" style="font-size: 0.84rem;"></strong>
                    </div>
                    <div>
                        <span class="text-muted">Columna:</span>
                        <strong id="modal-col-label" class="text-secondary ml-1" style="font-size: 0.84rem;"></strong>
                    </div>
                    <div>
                        <span class="text-muted">Total Registros:</span>
                        <span id="modal-total-count" class="badge badge-primary font-weight-bold ml-1" style="font-size: 0.82rem;">0</span>
                    </div>
                </div>

                <!-- Tabla de Pacientes -->
                <div class="table-responsive" style="max-height: 440px; overflow-y: auto; border: 1px solid var(--border-color); border-radius: 6px;">
                    <table class="table table-bordered table-sm text-center mb-0" id="sm307ModalTable" style="font-size: 0.78rem; background: var(--bg-surface); color: var(--text-primary);">
                        <thead class="sticky-top" style="background: var(--bg-subtle); color: var(--text-secondary); border-bottom: 2px solid var(--border-color);">
                            <tr>
                                <th style="width: 40px;">#</th>
                                <th style="width: 95px;">FECHA</th>
                                <th style="width: 110px;">EXPEDIENTE</th>
                                <th class="text-left">DIAGNÓSTICO ENCONTRADO</th>
                                <th style="width: 75px;">EDAD</th>
                                <th style="width: 55px;">SEXO</th>
                                <th class="text-left">MÉDICO TRATANTE</th>
                                <th style="width: 120px;">CONDICIÓN</th>
                            </tr>
                        </thead>
                        <tbody id="sm307ModalTableBody">
                            <!-- Inyectado vía JS -->
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Footer -->
            <div class="modal-footer p-2 d-flex justify-content-end" style="background: var(--bg-subtle); border-top: 1px solid var(--border-color);">
                <button type="button" class="btn btn-secondary btn-sm font-weight-bold" data-dismiss="modal">Cerrar</button>
            </div>
        </div>
    </div>
</div>

<script>
    window.showSm307CellDetails = function(diagId, col) {
        const form = document.getElementById('filter-form');
        const ano = form ? (form.querySelector('[name="ano"]')?.value || '{{ $ano }}') : '{{ $ano }}';
        const mes = form ? (form.querySelector('[name="mes"]')?.value || '{{ $mes }}') : '{{ $mes }}';
        const jornada = form ? (form.querySelector('[name="jornada"]')?.value || '{{ $jornada }}') : '{{ $jornada }}';
        const lado = form ? (form.querySelector('[name="lado"]')?.value || '{{ $lado }}') : '{{ $lado }}';

        $('#modal-diag-label').text('Consultando...');
        $('#modal-col-label').text('Columna ' + col);
        $('#modal-total-count').text('...');
        $('#sm307ModalTableBody').html('<tr><td colspan="8" class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm text-primary mr-2" role="status"></div> Consultando registros y médicos...</td></tr>');
        
        $('#sm307CellModal').modal('show');

        $.ajax({
            url: "{{ route('informes.sm307.cell-details') }}",
            method: 'GET',
            data: {
                ano: ano,
                mes: mes,
                jornada: jornada,
                lado: lado,
                diag_id: diagId,
                col: col
            },
            success: function(res) {
                $('#modal-diag-label').text(res.concepto || 'Diagnóstico');
                $('#modal-col-label').text(res.columna_nombre || ('Columna ' + col));
                $('#modal-total-count').text(res.total_registros || 0);

                let rowsHtml = '';
                let index = 1;

                if (res.medicos && res.medicos.length > 0) {
                    res.medicos.forEach(function(m) {
                        if (m.atenciones && m.atenciones.length > 0) {
                            m.atenciones.forEach(function(at) {
                                rowsHtml += `
                                    <tr>
                                        <td>${index++}</td>
                                        <td><span class="badge badge-subtle font-weight-bold">${at.fecha || '-'}</span></td>
                                        <td class="font-weight-bold text-primary">${at.expediente || '-'}</td>
                                        <td class="text-left font-weight-500">${at.diagnostico || '-'}</td>
                                        <td>${at.edad || '-'}</td>
                                        <td><span class="badge ${at.sexo === 'H' ? 'badge-primary' : 'badge-danger'}">${at.sexo || '-'}</span></td>
                                        <td class="text-left font-weight-600">${at.medico || '-'}</td>
                                        <td><span class="badge badge-info">${at.condicion || '-'}</span></td>
                                    </tr>
                                `;
                            });
                        }
                    });
                }

                if (!rowsHtml) {
                    rowsHtml = '<tr><td colspan="8" class="text-center py-4 text-muted">No se encontraron atenciones detalladas para esta casilla.</td></tr>';
                }

                $('#sm307ModalTableBody').html(rowsHtml);
            },
            error: function(xhr) {
                console.error(xhr);
                $('#modal-diag-label').text('Error');
                $('#sm307ModalTableBody').html('<tr><td colspan="8" class="text-center py-4 text-danger font-weight-bold">Ocurrió un error al consultar el detalle de la casilla.</td></tr>');
            }
        });
    };
</script>
