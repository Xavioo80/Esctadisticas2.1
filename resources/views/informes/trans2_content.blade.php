<style>
    :root {
        --trans2-border-internal: #cbd5e1;
        --trans2-semana-border: #0284c7; /* Azul en Light Mode */
        --trans2-semana-hdr-bg: #e0f2fe; /* 100% Sólido en Light Mode */
        --trans2-semana-odd-bg: #ffffff;
        --trans2-semana-odd-hover: #f1f5f9;
        --trans2-semana-even-bg: #f8fafc;
        --trans2-semana-even-hover: #e0f2fe;
    }
    [data-theme="dark"] {
        --trans2-border-internal: rgba(255, 255, 255, 0.12);
        --trans2-semana-border: #38bdf8; /* Cyan luminoso en Dark Mode */
        --trans2-semana-hdr-bg: #0f2b48; /* 100% Sólido Azul Petróleo en Dark Mode */
        --trans2-semana-odd-bg: #0b1320;
        --trans2-semana-odd-hover: #121e33;
        --trans2-semana-even-bg: #0c1524;
        --trans2-semana-even-hover: #172338;
    }

    .table-trans2 {
        border-collapse: separate !important;
        border-spacing: 0 !important;
        font-size: 13px !important;
    }

    /* Líneas finas internas de la cuadrícula con background-clip */
    .table-trans2 th, .table-trans2 td {
        border: 1px solid var(--trans2-border-internal) !important;
        background-clip: padding-box !important;
        box-sizing: border-box;
    }

    /* ─── CAJA ENCABEZADO DE SEMANA (IGUAL A ITS - 1PX FINO) ─── */
    table.table-trans2 thead tr.tr-semanas th.th-semana {
        border-top: 1px solid var(--trans2-semana-border) !important;
        border-right: 1px solid var(--trans2-semana-border) !important;
        border-bottom: 1px solid var(--trans2-semana-border) !important;
        border-left: none !important;
        box-shadow: none !important;
        background-color: var(--trans2-semana-hdr-bg) !important;
        color: var(--trans2-semana-border) !important;
        font-weight: 800 !important;
        font-size: 13px !important;
        letter-spacing: 0.3px;
    }

    table.table-trans2 thead tr.tr-rangos th {
        border-top: none !important;
        border-bottom: 1px solid var(--trans2-semana-border) !important;
        box-shadow: none !important;
        color: var(--text-primary) !important;
        font-size: 12px !important;
    }
    table.table-trans2 thead tr.tr-rangos th.th-semana-start {
        border-left: none !important;
    }
    table.table-trans2 thead tr.tr-rangos th.th-semana-end {
        border-right: 1px solid var(--trans2-semana-border) !important;
    }

    /* ─── LÍNEA VERTICAL AZUL AL FINAL DE CADA SEMANA (IGUAL A ITS - 1PX) ─── */
    table.table-trans2 tbody tr td.td-semana-start {
        border-left: none !important;
    }
    table.table-trans2 tbody tr td.td-semana-end {
        border-right: 1px solid var(--trans2-semana-border) !important;
    }

    /* Separador en columna de títulos fijos (Línea vertical azul a la derecha de la columna Enfermedades) */
    table.table-trans2 thead tr.tr-semanas th.th-sticky-enfermedad,
    table.table-trans2 tbody tr td.td-sticky-enfermedad {
        border-right: 1px solid var(--trans2-semana-border) !important;
        font-size: 0.88rem !important;
    }

    table.table-trans2 thead tr.tr-semanas th.th-sticky-codigo,
    table.table-trans2 tbody tr td.td-sticky-codigo {
        font-size: 0.84rem !important;
    }

    .table-trans2 tbody td.td-semana-cell {
        font-size: 0.94rem !important;
        height: 25px !important;
        line-height: 25px !important;
    }

    .table-trans2 th.col-semana-even,
    .table-trans2 td.col-semana-even {
        background-color: var(--trans2-semana-even-bg) !important;
    }
    .table-trans2 tr:hover td.col-semana-even {
        background-color: var(--trans2-semana-even-hover) !important;
    }
    .table-trans2 th.col-semana-odd,
    .table-trans2 td.col-semana-odd {
        background-color: var(--trans2-semana-odd-bg) !important;
    }
    .table-trans2 tr:hover td.col-semana-odd {
        background-color: var(--trans2-semana-odd-hover) !important;
    }

    @media (max-width: 1400px) {
        .table-trans2 {
            font-size: 11.5px !important;
        }
        .table-trans2 thead tr.tr-semanas th.th-semana {
            font-size: 11px !important;
        }
        .table-trans2 thead tr.tr-rangos th {
            font-size: 10px !important;
        }
        .table-trans2 thead tr.tr-semanas th.th-sticky-enfermedad,
        .table-trans2 tbody td.td-sticky-enfermedad {
            font-size: 11px !important;
        }
        .table-trans2 thead tr.tr-semanas th.th-sticky-codigo,
        .table-trans2 tbody td.td-sticky-codigo {
            font-size: 10.5px !important;
        }
        .table-trans2 tbody td.td-semana-cell {
            font-size: 11px !important;
            height: 22px !important;
            line-height: 22px !important;
        }
    }
</style>

<!-- Barra de Filtros y Alternador Anverso/Reverso en Una Sola Fila Horizontal -->
<div class="filter-container no-print mb-2"
    style="background: var(--bg-surface) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-md, 10px) !important; padding: 0.45rem 0.85rem !important; display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 8px !important; box-shadow: var(--shadow-sm) !important; width: 100% !important; flex-shrink: 0 !important;">
    
    <!-- Título e Ícono (Sin subtítulo) -->
    <div class="d-flex align-items-center gap-2 flex-shrink-0 mr-2" style="font-weight: 700; font-size: 1rem; color: var(--text-primary); white-space: nowrap;">
        <i class="bi bi-activity text-primary" style="font-size: 1.2rem;"></i>
        <span>Informe TRANS-2</span>
    </div>

    <form id="filter-form" action="{{ route('informes.trans2') }}" method="GET"
        style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 8px !important; margin: 0 !important; flex: 1 1 auto !important; min-width: 0 !important;">
        <!-- Año -->
        <div style="width: 95px !important; min-width: 95px !important; flex-shrink: 0 !important;">
            <select name="ano" class="form-control form-control-sm font-weight-bold ajax-filter"
                style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important; background-color: var(--input-bg); color: var(--text-primary); border-color: var(--border-color);">
                @foreach($anos as $a)
                    <option value="{{ $a }}" {{ $a == $anoDefault ? 'selected' : '' }}>{{ $a }}</option>
                @endforeach
            </select>
        </div>

        <!-- Mes -->
        <div style="width: 140px !important; min-width: 140px !important; flex-shrink: 0 !important;">
            <select name="mes" class="form-control form-control-sm font-weight-bold text-uppercase ajax-filter"
                style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important; background-color: var(--input-bg); color: var(--text-primary); border-color: var(--border-color);">
                @foreach($meses as $m)
                    <option value="{{ $m }}" {{ strtoupper($m) == strtoupper($mesDefault) ? 'selected' : '' }}>{{ $m }}</option>
                @endforeach
            </select>
        </div>

        <!-- Segmented Button Anverso / Reverso -->
        <div style="display: inline-flex !important; flex-direction: row !important; align-items: center !important; background: var(--bg-subtle) !important; padding: 2px !important; border-radius: var(--radius-sm, 8px) !important; border: 1px solid var(--border-color) !important; flex-shrink: 0 !important; margin-left: 4px !important;">
            <button type="button" class="btn btn-sm btn-primary btn-toggle-side px-3 py-1 font-weight-bold" data-side="obverso" style="font-size: 0.75rem; border-radius: var(--radius-xs, 4px);">
                <i class="bi bi-file-earmark-text mr-1"></i> ANVERSO (PARTE A)
            </button>
            <button type="button" class="btn btn-sm btn-subtle btn-toggle-side px-3 py-1 font-weight-bold" data-side="reverso" style="font-size: 0.75rem; border-radius: var(--radius-xs, 4px);">
                <i class="bi bi-file-earmark-medical mr-1"></i> REVERSO (PARTE B)
            </button>
        </div>
    </form>

    <!-- Acciones a la derecha -->
    <div style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 6px !important; flex-shrink: 0 !important; margin-left: auto !important;">
        <button type="button" class="btn btn-sm btn-subtle-primary" onclick="abrirModalComparacion()" title="Auditoría y Comparación Cruzada" style="height: 32px; font-weight: 700; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 4px; padding: 0 10px;">
            <i class="bi bi-diagram-3-fill"></i> Comparar
        </button>
        <button type="button" id="btn-refresh-report" class="btn-action-fullscreen" title="Actualizar datos">
            <i class="bi bi-arrow-clockwise"></i>
        </button>
        <button type="button" class="btn btn-icon btn-subtle btn-sm" onclick="copyToExcel()" title="Copiar al Portapapeles" style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;">
            <i class="bi bi-clipboard-check"></i>
        </button>
        <button type="button" class="btn btn-icon btn-subtle btn-sm" onclick="const qs = $('#filter-form').serialize(); window.open('{{ route('informes.trans2.imprimir') }}' + (qs ? '?' + qs : ''), '_blank');" title="Imprimir informe" style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;">
            <i class="bi bi-printer"></i>
        </button>
    </div>
</div>

<!-- Contenedor de Tablas TRANS-2 (Ocupa el 100% del alto restante) -->
<div class="informe-table-container custom-scrollbar position-relative" style="flex: 1 1 0% !important; min-height: 0 !important; height: 100% !important; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-md, 10px); overflow: auto; box-shadow: var(--shadow-sm); margin-bottom: 0 !important;">

    <!-- PARTE A: ANVERSO -->
    <div id="side-obverso" class="trans2-side-container">
        <div class="trans2-side-banner d-flex justify-content-between align-items-center">
            <span class="font-weight-bold text-uppercase d-flex align-items-center gap-1.5" style="color: var(--text-primary); letter-spacing: 0.3px; font-size: 13px;">
                <i class="bi bi-file-earmark-text text-primary"></i> PARTE A: ANVERSO - {{ $mesDefault }} {{ $anoDefault }}
            </span>
            <span class="badge badge-subtle-primary font-weight-bold px-2 py-0.5" style="font-size: 11px;">Notificación Obligatoria</span>
        </div>

        <table class="table table-trans2 mb-0" style="width: 100%; min-width: {{ 328 + (count($semanasMes) * 140) }}px;">
            <thead>
                <tr class="tr-semanas">
                    <th rowspan="2" class="text-center align-middle th-sticky-codigo" style="width: 78px; min-width: 78px; font-size: 12.5px; font-weight: 800; color: var(--text-primary); border-top: 1px solid var(--trans2-semana-border) !important; border-bottom: 1px solid var(--trans2-semana-border) !important;">
                        CÓDIGO
                    </th>
                    <th rowspan="2" class="align-middle th-sticky-enfermedad" style="width: 250px; min-width: 250px; font-size: 13px; font-weight: 800; color: var(--text-primary); border-top: 1px solid var(--trans2-semana-border) !important; border-bottom: 1px solid var(--trans2-semana-border) !important; border-right: 1px solid var(--trans2-semana-border) !important;">
                        ENFERMEDADES / EVENTOS
                    </th>
                    @foreach($semanasMes as $idx => $se)
                        @php $weekClass = ($idx % 2 === 0) ? 'col-semana-odd' : 'col-semana-even'; @endphp
                        <th colspan="4" class="text-center py-1 th-semana {{ $weekClass }}" style="font-size: 13px; font-weight: 800; border-top: 1px solid var(--trans2-semana-border) !important; border-bottom: 1px solid var(--trans2-semana-border) !important; border-right: 1px solid var(--trans2-semana-border) !important; border-left: none !important;">
                            SEMANA No. {{ $se }}
                        </th>
                    @endforeach
                </tr>
                <tr class="tr-rangos">
                    @foreach($semanasMes as $idx => $se)
                        @php $weekClass = ($idx % 2 === 0) ? 'col-semana-odd' : 'col-semana-even'; @endphp
                        <th class="text-center py-1 th-rango th-semana-start {{ $weekClass }}" style="width: 35px; min-width: 35px; font-size: 12px; font-weight: 700; border-top: none !important; border-left: none !important; border-bottom: 1px solid var(--trans2-semana-border) !important;">&lt;1</th>
                        <th class="text-center py-1 th-rango {{ $weekClass }}" style="width: 35px; min-width: 35px; font-size: 12px; font-weight: 700; border-top: none !important; border-bottom: 1px solid var(--trans2-semana-border) !important;">1-4</th>
                        <th class="text-center py-1 th-rango {{ $weekClass }}" style="width: 35px; min-width: 35px; font-size: 12px; font-weight: 700; border-top: none !important; border-bottom: 1px solid var(--trans2-semana-border) !important;">5-14</th>
                        <th class="text-center py-1 th-rango th-semana-end {{ $weekClass }}" style="width: 35px; min-width: 35px; font-size: 12px; font-weight: 700; border-top: none !important; border-right: 1px solid var(--trans2-semana-border) !important; border-bottom: 1px solid var(--trans2-semana-border) !important;">15+</th>
                    @endforeach
                </tr>
            </thead>
            <tbody>
                @foreach($sections as $section)
                    @if($section['side'] === 'obverso')
                        <tr class="tr-section-header">
                            <td colspan="{{ 2 + (count($semanasMes) * 4) }}" style="padding: 4px 10px; font-weight: 800; font-size: 12.5px; color: var(--color-primary); background: rgba(77, 124, 254, 0.12); border-top: 1px solid var(--trans2-semana-border) !important; border-bottom: 1px solid var(--trans2-semana-border) !important; text-transform: uppercase; letter-spacing: 0.5px;">
                                <i class="bi bi-folder-fill mr-1.5 opacity-75"></i> {{ $section['title'] }}
                            </td>
                        </tr>
                        @php $rowCount = count($section['rows']); @endphp
                        @foreach($section['rows'] as $rIdx => $row)
                            @php
                                $isFirstRow = ($rIdx === 0);
                                $isLastRow = ($rIdx === $rowCount - 1);
                                $edgeRowClass = ($isFirstRow ? 'row-semana-top ' : '') . ($isLastRow ? 'row-semana-bottom ' : '');
                            @endphp
                            <tr class="{{ $edgeRowClass }}" style="border-color: var(--border-color);">
                                <td class="text-center font-monospace font-weight-bold td-sticky-codigo" style="font-size: 12.5px; color: var(--color-primary);">
                                    {{ $row['code'] }}
                                </td>
                                <td class="font-weight-600 text-uppercase td-sticky-enfermedad" style="font-size: 13px; color: var(--text-primary); border-right: 1px solid var(--trans2-semana-border) !important;">
                                    {{ $row['label'] }}
                                </td>
                                @foreach($semanasMes as $idx => $se)
                                    @php
                                        $weekClass = ($idx % 2 === 0) ? 'col-semana-odd' : 'col-semana-even';
                                        $cLess1 = $results[$row['id']][$se]['less_1'] ?? 0;
                                        $c14 = $results[$row['id']][$se]['1_4'] ?? 0;
                                        $c514 = $results[$row['id']][$se]['5_14'] ?? 0;
                                        $c15p = $results[$row['id']][$se]['15_plus'] ?? 0;
                                    @endphp
                                    <td class="text-center cell-clickable td-semana-cell td-semana-start {{ $weekClass }} {{ $cLess1 > 0 ? 'font-weight-bold text-primary font-monospace' : 'text-muted' }}" 
                                        onclick="fetchTrans2Details('{{ $row['id'] }}', 'less_1', {{ $se }})" 
                                        style="cursor: pointer; font-size: 13px; border-left: none !important; {{ $cLess1 > 0 ? 'background: rgba(77, 124, 254, 0.14) !important;' : '' }}">
                                        {{ $cLess1 ?: '0' }}
                                    </td>
                                    <td class="text-center cell-clickable td-semana-cell {{ $weekClass }} {{ $c14 > 0 ? 'font-weight-bold text-primary font-monospace' : 'text-muted' }}" 
                                        onclick="fetchTrans2Details('{{ $row['id'] }}', '1_4', {{ $se }})" 
                                        style="cursor: pointer; font-size: 13px; {{ $c14 > 0 ? 'background: rgba(77, 124, 254, 0.14) !important;' : '' }}">
                                        {{ $c14 ?: '0' }}
                                    </td>
                                    <td class="text-center cell-clickable td-semana-cell {{ $weekClass }} {{ $c514 > 0 ? 'font-weight-bold text-primary font-monospace' : 'text-muted' }}" 
                                        onclick="fetchTrans2Details('{{ $row['id'] }}', '5_14', {{ $se }})" 
                                        style="cursor: pointer; font-size: 13px; {{ $c514 > 0 ? 'background: rgba(77, 124, 254, 0.14) !important;' : '' }}">
                                        {{ $c514 ?: '0' }}
                                    </td>
                                    <td class="text-center cell-clickable td-semana-cell td-semana-end {{ $weekClass }} {{ $c15p > 0 ? 'font-weight-bold text-primary font-monospace' : 'text-muted' }}" 
                                        onclick="fetchTrans2Details('{{ $row['id'] }}', '15_plus', {{ $se }})" 
                                        style="cursor: pointer; font-size: 13px; border-right: 1px solid var(--trans2-semana-border) !important; {{ $c15p > 0 ? 'background: rgba(77, 124, 254, 0.14) !important;' : '' }}">
                                        {{ $c15p ?: '0' }}
                                    </td>
                                @endforeach
                            </tr>
                        @endforeach
                    @endif
                @endforeach
            </tbody>
        </table>
    </div>

    <!-- PARTE B: REVERSO -->
    <div id="side-reverso" class="trans2-side-container d-none">
        <div class="trans2-side-banner d-flex justify-content-between align-items-center">
            <span class="font-weight-bold text-uppercase d-flex align-items-center gap-1.5" style="color: var(--text-primary); letter-spacing: 0.3px; font-size: 13px;">
                <i class="bi bi-file-earmark-medical text-primary"></i> PARTE B: REVERSO - {{ $mesDefault }} {{ $anoDefault }}
            </span>
            <span class="badge badge-subtle-info font-weight-bold px-2 py-0.5" style="font-size: 11px;">Zoonosis y Enfermedades Vectoriales</span>
        </div>

        <table class="table table-trans2 mb-0" style="width: 100%; min-width: {{ 328 + (count($semanasMes) * 140) }}px;">
            <thead>
                <tr class="tr-semanas">
                    <th rowspan="2" class="text-center align-middle th-sticky-codigo" style="width: 78px; min-width: 78px; font-size: 12.5px; font-weight: 800; color: var(--text-primary); border-top: 1px solid var(--trans2-semana-border) !important; border-bottom: 1px solid var(--trans2-semana-border) !important;">
                        CÓDIGO
                    </th>
                    <th rowspan="2" class="align-middle th-sticky-enfermedad" style="width: 250px; min-width: 250px; font-size: 13px; font-weight: 800; color: var(--text-primary); border-top: 1px solid var(--trans2-semana-border) !important; border-bottom: 1px solid var(--trans2-semana-border) !important; border-right: 1px solid var(--trans2-semana-border) !important;">
                        ENFERMEDADES / EVENTOS
                    </th>
                    @foreach($semanasMes as $idx => $se)
                        @php $weekClass = ($idx % 2 === 0) ? 'col-semana-odd' : 'col-semana-even'; @endphp
                        <th colspan="4" class="text-center py-1 th-semana {{ $weekClass }}" style="font-size: 13px; font-weight: 800; border-top: 1px solid var(--trans2-semana-border) !important; border-bottom: 1px solid var(--trans2-semana-border) !important; border-right: 1px solid var(--trans2-semana-border) !important; border-left: none !important;">
                            SEMANA No. {{ $se }}
                        </th>
                    @endforeach
                </tr>
                <tr class="tr-rangos">
                    @foreach($semanasMes as $idx => $se)
                        @php $weekClass = ($idx % 2 === 0) ? 'col-semana-odd' : 'col-semana-even'; @endphp
                        <th class="text-center py-1 th-rango th-semana-start {{ $weekClass }}" style="width: 35px; min-width: 35px; font-size: 12px; font-weight: 700; border-top: none !important; border-left: none !important; border-bottom: 1px solid var(--trans2-semana-border) !important;">&lt;1</th>
                        <th class="text-center py-1 th-rango {{ $weekClass }}" style="width: 35px; min-width: 35px; font-size: 12px; font-weight: 700; border-top: none !important; border-bottom: 1px solid var(--trans2-semana-border) !important;">1-4</th>
                        <th class="text-center py-1 th-rango {{ $weekClass }}" style="width: 35px; min-width: 35px; font-size: 12px; font-weight: 700; border-top: none !important; border-bottom: 1px solid var(--trans2-semana-border) !important;">5-14</th>
                        <th class="text-center py-1 th-rango th-semana-end {{ $weekClass }}" style="width: 35px; min-width: 35px; font-size: 12px; font-weight: 700; border-top: none !important; border-right: 1px solid var(--trans2-semana-border) !important; border-bottom: 1px solid var(--trans2-semana-border) !important;">15+</th>
                    @endforeach
                </tr>
            </thead>
            <tbody>
                @foreach($sections as $section)
                    @if($section['side'] === 'reverso')
                        <tr class="tr-section-header">
                            <td colspan="{{ 2 + (count($semanasMes) * 4) }}" style="padding: 4px 10px; font-weight: 800; font-size: 12.5px; color: var(--color-primary); background: rgba(77, 124, 254, 0.12); border-top: 1px solid var(--trans2-semana-border) !important; border-bottom: 1px solid var(--trans2-semana-border) !important; text-transform: uppercase; letter-spacing: 0.5px;">
                                <i class="bi bi-folder-fill mr-1.5 opacity-75"></i> {{ $section['title'] }}
                            </td>
                        </tr>
                        @php $rowCount = count($section['rows']); @endphp
                        @foreach($section['rows'] as $rIdx => $row)
                            @php
                                $isFirstRow = ($rIdx === 0);
                                $isLastRow = ($rIdx === $rowCount - 1);
                                $edgeRowClass = ($isFirstRow ? 'row-semana-top ' : '') . ($isLastRow ? 'row-semana-bottom ' : '');
                            @endphp
                            <tr class="{{ $edgeRowClass }}" style="border-color: var(--border-color);">
                                <td class="text-center font-monospace font-weight-bold td-sticky-codigo" style="font-size: 12.5px; color: var(--color-primary);">
                                    {{ $row['code'] }}
                                </td>
                                <td class="font-weight-600 text-uppercase td-sticky-enfermedad" style="font-size: 13px; color: var(--text-primary); border-right: 1px solid var(--trans2-semana-border) !important;">
                                    {{ $row['label'] }}
                                </td>
                                @foreach($semanasMes as $idx => $se)
                                    @php
                                        $weekClass = ($idx % 2 === 0) ? 'col-semana-odd' : 'col-semana-even';
                                        $cLess1 = $results[$row['id']][$se]['less_1'] ?? 0;
                                        $c14 = $results[$row['id']][$se]['1_4'] ?? 0;
                                        $c514 = $results[$row['id']][$se]['5_14'] ?? 0;
                                        $c15p = $results[$row['id']][$se]['15_plus'] ?? 0;
                                    @endphp
                                    <td class="text-center cell-clickable td-semana-cell td-semana-start {{ $weekClass }} {{ $cLess1 > 0 ? 'font-weight-bold text-primary font-monospace' : 'text-muted' }}" 
                                        onclick="fetchTrans2Details('{{ $row['id'] }}', 'less_1', {{ $se }})" 
                                        style="cursor: pointer; font-size: 13px; border-left: none !important; {{ $cLess1 > 0 ? 'background: rgba(77, 124, 254, 0.14) !important;' : '' }}">
                                        {{ $cLess1 ?: '0' }}
                                    </td>
                                    <td class="text-center cell-clickable td-semana-cell {{ $weekClass }} {{ $c14 > 0 ? 'font-weight-bold text-primary font-monospace' : 'text-muted' }}" 
                                        onclick="fetchTrans2Details('{{ $row['id'] }}', '1_4', {{ $se }})" 
                                        style="cursor: pointer; font-size: 13px; {{ $c14 > 0 ? 'background: rgba(77, 124, 254, 0.14) !important;' : '' }}">
                                        {{ $c14 ?: '0' }}
                                    </td>
                                    <td class="text-center cell-clickable td-semana-cell {{ $weekClass }} {{ $c514 > 0 ? 'font-weight-bold text-primary font-monospace' : 'text-muted' }}" 
                                        onclick="fetchTrans2Details('{{ $row['id'] }}', '5_14', {{ $se }})" 
                                        style="cursor: pointer; font-size: 13px; {{ $c514 > 0 ? 'background: rgba(77, 124, 254, 0.14) !important;' : '' }}">
                                        {{ $c514 ?: '0' }}
                                    </td>
                                    <td class="text-center cell-clickable td-semana-cell td-semana-end {{ $weekClass }} {{ $c15p > 0 ? 'font-weight-bold text-primary font-monospace' : 'text-muted' }}" 
                                        onclick="fetchTrans2Details('{{ $row['id'] }}', '15_plus', {{ $se }})" 
                                        style="cursor: pointer; font-size: 13px; border-right: 1px solid var(--trans2-semana-border) !important; {{ $c15p > 0 ? 'background: rgba(77, 124, 254, 0.14) !important;' : '' }}">
                                        {{ $c15p ?: '0' }}
                                    </td>
                                @endforeach
                            </tr>
                        @endforeach
                    @endif
                @endforeach
            </tbody>
        </table>
    </div>

</div>

<!-- Modal de Detalles TRANS-2 (Diseño Adaptativo Oficial) -->
<div class="modal fade" id="modalTrans2Detalles" tabindex="-1" role="dialog" aria-labelledby="modalTrans2DetallesLabel" aria-hidden="true">
    <div class="modal-dialog modal-xl modal-dialog-centered" role="document">
        <div class="modal-content">
            <div class="modal-header d-flex align-items-center justify-content-between">
                <div>
                    <div class="d-flex align-items-center gap-2">
                        <i class="bi bi-activity text-primary" style="font-size: 1.15rem;"></i>
                        <h5 class="modal-title font-weight-bold mb-0" id="modalTrans2Title"></h5>
                    </div>
                    <div class="d-flex align-items-center gap-2 mt-1">
                        <span class="badge badge-subtle-primary font-weight-bold" id="modalTrans2SemanaBadge"></span>
                        <span class="badge badge-subtle-secondary font-weight-bold" id="modalTrans2CountBadge">0 Pacientes</span>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <div class="input-group input-group-sm">
                        <div class="input-group-prepend">
                            <span class="input-group-text py-0"><i class="bi bi-search"></i></span>
                        </div>
                        <input type="text" id="modalTrans2Search" class="form-control form-control-sm py-0" placeholder="Buscar paciente, médico, exp...">
                    </div>
                    <button type="button" class="btn btn-icon btn-sm btn-subtle" data-dismiss="modal" aria-label="Close">
                        <i class="bi bi-x-lg"></i>
                    </button>
                </div>
            </div>

            <div class="modal-body p-0">
                <div class="table-responsive" style="max-height: calc(85vh - 130px); overflow-y: auto;">
                    <table class="table table-sm table-hover mb-0" id="modalTrans2Table">
                        <thead>
                            <tr>
                                <th class="text-center text-nowrap" style="width: 50px;">#</th>
                                <th class="text-center text-nowrap" style="width: 100px;">Fecha</th>
                                <th class="text-center text-nowrap" style="width: 100px;">Expediente</th>
                                <th class="text-center text-nowrap" style="width: 65px;">Sexo</th>
                                <th class="text-center text-nowrap" style="width: 65px;">Edad</th>
                                <th class="text-left text-nowrap" style="min-width: 220px;">Diagnóstico</th>
                                <th class="text-left text-nowrap" style="min-width: 200px;">Médico Tratante</th>
                            </tr>
                        </thead>
                        <tbody id="modalTrans2TableBody">
                            <!-- Renderizado dinámico -->
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="modal-footer d-flex justify-content-between align-items-center">
                <span class="text-muted small">Desglose de pacientes TRANS-2</span>
                <button type="button" class="btn btn-sm btn-secondary font-weight-bold" data-dismiss="modal">Cerrar</button>
            </div>
        </div>
    </div>
</div>
