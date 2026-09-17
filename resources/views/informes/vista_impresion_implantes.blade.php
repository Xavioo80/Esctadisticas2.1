<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>INFORME DE IMPLANTES SUBDÉRMICOS - {{ $mes }} {{ $ano }}</title>
    <link rel="icon" type="image/x-icon" href="{{ asset('img/favicon.ico') }}">
    <link rel="stylesheet" href="https://stackpath.bootstrapcdn.com/bootstrap/4.5.2/css/bootstrap.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css">
    <style>
        :root {
            --page-width: 13.0in;
            --page-height: 8.5in;
            --table-padding-y: 3.5px;
            --font-size-base: 8.5px;
            --title-size: 12px;
            --subtitle-size: 9px;
        }

        @page {
            size: auto;
            margin: 0;
        }

        * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }

        html, body, table, th, td, div, span, p, h1, h2, h3, h4, h5, h6 {
            font-family: Arial, Helvetica, sans-serif;
        }

        html, body {
            margin: 0;
            padding: 0;
            background-color: #475569;
            color: #000000;
            -webkit-font-smoothing: antialiased;
        }

        /* ─── Floating Toolbar ─── */
        .floating-print-controls {
            position: fixed;
            top: 10px;
            right: 14px;
            z-index: 9999;
            background: rgba(15, 23, 42, 0.95);
            backdrop-filter: blur(12px);
            padding: 8px 14px;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
            display: flex;
            gap: 8px;
            align-items: center;
            border: 1px solid rgba(255, 255, 255, 0.2);
            flex-wrap: wrap;
        }

        .btn-ctrl {
            font-size: 0.80rem;
            font-weight: 700;
            padding: 6px 12px;
            border-radius: 6px;
            border: none;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            text-decoration: none;
            transition: all 0.15s ease;
        }

        .btn-ctrl-primary { background-color: #2563eb; color: #ffffff !important; }
        .btn-ctrl-primary:hover { background-color: #1d4ed8; }
        .btn-ctrl-accent { background-color: #0d9488; color: #ffffff !important; }
        .btn-ctrl-accent:hover { background-color: #0f766e; }
        .btn-ctrl-format { background-color: #7c3aed; color: #ffffff !important; }
        .btn-ctrl-format:hover { background-color: #6d28d9; }
        .btn-ctrl-secondary { background-color: #475569; color: #f8fafc !important; }
        .btn-ctrl-secondary:hover { background-color: #334155; }

        .paper-preset-select-box {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            background: rgba(30, 41, 59, 0.85);
            padding: 4px 8px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.18);
            color: #ffffff;
            font-size: 0.74rem;
            font-weight: 700;
        }

        .paper-preset-select-box select {
            background: #0f172a;
            color: #38bdf8;
            border: 1px solid #475569;
            border-radius: 4px;
            font-size: 0.72rem;
            font-weight: 800;
            padding: 2px 6px;
            cursor: pointer;
            outline: none;
        }

        /* ─── Panel de Ajustes de Formato ─── */
        .panel-format-drawer {
            display: none;
            position: fixed;
            top: 58px;
            right: 14px;
            z-index: 9998;
            width: 320px;
            background: rgba(15, 23, 42, 0.97);
            backdrop-filter: blur(14px);
            border: 1px solid rgba(255, 255, 255, 0.22);
            border-radius: 12px;
            box-shadow: 0 14px 40px rgba(0, 0, 0, 0.55);
            padding: 14px 16px;
            color: #f8fafc;
        }

        .panel-format-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid rgba(255, 255, 255, 0.15);
            padding-bottom: 8px;
            margin-bottom: 12px;
        }

        .panel-format-header h6 {
            margin: 0;
            font-size: 0.85rem;
            font-weight: 800;
            color: #38bdf8;
        }

        .btn-close-drawer {
            background: transparent;
            border: none;
            color: #94a3b8;
            font-size: 1.1rem;
            cursor: pointer;
        }

        .format-control-row { margin-bottom: 9px; }
        .format-control-lbl {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.72rem;
            font-weight: 700;
            color: #cbd5e1;
            margin-bottom: 3px;
        }
        .format-control-lbl span.val-badge {
            background: #1e293b;
            color: #38bdf8;
            padding: 1px 6px;
            border-radius: 4px;
            font-size: 0.70rem;
            border: 1px solid rgba(56, 189, 248, 0.3);
        }
        .format-slider-wrap {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .format-slider-wrap input[type="range"] {
            flex: 1;
            height: 5px;
            accent-color: #8b5cf6;
            cursor: pointer;
        }

        /* ─── Contenedor de Hoja ─── */
        .print-page-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 55px 10px 40px 10px;
            gap: 22px;
            transform-origin: top center;
        }

        .print-page {
            width: var(--page-width);
            min-height: var(--page-height);
            background: #ffffff;
            padding: 5mm 6mm 4mm 6mm;
            box-shadow: 0 6px 24px rgba(0, 0, 0, 0.25);
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            box-sizing: border-box;
            page-break-inside: avoid;
            page-break-after: always;
            position: relative;
        }

        .print-page:last-of-type {
            page-break-after: avoid;
        }

        /* ─── Encabezado Institucional ─── */
        .header-top-grid {
            display: grid;
            grid-template-columns: 80px 1fr 80px;
            align-items: center;
            margin-bottom: 4px;
            border-bottom: 1.5px solid #000000;
            padding-bottom: 4px;
        }

        .header-logo-img {
            height: 38px;
            width: auto;
            object-fit: contain;
        }

        .header-title-box {
            text-align: center;
            line-height: 1.15;
        }

        .inst-line1 {
            font-size: var(--title-size);
            font-weight: 800;
            color: #000000;
            letter-spacing: 0.5px;
            text-transform: uppercase;
        }

        .inst-line2 {
            font-size: var(--subtitle-size);
            font-weight: 700;
            color: #000000;
            text-transform: uppercase;
        }

        .inst-report-title {
            font-size: calc(var(--title-size) + 1px);
            font-weight: 900;
            color: #000000;
            letter-spacing: 0.3px;
            margin-top: 1px;
            text-transform: uppercase;
        }

        .header-meta-table {
            width: 100%;
            margin-top: 3px;
            margin-bottom: 4px;
            font-size: var(--subtitle-size);
            line-height: 1.25;
            color: #000000;
        }

        .meta-row {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            margin-bottom: 2px;
            width: 100%;
        }

        .meta-field {
            display: inline-flex;
            align-items: baseline;
            gap: 3px;
            white-space: nowrap;
        }

        .meta-lbl { font-weight: 700; color: #000000; }
        .meta-val {
            font-weight: 700;
            color: #000000;
            border-bottom: 1px solid #000000;
            padding: 0 4px;
            min-height: 13px;
            display: inline-block;
            text-transform: uppercase;
        }

        /* ─── Tabla Implantes ─── */
        .table-implantes {
            width: 100%;
            border-collapse: collapse !important;
            border: 1.2px solid #000000 !important;
            table-layout: fixed;
            margin-bottom: 0 !important;
            font-size: var(--font-size-base);
        }

        .table-implantes th, .table-implantes td {
            border: 1px solid #000000 !important;
            vertical-align: middle !important;
            text-align: center;
            padding: var(--table-padding-y) 1px !important;
            word-wrap: break-word;
        }

        .table-implantes thead th {
            background-color: #f1f5f9 !important;
            font-weight: 800 !important;
            font-size: calc(var(--font-size-base) + 0.5px);
            line-height: 1.05;
        }

        .table-implantes th.col-med-title {
            text-align: left;
            padding-left: 5px !important;
            width: 175px;
        }

        .table-implantes td.col-med-lbl {
            text-align: left;
            padding-left: 5px !important;
            font-weight: 700;
            text-transform: uppercase;
        }

        .table-implantes tr.row-total-impl {
            background-color: #e2e8f0 !important;
            font-weight: 900 !important;
        }

        .table-implantes tr.row-total-impl td {
            font-weight: 900 !important;
            border-top: 1.5px solid #000000 !important;
        }

        /* ─── Bloque de Firmas Oficiales ─── */
        .signatures-container {
            margin-top: 8px;
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 16px;
            width: 100%;
            page-break-inside: avoid;
        }

        .sig-box {
            text-align: center;
            border: 1px dashed #94a3b8;
            border-radius: 4px;
            padding: 6px 4px 4px 4px;
            background: #fafafa;
        }

        .sig-line {
            width: 80%;
            margin: 18px auto 3px auto;
            border-bottom: 1px solid #000000;
        }

        .sig-title {
            font-size: 0.68rem;
            font-weight: 800;
            color: #000000;
            text-transform: uppercase;
        }

        .sig-role {
            font-size: 0.60rem;
            color: #475569;
            font-weight: 600;
        }

        /* ─── Footer Oficial ─── */
        .print-footer-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.60rem;
            color: #475569;
            margin-top: 4px;
            border-top: 1px solid #cbd5e1;
            padding-top: 2px;
        }

        @media print {
            .no-print, .floating-print-controls, .panel-format-drawer {
                display: none !important;
            }
            body, html {
                background: #ffffff !important;
                margin: 0 !important;
                padding: 0 !important;
            }
            .print-page-container {
                padding: 0 !important;
                gap: 0 !important;
                transform: none !important;
            }
            .print-page {
                box-shadow: none !important;
                width: 100% !important;
                height: 100vh !important;
                padding: 4mm 5mm 3mm 5mm !important;
                page-break-after: always !important;
            }
        }
    </style>
</head>
<body>

    <!-- Controls Toolbar -->
    <div class="floating-print-controls no-print">
        <div class="paper-preset-select-box">
            <i class="fas fa-file-alt text-warning"></i>
            <span>Papel:</span>
            <select id="selectPaperPreset" onchange="changePaperPreset(this.value)">
                <option value="oficio13" selected>Oficio (8.5 x 13 in)</option>
                <option value="oficio14">Oficio Legal (8.5 x 14 in)</option>
                <option value="carta">Carta (8.5 x 11 in)</option>
                <option value="a4">A4 (210 x 297 mm)</option>
            </select>
        </div>

        <button type="button" class="btn-ctrl btn-ctrl-secondary" onclick="adjustZoom(-0.05)" title="Reducir Zoom"><i class="fas fa-search-minus"></i></button>
        <span id="lbl-zoom-val" style="color: #ffffff; font-size: 0.72rem; font-weight: 800;">100%</span>
        <button type="button" class="btn-ctrl btn-ctrl-secondary" onclick="adjustZoom(0.05)" title="Aumentar Zoom"><i class="fas fa-search-plus"></i></button>

        <button type="button" class="btn-ctrl btn-ctrl-format" onclick="toggleFormatDrawer()">
            <i class="fas fa-sliders-h"></i> Formato
        </button>

        <button type="button" class="btn-ctrl btn-ctrl-primary" onclick="window.print()">
            <i class="fas fa-print"></i> Imprimir
        </button>

        <button type="button" class="btn-ctrl btn-ctrl-secondary" onclick="window.close()">
            <i class="fas fa-times"></i> Cerrar
        </button>
    </div>

    <!-- Format Settings Drawer -->
    <div class="panel-format-drawer no-print" id="panelFormatDrawer">
        <div class="panel-format-header">
            <h6><i class="fas fa-sliders-h mr-1"></i> Ajustes de Impresión Implantes</h6>
            <button type="button" class="btn-close-drawer" onclick="toggleFormatDrawer()">&times;</button>
        </div>
        <div class="format-control-row">
            <div class="format-control-lbl">
                <span>Tamaño de Letra Tabla</span>
                <span class="val-badge" id="lbl-font-size">8.5px</span>
            </div>
            <div class="format-slider-wrap">
                <input type="range" min="6" max="13" step="0.5" value="8.5" id="slider-font-size" oninput="setFontSize(this.value)">
            </div>
        </div>
        <div class="format-control-row">
            <div class="format-control-lbl">
                <span>Alto de Filas (Padding)</span>
                <span class="val-badge" id="lbl-padding-y">3.5px</span>
            </div>
            <div class="format-slider-wrap">
                <input type="range" min="1" max="10" step="0.5" value="3.5" id="slider-padding-y" oninput="setTablePadding(this.value)">
            </div>
        </div>
        <button type="button" class="btn btn-sm btn-outline-danger btn-block mt-3" onclick="resetFormatSettings()">
            <i class="fas fa-undo mr-1"></i> Restaurar Valores
        </button>
    </div>

    @php
        $establecimiento = $settings['nombre_establecimiento'] ?? 'CIS MANCANDILES';
        $region = $settings['region_salud'] ?? 'CORTÉS';
        $municipio = $settings['municipio'] ?? 'VILLANUEVA';
        $logoUrl = $settings['logo_url'] ?? asset('img/logo_sesal.png');
    @endphp

    <div class="print-page-container" id="printPageContainer">
        <div class="print-page">
            <div>
                <!-- Encabezado Institucional -->
                <div class="header-top-grid">
                    <div>
                        <img src="{{ $logoUrl }}" alt="SESAL" class="header-logo-img">
                    </div>
                    <div class="header-title-box">
                        <div class="inst-line1">SECRETARÍA DE SALUD DE HONDURAS</div>
                        <div class="inst-line2">PROGRAMA DE PLANIFICACIÓN FAMILIAR Y SALUD REPRODUCTIVA</div>
                        <div class="inst-report-title">INFORME MENSUAL DE IMPLANTES SUBDÉRMICOS APLICADOS</div>
                    </div>
                    <div style="text-align: right; font-size: 0.70rem; font-weight: 800;">
                        FORMA IMPL-1
                    </div>
                </div>

                <!-- Metadatos -->
                <div class="header-meta-table">
                    <div class="meta-row">
                        <div class="meta-field" style="flex: 2;">
                            <span class="meta-lbl">Establecimiento:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1;">{{ $establecimiento }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.2;">
                            <span class="meta-lbl">Región Sanitaria:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1;">{{ $region }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.2;">
                            <span class="meta-lbl">Municipio:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1;">{{ $municipio }}</span>
                        </div>
                    </div>
                    <div class="meta-row">
                        <div class="meta-field" style="flex: 1.5;">
                            <span class="meta-lbl">Mes y Año:</span>
                            <span class="meta-val" contenteditable="true">{{ $mes }} / {{ $ano }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.5;">
                            <span class="meta-lbl">Jornada:</span>
                            <span class="meta-val" contenteditable="true">{{ $jornada }}</span>
                        </div>
                        <div class="meta-field" style="flex: 2;">
                            <span class="meta-lbl">Profesión:</span>
                            <span class="meta-val" contenteditable="true">{{ $profFilter ?: 'TODAS' }}</span>
                        </div>
                    </div>
                </div>

                <!-- Tabla de Datos -->
                <table class="table-implantes">
                    <thead>
                        <tr>
                            <th class="col-med-title" rowspan="2">MÉDICO / PROFESIONAL</th>
                            <th colspan="{{ count($headers) }}">DÍAS DEL MES</th>
                            <th rowspan="2" style="width: 48px; background: #e2e8f0 !important;">TOTAL</th>
                        </tr>
                        <tr>
                            @foreach($fechasObjs as $fObj)
                                @php
                                    $dayNum = $fObj['obj']->format('d');
                                    $dayName = strtoupper(substr($fObj['obj']->locale('es')->isoFormat('dd'), 0, 1));
                                    $isSunday = ($fObj['obj']->dayOfWeek === 0);
                                @endphp
                                <th style="{{ $isSunday ? 'background-color: #fee2e2 !important; color: #b91c1c;' : '' }}">
                                    <div>{{ $dayNum }}</div>
                                    <div style="font-size: 0.7em; opacity: 0.85;">{{ $dayName }}</div>
                                </th>
                            @endforeach
                        </tr>
                    </thead>
                    <tbody>
                        @php
                            $grandDailyTotals = array_fill(0, count($headers), 0);
                            $grandTotalGeneral = 0;
                        @endphp
                        @forelse($data as $medico => $info)
                            @php
                                $rowTotal = 0;
                            @endphp
                            <tr>
                                <td class="col-med-lbl">
                                    <div style="font-weight: 800;">{{ $medico }}</div>
                                    <div style="font-size: 0.8em; color: #475569;">{{ $info['prof'] ?? '' }}</div>
                                </td>
                                @foreach($headers as $colIdx => $hDate)
                                    @php
                                        $cellData = $info['dates'][$hDate] ?? null;
                                        $val = $cellData ? $cellData['total'] : 0;
                                        $rowTotal += $val;
                                        $grandDailyTotals[$colIdx] += $val;
                                    @endphp
                                    <td style="{{ $val > 0 ? 'font-weight: 800;' : 'color: #94a3b8;' }}">
                                        {{ $val > 0 ? $val : '-' }}
                                    </td>
                                @endforeach
                                @php $grandTotalGeneral += $rowTotal; @endphp
                                <td style="font-weight: 900; background-color: #f8fafc;">
                                    {{ $rowTotal > 0 ? $rowTotal : '0' }}
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="{{ count($headers) + 2 }}" style="text-align: center; padding: 20px; color: #64748b;">
                                    No se encontraron registros de colocación de implantes en el período seleccionado.
                                </td>
                            </tr>
                        @endforelse
                        <tr class="row-total-impl">
                            <td class="col-med-lbl" style="font-weight: 900;">TOTAL GENERAL</td>
                            @foreach($grandDailyTotals as $dTot)
                                <td>{{ $dTot > 0 ? $dTot : '-' }}</td>
                            @endforeach
                            <td style="background-color: #cbd5e1 !important;">{{ $grandTotalGeneral }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div>
                <!-- Bloque de Firmas -->
                <div class="signatures-container">
                    <div class="sig-box">
                        <div class="sig-line"></div>
                        <div class="sig-title">Elaborado por</div>
                        <div class="sig-role">Estadística / Registro Clínico</div>
                    </div>
                    <div class="sig-box">
                        <div class="sig-line"></div>
                        <div class="sig-title">Revisado por</div>
                        <div class="sig-role">Coordinación Salud Reproductiva</div>
                    </div>
                    <div class="sig-box">
                        <div class="sig-line"></div>
                        <div class="sig-title">V°B° Dirección</div>
                        <div class="sig-role">Director / Jefe del Establecimiento</div>
                    </div>
                </div>

                <!-- Footer -->
                <div class="print-footer-info">
                    <span>Sistema de Estadísticas de Salud 1.7 • Secretaría de Salud de Honduras</span>
                    <span>Documento Oficial de Planificación Familiar • Emisión: {{ date('d/m/Y H:i:s') }}</span>
                </div>
            </div>
        </div>
    </div>

    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script>
        let currentZoom = 1.0;

        function changePaperPreset(preset) {
            const root = document.documentElement;
            if (preset === 'oficio13') {
                root.style.setProperty('--page-width', '13.0in');
                root.style.setProperty('--page-height', '8.5in');
            } else if (preset === 'oficio14') {
                root.style.setProperty('--page-width', '14.0in');
                root.style.setProperty('--page-height', '8.5in');
            } else if (preset === 'carta') {
                root.style.setProperty('--page-width', '11.0in');
                root.style.setProperty('--page-height', '8.5in');
            } else if (preset === 'a4') {
                root.style.setProperty('--page-width', '297mm');
                root.style.setProperty('--page-height', '210mm');
            }
        }

        function adjustZoom(delta) {
            currentZoom = Math.max(0.4, Math.min(1.6, currentZoom + delta));
            $('#printPageContainer').css('transform', `scale(${currentZoom})`);
            $('#lbl-zoom-val').text(`${Math.round(currentZoom * 100)}%`);
        }

        function toggleFormatDrawer() {
            $('#panelFormatDrawer').fadeToggle(150);
        }

        function setFontSize(val) {
            document.documentElement.style.setProperty('--font-size-base', val + 'px');
            $('#lbl-font-size').text(val + 'px');
        }

        function setTablePadding(val) {
            document.documentElement.style.setProperty('--table-padding-y', val + 'px');
            $('#lbl-padding-y').text(val + 'px');
        }

        function resetFormatSettings() {
            setFontSize(8.5);
            setTablePadding(3.5);
            $('#slider-font-size').val(8.5);
            $('#slider-padding-y').val(3.5);
        }
    </script>
</body>
</html>
