<!-- Estilos Específicos para Informe AT2 Individual -->
<style>
    #at2Table {
        border-collapse: separate !important;
        border-spacing: 0 !important;
        table-layout: fixed !important;
        width: 100% !important;
        min-width: 1150px !important;
        background-color: var(--bg-surface) !important;
        color: var(--text-primary) !important;
    }

    #at2Table th,
    #at2Table td {
        border: 1px solid var(--border-color) !important;
        background-clip: padding-box !important;
        box-sizing: border-box;
    }

    /* thead sticky */
    #at2Table thead th {
        position: sticky !important;
        top: 0 !important;
        z-index: 30 !important;
        background: var(--bg-subtle) !important;
        color: var(--text-secondary) !important;
        font-size: 0.72rem !important;
        font-weight: 700 !important;
        height: 22px !important;
        line-height: 22px !important;
        padding: 0 1px !important;
        text-align: center !important;
    }

    #at2Table thead th.sticky-col-first {
        left: 0 !important;
        z-index: 60 !important;
        background: var(--bg-subtle) !important;
        color: var(--text-primary) !important;
        font-size: 0.72rem !important;
        font-weight: 800 !important;
        text-align: left !important;
        padding: 0 8px !important;
        border-right: 2px solid var(--border-color) !important;
    }

    /* Columna CONCEPTO sticky a la izquierda */
    #at2Table tbody td.sticky-col-first {
        position: sticky !important;
        left: 0 !important;
        z-index: 20 !important;
        width: 290px !important;
        min-width: 280px !important;
        max-width: 300px !important;
        text-align: left !important;
        font-size: 0.74rem !important;
        font-weight: 500 !important;
        line-height: 1.18 !important;
        white-space: normal !important;
        word-break: break-word !important;
        padding: 2px 8px !important;
        background-color: var(--bg-surface) !important;
        color: var(--text-primary) !important;
        border-right: 2px solid var(--border-color) !important;
    }

    /* Celdas de Datos Numéricos */
    #at2Table tbody td {
        height: 24px !important;
        line-height: 24px !important;
        padding: 0 !important;
        background-color: var(--bg-surface);
        color: var(--text-primary);
        font-size: 0.90rem !important;
        font-weight: 400 !important; /* Números sin negrita */
        font-variant-numeric: tabular-nums;
        text-align: center !important;
        vertical-align: middle !important;
    }

    /* Columna Total */
    #at2Table .col-mes-total {
        width: 55px !important;
        min-width: 50px !important;
        font-size: 0.90rem !important;
        font-weight: 600 !important;
        background-color: var(--bg-subtle) !important;
    }

    /* Valores Positivos y Vacíos */
    .cell-atencion-val {
        color: var(--color-primary, #0284c7) !important;
        font-weight: 500 !important;
    }
    [data-theme="dark"] .cell-atencion-val {
        color: #38bdf8 !important;
        font-weight: 500 !important;
    }
    .cell-atencion-empty {
        color: var(--text-muted) !important;
        opacity: 0.45;
        font-weight: 400 !important;
    }

    /* Filas de Sección / Título */
    .row-section-header td {
        background: var(--bg-subtle) !important;
        color: var(--color-primary) !important;
        font-size: 0.74rem !important;
        font-weight: 800 !important;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        padding: 3px 8px !important;
    }

    /* Filas de Total Resaltadas */
    .row-total-highlight td {
        background-color: var(--bg-subtle) !important;
        font-weight: 700 !important;
    }
    .row-total-highlight td.sticky-col-first {
        font-weight: 800 !important;
        background-color: var(--bg-subtle) !important;
    }

    /* Hover de Fila */
    #at2Table tbody tr:hover td {
        background-color: var(--color-primary-light, rgba(99, 102, 241, 0.08)) !important;
    }
    #at2Table tbody tr:hover td.sticky-col-first {
        background-color: #e2e8f0 !important;
    }
    [data-theme="dark"] #at2Table tbody tr:hover td.sticky-col-first {
        background-color: #17253b !important;
    }

    /* Inputs manuales sin flechas de spinner */
    #at2Table input[type=number]::-webkit-inner-spin-button,
    #at2Table input[type=number]::-webkit-outer-spin-button {
        -webkit-appearance: none !important;
        margin: 0 !important;
    }
    #at2Table input[type=number] {
        -moz-appearance: textfield !important;
    }
    #at2Table .manual-input {
        width: 100% !important;
        height: 22px !important;
        line-height: 22px !important;
        border: none !important;
        background: transparent !important;
        font-weight: 500 !important;
        color: var(--color-primary) !important;
        font-size: 0.88rem !important;
        text-align: center !important;
        outline: none !important;
        padding: 0 !important;
    }
    [data-theme="dark"] #at2Table .manual-input {
        color: #38bdf8 !important;
    }
    #at2Table .manual-input:focus {
        background-color: var(--bg-subtle) !important;
        border-radius: 3px !important;
    }
</style>

<!-- Barra de Filtros Integrada (1 sola fila limpia: Título + Filtros + Botones) -->
<div class="filter-container no-print" style="padding: 0.45rem 0.85rem; background: var(--bg-surface); border-bottom: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; gap: 0.65rem; flex-wrap: nowrap; flex-shrink: 0;">
    <!-- 1. Título e Ícono Oficial (Sin subtítulo) -->
    <div style="display: flex; align-items: center; gap: 0.45rem; flex-shrink: 0; margin-right: 0.25rem;">
        <i class="bi bi-file-earmark-medical text-primary" style="font-size: 1.15rem;"></i>
        <span style="font-size: 0.95rem; font-weight: 800; color: var(--text-primary); margin: 0; white-space: nowrap; letter-spacing: -0.01em;">
            Informe AT2
        </span>
    </div>

    <div style="height: 20px; width: 1px; background: var(--border-color); flex-shrink: 0; margin: 0 2px;"></div>

    <form id="filter-form" action="{{ route('informes.at2') }}" method="GET" style="display: flex; align-items: center; gap: 0.45rem; margin: 0; flex: 1 1 0%; min-width: 0; flex-wrap: nowrap;">
        <!-- Año y Mes -->
        <div style="display: flex; align-items: center; gap: 0.35rem; flex-shrink: 0;">
            <div style="width: 78px;">
                <select name="ano" class="filter-select w-full ajax-filter">
                    @foreach($anos as $a)
                        <option value="{{ $a }}" {{ $a == $ano ? 'selected' : '' }}>{{ $a }}</option>
                    @endforeach
                </select>
            </div>
            <div style="width: 110px;">
                <select name="mes" class="filter-select w-full ajax-filter">
                    @foreach($meses as $m)
                        <option value="{{ $m }}" {{ $m == ($mesStr ?? '') ? 'selected' : '' }}>{{ $m }}</option>
                    @endforeach
                </select>
            </div>
        </div>

        <div style="height: 20px; width: 1px; background: var(--border-color); flex-shrink: 0; margin: 0 2px;"></div>

        <!-- Selector de Médico -->
        <div style="display: flex; align-items: center; gap: 0.35rem; flex: 1 1 0%; min-width: 0;">
            <div style="width: 320px; max-width: 100%;">
                <select name="medico" class="filter-select w-full ajax-filter" style="font-weight: 700;">
                    @foreach($medicos as $m)
                        <option value="{{ $m }}" {{ $m == $medico ? 'selected' : '' }}>{{ $m }}</option>
                    @endforeach
                </select>
            </div>
        </div>

        <!-- Botones de Acción -->
        <div style="display: flex; align-items: center; gap: 0.35rem; flex-shrink: 0; margin-left: auto;">
            <a href="{{ route('informes.atenciones', ['ano' => $ano, 'mes' => $mesStr]) }}" class="btn-action-fullscreen" title="Volver a Atenciones" style="text-decoration: none;">
                <i class="bi bi-arrow-left"></i>
            </a>
            <button type="button" id="btn-refresh-report" class="btn-action-fullscreen" title="Actualizar datos">
                <i class="bi bi-arrow-clockwise"></i>
            </button>
            <button type="button" id="toggle-fullscreen" class="btn-action-fullscreen" title="Pantalla Completa">
                <i class="bi bi-arrows-fullscreen" id="fullScreenIcon"></i>
            </button>
            <button type="button" onclick="window.print()" class="btn-action-print" title="Imprimir">
                <i class="bi bi-printer"></i>
            </button>
        </div>
    </form>
</div>

<!-- Tabla AT2 Individual -->
<div style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; position: relative;">
    <div class="table-responsive" style="flex: 1 1 0%; min-height: 0; overflow: auto;">
        <table class="table table-bordered table-sm text-center mb-0 w-full" id="at2Table">
            <colgroup>
                <col style="width: 290px; min-width: 280px; max-width: 300px;">
                @for($d = 1; $d <= $daysInMonth; $d++)
                    <col style="width: 28px; min-width: 26px;">
                @endfor
                <col style="width: 55px; min-width: 50px;">
            </colgroup>
            <thead>
                <tr>
                    <th class="sticky-col-first align-middle">
                        <span>CONCEPTO</span>
                    </th>
                    @for($d = 1; $d <= $daysInMonth; $d++)
                        @php $isWeekend = $dayMeta[$d]['isWeekend'] ?? false; @endphp
                        <th class="{{ $isWeekend ? 'bg-weekend-header' : '' }}">
                            <span>{{ $d }}</span>
                        </th>
                    @endfor
                    <th class="align-middle col-mes-total">
                        <span>TOTAL</span>
                    </th>
                </tr>
            </thead>
            <tbody>
                @foreach($finalData as $row)
                    @if($row['header'] ?? false)
                        <tr class="row-section-header">
                            <td colspan="{{ $daysInMonth + 2 }}" class="text-left pl-3">
                                <i class="bi bi-tag-fill mr-1"></i> {{ $row['label'] }}
                            </td>
                        </tr>
                    @else
                        @php 
                            $label = strtolower(trim($row['label']));
                            $isTotal = str_starts_with($label, 'total');
                            $isMenores5 = str_contains($label, 'menores de 5') || str_contains($label, 'menores 5');
                            $isEmbarazo = str_contains($label, 'embaraz') || str_contains($label, 'prenatal');
                            $isPuerperio = str_contains($label, 'puerperio') || str_contains($label, 'puérpera') || str_contains($label, 'puerpera');
                            $isNino = str_contains($label, 'niño') || str_contains($label, 'niña') || str_contains($label, 'nino') || str_contains($label, 'nina');

                            $rowClass = '';
                            if ($isTotal) $rowClass = 'row-total-highlight';
                            elseif ($isMenores5) $rowClass = 'row-menores5';
                            elseif ($isEmbarazo) $rowClass = 'row-embarazo';
                            elseif ($isPuerperio) $rowClass = 'row-puerperio';
                            elseif ($isNino) $rowClass = 'row-nino';
                        @endphp
                        <tr class="{{ $rowClass }}">
                            <td class="sticky-col-first {{ $rowClass ? $rowClass.'-sticky' : '' }}" title="{{ $row['label'] }}">
                                {{ $row['label'] }}
                            </td>
                            @for($d = 1; $d <= $daysInMonth; $d++)
                                @php $isWeekend = $dayMeta[$d]['isWeekend'] ?? false; @endphp
                                <td class="{{ $isWeekend ? 'cell-weekend' : '' }}">
                                    @if($row['is_manual'] ?? false)
                                        <input type="number" 
                                               min="0" 
                                               class="manual-input text-center"
                                               data-day="{{ $d }}" 
                                               data-key="{{ $row['manual_key'] }}" 
                                               value="{{ $row['days'][$d] ?: '0' }}">
                                    @else
                                        @php $val = $row['days'][$d] ?? 0; @endphp
                                        @if($val > 0)
                                            <span class="cell-atencion-val">{{ $val }}</span>
                                        @else
                                            <span class="cell-atencion-empty">·</span>
                                        @endif
                                    @endif
                                </td>
                            @endfor
                            <td class="col-mes-total">
                                {{ $row['total'] ?: '0' }}
                            </td>
                        </tr>
                    @endif
                @endforeach
            </tbody>
        </table>
    </div>
</div>