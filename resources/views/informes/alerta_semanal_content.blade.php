<!-- Barra de Filtros y Acciones en Una Sola Fila Horizontal (Título + Filtros + Botones) -->
<div class="filter-container no-print mb-2"
    style="background: var(--bg-surface) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-md, 10px) !important; padding: 0.45rem 0.85rem !important; display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 8px !important; box-shadow: var(--shadow-sm) !important; width: 100% !important;">
    
    <!-- 1. Título e Ícono Oficial (Sin subtítulo) -->
    <div style="display: flex !important; align-items: center !important; gap: 0.45rem !important; flex-shrink: 0 !important; margin-right: 0.25rem !important;">
        <i class="bi bi-exclamation-triangle text-primary" style="font-size: 1.15rem;"></i>
        <span style="font-size: 0.95rem; font-weight: 800; color: var(--text-primary); margin: 0; white-space: nowrap; letter-spacing: -0.01em;">
            Alerta Semanal
        </span>
    </div>

    <div style="height: 20px !important; width: 1px !important; background: var(--border-color) !important; flex-shrink: 0 !important; margin: 0 2px !important;"></div>

    <form id="filter-form" action="{{ route('informes.alerta-semanal') }}" method="GET"
        style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 8px !important; margin: 0 !important; flex: 1 1 auto !important; min-width: 0 !important;">
        <!-- Año -->
        <div style="width: 95px !important; min-width: 95px !important; flex-shrink: 0 !important;">
            <select name="ano" class="filter-select w-full ajax-filter"
                style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                @foreach($anos as $a)
                    <option value="{{ $a }}" {{ $a == $anoDefault ? 'selected' : '' }}>{{ $a }}</option>
                @endforeach
            </select>
        </div>

        <!-- Mes -->
        <div style="width: 140px !important; min-width: 140px !important; flex-shrink: 0 !important;">
            <select name="mes" class="filter-select w-full ajax-filter"
                style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                <option value="">-- Todos los Meses --</option>
                @foreach($meses as $m)
                    <option value="{{ $m }}" {{ strtoupper($m) == strtoupper($mesDefault) ? 'selected' : '' }}>{{ $m }}
                    </option>
                @endforeach
            </select>
        </div>

        <!-- Semana Epidemiológica -->
        <div style="width: 135px !important; min-width: 135px !important; flex-shrink: 0 !important;">
            <select name="se" class="filter-select w-full ajax-filter"
                style="width: 100% !important; height: 34px !important; font-weight: 700 !important; font-size: 0.82rem !important;">
                @foreach($semanas as $s)
                    <option value="{{ $s }}" {{ $s == $seDefault ? 'selected' : '' }}>Semana {{ $s }}</option>
                @endforeach
            </select>
        </div>

        <!-- Rango Epidemiológico Badge -->
        <div
            style="display: inline-flex !important; flex-direction: row !important; align-items: center !important; justify-content: center !important; flex-wrap: nowrap !important; height: 34px !important; padding: 0 14px !important; background: var(--bg-subtle) !important; border: 1px solid var(--border-color) !important; border-radius: 9999px !important; white-space: nowrap !important; flex-shrink: 0; box-shadow: 0 1px 2px rgba(0,0,0,0.03);">
            <i class="bi bi-calendar3 text-primary"
                style="font-size: 0.85rem; margin-right: 7px; display: inline-flex; align-items: center;"></i>
            <span class="text-muted font-weight-bold"
                style="font-size: 0.70rem; text-transform: uppercase; letter-spacing: 0.06em; margin-right: 6px; display: inline-flex; align-items: center;">RANGO:</span>
            <span class="font-weight-bold text-primary"
                style="font-size: 0.82rem; display: inline-flex; align-items: center;">{{ $fechaInfo['start'] }} <span
                    class="text-muted font-weight-normal" style="margin: 0 4px; font-size: 0.75rem;">al</span>
                {{ $fechaInfo['end'] }}</span>
        </div>
    </form>

    <!-- Acciones -->
    <div
        style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-shrink: 0 !important; gap: 6px !important;">
        <button type="button" id="btn-refresh-report" class="btn btn-subtle btn-sm" title="Actualizar datos"
            style="font-weight: 600; height: 34px; width: 34px; padding: 0; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center;">
            <i class="bi bi-arrow-clockwise"></i>
        </button>
        <button type="button" class="btn btn-subtle btn-sm" onclick="copyToExcel()" title="Copiar al Portapapeles"
            style="font-weight: 600; height: 34px; width: 34px; padding: 0; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center;">
            <i class="bi bi-clipboard-check text-primary"></i>
        </button>
        <button type="button" class="btn btn-subtle btn-sm" onclick="const qs = $('#filter-form').serialize(); window.open('{{ route('informes.alerta-semanal.imprimir') }}' + (qs ? '?' + qs : ''), '_blank');" title="Imprimir informe"
            style="font-weight: 600; height: 34px; width: 34px; padding: 0; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center;">
            <i class="bi bi-printer"></i>
        </button>
    </div>
</div>

<style>
    :root {
        --alerta-border-accent: #0284c7;
        --alerta-border-internal: #cbd5e1;
    }
    [data-theme="dark"] {
        --alerta-border-accent: #38bdf8;
        --alerta-border-internal: rgba(255, 255, 255, 0.12);
    }

    .table-alerta {
        border-collapse: separate !important;
        border-spacing: 0 !important;
        background-color: var(--bg-surface, #ffffff);
        width: 100%;
    }

    .table-alerta th,
    .table-alerta td {
        border: 1px solid var(--alerta-border-internal) !important;
        background-clip: padding-box !important;
        box-sizing: border-box;
    }

    .table-alerta thead {
        position: sticky;
        top: 0;
        z-index: 50;
    }

    .table-alerta thead th {
        background-color: var(--bg-surface, #f8fafc) !important;
        color: var(--text-primary) !important;
        border-bottom: 2px solid var(--alerta-border-accent) !important;
        vertical-align: middle !important;
    }
    [data-theme="dark"] .table-alerta thead th {
        background-color: #0f172a !important;
        color: #f8fafc !important;
    }

    .table-alerta thead th.sticky-col-first {
        position: sticky !important;
        left: 0 !important;
        top: 0 !important;
        z-index: 55 !important;
        background-color: var(--bg-surface, #f1f5f9) !important;
        color: var(--text-primary) !important;
        text-align: left !important;
        padding: 4px 10px !important;
        font-size: 0.76rem !important;
        font-weight: 800 !important;
        border-right: 2px solid var(--alerta-border-accent) !important;
        border-bottom: 2px solid var(--alerta-border-accent) !important;
    }
    [data-theme="dark"] .table-alerta thead th.sticky-col-first {
        background-color: #172338 !important;
    }

    .table-alerta tbody td.sticky-col-first {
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
        border-right: 2px solid var(--alerta-border-accent) !important;
        box-shadow: 2px 0 6px rgba(0, 0, 0, 0.08) !important;
    }
    [data-theme="dark"] .table-alerta tbody td.sticky-col-first {
        background-color: #0b1320 !important;
        color: #f8fafc !important;
    }

    .table-alerta tbody tr:hover > td.sticky-col-first {
        background-color: #e2e8f0 !important;
    }
    [data-theme="dark"] .table-alerta tbody tr:hover > td.sticky-col-first {
        background-color: #17253b !important;
    }

    .table-alerta tbody td {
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
    [data-theme="dark"] .table-alerta tbody td {
        background-color: #0b1120;
        color: #f8fafc;
    }

    .table-alerta td.col-total {
        border-left: 2px solid var(--alerta-border-accent) !important;
        font-weight: 700 !important;
        font-size: 1.02rem !important;
        background-color: var(--bg-subtle) !important;
    }

    @media (max-width: 1400px) {
        .table-alerta thead th.sticky-col-first {
            font-size: 0.76rem !important;
            padding: 4px 10px !important;
        }
        .table-alerta tbody td.sticky-col-first {
            font-size: 0.81rem !important;
            height: 22px !important;
            line-height: 22px !important;
        }
        .table-alerta tbody td {
            font-size: 0.88rem !important;
            height: 22px !important;
            line-height: 22px !important;
        }
        .table-alerta td.col-total {
            font-size: 0.88rem !important;
        }
    }

    #modalAlertaTable th {
        padding: 3px 5px !important;
        font-size: 0.67rem !important;
        font-weight: 700 !important;
        height: 24px !important;
        line-height: 24px !important;
        white-space: nowrap !important;
        vertical-align: middle !important;
        background-color: var(--bg-subtle) !important;
        color: var(--text-muted) !important;
        border-bottom: 2px solid var(--border-color) !important;
    }

    #modalAlertaTable td {
        padding: 2px 4px !important;
        font-size: 0.68rem !important;
        font-weight: 400 !important;
        height: 23px !important;
        line-height: 23px !important;
        white-space: nowrap !important;
        vertical-align: middle !important;
        border-bottom: 1px solid var(--border-color) !important;
    }
</style>

<!-- Tabla del Telegrama Semanal -->
<div class="informe-table-container custom-scrollbar mb-4"
    style="background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-md, 10px); overflow: auto; box-shadow: var(--shadow-sm); width: 100%;">
    <table class="table table-bordered table-alerta mb-0"
        style="width: 100%; border-collapse: separate; border-spacing: 0;">
        <colgroup>
            <col style="width: 45%;">
            <col style="width: 11%;">
            <col style="width: 11%;">
            <col style="width: 11%;">
            <col style="width: 11%;">
            <col style="width: 11%;">
        </colgroup>
        <thead>
            <tr style="background: var(--bg-subtle);">
                <th rowspan="2" class="sticky-col-first align-middle"
                    style="padding: 4px 10px; font-size: 0.76rem; font-weight: 800; color: var(--text-primary); vertical-align: middle;">
                    ENFERMEDADES / EVENTOS
                </th>
                <th colspan="4" class="text-center"
                    style="padding: 3px 8px; font-size: 0.74rem; font-weight: 700; color: var(--text-primary); border-bottom: 1.5px solid var(--alerta-border-accent) !important;">
                    NÚMERO DE CASOS POR GRUPO DE EDAD
                </th>
                <th rowspan="2" class="text-center col-total"
                    style="padding: 4px 10px; font-size: 0.76rem; font-weight: 800; color: var(--text-primary); vertical-align: middle;">
                    TOTAL
                </th>
            </tr>
            <tr style="background: var(--bg-subtle);">
                <th class="text-center"
                    style="padding: 2px 6px; font-size: 0.70rem; font-weight: 600; color: var(--text-muted); border-bottom: 2px solid var(--alerta-border-accent) !important;">
                    &lt; 1 AÑO</th>
                <th class="text-center"
                    style="padding: 2px 6px; font-size: 0.70rem; font-weight: 600; color: var(--text-muted); border-bottom: 2px solid var(--alerta-border-accent) !important;">
                    1 - 4 AÑOS</th>
                <th class="text-center"
                    style="padding: 2px 6px; font-size: 0.70rem; font-weight: 600; color: var(--text-muted); border-bottom: 2px solid var(--alerta-border-accent) !important;">
                    5 - 14 AÑOS</th>
                <th class="text-center"
                    style="padding: 2px 6px; font-size: 0.70rem; font-weight: 600; color: var(--text-muted); border-bottom: 2px solid var(--alerta-border-accent) !important;">
                    15 Y + AÑOS</th>
            </tr>
        </thead>
        <tbody>
            @foreach($rowsDef as $idx => $row)
                <tr>
                    <td class="sticky-col-first" title="{{ $row['label'] }}">
                        {{ $row['label'] }}
                    </td>

                    @if($row['label'] === 'CADENA RED DE FRIO')
                        <td colspan="4" class="text-center cursor-pointer font-weight-bold select-none p-0" id="coldChainCell"
                            onclick="toggleColdChain()"
                            style="background: #22c55e; color: #fff; font-size: 0.80rem; height: 22px; line-height: 22px;">
                            <span id="coldChainLabel">VERDE</span>
                        </td>
                        <td class="text-center text-muted col-total" style="height: 22px; line-height: 22px;">-</td>
                    @else
                        <!-- < 1 AÑO -->
                        <td class="text-center cell-clickable {{ $results[$idx]['less_1'] > 0 ? 'font-weight-bold' : 'text-muted' }}"
                            onclick="fetchDetails({{ $idx }}, 'less_1')"
                            style="cursor: pointer;">
                            {{ $results[$idx]['less_1'] ?: '0' }}
                        </td>

                        <!-- 1 - 4 AÑOS -->
                        <td class="text-center cell-clickable {{ $results[$idx]['1_4'] > 0 ? 'font-weight-bold' : 'text-muted' }}"
                            onclick="fetchDetails({{ $idx }}, '1_4')"
                            style="cursor: pointer;">
                            {{ $results[$idx]['1_4'] ?: '0' }}
                        </td>

                        <!-- 5 - 14 AÑOS -->
                        <td class="text-center cell-clickable {{ $results[$idx]['5_14'] > 0 ? 'font-weight-bold' : 'text-muted' }}"
                            onclick="fetchDetails({{ $idx }}, '5_14')"
                            style="cursor: pointer;">
                            {{ $results[$idx]['5_14'] ?: '0' }}
                        </td>

                        <!-- 15 Y + AÑOS -->
                        <td class="text-center cell-clickable {{ $results[$idx]['15_plus'] > 0 ? 'font-weight-bold' : 'text-muted' }}"
                            onclick="fetchDetails({{ $idx }}, '15_plus')"
                            style="cursor: pointer;">
                            {{ $results[$idx]['15_plus'] ?: '0' }}
                        </td>

                        <!-- TOTAL -->
                        <td class="text-center cell-clickable col-total {{ $results[$idx]['total'] > 0 ? 'font-weight-bold' : 'text-muted' }}"
                            onclick="fetchDetails({{ $idx }}, 'total')"
                            style="cursor: pointer;">
                            {{ $results[$idx]['total'] ?: '0' }}
                        </td>
                    @endif
                </tr>
            @endforeach
        </tbody>
    </table>

    <!-- Firmas para Impresión -->
    <div class="mt-3 p-3 d-flex justify-content-between" style="border-top: 1px dashed var(--border-color);">
        <div class="text-center" style="width: 40%;">
            <div
                style="border-top: 1px solid var(--text-primary); padding-top: 4px; font-size: 0.78rem; font-weight: 700; color: var(--text-primary);">
                FIRMA Y SELLO RESPONSABLE
            </div>
        </div>
        <div class="text-center" style="width: 40%;">
            <div
                style="border-top: 1px solid var(--text-primary); padding-top: 4px; font-size: 0.78rem; font-weight: 700; color: var(--text-primary);">
                FECHA DE ENTREGA: {{ now()->format('d/m/Y') }}
            </div>
        </div>
    </div>
</div>

<!-- Modal de Detalles de Pacientes Alerta Semanal (Diseño Adaptativo Oficial) -->
<div class="modal fade" id="modalAlertaDetalles" tabindex="-1" role="dialog" aria-labelledby="modalAlertaDetallesLabel" aria-hidden="true">
    <div class="modal-dialog modal-xl modal-dialog-centered" role="document">
        <div class="modal-content">
            <!-- Modal Header -->
            <div class="modal-header d-flex align-items-center justify-content-between">
                <div>
                    <div class="d-flex align-items-center gap-2">
                        <i class="bi bi-shield-check text-primary" style="font-size: 1.15rem;"></i>
                        <h5 class="modal-title font-weight-bold mb-0" id="modalAlertaTitle">
                            Detalle de Pacientes
                        </h5>
                    </div>
                    <div class="d-flex align-items-center gap-2 mt-1">
                        <span class="badge badge-subtle-primary font-weight-bold" id="modalAlertaSubtitleBadge">Grupo: -</span>
                        <span class="badge badge-subtle-secondary font-weight-bold" id="modalAlertaTotalBadge">0 Casos</span>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <div class="input-group input-group-sm">
                        <div class="input-group-prepend">
                            <span class="input-group-text py-0"><i class="bi bi-search"></i></span>
                        </div>
                        <input type="text" id="modalAlertaSearch" class="form-control form-control-sm py-0" placeholder="Buscar paciente, médico, exp...">
                    </div>
                    <button type="button" class="btn btn-icon btn-sm btn-subtle" data-dismiss="modal" aria-label="Close">
                        <i class="bi bi-x-lg"></i>
                    </button>
                </div>
            </div>

            <!-- Modal Body -->
            <div class="modal-body p-0">
                <!-- Loader -->
                <div id="modalAlertaLoader" class="py-4 text-center" style="display: none;">
                    <div class="spinner-border text-primary spinner-border-sm" role="status">
                        <span class="sr-only">Cargando...</span>
                    </div>
                    <span class="small text-muted ml-2 font-weight-bold text-uppercase"
                        style="letter-spacing: 0.06em;">Consultando registros...</span>
                </div>

                <div id="modalAlertaBodyContent">
                    <!-- Resumen KPIs compacto -->
                    <div class="d-flex align-items-center justify-content-between px-3 py-2 border-bottom"
                        style="background: var(--bg-subtle); border-color: var(--border-color) !important;">
                        <div class="d-flex align-items-center gap-2" id="modalSummaryDays">
                            <!-- Date tags -->
                        </div>
                        <span class="text-muted small">Total de atenciones contabilizadas en la semana</span>
                    </div>

                    <!-- Tabla de Pacientes -->
                    <div class="table-responsive" style="max-height: calc(85vh - 140px); overflow-y: auto;">
                        <table class="table table-sm table-hover mb-0" id="modalAlertaTable">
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
                            <tbody id="modalAlertaTableBody">
                                <!-- Filas dinámicas generadas en JS -->
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Modal Footer -->
            <div class="modal-footer d-flex justify-content-between align-items-center">
                <span class="text-muted small">
                    <i class="bi bi-info-circle mr-1"></i> Desglose de atenciones del período
                </span>
                <button type="button" class="btn btn-secondary btn-sm font-weight-bold" data-dismiss="modal">
                    Cerrar
                </button>
            </div>
        </div>
    </div>
</div>