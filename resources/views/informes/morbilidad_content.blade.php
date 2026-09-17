    <!-- Barra de Filtros en Una Sola Fila Horizontal (Título + Filtros + Botones) -->
    <div class="filter-container no-print mb-2"
        style="background: var(--bg-surface) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-md, 10px) !important; padding: 0.45rem 0.85rem !important; display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 8px !important; box-shadow: var(--shadow-sm) !important; width: 100% !important;">
        
        <!-- 1. Título e Ícono Oficial (Sin subtítulo) -->
        <div style="display: flex !important; align-items: center !important; gap: 0.45rem !important; flex-shrink: 0 !important; margin-right: 0.25rem !important;">
            <i class="bi bi-virus text-primary" style="font-size: 1.15rem;"></i>
            <span style="font-size: 0.95rem; font-weight: 800; color: var(--text-primary); margin: 0; white-space: nowrap; letter-spacing: -0.01em;">
                Informe de Morbilidad
            </span>
        </div>

        <div style="height: 20px !important; width: 1px !important; background: var(--border-color) !important; flex-shrink: 0 !important; margin: 0 2px !important;"></div>

        <form id="filter-form" action="{{ route('informes.morbilidad') }}" method="GET"
            style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 8px !important; margin: 0 !important; flex: 1 1 auto !important; min-width: 0 !important;">
            <!-- Año -->
            <div style="width: 90px !important; min-width: 90px !important; flex-shrink: 0 !important;">
                <select name="ano" class="filter-select w-full ajax-filter"
                    style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                    @foreach($anos as $a)
                        <option value="{{ $a }}" {{ $a == $ano ? 'selected' : '' }}>{{ $a }}</option>
                    @endforeach
                </select>
            </div>

            <!-- Mes -->
            <div style="width: 130px !important; min-width: 130px !important; flex-shrink: 0 !important;">
                <select name="mes" class="filter-select w-full ajax-filter"
                    style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                    @foreach($meses as $m)
                        <option value="{{ $m }}" {{ $m == $mes ? 'selected' : '' }}>{{ $m }}</option>
                    @endforeach
                </select>
            </div>

            <!-- Jornada -->
            <div style="width: 140px !important; min-width: 140px !important; flex-shrink: 0 !important;">
                <select name="jornada" class="filter-select w-full ajax-filter"
                    style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                    <option value="TODAS">JORNADA</option>
                    @foreach($jornadas as $j)
                        <option value="{{ $j }}" {{ $j == $jornada ? 'selected' : '' }}>{{ $j }}</option>
                    @endforeach
                </select>
            </div>

            <!-- Alternancia de Páginas -->
            <div style="display: inline-flex !important; flex-direction: row !important; align-items: center !important; background: var(--bg-subtle) !important; padding: 2px !important; border-radius: var(--radius-sm, 8px) !important; border: 1px solid var(--border-color) !important; flex-shrink: 0 !important; margin-left: 4px !important;">
                <button type="button" onclick="setPage(1)" id="btn-page-1" 
                        class="page-btn active-page-btn px-3 py-1 text-[11px] font-bold rounded transition-all">
                    ANVERSO
                </button>
                <button type="button" onclick="setPage(2)" id="btn-page-2" 
                        class="page-btn inactive-page-btn px-3 py-1 text-[11px] font-bold rounded transition-all">
                    REVERSO
                </button>
            </div>
        </form>

        <!-- Acciones a la derecha -->
        <div style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 6px !important; flex-shrink: 0 !important; margin-left: auto !important;">
            <button type="button" class="btn btn-sm btn-subtle-primary" onclick="abrirModalComparacion()" title="Auditoría y Comparación Cruzada" style="height: 32px; font-weight: 700; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 4px; padding: 0 10px;">
                <i class="bi bi-diagram-3-fill"></i> Comparar
            </button>
            <button type="button" id="btn-refresh-report" class="btn-action-fullscreen" title="Actualizar datos" style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;"><i class="bi bi-arrow-clockwise"></i></button>
            <button type="button" onclick="toggleFullScreen()" class="btn-action-fullscreen" title="Pantalla Completa" style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;"><i class="bi bi-arrows-fullscreen" id="fullScreenIcon"></i></button>
            <button type="button" onclick="const qs = $('#filter-form').serialize(); window.open('{{ route('informes.morbilidad.imprimir') }}' + (qs ? '?' + qs : ''), '_blank');" class="btn-action-print" title="Imprimir" style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;"><i class="bi bi-printer"></i></button>
            <a href="{{ route('informes.morbilidad.export', request()->all()) }}" class="btn-action-excel" title="Exportar a Excel" style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;">
                <i class="bi bi-file-earmark-excel-fill"></i>
            </a>
        </div>
    </div>

     <style>
        /* ═══════════════════════════════════════════════════
           INFORME DE MORBILIDAD - RECUADROS Y FONDOS 100% SÓLIDOS
           ═══════════════════════════════════════════════════ */
        :root {
            --morb-border-internal: #cbd5e1;
            --morb-rango-border: #0284c7; /* Azul / Cyan en Light Mode */
            --morb-rango-hdr-bg: #e0f2fe; /* 100% Sólido en Light Mode */
            --morb-hom-bg: #eff6ff;
            --morb-muj-bg: #fff1f2;
            --morb-ns-bg: #ffffff;
            --morb-diag-bg: #f1f5f9;
            --morb-suma-bg: #0f172a;
            --morb-rango-alt-bg: #f8fafc;
            --morb-rango-alt-hover: #f1f5f9;
        }

        [data-theme="dark"] {
            --morb-border-internal: rgba(255, 255, 255, 0.12);
            --morb-rango-border: #38bdf8; /* Cyan luminoso en Dark Mode */
            --morb-rango-hdr-bg: #0f2b48; /* 100% Sólido Azul Petróleo en Dark Mode */
            --morb-hom-bg: #132742;
            --morb-muj-bg: #2d1822;
            --morb-ns-bg: #0b1320;
            --morb-diag-bg: #172338;
            --morb-suma-bg: #030712;
            --morb-rango-alt-bg: #0c1524;
            --morb-rango-alt-hover: #121e33;
        }

        #morbilidadTable {
            border-collapse: separate !important;
            border-spacing: 0 !important;
            background-color: var(--bg-surface, #ffffff);
        }

        /* Cada celda dibuja su cuadrícula fina interna con padding-box */
        #morbilidadTable th,
        #morbilidadTable td {
            border: 1px solid var(--morb-border-internal) !important;
            background-clip: padding-box !important;
            box-sizing: border-box;
        }

        /* ── thead sticky: fondo 100% OPACO para evitar transparencias al hacer scroll ── */
        #morbilidadTable thead {
            position: sticky;
            top: 0;
            z-index: 50;
        }

        .thead-premium-v2 th {
            padding: 2px 1px !important;
            font-size: 0.72rem;
            vertical-align: middle !important;
            text-transform: uppercase;
        }

        /* ─── ENCABEZADOS DE RANGOS DE EDAD (NIVEL 1) ─── */
        #morbilidadTable thead tr:first-child th.th-rango-box {
            border: 1px solid var(--morb-rango-border) !important;
            box-shadow: none !important;
            background-color: var(--morb-rango-hdr-bg) !important;
            color: var(--morb-rango-border) !important;
            font-weight: 800 !important;
            letter-spacing: 0.3px;
        }

        /* Fila 2 – HOM (Sólido) */
        .th-hom {
            background-color: var(--morb-hom-bg) !important;
            color: #2563eb !important;
            font-size: 0.68rem !important;
            padding: 2px 1px !important;
        }
        [data-theme="dark"] .th-hom,
        html.dark .th-hom {
            color: #60a5fa !important;
        }

        /* Fila 2 – MUJ (Sólido) */
        .th-muj {
            background-color: var(--morb-muj-bg) !important;
            color: #e11d48 !important;
            font-size: 0.68rem !important;
            padding: 2px 1px !important;
        }
        [data-theme="dark"] .th-muj,
        html.dark .th-muj {
            color: #fb7185 !important;
        }

        /* Fila 3 – N / S (Sólido) */
        #morbilidadTable thead tr:nth-child(3) th {
            background-color: var(--morb-ns-bg) !important;
            color: var(--text-muted, #64748b) !important;
            font-size: 0.68rem !important;
            padding: 1px 1px !important;
        }
        [data-theme="dark"] #morbilidadTable thead tr:nth-child(3) th {
            color: #94a3b8 !important;
        }

        /* Borde inferior del thead (Nivel 3) que conecta con el cuerpo */
        #morbilidadTable thead tr:last-child th {
            border-bottom: 2px solid var(--morb-rango-border) !important;
            box-shadow: none !important;
        }

        #morbilidadTable tbody tr:first-child td {
            border-top: none !important;
        }

        /* ─── MARCO LATERAL DE CADA RANGO (LÍNEAS CONTINUAS DE 2px) ─── */
        #morbilidadTable th.th-rango-end,
        #morbilidadTable td.td-rango-end,
        [data-theme="dark"] #morbilidadTable th.th-rango-end,
        [data-theme="dark"] #morbilidadTable td.td-rango-end,
        [data-theme="light"] #morbilidadTable th.th-rango-end,
        [data-theme="light"] #morbilidadTable td.td-rango-end {
            border-right: 2px solid var(--morb-rango-border) !important;
        }

        #morbilidadTable th.th-rango-start,
        #morbilidadTable td.td-rango-start,
        [data-theme="dark"] #morbilidadTable th.th-rango-start,
        [data-theme="dark"] #morbilidadTable td.td-rango-start,
        [data-theme="light"] #morbilidadTable th.th-rango-start,
        [data-theme="light"] #morbilidadTable td.td-rango-start {
            border-left: none !important;
        }

        /* ── Celda DIAGNOSTICO sticky (columna izquierda 100% sólida, opaca e impenetrable) ── */
        .sticky-col-first-v2 {
            position: sticky !important;
            left: 0 !important;
            z-index: 35 !important;
            background-color: var(--morb-diag-bg, #f1f5f9) !important;
            color: var(--text-primary, #1e293b) !important;
            border-right: 2px solid var(--morb-rango-border) !important;
            box-shadow: 2px 0 6px rgba(0, 0, 0, 0.18) !important;
            width: 185px !important;
            min-width: 170px !important;
            max-width: 205px !important;
            font-size: 0.81rem !important;
            padding: 0 6px !important;
            line-height: 1.2 !important;
            text-align: left !important;
        }
        [data-theme="dark"] .sticky-col-first-v2 {
            background-color: #172338 !important;
            color: #f8fafc !important;
        }

        #morbilidadTable thead th.sticky-col-first-v2 {
            z-index: 80 !important;
            background-color: var(--morb-diag-bg, #f1f5f9) !important;
            text-align: left !important;
            padding-left: 8px !important;
            font-size: 0.78rem !important;
        }
        [data-theme="dark"] #morbilidadTable thead th.sticky-col-first-v2 {
            background-color: #172338 !important;
        }

        #morbilidadTable tbody td.sticky-col-first-v2 {
            z-index: 35 !important;
            background-color: #ffffff !important;
            color: var(--text-primary, #1e293b) !important;
            font-size: 0.86rem !important;
            font-weight: 600 !important;
            padding: 0 6px 0 8px !important;
            height: 25px !important;
            line-height: 25px !important;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            text-align: left !important;
        }
        [data-theme="dark"] #morbilidadTable tbody td.sticky-col-first-v2 {
            background-color: #0b1320 !important;
            color: #e2e8f0 !important;
        }

        /* Hover 100% SÓLIDO Y OPACO en la columna fija para evitar transparencias */
        #morbilidadTable tbody tr:hover > td.sticky-col-first-v2,
        #morbilidadTable tbody tr.hover-row > td.sticky-col-first-v2 {
            background-color: #e2e8f0 !important;
            color: var(--text-primary, #1e293b) !important;
        }
        [data-theme="dark"] #morbilidadTable tbody tr:hover > td.sticky-col-first-v2,
        [data-theme="dark"] #morbilidadTable tbody tr.hover-row > td.sticky-col-first-v2 {
            background-color: #17253b !important;
            color: #f8fafc !important;
        }

        /* Contenido del cuerpo de morbilidad */
        #morbilidadTable tbody td {
            background-color: var(--bg-surface, #ffffff);
            color: var(--text-primary, #1e293b);
            font-size: 0.94rem !important;
            font-weight: 500 !important;
            padding: 0 !important;
            height: 25px !important;
            line-height: 25px !important;
            font-variant-numeric: tabular-nums;
            text-align: center !important;
            vertical-align: middle !important;
        }
        [data-theme="dark"] #morbilidadTable tbody td {
            background-color: #0b1120;
            color: #f8fafc;
        }

        /* ── Celda SUMA (rowspan 3 y total final 100% sólida) ── */
        #morbilidadTable .th-suma,
        #morbilidadTable .td-suma {
            background-color: var(--morb-suma-bg) !important;
            color: #fff !important;
            border-left: 2px solid var(--morb-rango-border) !important;
            border-right: 2px solid var(--morb-rango-border) !important;
            width: 65px !important;
            min-width: 58px !important;
            font-size: 0.96rem !important;
            font-weight: 600 !important;
            padding: 0 2px !important;
            height: 25px !important;
            line-height: 25px !important;
            text-align: center !important;
            vertical-align: middle !important;
        }
        [data-theme="dark"] #morbilidadTable .th-suma,
        [data-theme="dark"] #morbilidadTable .td-suma {
            color: #f8fafc !important;
        }

        /* ─── PIE DE TABLA (TFOOT) - CIERRE INFERIOR CON BORDES DEFINIDOS Y VISIBLES ─── */
        #morbilidadTable tfoot {
            position: sticky;
            bottom: 0;
            z-index: 60;
        }

        #morbilidadTable tfoot .sticky-col-first-v2 {
            background-color: #1e1b4b !important;
            color: #fff !important;
            font-size: 0.86rem !important;
            font-weight: 700 !important;
            height: 26px !important;
            line-height: 26px !important;
            border-top: 2px solid var(--morb-rango-border) !important;
            border-bottom: 1px solid var(--morb-rango-border) !important;
            border-right: 2px solid var(--morb-rango-border) !important;
            box-shadow: 2px 0 5px rgba(0, 0, 0, 0.2) !important;
            text-align: left !important;
            padding-left: 8px !important;
        }
        [data-theme="dark"] #morbilidadTable tfoot .sticky-col-first-v2 {
            background-color: #0f172a !important;
            color: #fff !important;
        }

        #morbilidadTable tfoot td {
            border-top: 2px solid var(--morb-rango-border) !important;
            border-bottom: 1px solid var(--morb-rango-border) !important;
            box-shadow: none !important;
            background-color: #0f172a !important;
            color: #fff !important;
            font-size: 0.96rem !important;
            font-weight: 600 !important;
            padding: 0 !important;
            height: 26px !important;
            line-height: 26px !important;
            font-variant-numeric: tabular-nums;
            text-align: center !important;
            vertical-align: middle !important;
        }
        [data-theme="dark"] #morbilidadTable tfoot td {
            background-color: #030712 !important;
        }

        #morbilidadTable tfoot td.td-rango-end {
            border-right: 2px solid var(--morb-rango-border) !important;
        }

        /* ─── HOVER EN TFOOT / TOTALES (100% LEGIBLE EN MODO CLARO Y MODO OSCURO) ─── */
        #morbilidadTable tfoot tr.hover-row td {
            background-color: #1e293b !important;
            color: #ffffff !important;
        }
        #morbilidadTable tfoot td.hover-col {
            background-color: #172554 !important;
            color: #60a5fa !important;
        }
        #morbilidadTable tfoot td.hover-cell {
            background-color: #0284c7 !important;
            color: #ffffff !important;
            font-weight: 800 !important;
            box-shadow: inset 0 0 0 2px #38bdf8 !important;
        }
        #morbilidadTable tfoot .sticky-col-first-v2.hover-cell,
        #morbilidadTable tfoot tr.hover-row > td.sticky-col-first-v2 {
            background-color: #1e293b !important;
            color: #ffffff !important;
        }

        [data-theme="dark"] #morbilidadTable tfoot tr.hover-row td {
            background-color: #0b1727 !important;
            color: #ffffff !important;
        }
        [data-theme="dark"] #morbilidadTable tfoot td.hover-col {
            background-color: #0c203a !important;
            color: #38bdf8 !important;
        }
        [data-theme="dark"] #morbilidadTable tfoot td.hover-cell {
            background-color: #0369a1 !important;
            color: #ffffff !important;
            font-weight: 800 !important;
            box-shadow: inset 0 0 0 2px #38bdf8 !important;
        }
        [data-theme="dark"] #morbilidadTable tfoot .sticky-col-first-v2.hover-cell,
        [data-theme="dark"] #morbilidadTable tfoot tr.hover-row > td.sticky-col-first-v2 {
            background-color: #0b1727 !important;
            color: #ffffff !important;
        }

        @media (max-width: 1400px) {
            .thead-premium-v2 th {
                font-size: 0.68rem !important;
                padding: 1px 1px !important;
            }
            .sticky-col-first-v2 {
                width: 175px !important;
                min-width: 160px !important;
                max-width: 190px !important;
                font-size: 0.78rem !important;
            }
            #morbilidadTable tbody td.sticky-col-first-v2 {
                font-size: 0.78rem !important;
                height: 22px !important;
                line-height: 22px !important;
            }
            #morbilidadTable tbody td {
                font-size: 0.82rem !important;
                height: 22px !important;
                line-height: 22px !important;
            }
            #morbilidadTable .th-suma,
            #morbilidadTable .td-suma {
                width: 52px !important;
                min-width: 48px !important;
                font-size: 0.84rem !important;
                height: 22px !important;
                line-height: 22px !important;
            }
            #morbilidadTable tfoot .sticky-col-first-v2,
            #morbilidadTable tfoot td {
                font-size: 0.84rem !important;
                height: 23px !important;
                line-height: 23px !important;
            }
        }

        /* ─── CARRILES ALTERNADOS POR RANGO (FONDO SÓLIDO Y SUAVE) ─── */
        #morbilidadTable tbody td.col-rango-alt {
            background-color: var(--morb-rango-alt-bg) !important;
        }
        #morbilidadTable tbody tr:hover td.col-rango-alt {
            background-color: var(--morb-rango-alt-hover) !important;
        }

        .page-btn { cursor: pointer; }
        .active-page-btn   { background-color: #1e293b; color: #fff; box-shadow: 0 1px 2px rgba(0,0,0,0.2); }
        .inactive-page-btn { color: #64748b; }
        .inactive-page-btn:hover { background-color: #cbd5e1; }
        html.dark .active-page-btn { background-color: #3b82f6; color: #fff; }
        html.dark .inactive-page-btn { color: #94a3b8; }
        html.dark .inactive-page-btn:hover { background-color: #334155; }
        [data-theme="dark"] .active-page-btn { background-color: #3b82f6; color: #fff; }
        [data-theme="dark"] .inactive-page-btn { color: #94a3b8; }
        [data-theme="dark"] .inactive-page-btn:hover { background-color: #334155; }

        .row-page-1, .row-page-2 { transition: opacity 0.2s; }
        .d-none { display: none !important; }
    </style>

    <div class="flex-1 p-0 overflow-hidden relative flex flex-col min-h-0" style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column;">
        <div class="table-responsive flex-1 w-full overflow-auto min-h-0" style="flex: 1 1 0%; min-height: 0; height: 100%;">
            <table class="table table-sm text-center mb-0" id="morbilidadTable" style="table-layout: fixed; width: 100%; min-width: 1460px; border-collapse: separate; border-spacing: 0;">
                    <thead class="thead-premium-v2 sticky-top" style="z-index: 50;">
                        <!-- Nivel 1: Rangos de Edad -->
                        @php 
                            $ageRanges = [
                                '< 1 AÑO', '1 A 4 A.', '5 A 14 A.', '15 A 19', 
                                '20 A 49', '50 A 59', '60 AÑOS Y MÁS', 'TOTAL'
                            ];
                        @endphp
                        <tr>
                            <th rowspan="3" class="sticky-col-first-v2 align-middle" style="width: 175px; min-width: 160px; max-width: 190px; font-weight: 800; font-size: 0.72rem; border-right: 2px solid var(--morb-rango-border) !important; border-bottom: 2px solid var(--morb-rango-border) !important; padding: 2px 6px;">DIAGNOSTICO</th>
                            @foreach($ageRanges as $rIdx => $range)
                                @php $rangeClass = ($rIdx % 2 === 1) ? 'col-rango-alt' : ''; @endphp
                                <th colspan="4" class="th-rango-box {{ $rangeClass }} font-bold" 
                                    style="font-size: 0.74rem; height: 20px; line-height: 20px; padding: 0 2px; border-top: 2px solid var(--morb-rango-border) !important; border-bottom: 1.5px solid var(--morb-rango-border) !important; border-right: 2px solid var(--morb-rango-border) !important; border-left: none !important;">
                                    {{ $range }}
                                </th>
                            @endforeach
                            <th rowspan="3" class="align-middle font-black th-suma" style="width: 58px; min-width: 52px; font-size: 0.75rem; border-left: 2px solid var(--morb-rango-border) !important; border-right: 2px solid var(--morb-rango-border) !important; border-bottom: 2px solid var(--morb-rango-border) !important; padding: 2px 2px;">SUMA</th>
                        </tr>
                        <!-- Nivel 2: Sexo -->
                        <tr>
                            @foreach($ageRanges as $rIdx => $range)
                                @php $rangeClass = ($rIdx % 2 === 1) ? 'col-rango-alt' : ''; @endphp
                                <th colspan="2" class="font-semibold th-hom th-rango-start {{ $rangeClass }}" style="height: 18px; line-height: 18px; font-size: 0.70rem; padding: 0 1px; border-left: none !important;">HOM</th>
                                <th colspan="2" class="font-semibold th-muj th-rango-end {{ $rangeClass }}" style="height: 18px; line-height: 18px; font-size: 0.70rem; padding: 0 1px; border-right: 2px solid var(--morb-rango-border) !important;">MUJ</th>
                            @endforeach
                        </tr>
                        <!-- Nivel 3: Condición (N / S) -->
                        <tr>
                            @foreach($ageRanges as $rIdx => $range)
                                @php $rangeClass = ($rIdx % 2 === 1) ? 'col-rango-alt' : ''; @endphp
                                <th class="font-medium th-rango-start {{ $rangeClass }}" style="min-width: 38px; font-size: 0.69rem; padding: 0 1px; height: 17px; line-height: 17px; border-left: none !important; border-bottom: 2px solid var(--morb-rango-border) !important;">N</th>
                                <th class="font-medium {{ $rangeClass }}" style="min-width: 38px; font-size: 0.69rem; padding: 0 1px; height: 17px; line-height: 17px; border-bottom: 2px solid var(--morb-rango-border) !important;">S</th>
                                <th class="font-medium {{ $rangeClass }}" style="min-width: 38px; font-size: 0.69rem; padding: 0 1px; height: 17px; line-height: 17px; border-bottom: 2px solid var(--morb-rango-border) !important;">N</th>
                                <th class="font-medium th-rango-end {{ $rangeClass }}" style="min-width: 38px; font-size: 0.69rem; padding: 0 1px; height: 17px; line-height: 17px; border-right: 2px solid var(--morb-rango-border) !important; border-bottom: 2px solid var(--morb-rango-border) !important;">S</th>
                            @endforeach
                        </tr>
                    </thead>
                    <tbody id="morbilidad-body">
                        @php $curPage = 1; @endphp
                        @foreach($finalData as $row)
                            @if(isset($row['is_extra']))
                                @php $curPage = 2; @endphp
                            @else
                                <tr class="row-page-{{ $curPage }} {{ $row['color'] }} {{ $curPage == 2 ? 'd-none' : '' }}" style="height: 22px; line-height: 22px;">
                                    <td class="sticky-col-first-v2 text-left px-2 {{ $row['color'] ?: '' }} font-bold" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; height: 22px; line-height: 22px; font-size: 0.81rem; border-right: 2px solid var(--morb-rango-border) !important; text-align: left !important;">
                                        {{ $row['label'] }}
                                    </td>
                                    @for($col=1; $col<=32; $col++)
                                        @php 
                                            $val = $row['cols'][$col] ?? 0;
                                            $isStart = ($col % 4 == 1);
                                            $isEnd = ($col % 4 == 0);
                                            $rangeIdx = intdiv($col - 1, 4);
                                            $rangeClass = ($rangeIdx % 2 === 1) ? 'col-rango-alt' : '';
                                            
                                            $borderInline = '';
                                            if ($isEnd && $col != 32) {
                                                $borderInline = 'border-right: 2px solid var(--morb-rango-border) !important;';
                                            } elseif ($col == 32) {
                                                $borderInline = 'border-right: none !important;';
                                            }
                                            if ($isStart) {
                                                $borderInline .= ' border-left: none !important;';
                                            }
                                        @endphp
                                        <td class="td-rango-cell {{ $rangeClass }} {{ $isStart ? 'td-rango-start' : '' }} {{ $isEnd ? 'td-rango-end' : '' }} {{ $val > 0 ? 'clickable-cell text-body font-normal' : 'opacity-40 text-slate-400 font-normal' }}" 
                                            style="{{ $val > 0 ? 'cursor: pointer;' : '' }} {{ $borderInline }} height: 22px !important; line-height: 22px !important; padding: 0 !important; text-align: center !important;"
                                            @if($val > 0) onclick="fetchMorbilidadDetails('{{ $row['id'] }}', {{ $col }})" title="Ver detalle de pacientes ({{ $val }})" @endif>
                                            {{ $val > 0 ? $val : '--' }}
                                        </td>
                                    @endfor
                                    <td class="td-suma {{ ($row['total'] ?? 0) > 0 ? 'clickable-cell' : '' }}" 
                                        style="{{ ($row['total'] ?? 0) > 0 ? 'cursor: pointer;' : '' }}; font-weight: 600 !important; height: 22px !important; line-height: 22px !important; border-left: 2px solid var(--morb-rango-border) !important; border-right: 2px solid var(--morb-rango-border) !important; padding: 0 2px !important; text-align: center !important;"
                                        @if(($row['total'] ?? 0) > 0) onclick="fetchMorbilidadDetails('{{ $row['id'] }}', 'suma')" title="Ver todos los pacientes del mes ({{ $row['total'] }})" @endif>
                                        {{ $row['total'] ?: '0' }}
                                    </td>
                                </tr>
                            @endif
                        @endforeach
                    </tbody>
                    <tfoot class="text-white sticky-bottom hover:bg-slate-900 transition-colors">
                        <tr style="height: 24px; line-height: 24px;">
                            <td class="sticky-col-first-v2 text-left px-2 uppercase font-bold" style="z-index: 70; font-size: 0.81rem; height: 24px; line-height: 24px; border-right: 2px solid var(--morb-rango-border) !important; text-align: left !important;">TOTAL GENERAL</td>
                            @for($col=1; $col<=32; $col++)
                                @php 
                                    $isStart = ($col % 4 == 1);
                                    $isEnd = ($col % 4 == 0);
                                    $rangeIdx = intdiv($col - 1, 4);
                                    $rangeClass = ($rangeIdx % 2 === 1) ? 'col-rango-alt' : '';
                                    
                                    $borderInline = '';
                                    if ($isEnd && $col != 32) {
                                        $borderInline = 'border-right: 2px solid var(--morb-rango-border) !important;';
                                    } elseif ($col == 32) {
                                        $borderInline = 'border-right: none !important;';
                                    }
                                    if ($isStart) {
                                        $borderInline .= ' border-left: none !important;';
                                    }
                                @endphp
                                <td class="{{ $rangeClass }} {{ $isStart ? 'td-rango-start' : '' }} {{ $isEnd ? 'td-rango-end' : '' }}" 
                                    style="height: 24px !important; line-height: 24px !important; padding: 0 !important; font-weight: 500 !important; text-align: center !important; {{ $borderInline }} border-top: 2px solid var(--morb-rango-border) !important; border-bottom: 1px solid var(--morb-rango-border) !important;">
                                    {{ $totalGeneral[$col] ?: '0' }}
                                </td>
                            @endfor
                            <td class="td-suma px-1" style="height: 24px !important; line-height: 24px !important; padding: 0 2px !important; font-weight: 600 !important; text-align: center !important; border-left: 2px solid var(--morb-rango-border) !important; border-right: 2px solid var(--morb-rango-border) !important; border-top: 2px solid var(--morb-rango-border) !important; border-bottom: 1px solid var(--morb-rango-border) !important;">
                                {{ array_sum(array_slice($totalGeneral, 0, 28)) }}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    

    <!-- Modal de Detalles de Pacientes en Morbilidad -->
    <div class="modal fade" id="modalMorbilidadDetalles" tabindex="-1" role="dialog" aria-labelledby="modalMorbilidadDetallesLabel" aria-hidden="true">
        <div class="modal-dialog modal-xl modal-dialog-centered" role="document" style="margin: 1rem auto;">
            <div class="modal-content">
                <div class="modal-header d-flex align-items-center justify-content-between">
                    <div>
                        <div class="d-flex align-items-center gap-2">
                            <i class="bi bi-person-lines-fill text-primary" style="font-size: 1.15rem;"></i>
                            <h5 class="modal-title font-weight-bold mb-0" id="modalMorbilidadTitle"></h5>
                        </div>
                        <div class="d-flex align-items-center gap-2 mt-0.5">
                            <span class="badge badge-subtle-primary font-weight-bold" id="modalMorbilidadFiltroBadge"></span>
                            <span class="badge badge-subtle-secondary" id="modalMorbilidadCountBadge"></span>
                        </div>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                        <div class="input-group input-group-sm">
                            <div class="input-group-prepend">
                                <span class="input-group-text py-0"><i class="bi bi-search"></i></span>
                            </div>
                            <input type="text" id="modalMorbilidadSearch" class="form-control form-control-sm py-0" placeholder="Buscar paciente, médico, exp...">
                        </div>
                        <button type="button" class="btn btn-icon btn-sm btn-subtle" data-dismiss="modal" aria-label="Close">
                            <i class="bi bi-x-lg"></i>
                        </button>
                    </div>
                </div>

                <div class="modal-body p-0">
                    <div class="table-responsive" style="max-height: calc(85vh - 120px); overflow-y: auto;">
                        <table class="table table-sm table-hover mb-0" id="modalMorbilidadTable">
                            <thead>
                                <tr>
                                    <th class="text-center text-nowrap" style="width: 60px;">N° Reg.</th>
                                    <th class="text-center text-nowrap" style="width: 90px;">Fecha</th>
                                    <th class="text-center text-nowrap" style="width: 85px;">Expediente</th>
                                    <th class="text-center text-nowrap" style="width: 120px;">Identidad</th>
                                    <th class="text-left text-nowrap" style="min-width: 150px; max-width: 200px;">Paciente</th>
                                    <th class="text-center text-nowrap" style="width: 50px;">Sexo</th>
                                    <th class="text-center text-nowrap" style="width: 55px;">Edad</th>
                                    <th class="text-center text-nowrap" style="width: 50px;">Cond.</th>
                                    <th class="text-left text-nowrap" style="min-width: 140px; max-width: 190px;">Diagnóstico Registrado</th>
                                    <th class="text-left text-nowrap" style="min-width: 180px; max-width: 250px;">Médico / Quien atendió</th>
                                    <th class="text-center text-nowrap" style="width: 90px;">Jornada</th>
                                </tr>
                            </thead>
                            <tbody id="modalMorbilidadTableBody">
                                <!-- Renderizado dinámico -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="modal-footer d-flex justify-content-between align-items-center">
                    <span class="text-muted small" id="modalMorbilidadFooterInfo">Haga clic en cualquier fila para más contexto.</span>
                    <button type="button" class="btn btn-sm btn-secondary font-weight-bold" data-dismiss="modal">Cerrar</button>
                </div>
            </div>
        </div>
    </div>

    <script>
        function setPage(pageNum) {
            const rows1 = document.querySelectorAll('.row-page-1');
            const rows2 = document.querySelectorAll('.row-page-2');
            const btn1 = document.getElementById('btn-page-1');
            const btn2 = document.getElementById('btn-page-2');

            if (pageNum === 1) {
                rows1.forEach(r => r.classList.remove('d-none'));
                rows2.forEach(r => r.classList.add('d-none'));
                btn1.classList.add('active-page-btn');
                btn1.classList.remove('inactive-page-btn');
                btn2.classList.add('inactive-page-btn');
                btn2.classList.remove('active-page-btn');
            } else {
                rows1.forEach(r => r.classList.add('d-none'));
                rows2.forEach(r => r.classList.remove('d-none'));
                btn2.classList.add('active-page-btn');
                btn2.classList.remove('inactive-page-btn');
                btn1.classList.add('inactive-page-btn');
                btn1.classList.remove('active-page-btn');
            }
            
            // Reposicionar scroll al inicio al cambiar página
            const container = document.querySelector('.table-responsive');
            if (container) container.scrollTop = 0;
        }
    </script>
