<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>INFORME MENSUAL DE MORBILIDAD DE SALUD MENTAL (SM3-07) - {{ $mes }} {{ $ano }}</title>
    <link rel="icon" type="image/x-icon" href="{{ asset('img/favicon.ico') }}">
    <link rel="stylesheet" href="https://stackpath.bootstrapcdn.com/bootstrap/4.5.2/css/bootstrap.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css">
    <style>
        :root {
            --page-width: 14.0in;
            --page-height: 8.5in;
            --table-padding-y: 1.8px;
            --font-size-base: 6.8px;
            --title-size: 11.5px;
            --subtitle-size: 8.8px;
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

        .control-group-drawer {
            margin-bottom: 12px;
        }

        .control-group-drawer label {
            display: flex;
            justify-content: space-between;
            font-size: 0.75rem;
            font-weight: 600;
            color: #cbd5e1;
            margin-bottom: 4px;
        }

        .control-group-drawer input[type="range"] {
            width: 100%;
            accent-color: #38bdf8;
            cursor: pointer;
        }

        /* ─── Paper Stage & Sheet Canvas ─── */
        .print-stage {
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 24px 0 60px 0;
            min-height: 100vh;
        }

        .sheet-canvas {
            background-color: #ffffff !important;
            width: var(--page-width);
            min-height: var(--page-height);
            margin-bottom: 24px;
            padding: 0.28in 0.35in;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
            position: relative;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }

        /* ─── Institutional Header ─── */
        .header-institutional {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 5px;
            margin-bottom: 6px;
        }

        .inst-title {
            font-size: var(--title-size);
            font-weight: 900;
            letter-spacing: 0.02em;
            color: #0f172a;
            text-transform: uppercase;
            margin: 0;
            line-height: 1.15;
        }

        .inst-subtitle {
            font-size: var(--subtitle-size);
            font-weight: 700;
            color: #334155;
            margin: 1px 0 0 0;
        }

        .meta-pill {
            display: inline-block;
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            border-radius: 4px;
            padding: 2px 7px;
            font-size: 8px;
            font-weight: 800;
            color: #0f172a;
            margin-right: 4px;
        }

        /* ─── Table Matrix ─── */
        .table-sm307 {
            width: 100%;
            border-collapse: collapse !important;
            table-layout: fixed;
            font-size: var(--font-size-base);
        }

        .table-sm307 th, .table-sm307 td {
            border: 1px solid #334155 !important;
            padding: var(--table-padding-y) 1px !important;
            text-align: center;
            vertical-align: middle;
            line-height: 1.05;
        }

        .table-sm307 thead th {
            background-color: #e2e8f0 !important;
            color: #0f172a !important;
            font-weight: 800;
            text-transform: uppercase;
        }

        .table-sm307 .th-code {
            width: 50px;
        }

        .table-sm307 .th-diag {
            width: 180px;
            text-align: left;
            padding-left: 4px !important;
        }

        .table-sm307 .th-group {
            font-size: 6.5px;
        }

        .table-sm307 .th-sub {
            width: 22px;
            font-size: 6.2px;
        }

        .table-sm307 .th-total {
            width: 24px;
            background-color: #cbd5e1 !important;
            font-weight: 900;
        }

        .table-sm307 .section-separator {
            background-color: #0f172a !important;
            color: #ffffff !important;
            font-weight: 900;
            text-align: left;
            padding-left: 6px !important;
            font-size: 7.2px;
            letter-spacing: 0.05em;
            text-transform: uppercase;
        }

        .table-sm307 tbody td.col-diag {
            text-align: left;
            padding-left: 4px !important;
            font-weight: 700;
            color: #0f172a;
        }

        .table-sm307 tbody td.val-nonzero {
            font-weight: 800;
            color: #000000;
        }

        .table-sm307 tbody td.val-zero {
            color: #94a3b8;
        }

        .table-sm307 tfoot tr {
            background-color: #e2e8f0 !important;
            font-weight: 900;
        }

        .table-sm307 tfoot td.total-grand {
            background-color: #0f172a !important;
            color: #ffffff !important;
            font-weight: 900;
        }

        /* ─── Signatures Block ─── */
        .signatures-row {
            display: flex;
            justify-content: space-between;
            margin-top: 14px;
            padding-top: 6px;
        }

        .signature-item {
            width: 30%;
            text-align: center;
        }

        .sig-line {
            border-top: 1px solid #334155;
            margin: 22px 10px 4px 10px;
        }

        .sig-name {
            font-size: 7.5px;
            font-weight: 800;
            color: #0f172a;
            text-transform: uppercase;
            margin: 0;
        }

        .sig-role {
            font-size: 6.8px;
            color: #475569;
            margin: 0;
        }

        .doc-footer-meta {
            display: flex;
            justify-content: space-between;
            border-top: 1px dashed #cbd5e1;
            padding-top: 3px;
            margin-top: 8px;
            font-size: 6.8px;
            color: #64748b;
        }

        /* ─── Print Media Overrides ─── */
        @media print {
            .floating-print-controls, .panel-format-drawer {
                display: none !important;
            }

            body {
                background: none !important;
                margin: 0 !important;
                padding: 0 !important;
            }

            .print-stage {
                padding: 0 !important;
                margin: 0 !important;
            }

            .sheet-canvas {
                margin: 0 !important;
                box-shadow: none !important;
                page-break-after: always;
                width: 100% !important;
                min-height: 100vh !important;
                padding: 0.20in 0.25in !important;
            }
        }
    </style>
</head>
<body>

    <!-- Floating Print Controls Toolbar -->
    <div class="floating-print-controls">
        <button type="button" class="btn-ctrl btn-ctrl-primary" onclick="window.print()">
            <i class="bi bi-printer-fill"></i> Imprimir
        </button>

        <div class="paper-preset-select-box">
            <i class="bi bi-file-earmark-ruled"></i>
            <label class="mb-0 text-white">Papel:</label>
            <select id="selectPaperPreset" onchange="changePaperPreset(this.value)">
                <option value="oficio14" selected>Oficio (8.5 x 14 in)</option>
                <option value="oficio13">Oficio (8.5 x 13 in)</option>
                <option value="carta">Carta (8.5 x 11 in)</option>
                <option value="a4">A4 (210 x 297 mm)</option>
            </select>
        </div>

        <button type="button" class="btn-ctrl btn-ctrl-format" onclick="toggleFormatDrawer()">
            <i class="bi bi-sliders"></i> Ajustes
        </button>

        <div class="btn-group" role="group" style="background: rgba(30, 41, 59, 0.85); border-radius: 6px; padding: 2px;">
            <button type="button" class="btn btn-sm btn-dark text-white px-2 py-0" onclick="adjustZoom(-0.05)" title="Reducir Zoom"><i class="bi bi-zoom-out"></i></button>
            <span id="zoomIndicator" class="px-2 text-white font-weight-bold" style="font-size: 0.75rem; line-height: 24px;">100%</span>
            <button type="button" class="btn btn-sm btn-dark text-white px-2 py-0" onclick="adjustZoom(0.05)" title="Aumentar Zoom"><i class="bi bi-zoom-in"></i></button>
            <button type="button" class="btn btn-sm btn-outline-light px-2 py-0" onclick="resetZoom()" title="Restablecer Zoom">1:1</button>
        </div>

        <a href="javascript:window.close()" class="btn-ctrl btn-ctrl-secondary" title="Cerrar pestaña">
            <i class="bi bi-x-lg"></i> Cerrar
        </a>
    </div>

    <!-- Drawer de Ajuste Fino de Formato -->
    <div id="formatDrawer" class="panel-format-drawer">
        <div class="panel-format-header">
            <h6><i class="bi bi-sliders mr-1"></i> Formato y Escala SM3-07</h6>
            <button type="button" class="btn-close-drawer" onclick="toggleFormatDrawer()">&times;</button>
        </div>
        <div class="control-group-drawer">
            <label>Tamaño de Fuente Base: <span id="valFontSize">6.8px</span></label>
            <input type="range" id="inputFontSize" min="5.0" max="9.5" step="0.2" value="6.8" oninput="updateCssVar('--font-size-base', this.value + 'px', 'valFontSize')">
        </div>
        <div class="control-group-drawer">
            <label>Alto / Padding de Fila: <span id="valRowPadding">1.8px</span></label>
            <input type="range" id="inputRowPadding" min="0.5" max="4.0" step="0.2" value="1.8" oninput="updateCssVar('--table-padding-y', this.value + 'px', 'valRowPadding')">
        </div>
        <div class="control-group-drawer">
            <label>Tamaño de Título: <span id="valTitleSize">11.5px</span></label>
            <input type="range" id="inputTitleSize" min="9" max="16" step="0.5" value="11.5" oninput="updateCssVar('--title-size', this.value + 'px', 'valTitleSize')">
        </div>
        <div class="mt-3 pt-2 border-top border-secondary text-right">
            <button type="button" class="btn btn-sm btn-secondary" onclick="resetFormatVars()">Valores por Defecto</button>
        </div>
    </div>

    @php
        $gruposEdad = [
            'MENOR 1 AÑO', '1 - 4 AÑOS', '5 - 9 AÑOS', '10 - 14 AÑOS', '15 - 19 AÑOS',
            '20 - 24 AÑOS', '25 - 39 AÑOS', '40 - 59 AÑOS', '60 Y MÁS'
        ];
        $currentSection = null;
    @endphp

    <!-- Print Stage Canvas Container -->
    <div class="print-stage" id="printStage">
        <div class="sheet-canvas">
            <div>
                <!-- Institutional Header -->
                <div class="header-institutional">
                    <div class="d-flex justify-content-between align-items-center">
                        <div class="d-flex align-items-center">
                            <img src="{{ $settings['logo_url'] ?? asset('img/logo_sesal.png') }}" alt="SESAL Logo" style="height: 38px; margin-right: 12px;" onerror="this.style.display='none'">
                            <div>
                                <h1 class="inst-title">SECRETARÍA DE SALUD — REPÚBLICA DE HONDURAS</h1>
                                <p class="inst-subtitle">INFORME MENSUAL DE MORBILIDAD DE SALUD MENTAL (SM3-07) — {{ strtoupper($lado) }}</p>
                            </div>
                        </div>
                        <div class="text-right">
                            <span class="meta-pill">ESTABLECIMIENTO: {{ $settings['establecimiento'] ?? 'HOSPITAL / CIS' }}</span>
                            <span class="meta-pill">REGIÓN: {{ $settings['region'] ?? 'REGIÓN SANITARIA' }}</span>
                            <span class="meta-pill">AÑO: {{ $ano }}</span>
                            <span class="meta-pill">MES: {{ strtoupper($mes) }}</span>
                            <span class="meta-pill">JORNADA: {{ $jornada }}</span>
                        </div>
                    </div>
                </div>

                <!-- Table Matrix -->
                <table class="table-sm307">
                    <thead>
                        <tr>
                            <th rowspan="3" class="th-code">CÓDIGO</th>
                            <th rowspan="3" class="th-diag">DIAGNÓSTICO / CAUSA</th>
                            @foreach($gruposEdad as $g)
                                <th colspan="4" class="th-group">{{ $g }}</th>
                            @endforeach
                            <th colspan="4" class="th-group th-total">TOTAL</th>
                        </tr>
                        <tr>
                            @for($i = 0; $i < 9; $i++)
                                <th colspan="2" style="font-size: 6px;">1RA. VEZ</th>
                                <th colspan="2" style="font-size: 6px;">SUBS.</th>
                            @endfor
                            <th colspan="2" class="th-total" style="font-size: 6px;">1RA. VEZ</th>
                            <th colspan="2" class="th-total" style="font-size: 6px;">SUBS.</th>
                        </tr>
                        <tr>
                            @for($i = 0; $i < 10; $i++)
                                <th class="th-sub {{ $i == 9 ? 'th-total' : '' }}">H</th>
                                <th class="th-sub {{ $i == 9 ? 'th-total' : '' }}">M</th>
                                <th class="th-sub {{ $i == 9 ? 'th-total' : '' }}">H</th>
                                <th class="th-sub {{ $i == 9 ? 'th-total' : '' }}">M</th>
                            @endfor
                        </tr>
                    </thead>
                    <tbody>
                        @foreach($finalData as $row)
                            @if(!empty($row['seccion']) && $row['seccion'] !== $currentSection)
                                @php $currentSection = $row['seccion']; @endphp
                                <tr>
                                    <td colspan="42" class="section-separator">
                                        {{ $currentSection }}
                                    </td>
                                </tr>
                            @endif
                            <tr>
                                <td style="font-weight: 800;">{{ $row['code'] ?: $row['id'] }}</td>
                                <td class="col-diag">{{ $row['label'] }}</td>
                                
                                @for($c = 1; $c <= 40; $c++)
                                    @php $val = $row['cols'][$c] ?? 0; @endphp
                                    <td class="{{ $c >= 37 ? 'th-total' : '' }} {{ $val > 0 ? 'val-nonzero' : 'val-zero' }}">
                                        {{ $val ?: '·' }}
                                    </td>
                                @endfor
                            </tr>
                        @endforeach
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="2" class="col-diag font-weight-bold" style="text-align: right; padding-right: 6px !important;">TOTAL GENERAL</td>
                            @for($c = 1; $c <= 36; $c++)
                                <td style="font-weight: 900;">{{ $totalGeneral[$c] ?: '0' }}</td>
                            @endfor
                            @for($c = 37; $c <= 40; $c++)
                                <td class="total-grand">{{ $totalGeneral[$c] ?: '0' }}</td>
                            @endfor
                        </tr>
                    </tfoot>
                </table>
            </div>

            <!-- Signatures & Footer -->
            <div>
                <div class="signatures-row">
                    <div class="signature-item">
                        <div class="sig-line"></div>
                        <p class="sig-name">{{ $settings['elaborado_por'] ?? 'Responsable de Salud Mental' }}</p>
                        <p class="sig-role">Elaborado por</p>
                    </div>
                    <div class="signature-item">
                        <div class="sig-line"></div>
                        <p class="sig-name">{{ $settings['revisado_por'] ?? 'Estadístico / Epidemiólogo' }}</p>
                        <p class="sig-role">Revisado por</p>
                    </div>
                    <div class="signature-item">
                        <div class="sig-line"></div>
                        <p class="sig-name">{{ $settings['director'] ?? 'Director / Jefe del Establecimiento' }}</p>
                        <p class="sig-role">V°B° Dirección</p>
                    </div>
                </div>

                <div class="doc-footer-meta">
                    <span>Sistema de Estadísticas de Salud — Reporte SM3-07 ({{ strtoupper($lado) }})</span>
                    <span>Impreso el: {{ date('d/m/Y H:i:s') }} | Usuario: {{ auth()->user()->name ?? 'Personal Autorizado' }}</span>
                </div>
            </div>
        </div>
    </div>

    <!-- Script de Control Interactivo -->
    <script>
        let currentZoom = 1.0;

        function adjustZoom(delta) {
            currentZoom = Math.max(0.4, Math.min(2.0, currentZoom + delta));
            applyZoom();
        }

        function resetZoom() {
            currentZoom = 1.0;
            applyZoom();
        }

        function applyZoom() {
            const stage = document.getElementById('printStage');
            stage.style.transform = `scale(${currentZoom})`;
            stage.style.transformOrigin = 'top center';
            document.getElementById('zoomIndicator').innerText = Math.round(currentZoom * 100) + '%';
        }

        function changePaperPreset(preset) {
            const root = document.documentElement;
            if (preset === 'oficio14') {
                root.style.setProperty('--page-width', '14.0in');
                root.style.setProperty('--page-height', '8.5in');
            } else if (preset === 'oficio13') {
                root.style.setProperty('--page-width', '13.0in');
                root.style.setProperty('--page-height', '8.5in');
            } else if (preset === 'carta') {
                root.style.setProperty('--page-width', '11.0in');
                root.style.setProperty('--page-height', '8.5in');
            } else if (preset === 'a4') {
                root.style.setProperty('--page-width', '297mm');
                root.style.setProperty('--page-height', '210mm');
            }
        }

        function toggleFormatDrawer() {
            const drawer = document.getElementById('formatDrawer');
            drawer.style.display = (drawer.style.display === 'block') ? 'none' : 'block';
        }

        function updateCssVar(variable, value, labelId) {
            document.documentElement.style.setProperty(variable, value);
            if (labelId) {
                document.getElementById(labelId).innerText = value;
            }
        }

        function resetFormatVars() {
            updateCssVar('--font-size-base', '6.8px', 'valFontSize');
            document.getElementById('inputFontSize').value = 6.8;
            updateCssVar('--table-padding-y', '1.8px', 'valRowPadding');
            document.getElementById('inputRowPadding').value = 1.8;
            updateCssVar('--title-size', '11.5px', 'valTitleSize');
            document.getElementById('inputTitleSize').value = 11.5;
        }

        document.addEventListener('keydown', function(e) {
            if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
                e.preventDefault();
                window.print();
            }
        });
    </script>
</body>
</html>
