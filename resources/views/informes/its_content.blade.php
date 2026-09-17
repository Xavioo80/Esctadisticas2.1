<style>
    /* ═══════════════════════════════════════════════════
       INFORME DE ITS - BORDES Y DIVISIONES FINAS DE 1PX
       UNA SOLA LÍNEA CONTINUA FINA Y DELGADA
       ═══════════════════════════════════════════════════ */
    :root {
        --its-border-internal: #cbd5e1;
        --its-rango-border: #0284c7; /* Azul / Cyan en Light Mode */
        --its-rango-hdr-bg: #e0f2fe; /* 100% Sólido en Light Mode */
        --its-hom-bg: #eff6ff;
        --its-muj-bg: #fff1f2;
        --its-ns-bg: #ffffff;
        --its-diag-bg: #f1f5f9;
        --its-suma-bg: #0f172a;
        --its-rango-alt-bg: #f8fafc;
        --its-rango-alt-hover: #f1f5f9;
    }

    [data-theme="dark"] {
        --its-border-internal: rgba(255, 255, 255, 0.12);
        --its-rango-border: #38bdf8; /* Cyan luminoso en Dark Mode */
        --its-rango-hdr-bg: #0f2b48; /* 100% Sólido Azul Petróleo en Dark Mode */
        --its-hom-bg: #132742;
        --its-muj-bg: #2d1822;
        --its-ns-bg: #0b1320;
        --its-diag-bg: #172338;
        --its-suma-bg: #030712;
        --its-rango-alt-bg: #0c1524;
        --its-rango-alt-hover: #121e33;
    }

    #itsTable {
        border-collapse: separate !important;
        border-spacing: 0 !important;
        background-color: var(--bg-surface, #ffffff);
    }

    /* Cada celda dibuja su cuadrícula fina interna con padding-box */
    #itsTable th,
    #itsTable td {
        border: 1px solid var(--its-border-internal) !important;
        background-clip: padding-box !important;
        box-sizing: border-box;
    }

    /* ══════════════════════════════════════════════════════════════
       ENCABEZADOS TOTALMENTE ESTÁTICOS Y ALINEADOS (3 NIVELES)
       position:sticky en thead completo (z-index 50).
       ══════════════════════════════════════════════════════════════ */
    #itsTable thead {
        position: sticky !important;
        top: 0 !important;
        z-index: 50 !important;
    }

    .thead-its-premium th {
        padding: 2px 1px !important;
        font-size: 0.72rem;
        vertical-align: middle !important;
        text-transform: uppercase;
        position: static !important;
        background-clip: padding-box !important;
    }

    /* Esquina PATOLOGIA: sticky horizontal (left:0) + heredado sticky vertical del thead */
    #itsTable thead th.sticky-col-first {
        position: sticky !important;
        left: 0 !important;
        top: 0 !important;
        z-index: 60 !important;
        background-clip: padding-box !important;
        background-color: var(--its-diag-bg, #172338) !important;
        color: var(--text-primary) !important;
    }

    [data-theme="light"] #itsTable thead th.sticky-col-first {
        background-color: var(--its-diag-bg, #f1f5f9) !important;
        color: var(--text-primary) !important;
    }

    /* ─── ENCABEZADOS PRINCIPALES (NIVEL 1) ─── */
    #itsTable thead tr:first-child th.th-section-box,
    #itsTable thead tr:first-child th.th-section-diag,
    #itsTable thead tr:first-child th.th-section-sex,
    #itsTable thead tr:first-child th.th-section-edad,
    #itsTable thead tr:first-child th.th-section-pop {
        border-top: 1px solid var(--its-rango-border) !important;
        border-bottom: 1px solid var(--its-rango-border) !important;
        border-right: 1px solid var(--its-rango-border) !important;
        border-left: none !important;
        box-shadow: none !important;
        background-color: var(--its-rango-hdr-bg) !important;
        color: var(--its-rango-border) !important;
        font-weight: 800 !important;
        letter-spacing: 0.3px;
    }

    /* ─── ENCABEZADOS DE RANGOS INDIVIDUALES DE EDAD Y POBLACION (NIVEL 2) ─── */
    #itsTable thead tr:nth-child(2) th {
        font-size: 0.68rem !important;
        padding: 2px 1px !important;
        height: 18px !important;
        line-height: 18px !important;
        border-top: none !important;
    }

    #itsTable thead tr:nth-child(2) th.th-age-group,
    #itsTable thead tr:nth-child(2) th.th-pop-group {
        background-color: var(--its-rango-hdr-bg) !important;
        color: var(--its-rango-border) !important;
        font-weight: 800 !important;
        border-top: none !important;
        border-bottom: 1px solid var(--its-rango-border) !important;
        border-right: 1px solid var(--its-rango-border) !important;
        border-left: none !important;
    }

    /* DIAG N / S en thead fila 2 */
    .th-diag-n, .th-diag-s {
        background-color: var(--its-ns-bg) !important;
        color: var(--text-muted, #64748b) !important;
        font-weight: 700 !important;
        border-top: none !important;
        border-bottom: 1px solid var(--its-rango-border) !important;
    }
    .th-diag-n {
        border-left: none !important;
    }
    .th-diag-s {
        border-right: 1px solid var(--its-rango-border) !important;
    }

    /* SEXO H / M en thead fila 2 */
    .th-sex-h {
        background-color: var(--its-hom-bg) !important;
        color: #2563eb !important;
        font-weight: 700 !important;
        border-top: none !important;
        border-left: none !important;
        border-bottom: 1px solid var(--its-rango-border) !important;
    }
    [data-theme="dark"] .th-sex-h {
        color: #60a5fa !important;
    }
    .th-sex-m {
        background-color: var(--its-muj-bg) !important;
        color: #e11d48 !important;
        font-weight: 700 !important;
        border-top: none !important;
        border-bottom: 1px solid var(--its-rango-border) !important;
        border-right: 1px solid var(--its-rango-border) !important;
    }
    [data-theme="dark"] .th-sex-m {
        color: #fb7185 !important;
    }

    /* Subcabeceras H / M en fila 3 */
    .th-sub-h {
        background-color: var(--its-hom-bg) !important;
        color: #2563eb !important;
        font-size: 0.68rem !important;
    }
    [data-theme="dark"] .th-sub-h {
        color: #60a5fa !important;
    }
    .th-sub-m {
        background-color: var(--its-muj-bg) !important;
        color: #e11d48 !important;
        font-size: 0.68rem !important;
    }
    [data-theme="dark"] .th-sub-m {
        color: #fb7185 !important;
    }

    /* Borde inferior del thead (Nivel 3) que conecta con el cuerpo */
    #itsTable thead tr:last-child th {
        border-top: none !important;
        border-bottom: 1px solid var(--its-rango-border) !important;
        box-shadow: none !important;
        background-color: var(--its-ns-bg) !important;
        color: var(--text-muted, #64748b) !important;
        font-size: 0.68rem !important;
        padding: 1px 1px !important;
        height: 17px !important;
        line-height: 17px !important;
    }

    [data-theme="dark"] #itsTable thead tr:last-child th {
        color: #94a3b8 !important;
    }

    #itsTable tbody tr:first-child td {
        border-top: none !important;
    }

    /* ─── MARCO LATERAL DE CADA GRUPO (LÍNEA ÚNICA FINA DE 1px) ─── */
    #itsTable th.th-group-end,
    #itsTable td.td-group-end,
    [data-theme="dark"] #itsTable th.th-group-end,
    [data-theme="dark"] #itsTable td.td-group-end,
    [data-theme="light"] #itsTable th.th-group-end,
    [data-theme="light"] #itsTable td.td-group-end {
        border-right: 1px solid var(--its-rango-border) !important;
    }

    #itsTable th.th-group-start,
    #itsTable td.td-group-start,
    [data-theme="dark"] #itsTable th.th-group-start,
    [data-theme="dark"] #itsTable td.td-group-start,
    [data-theme="light"] #itsTable th.th-group-start,
    [data-theme="light"] #itsTable td.td-group-start {
        border-left: none !important;
    }

    /* ── Celda PATOLOGIA sticky (columna izquierda 100% sólida, opaca e impenetrable) ── */
    /* z-index BASE bajo (10) — el thead con z-index 50 siempre quedará encima al hacer scroll */
    .sticky-col-first {
        position: sticky !important;
        left: 0 !important;
        z-index: 10 !important;
        background-color: var(--its-diag-bg, #f1f5f9) !important;
        color: var(--text-primary, #1e293b) !important;
        border-right: 1px solid var(--its-rango-border) !important;
        box-shadow: 2px 0 6px rgba(0, 0, 0, 0.18) !important;
        width: 230px !important;
        min-width: 200px !important;
        font-size: 0.81rem !important;
        padding: 0 6px 0 8px !important;
        line-height: 1.2 !important;
        text-align: left !important;
    }

    [data-theme="dark"] .sticky-col-first {
        background-color: #172338 !important;
        color: #f8fafc !important;
    }

    /* Esquina superior-izquierda: sticky horizontal + sticky vertical → z-index máximo */
    #itsTable thead th.sticky-col-first {
        z-index: 90 !important;
        background-color: var(--its-diag-bg, #f1f5f9) !important;
        border-top: 1px solid var(--its-rango-border) !important;
        border-bottom: 1px solid var(--its-rango-border) !important;
        border-right: 1px solid var(--its-rango-border) !important;
        text-align: left !important;
        padding-left: 8px !important;
        font-size: 0.78rem !important;
        font-weight: 800 !important;
    }

    [data-theme="dark"] #itsTable thead th.sticky-col-first {
        background-color: #172338 !important;
    }

    /* tbody sticky: z-index 10 → SIEMPRE por debajo del thead (50) al hacer scroll vertical */
    #itsTable tbody td.sticky-col-first {
        z-index: 10 !important;
        background-color: #ffffff !important;
        color: var(--text-primary, #1e293b) !important;
        font-size: 0.81rem !important;
        font-weight: 600 !important;
        padding: 0 6px 0 8px !important;
        height: 22px !important;
        line-height: 22px !important;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        text-align: left !important;
        border-right: 1px solid var(--its-rango-border) !important;
    }

    [data-theme="dark"] #itsTable tbody td.sticky-col-first {
        background-color: #0b1320 !important;
        color: #e2e8f0 !important;
    }

    /* Hover 100% SÓLIDO Y OPACO en la columna fija para evitar transparencias */
    #itsTable tbody tr:hover>td.sticky-col-first,
    #itsTable tbody tr.hover-row>td.sticky-col-first {
        background-color: #e2e8f0 !important;
        color: var(--text-primary, #1e293b) !important;
    }

    [data-theme="dark"] #itsTable tbody tr:hover>td.sticky-col-first,
    [data-theme="dark"] #itsTable tbody tr.hover-row>td.sticky-col-first {
        background-color: #17253b !important;
        color: #f8fafc !important;
    }

    /* Contenido del cuerpo de ITS: Números SIN NEGRITA con tamaño 0.94rem idéntico a Morbilidad */
    #itsTable tbody td {
        background-color: var(--bg-surface, #ffffff);
        color: var(--text-primary, #1e293b);
        font-size: 0.94rem !important;
        font-weight: 400 !important;
        padding: 0 !important;
        height: 22px !important;
        line-height: 22px !important;
        font-variant-numeric: tabular-nums;
        text-align: center !important;
        vertical-align: middle !important;
    }

    [data-theme="dark"] #itsTable tbody td {
        background-color: #0b1120;
        color: #f8fafc;
    }

    /* Hover general de filas */
    #itsTable tbody tr:hover td,
    #itsTable tbody tr.hover-row td {
        background-color: #f1f5f9;
    }

    [data-theme="dark"] #itsTable tbody tr:hover td,
    [data-theme="dark"] #itsTable tbody tr.hover-row td {
        background-color: #132238;
    }

    /* ─── Celdas con Datos Interactivos (Cursor Manito / Dedito) ─── */
    #itsTable td.clickable-cell,
    #itsTable tbody td.clickable-cell,
    #itsTable td[onclick],
    #itsTable tbody td[onclick] {
        cursor: pointer !important;
    }

    #itsTable tbody td.clickable-cell:hover,
    #itsTable tbody td[onclick]:hover {
        background-color: rgba(2, 132, 199, 0.22) !important;
        cursor: pointer !important;
        box-shadow: inset 0 0 0 1px var(--its-rango-border);
    }

    [data-theme="dark"] #itsTable tbody td.clickable-cell:hover,
    [data-theme="dark"] #itsTable tbody td[onclick]:hover {
        background-color: rgba(56, 189, 248, 0.25) !important;
        cursor: pointer !important;
        box-shadow: inset 0 0 0 1px var(--its-rango-border);
    }

    #itsTable td.hover-cell {
        background-color: #e2e8f0 !important;
    }

    [data-theme="dark"] #itsTable td.hover-cell {
        background-color: #1a2e4a !important;
    }

    #itsTable .hover-col {
        background-color: rgba(2, 132, 199, 0.08) !important;
    }

    [data-theme="dark"] #itsTable .hover-col {
        background-color: rgba(56, 189, 248, 0.12) !important;
    }

    /* ─── PIE DE TABLA (TFOOT) - CIERRE INFERIOR CON BORDES FINOS ─── */
    #itsTable tfoot {
        position: sticky;
        bottom: 0;
        z-index: 60 !important;
    }

    /* tfoot sticky-col-first: z-index mayor que el resto del tfoot pero menor que thead */
    #itsTable tfoot td.sticky-col-first {
        z-index: 65 !important;
    }

    #itsTable tfoot td.sticky-col-first {
        background-color: #1e1b4b !important;
        color: #fff !important;
        font-size: 0.81rem !important;
        font-weight: 700 !important;
        height: 24px !important;
        line-height: 24px !important;
        border-top: 1px solid var(--its-rango-border) !important;
        border-bottom: 1px solid var(--its-rango-border) !important;
        border-right: 1px solid var(--its-rango-border) !important;
        text-align: left !important;
        padding-left: 8px !important;
    }

    [data-theme="dark"] #itsTable tfoot td.sticky-col-first {
        background-color: #0f172a !important;
        color: #fff !important;
    }

    #itsTable tfoot td {
        border-top: 1px solid var(--its-rango-border) !important;
        border-bottom: 1px solid var(--its-rango-border) !important;
        background-color: #0f172a !important;
        color: #fff !important;
        font-size: 0.94rem !important;
        font-weight: 500 !important;
        padding: 0 !important;
        height: 24px !important;
        line-height: 24px !important;
        font-variant-numeric: tabular-nums;
        text-align: center !important;
        vertical-align: middle !important;
    }

    [data-theme="dark"] #itsTable tfoot td {
        background-color: #030712 !important;
        color: #fff !important;
    }

    /* ─── HOVER EN TFOOT / TOTALES (100% LEGIBLE EN MODO CLARO Y MODO OSCURO) ─── *, definir trasendencia/
    #itsTable tfoot tr.hover-row td {
        background-color: #1e293b !important;
        color: #ffffff !important;
    }
    #itsTable tfoot td.hover-col {
        background-color: #172554 !important;
        color: #60a5fa !important;
    }
    #itsTable tfoot td.hover-cell {
        background-color: #0284c7 !important;
        color: #ffffff !important;
        font-weight: 800 !important;
        box-shadow: inset 0 0 0 2px #38bdf8 !important;
    }
    #itsTable tfoot td.sticky-col-first.hover-cell,
    #itsTable tfoot tr.hover-row > td.sticky-col-first {
        background-color: #1e293b !important;
        color: #ffffff !important;
    }

    [data-theme="dark"] #itsTable tfoot tr.hover-row td {
        background-color: #0b1727 !important;
        color: #ffffff !important;
    }
    [data-theme="dark"] #itsTable tfoot td.hover-col {
        background-color: #0c203a !important;
        color: #38bdf8 !important;
    }
    [data-theme="dark"] #itsTable tfoot td.hover-cell {
        background-color: #0369a1 !important;
        color: #ffffff !important;
        font-weight: 800 !important;
        box-shadow: inset 0 0 0 2px #38bdf8 !important;
    }
    [data-theme="dark"] #itsTable tfoot td.sticky-col-first.hover-cell,
    [data-theme="dark"] #itsTable tfoot tr.hover-row > td.sticky-col-first {
        background-color: #0b1727 !important;
        color: #ffffff !important;
    }

    /* Carriles alternados */
    #itsTable tbody td.col-group-alt {
        background-color: var(--its-rango-alt-bg) !important;
    }

    #itsTable tbody tr:hover td.col-group-alt,
    #itsTable tbody tr.hover-row td.col-group-alt {
        background-color: var(--its-rango-alt-hover) !important;
    }

    @media (max-width: 1400px) {
        .thead-its-premium th {
            padding: 2px 1px !important;
            font-size: 0.70rem !important;
        }
        #itsTable thead th.sticky-col-first,
        #itsTable tbody td.sticky-col-first {
            width: 175px !important;
            min-width: 160px !important;
            font-size: 0.75rem !important;
            height: 20px !important;
            line-height: 20px !important;
        }
        #itsTable tbody td {
            font-size: 0.76rem !important;
            height: 20px !important;
            line-height: 20px !important;
        }
        #itsTable tfoot td {
            font-size: 0.76rem !important;
            height: 22px !important;
            line-height: 22px !important;
        }
    }

    @media print {

        #itsTable thead,
        #itsTable thead tr th,
        #itsTable tfoot,
        #itsTable tfoot tr td,
        #itsTable .sticky-col-first {
            position: static !important;
        }
    }
</style>

<div class="filter-container no-print mb-2"
    style="background: var(--bg-surface) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-md, 10px) !important; padding: 0.45rem 0.85rem !important; display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 8px !important; box-shadow: var(--shadow-sm) !important; width: 100% !important;">

    <!-- 1. Título e Ícono Oficial (Sin subtítulo) -->
    <div
        style="display: flex !important; align-items: center !important; gap: 0.45rem !important; flex-shrink: 0 !important; margin-right: 0.25rem !important;">
        <i class="bi bi-shield-plus text-primary" style="font-size: 1.15rem;"></i>
        <span
            style="font-size: 0.95rem; font-weight: 800; color: var(--text-primary); margin: 0; white-space: nowrap; letter-spacing: -0.01em;">
            Informe de ITS
        </span>
    </div>

    <div
        style="height: 20px !important; width: 1px !important; background: var(--border-color) !important; flex-shrink: 0 !important; margin: 0 2px !important;">
    </div>

    <form id="filter-form" action="{{ route('informes.its') }}" method="GET"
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
    </form>

    <!-- Acciones a la derecha -->
    <div
        style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 6px !important; flex-shrink: 0 !important; margin-left: auto !important;">
        <button type="button" id="btn-refresh-report" class="btn-action-fullscreen" title="Actualizar datos"
            style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;"><i
                class="bi bi-arrow-clockwise"></i></button>
        <button type="button" onclick="toggleFullScreen()" class="btn-action-fullscreen" title="Pantalla Completa"
            style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;"><i
                class="bi bi-arrows-fullscreen" id="fullScreenIcon"></i></button>
        <button type="button" onclick="const qs = $('#filter-form').serialize(); window.open('{{ route('informes.its.imprimir') }}' + (qs ? '?' + qs : ''), '_blank');" class="btn-action-print" title="Imprimir"
            style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;"><i
                class="bi bi-printer"></i></button>
        <a href="{{ route('informes.its.export', request()->all()) }}"
            class="btn-action-excel"
            title="Exportar a Excel"
            style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;">
            <i class="bi bi-file-earmark-excel-fill"></i>
        </a>
    </div>
</div>

<div class="flex-1 p-0 overflow-hidden relative flex flex-col min-h-0" style="min-height: 0;">
    <div class="table-responsive flex-1 w-full overflow-auto min-h-0" style="min-height: 0;">
        <table class="table table-sm text-center mb-0 mx-auto" id="itsTable"
            style="table-layout: fixed; width: 1350px; min-width: 1350px; border-collapse: separate; border-spacing: 0;">
            <colgroup>
                <col style="width: 230px;"> {{-- Patologia Label (Unified) --}}
                <col style="width: 31px;"> {{-- Diag N --}}
                <col style="width: 31px;"> {{-- Diag S --}}
                <col style="width: 31px;"> {{-- Sex H --}}
                <col style="width: 31px;"> {{-- Sex M --}}
                @for($i = 0; $i < 18; $i++)
                    <col style="width: 31px;"> {{-- Age Ranges --}}
                @endfor
                @for($i = 0; $i < 14; $i++)
                    <col style="width: 31px;"> {{-- Pop Distribution & Contacts --}}
                @endfor
            </colgroup>
            <thead class="thead-its-premium sticky-top" style="z-index: 50;">
                <!-- Nivel 1 -->
                <tr style="height: 20px; line-height: 20px;">
                    <th rowspan="3" data-col-idx="0" class="align-middle sticky-col-first"
                        style="width: 230px; text-align: left !important; padding-left: 8px !important; font-weight: 800; font-size: 0.74rem; border-top: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important; border-right: 1px solid var(--its-rango-border) !important;">PATOLOGIA</th>
                    <th colspan="2" class="th-section-diag th-group-start th-group-end"
                        style="font-size: 0.74rem; height: 20px; line-height: 20px; padding: 0 2px; border-top: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important; border-right: 1px solid var(--its-rango-border) !important; border-left: none !important;">DIAG.</th>
                    <th colspan="2" class="th-section-sex th-group-start th-group-end"
                        style="font-size: 0.74rem; height: 20px; line-height: 20px; padding: 0 2px; border-top: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important; border-right: 1px solid var(--its-rango-border) !important; border-left: none !important;">SEXO</th>
                    <th colspan="18" class="th-section-edad th-group-start th-group-end"
                        style="font-size: 0.74rem; height: 20px; line-height: 20px; padding: 0 2px; border-top: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important; border-right: 1px solid var(--its-rango-border) !important; border-left: none !important;">GRUPOS DE EDAD</th>
                    <th colspan="14" class="th-section-pop th-group-start th-group-end"
                        style="font-size: 0.74rem; height: 20px; line-height: 20px; padding: 0 2px; border-top: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important; border-right: 1px solid var(--its-rango-border) !important; border-left: none !important;">DISTRIBUCION POR GRUPOS DE POBLACION</th>
                </tr>
                <!-- Nivel 2 -->
                <tr style="height: 18px; line-height: 18px;">
                    <th rowspan="2" data-col-idx="1" class="align-middle th-group-start th-diag-n"
                        style="font-size: 0.69rem; border-top: none !important; border-left: none !important; border-bottom: 1px solid var(--its-rango-border) !important;">N</th>
                    <th rowspan="2" data-col-idx="2" class="align-middle th-group-end th-diag-s"
                        style="font-size: 0.69rem; border-top: none !important; border-right: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important;">S</th>
                    <th rowspan="2" data-col-idx="3" class="align-middle th-group-start th-sex-h"
                        style="font-size: 0.69rem; border-top: none !important; border-left: none !important; border-bottom: 1px solid var(--its-rango-border) !important;">H</th>
                    <th rowspan="2" data-col-idx="4" class="align-middle th-group-end th-sex-m"
                        style="font-size: 0.69rem; border-top: none !important; border-right: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important;">M</th>
                    @php $ageRanges = ['< 1 AÑO', '1-4', '5-9', '10-14', '15-19', '20-24', '25-29', '30-49', '50+']; @endphp
                    @foreach($ageRanges as $index => $range)
                        @php 
                            $altClass = ($index % 2 === 1) ? 'col-group-alt' : ''; 
                        @endphp
                        <th colspan="2" class="th-age-group th-group-start th-group-end {{ $altClass }}"
                            style="height: 18px; line-height: 18px; font-size: 0.70rem; border-top: none !important; border-bottom: 1px solid var(--its-rango-border) !important; border-right: 1px solid var(--its-rango-border) !important; border-left: none !important;">{{ $range }}</th>
                    @endforeach
                    @php $popGroups = ['PG HOM', 'PG MUJ', 'PG EMB', 'TS HOM', 'TS MUJ', 'TS EMB']; @endphp
                    @foreach($popGroups as $index => $pg)
                        @php $altClass = ($index % 2 === 1) ? 'col-group-alt' : ''; @endphp
                        <th colspan="2" class="th-pop-group th-group-start th-group-end {{ $altClass }}"
                            style="height: 18px; line-height: 18px; font-size: 0.70rem; border-top: none !important; border-bottom: 1px solid var(--its-rango-border) !important; border-right: 1px solid var(--its-rango-border) !important; border-left: none !important;">{{ $pg }}</th>
                    @endforeach
                    <th colspan="2" class="th-pop-group th-group-start th-group-end"
                        style="height: 18px; line-height: 18px; font-size: 0.70rem; border-top: none !important; border-bottom: 1px solid var(--its-rango-border) !important; border-right: 1px solid var(--its-rango-border) !important; border-left: none !important;">CONTAC</th>
                </tr>
                <!-- Nivel 3 -->
                <tr style="height: 17px; line-height: 17px;">
                    @for($i = 0; $i < 9; $i++)
                        @php 
                            $altClass = ($i % 2 === 1) ? 'col-group-alt' : ''; 
                        @endphp
                        <th data-col-idx="{{ 5 + ($i * 2) }}" class="th-group-start th-sub-h {{ $altClass }}"
                            style="height: 17px; line-height: 17px; font-size: 0.68rem; border-top: none !important; border-left: none !important; border-bottom: 1px solid var(--its-rango-border) !important;">H</th>
                        <th data-col-idx="{{ 6 + ($i * 2) }}" class="th-group-end th-sub-m {{ $altClass }}"
                            style="height: 17px; line-height: 17px; font-size: 0.68rem; border-top: none !important; border-right: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important;">M</th>
                    @endfor
                    @for($i = 0; $i < 6; $i++)
                        @php $altClass = ($i % 2 === 1) ? 'col-group-alt' : ''; @endphp
                        <th data-col-idx="{{ 23 + ($i * 2) }}" class="th-group-start {{ $altClass }}"
                            style="height: 17px; line-height: 17px; font-size: 0.68rem; border-top: none !important; border-left: none !important; border-bottom: 1px solid var(--its-rango-border) !important;">N</th>
                        <th data-col-idx="{{ 24 + ($i * 2) }}" class="th-group-end {{ $altClass }}"
                            style="height: 17px; line-height: 17px; font-size: 0.68rem; border-top: none !important; border-right: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important;">S</th>
                    @endfor
                    <th data-col-idx="35" class="th-group-start th-sub-h" style="height: 17px; line-height: 17px; font-size: 0.68rem; border-top: none !important; border-left: none !important; border-bottom: 1px solid var(--its-rango-border) !important;">H</th>
                    <th data-col-idx="36" class="th-group-end th-sub-m" style="height: 17px; line-height: 17px; font-size: 0.68rem; border-top: none !important; border-right: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important;">M</th>
                </tr>
            </thead>
            <tbody>
                @foreach($finalData as $row)
                    <tr style="height: 22px; line-height: 22px;">
                        <td data-col-idx="0" class="sticky-col-first font-bold"
                            style="width: 230px; height: 22px; line-height: 22px; font-size: 0.81rem; border-right: 1px solid var(--its-rango-border) !important; text-align: left !important;">
                            {{ $row['label'] }}
                        </td>

                        @for($i = 0; $i < 36; $i++)
                            @if(isset($row['cols'][$i]))
                                @php
                                    $colNum = $i + 1;
                                    $isStart = ($colNum % 2 === 1);
                                    $isEnd = ($colNum % 2 === 0);

                                    // Determinar carril alterno
                                    $isAgeCol = ($colNum >= 5 && $colNum <= 22);
                                    $isPopCol = ($colNum >= 23 && $colNum <= 36);
                                    $altClass = '';
                                    if ($isAgeCol) {
                                        $agePairIdx = intdiv($colNum - 5, 2);
                                        $altClass = ($agePairIdx % 2 === 1) ? 'col-group-alt' : '';
                                    } elseif ($isPopCol) {
                                        $popPairIdx = intdiv($colNum - 23, 2);
                                        $altClass = ($popPairIdx % 2 === 1) ? 'col-group-alt' : '';
                                    }
                                    $val = $row['cols'][$i];
                                    $borderInline = '';
                                    if ($isEnd) {
                                        $borderInline = 'border-right: 1px solid var(--its-rango-border) !important;';
                                    }
                                    if ($isStart) {
                                        $borderInline .= ' border-left: none !important;';
                                    }
                                @endphp
                                <td data-col-idx="{{ $colNum }}"
                                    class="{{ $altClass }} {{ $isStart ? 'td-group-start' : '' }} {{ $isEnd ? 'td-group-end' : '' }} {{ $val > 0 ? 'clickable-cell cursor-pointer text-body font-normal' : 'opacity-40 text-slate-400 font-normal' }}"
                                    style="{{ $val > 0 ? 'cursor: pointer !important;' : '' }} height: 22px !important; line-height: 22px !important; padding: 0 !important; text-align: center !important; {{ $borderInline }}"
                                    @if($val > 0) onclick="openItsDetailsModal('{{ addslashes($row['label']) }}', {{ $i }})"
                                    title="Ver {{ $val }} paciente(s) de {{ $row['label'] }}" @endif>
                                    {{ $val > 0 ? $val : '-' }}
                                </td>
                            @endif
                        @endfor
                    </tr>
                @endforeach
            </tbody>
            <tfoot class="sticky-bottom" style="position: sticky; bottom: 0; z-index: 60;">
                <tr style="height: 24px; line-height: 24px;">
                    <td class="sticky-col-first uppercase font-bold"
                        style="width: 230px; font-size: 0.81rem; height: 24px; line-height: 24px; border-top: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important; border-right: 1px solid var(--its-rango-border) !important; text-align: left !important; padding-left: 8px !important;">
                        TOTAL GENERAL</td>
                    @for($i = 0; $i < 36; $i++)
                        @php
                            $colNum = $i + 1;
                            $isStart = ($colNum % 2 === 1);
                            $isEnd = ($colNum % 2 === 0);
                            $isAgeCol = ($colNum >= 5 && $colNum <= 22);
                            $isPopCol = ($colNum >= 23 && $colNum <= 36);
                            $altClass = '';
                            if ($isAgeCol) {
                                $agePairIdx = intdiv($colNum - 5, 2);
                                $altClass = ($agePairIdx % 2 === 1) ? 'col-group-alt' : '';
                            } elseif ($isPopCol) {
                                $popPairIdx = intdiv($colNum - 23, 2);
                                $altClass = ($popPairIdx % 2 === 1) ? 'col-group-alt' : '';
                            }
                            $borderInline = '';
                            if ($isEnd) {
                                $borderInline = 'border-right: 1px solid var(--its-rango-border) !important;';
                            }
                            if ($isStart) {
                                $borderInline .= ' border-left: none !important;';
                            }
                        @endphp
                        <td data-col-idx="{{ $colNum }}"
                            class="{{ $altClass }} {{ $isStart ? 'td-group-start' : '' }} {{ $isEnd ? 'td-group-end' : '' }}"
                            style="height: 24px !important; line-height: 24px !important; padding: 0 !important; font-weight: 500 !important; text-align: center !important; {{ $borderInline }} border-top: 1px solid var(--its-rango-border) !important; border-bottom: 1px solid var(--its-rango-border) !important;">
                            {{ $totalGeneral[$i] ?: '0' }}
                        </td>
                    @endfor
                </tr>
            </tfoot>
        </table>
    </div>
</div>