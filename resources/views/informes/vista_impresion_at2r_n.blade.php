<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Informe AT2-r N - {{ $periodoLabel ?: $mes }} {{ $ano }}</title>
    <link rel="icon" type="image/x-icon" href="{{ asset('img/favicon.ico') }}">
    <link rel="stylesheet" href="https://stackpath.bootstrapcdn.com/bootstrap/4.5.2/css/bootstrap.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css">
    <style>
        /* ─── Configuración de Página: Tamaño Oficio (Legal) Vertical ─── */
        @page {
            size: 8.5in 14in portrait; /* Oficio / Legal Vertical: 215.9mm x 355.6mm */
            margin: 3mm 4mm 3mm 4mm;
        }

        * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            font-family: Arial, Helvetica, sans-serif !important;
        }

        html, body {
            margin: 0;
            padding: 0;
            background-color: #cbd5e1;
            color: #000000;
            font-family: Arial, Helvetica, sans-serif !important;
            -webkit-font-smoothing: antialiased;
        }

        /* ─── Toolbar Flotante en Pantalla ─── */
        .floating-print-controls {
            position: fixed;
            top: 14px;
            right: 18px;
            z-index: 9999;
            background: rgba(15, 23, 42, 0.94);
            backdrop-filter: blur(12px);
            padding: 8px 14px;
            border-radius: 12px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
            display: flex;
            gap: 10px;
            align-items: center;
            border: 1px solid rgba(255, 255, 255, 0.15);
        }

        .btn-ctrl {
            font-size: 0.80rem;
            font-weight: 700;
            padding: 6px 14px;
            border-radius: 6px;
            border: none;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            text-decoration: none;
            transition: all 0.15s ease;
        }

        .btn-ctrl-primary {
            background-color: #2563eb;
            color: #ffffff !important;
        }
        .btn-ctrl-primary:hover {
            background-color: #1d4ed8;
        }

        .btn-ctrl-secondary {
            background-color: #475569;
            color: #f8fafc !important;
        }
        .btn-ctrl-secondary:hover {
            background-color: #334155;
        }

        .info-pill-print {
            color: #93c5fd;
            font-size: 0.72rem;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 4px;
            padding-right: 6px;
            border-right: 1px solid rgba(255, 255, 255, 0.2);
        }

        /* ─── Contenedor de Hoja de Impresión ─── */
        .print-page-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 55px 10px 40px 10px;
            gap: 20px;
        }

        .print-page {
            width: 8.5in;
            min-height: 13.5in;
            background: #ffffff;
            padding: 3mm 4mm 3mm 4mm;
            box-shadow: 0 4px 18px rgba(0, 0, 0, 0.18);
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

        .header-container {
            flex: 0 0 auto;
        }

        .table-container-flex {
            flex: 1 1 auto;
            display: flex;
            flex-direction: column;
            margin: 2px 0;
        }

        /* ─── Encabezado Institucional ─── */
        .header-grid {
            display: grid;
            grid-template-columns: 80px 1fr 80px;
            align-items: center;
            margin-bottom: 2px;
        }

        .header-title-box {
            text-align: center;
            line-height: 1.15;
        }

        .header-title-box .inst-1 {
            font-size: 0.78rem;
            font-weight: 800;
            color: #0f172a;
            letter-spacing: 0.3px;
            text-transform: uppercase;
        }

        .header-title-box .inst-2 {
            font-size: 0.70rem;
            font-weight: 700;
            color: #334155;
            text-transform: uppercase;
        }

        .header-title-box .inst-3 {
            font-size: 0.62rem;
            font-weight: 600;
            color: #64748b;
            text-transform: uppercase;
        }

        .header-title-box .inst-report {
            font-size: 0.88rem;
            font-weight: 900;
            color: #1e3a8a;
            letter-spacing: 0.4px;
            margin-top: 1px;
            text-transform: uppercase;
        }

        .header-info-bar {
            display: grid;
            grid-template-columns: 2fr 1.1fr 1fr 0.8fr;
            background-color: #f1f5f9;
            border: 1px solid #000000;
            padding: 2px 6px;
            font-size: 0.68rem;
            font-weight: 700;
            margin-bottom: 2px;
            line-height: 1.15;
        }

        .header-info-bar span.val {
            font-weight: 900;
            color: #000000;
        }

        .header-page2-mini {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1.2px solid #000000;
            padding-bottom: 2px;
            margin-bottom: 2px;
            font-size: 0.68rem;
            font-weight: 800;
            color: #0f172a;
        }

        /* ─── Tabla Oficial AT-2R N ─── */
        .table-at2rn {
            width: 100%;
            border-collapse: collapse !important;
            border: 1.2px solid #000000 !important;
            table-layout: fixed;
            margin-bottom: 0 !important;
        }

        .table-at2rn th,
        .table-at2rn td {
            border: 1px solid #000000 !important;
            vertical-align: middle !important;
            word-wrap: break-word;
            overflow-wrap: break-word;
        }

        .table-at2rn thead th {
            background-color: #f1f5f9 !important;
            color: #000000 !important;
            font-weight: 800 !important;
            text-align: center !important;
            border-bottom: 1.2px solid #000000 !important;
            text-transform: uppercase;
        }

        .table-at2rn thead tr:first-child th {
            border-bottom: 1px solid #000000 !important;
        }

        .table-at2rn thead th.th-total {
            background-color: #e2e8f0 !important;
            font-weight: 900 !important;
        }

        .table-at2rn tbody td.col-num {
            text-align: center !important;
            color: #000000 !important;
        }

        .table-at2rn tbody td.col-label {
            text-align: left !important;
            color: #000000 !important;
        }

        .table-at2rn tbody td.col-val {
            text-align: center !important;
            color: #000000 !important;
        }

        .table-at2rn tbody td.col-tot {
            text-align: center !important;
            font-weight: 800 !important;
            background-color: #f8fafc !important;
            color: #000000 !important;
        }

        /* Página 1 Thead */
        .table-page-1 thead th {
            padding: 3px 2px !important;
            font-size: 0.75rem !important;
            line-height: 1.1 !important;
        }

        /* Página 1 - Filas 1 a 23 (Grupos de edad y consultas generales - Reducidas) */
        .table-page-1 tr.row-age-group td {
            padding: 1.5px 3.5px !important;
            font-size: 0.72rem !important;
            line-height: 1.12 !important;
        }
        .table-page-1 tr.row-age-group td.col-num {
            font-size: 0.73rem !important;
            font-weight: 800 !important;
        }
        .table-page-1 tr.row-age-group td.col-label {
            font-size: 0.71rem !important;
            font-weight: 600 !important;
            padding-left: 4px !important;
        }
        .table-page-1 tr.row-age-group td.col-val,
        .table-page-1 tr.row-age-group td.col-tot {
            font-size: 0.74rem !important;
            font-weight: 700 !important;
        }

        /* Página 1 - Filas 24 a 40 (Atenciones y controles de menores de 5 años - Destacadas) */
        .table-page-1 tr.row-atenciones td {
            padding: 2.4px 3.5px !important;
            font-size: 0.80rem !important;
            line-height: 1.20 !important;
        }
        .table-page-1 tr.row-atenciones td.col-num {
            font-size: 0.81rem !important;
            font-weight: 800 !important;
        }
        .table-page-1 tr.row-atenciones td.col-label {
            font-size: 0.79rem !important;
            font-weight: 600 !important;
            padding-left: 5px !important;
        }
        .table-page-1 tr.row-atenciones td.col-val,
        .table-page-1 tr.row-atenciones td.col-tot {
            font-size: 0.82rem !important;
            font-weight: 700 !important;
        }

        /* Página 2: ~48 filas + Firmas */
        .table-page-2 thead th {
            padding: 2.2px 2px !important;
            font-size: 0.68rem !important;
            line-height: 1.08 !important;
        }
        .table-page-2 td {
            padding: 1.6px 3px !important;
            font-size: 0.69rem !important;
            line-height: 1.12 !important;
        }
        .table-page-2 td.col-num {
            font-size: 0.70rem !important;
            font-weight: 800 !important;
        }
        .table-page-2 td.col-label {
            font-size: 0.68rem !important;
            font-weight: 600 !important;
            padding-left: 4px !important;
        }
        .table-page-2 td.col-val,
        .table-page-2 td.col-tot {
            font-size: 0.71rem !important;
            font-weight: 700 !important;
        }

        /* Filas Especiales y Totales */
        .table-at2rn tr.row-total-print td {
            background-color: #e2e8f0 !important;
            font-weight: 900 !important;
            border-top: 1.2px solid #000000 !important;
            border-bottom: 1.2px solid #000000 !important;
        }

        .table-at2rn tr.row-header-section td {
            background-color: #0f172a !important;
            color: #ffffff !important;
            font-weight: 900 !important;
            font-size: 0.70rem !important;
            text-align: center !important;
            letter-spacing: 1.5px;
            padding: 2.5px !important;
            border: 1px solid #000000 !important;
        }

        /* ─── Sección de Firmas y Sellos ─── */
        .signatures-wrapper {
            flex: 0 0 auto;
        }

        .signatures-container {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 10px;
            margin-top: 4px;
            padding-top: 3px;
            border-top: 1.2px solid #000000;
        }

        .signature-box {
            text-align: center;
            font-size: 0.62rem;
            color: #000000;
            line-height: 1.18;
        }

        .signature-line {
            border-top: 1.1px solid #000000;
            margin: 18px auto 2px auto;
            width: 85%;
        }

        .signature-title {
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.3px;
            font-size: 0.64rem;
        }

        .signature-subtitle {
            font-weight: 600;
            color: #334155;
            font-size: 0.56rem;
        }

        /* ─── Pie de Página de Hoja ─── */
        .print-footer-page {
            flex: 0 0 auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.58rem;
            font-weight: 700;
            color: #475569;
            border-top: 0.8px solid #94a3b8;
            padding-top: 1.5px;
            margin-top: 2px;
        }

        /* ─── Media Print Específico ─── */
        @media print {
            html, body {
                background: transparent !important;
                margin: 0 !important;
                padding: 0 !important;
                width: 100% !important;
            }

            .no-print,
            .floating-print-controls {
                display: none !important;
            }

            .print-page-container {
                padding: 0 !important;
                margin: 0 !important;
                gap: 0 !important;
                display: block !important;
            }

            .print-page {
                box-shadow: none !important;
                margin: 0 !important;
                padding: 2.5mm 3.5mm 2.5mm 3.5mm !important;
                width: 100% !important;
                max-width: 100% !important;
                min-height: 13.5in !important;
                page-break-after: always !important;
                page-break-inside: avoid !important;
                display: flex !important;
                flex-direction: column !important;
                justify-content: space-between !important;
            }

            .print-page:last-of-type {
                page-break-after: avoid !important;
            }
        }
    </style>
</head>
<body>

    <!-- Toolbar Flotante en Pantalla -->
    <div class="floating-print-controls no-print">
        <div class="info-pill-print">
            <i class="bi bi-file-earmark-text-fill"></i>
            <span>Tamaño Oficio (8.5 x 14 in) • 2 Páginas • Escala 100%</span>
        </div>
        <button onclick="window.print()" class="btn-ctrl btn-ctrl-primary">
            <i class="bi bi-printer-fill"></i> Imprimir Reporte
        </button>
        <button onclick="window.close()" class="btn-ctrl btn-ctrl-secondary">
            <i class="bi bi-x-circle"></i> Cerrar
        </button>
    </div>

    @php
        $nombreEstablecimiento = $settings['nombre_establecimiento'] ?? 'CENTRO INTEGRAL DE SALUD SAN MIGUEL';
        $regionSanitaria = $settings['region_sanitaria'] ?? 'REGIÓN SANITARIA METROPOLITANA DEL DISTRITO CENTRAL';

        // Filtrar solo filas visibles (no hidden)
        $visibleRows = [];
        foreach ($finalData as $row) {
            if (!($row['hidden'] ?? false)) {
                $visibleRows[] = $row;
            }
        }

        // Encontrar dinámicamente el punto de corte para Página 1:
        // Debe llegar exactamente hasta "Total de menores de 5 años Atendidos" (Fila 40)
        $splitPoint = 40;
        foreach ($visibleRows as $idx => $r) {
            $lbl = mb_strtolower(trim($r['label'] ?? ''));
            if (str_contains($lbl, 'total de menores de 5') || str_contains($lbl, 'total menores de 5')) {
                $splitPoint = $idx + 1; // Incluye esta fila en la página 1
                break;
            }
        }

        $page1Rows = array_slice($visibleRows, 0, $splitPoint);
        $page2Rows = array_slice($visibleRows, $splitPoint);
    @endphp

    <div class="print-page-container">

        {{-- ══════════════════════════════════════════════════════════════════ --}}
        {{-- HOJA 1: PÁGINA 1 DE 2                                            --}}
        {{-- ══════════════════════════════════════════════════════════════════ --}}
        <div class="print-page">
            <div class="header-container">
                <!-- Encabezado Institucional Hoja 1 -->
                <div class="header-grid">
                    <div style="text-align: left;">
                        <img src="{{ asset('img/logos/logo_sesal.png') }}" alt="SESAL" style="max-height: 38px; max-width: 80px; object-fit: contain;">
                    </div>
                    <div class="header-title-box">
                        <div class="inst-1">SECRETARÍA DE SALUD DE HONDURAS</div>
                        <div class="inst-2">{{ $regionSanitaria }}</div>
                        <div class="inst-3">SISTEMA NACIONAL DE INFORMACIÓN EN SALUD (SNIS)</div>
                        <div class="inst-report">INFORME MENSUAL DE ATENCIONES Y CONSULTAS (AT-2R N)</div>
                    </div>
                    <div style="text-align: right;">
                        <img src="{{ asset('img/logos/logo_izquierdo.png') }}" alt="Logo" style="max-height: 38px; max-width: 80px; object-fit: contain;">
                    </div>
                </div>

                <!-- Barra de Metadatos -->
                <div class="header-info-bar">
                    <div>ESTABLECIMIENTO: <span class="val">{{ $nombreEstablecimiento }}</span></div>
                    <div>PERÍODO: <span class="val">{{ $periodoLabel ?: ($isRango ? $rangoSeleccionado : ($isFecha ? "DEL {$fechaInicio} AL {$fechaFin}" : $mesSeleccionado)) }}</span></div>
                    <div>AÑO: <span class="val">{{ $ano }}</span></div>
                    <div>JORNADA: <span class="val">{{ $jornada }}</span></div>
                </div>
            </div>

            <!-- Contenedor Flexible de Tabla que ocupa todo el espacio vertical disponible -->
            <div class="table-container-flex">
                <table class="table-at2rn table-page-1">
                    <colgroup>
                        <col style="width: 4%;">   <!-- N° -->
                        <col style="width: 32%;">  <!-- CONCEPTO -->
                        <col style="width: 12.8%;"> <!-- AUXILIARES -->
                        <col style="width: 12.8%;"> <!-- NUTRI / PSICO -->
                        <col style="width: 12.8%;"> <!-- GENERAL -->
                        <col style="width: 12.8%;"> <!-- ESPECIALISTA -->
                        <col style="width: 12.8%;"> <!-- TOTAL -->
                    </colgroup>
                    <thead>
                        <tr>
                            <th rowspan="2" style="width: 4%;">N°</th>
                            <th rowspan="2" style="width: 32%;">CONCEPTO</th>
                            <th colspan="2" style="width: 25.6%;">ENFERMERA</th>
                            <th colspan="2" style="width: 25.6%;">MÉDICO</th>
                            <th rowspan="2" class="th-total" style="width: 12.8%;">TOTAL</th>
                        </tr>
                        <tr>
                            <th style="width: 12.8%;">AUXILIARES</th>
                            <th style="width: 12.8%;">NUTRI. / PSICO.</th>
                            <th style="width: 12.8%;">GENERAL</th>
                            <th style="width: 12.8%;">ESPECIALISTA</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach($page1Rows as $row)
                            @if($row['header'] ?? false)
                                <tr class="row-header-section">
                                    <td colspan="7">{{ $row['label'] }}</td>
                                </tr>
                            @else
                                @php
                                    $num = (int)($row['num'] ?? 0);
                                    $isAtencionRow = ($num >= 24 && $num <= 40);
                                    $lbl = strtolower(trim($row['label']));
                                    $isTotRow = str_starts_with($lbl, 'total') || in_array($lbl, ['total pacientes atendidos', 'total de consultas', 'total de menores de 5 años atendidos']);
                                    $rowClass = ($isTotRow ? 'row-total-print ' : '') . ($isAtencionRow ? 'row-atenciones' : 'row-age-group');
                                @endphp
                                <tr class="{{ $rowClass }}">
                                    <td class="col-num">{{ $row['num'] ?? '' }}</td>
                                    <td class="col-label">{{ $row['label'] }}</td>
                                    <td class="col-val">{{ number_format($row['cols'][1] ?? 0) }}</td>
                                    <td class="col-val">{{ number_format($row['cols'][2] ?? 0) }}</td>
                                    <td class="col-val">{{ number_format($row['cols'][3] ?? 0) }}</td>
                                    <td class="col-val">{{ number_format($row['cols'][4] ?? 0) }}</td>
                                    <td class="col-tot">{{ number_format($row['total'] ?? 0) }}</td>
                                </tr>
                            @endif
                        @endforeach
                    </tbody>
                </table>
            </div>

            <!-- Footer Hoja 1 -->
            <div class="print-footer-page">
                <span>Formato Oficial AT-2R N • Secretaría de Salud de Honduras</span>
                <span>Página 1 de 2 • Emisión: {{ date('d/m/Y H:i') }}</span>
            </div>
        </div>

        {{-- ══════════════════════════════════════════════════════════════════ --}}
        {{-- HOJA 2: PÁGINA 2 DE 2                                            --}}
        {{-- ══════════════════════════════════════════════════════════════════ --}}
        <div class="print-page">
            <div class="header-container">
                <!-- Encabezado de Continuidad Hoja 2 -->
                <div class="header-page2-mini">
                    <span><i class="bi bi-file-earmark-text me-1"></i> INFORME MENSUAL DE ATENCIONES Y CONSULTAS (AT-2R N) — CONTINUACIÓN</span>
                    <span>ESTABLECIMIENTO: {{ $nombreEstablecimiento }} | PERÍODO: {{ $periodoLabel ?: ($isRango ? $rangoSeleccionado : $mesSeleccionado) }} {{ $ano }} | JORNADA: {{ $jornada }}</span>
                </div>
            </div>

            <!-- Contenedor Flexible de Tabla que ocupa todo el espacio vertical disponible -->
            <div class="table-container-flex">
                <table class="table-at2rn table-page-2">
                    <colgroup>
                        <col style="width: 4%;">   <!-- N° -->
                        <col style="width: 32%;">  <!-- CONCEPTO -->
                        <col style="width: 12.8%;"> <!-- AUXILIARES -->
                        <col style="width: 12.8%;"> <!-- NUTRI / PSICO -->
                        <col style="width: 12.8%;"> <!-- GENERAL -->
                        <col style="width: 12.8%;"> <!-- ESPECIALISTA -->
                        <col style="width: 12.8%;"> <!-- TOTAL -->
                    </colgroup>
                    <thead>
                        <tr>
                            <th rowspan="2" style="width: 4%;">N°</th>
                            <th rowspan="2" style="width: 32%;">CONCEPTO</th>
                            <th colspan="2" style="width: 25.6%;">ENFERMERA</th>
                            <th colspan="2" style="width: 25.6%;">MÉDICO</th>
                            <th rowspan="2" class="th-total" style="width: 12.8%;">TOTAL</th>
                        </tr>
                        <tr>
                            <th style="width: 12.8%;">AUXILIARES</th>
                            <th style="width: 12.8%;">NUTRI. / PSICO.</th>
                            <th style="width: 12.8%;">GENERAL</th>
                            <th style="width: 12.8%;">ESPECIALISTA</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach($page2Rows as $row)
                            @if($row['header'] ?? false)
                                <tr class="row-header-section">
                                    <td colspan="7">{{ $row['label'] }}</td>
                                </tr>
                            @else
                                @php
                                    $lbl = strtolower(trim($row['label']));
                                    $isTotRow = str_starts_with($lbl, 'total') || in_array($lbl, ['total pacientes atendidos', 'controles puerperales']);
                                @endphp
                                <tr class="{{ $isTotRow ? 'row-total-print' : '' }}">
                                    <td class="col-num">{{ $row['num'] ?? '' }}</td>
                                    <td class="col-label">{{ $row['label'] }}</td>
                                    <td class="col-val">{{ number_format($row['cols'][1] ?? 0) }}</td>
                                    <td class="col-val">{{ number_format($row['cols'][2] ?? 0) }}</td>
                                    <td class="col-val">{{ number_format($row['cols'][3] ?? 0) }}</td>
                                    <td class="col-val">{{ number_format($row['cols'][4] ?? 0) }}</td>
                                    <td class="col-tot">{{ number_format($row['total'] ?? 0) }}</td>
                                </tr>
                            @endif
                        @endforeach
                    </tbody>
                </table>
            </div>

            <!-- Bloque de Firmas y Footer Hoja 2 -->
            <div class="signatures-wrapper">
                <div class="signatures-container">
                    <div class="signature-box">
                        <div class="signature-line"></div>
                        <div class="signature-title">ELABORADO POR</div>
                        <div class="signature-subtitle">Responsable de Estadísticas / Admisión (Firma y Sello)</div>
                    </div>
                    <div class="signature-box">
                        <div class="signature-line"></div>
                        <div class="signature-title">REVISADO POR</div>
                        <div class="signature-subtitle">Coordinación de Área / Epidemiología (Firma y Sello)</div>
                    </div>
                    <div class="signature-box">
                        <div class="signature-line"></div>
                        <div class="signature-title">V°B° DIRECCIÓN</div>
                        <div class="signature-subtitle">Director / Médico Jefe del Establecimiento (Firma y Sello)</div>
                    </div>
                </div>

                <div class="print-footer-page">
                    <span>Formato Oficial AT-2R N • Secretaría de Salud de Honduras</span>
                    <span>Página 2 de 2 • Emisión: {{ date('d/m/Y H:i') }}</span>
                </div>
            </div>
        </div>

    </div>

</body>
</html>
