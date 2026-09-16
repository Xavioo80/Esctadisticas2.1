<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>C-3: INFORME MENSUAL DE ATENCIONES AMBULATORIAS (AT2-R) - {{ $periodoLabel ?: $mes }} {{ $ano }}</title>
    <link rel="icon" type="image/x-icon" href="{{ asset('img/favicon.ico') }}">
    <link rel="stylesheet" href="https://stackpath.bootstrapcdn.com/bootstrap/4.5.2/css/bootstrap.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css">
    <style>
        /* ─── Variables CSS de Formato, Tipografía y Posición de Logo ─── */
        :root {
            /* Variables Globales / Hoja 1 */
            --at2r-logo-pos-x: {{ $settings['at2r_logo_pos_x'] ?? '0px' }};
            --at2r-logo-pos-y: {{ $settings['at2r_logo_pos_y'] ?? '0px' }};
            --at2r-logo-height: {{ $settings['at2r_logo_height'] ?? '32px' }};
            --at2r-table-padding-y: {{ $settings['at2r_table_padding_y'] ?? '3.5px' }};
            --at2r-title-size: {{ $settings['at2r_title_size'] ?? '12px' }};
            --at2r-subtitle-size: {{ $settings['at2r_subtitle_size'] ?? '9.5px' }};
            --at2r-thead-size: {{ $settings['at2r_thead_size'] ?? '10px' }};
            --at2r-concepto-size: {{ $settings['at2r_concepto_size'] ?? '9.5px' }};
            --at2r-tbody-size: {{ $settings['at2r_tbody_size'] ?? '9.5px' }};

            /* Variables Exclusivas para Hoja 2 (53 Filas + Etnias) */
            --at2r-p2-table-padding-y: {{ $settings['at2r_p2_table_padding_y'] ?? '0.2px' }};
            --at2r-p2-title-size: {{ $settings['at2r_p2_title_size'] ?? '12px' }};
            --at2r-p2-subtitle-size: {{ $settings['at2r_p2_subtitle_size'] ?? '9.0px' }};
            --at2r-p2-thead-size: {{ $settings['at2r_p2_thead_size'] ?? '9.0px' }};
            --at2r-p2-concepto-size: {{ $settings['at2r_p2_concepto_size'] ?? '8.5px' }};
            --at2r-p2-tbody-size: {{ $settings['at2r_p2_tbody_size'] ?? '8.5px' }};

            --at2r-page-width: {{ $settings['at2r_page_width'] ?? '8.5in' }};
            --at2r-page-height: {{ $settings['at2r_page_height'] ?? '12.4in' }};
        }

        /* ─── Configuración de Página: Adaptable a Cualquier Tamaño de Papel (Oficio 9, Legal, Carta, A4) ─── */
        @page {
            size: auto;
            margin: 0;
        }

        * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }

        html, body, table, th, td, div, span, p, input, select, button, h1, h2, h3, h4, h5, h6 {
            font-family: Arial, Helvetica, sans-serif;
        }

        /* Garantizar que los iconos de FontAwesome y Bootstrap Icons se visualicen correctamente */
        .fa, .fas, .far, .fal, .fad, .fab, [class*=" fa-"], [class^="fa-"] {
            font-family: "Font Awesome 5 Free" !important;
            font-weight: 900;
        }
        .fab, [class*=" fa-brands-"] {
            font-family: "Font Awesome 5 Brands" !important;
        }
        .bi, [class*=" bi-"], [class^="bi-"] {
            font-family: "bootstrap-icons" !important;
        }

        html, body {
            margin: 0;
            padding: 0;
            background-color: #64748b;
            color: #000000;
            -webkit-font-smoothing: antialiased;
        }

        /* ─── Toolbar Flotante en Pantalla ─── */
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

        .btn-ctrl-primary {
            background-color: #2563eb;
            color: #ffffff !important;
        }
        .btn-ctrl-primary:hover {
            background-color: #1d4ed8;
        }

        .btn-ctrl-accent {
            background-color: #0d9488;
            color: #ffffff !important;
        }
        .btn-ctrl-accent:hover {
            background-color: #0f766e;
        }

        .btn-ctrl-format {
            background-color: #7c3aed;
            color: #ffffff !important;
        }
        .btn-ctrl-format:hover {
            background-color: #6d28d9;
        }

        .btn-ctrl-secondary {
            background-color: #475569;
            color: #f8fafc !important;
        }
        .btn-ctrl-secondary:hover {
            background-color: #334155;
        }

        /* Selector de Papel en Toolbar */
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

        /* Control de tamaño de logo en toolbar */
        .logo-size-control-box {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            background: rgba(30, 41, 59, 0.85);
            padding: 4px 8px;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.15);
            color: #ffffff;
            font-size: 0.74rem;
            font-weight: 700;
        }

        .logo-size-control-box input[type="range"] {
            width: 55px;
            height: 4px;
            cursor: pointer;
            accent-color: #38bdf8;
        }

        .btn-size-step {
            background: #334155;
            color: #ffffff;
            border: none;
            border-radius: 4px;
            width: 20px;
            height: 20px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 0.72rem;
            font-weight: 900;
            cursor: pointer;
            transition: background 0.12s;
        }
        .btn-size-step:hover {
            background: #475569;
        }

        /* ─── Panel Flotante de Ajustes de Formato (Tipografía y Padding) ─── */
        .panel-format-drawer {
            display: none;
            position: fixed;
            top: 58px;
            right: 14px;
            z-index: 9998;
            width: 350px;
            max-height: 85vh;
            overflow-y: auto;
            background: rgba(15, 23, 42, 0.97);
            backdrop-filter: blur(14px);
            border: 1px solid rgba(255, 255, 255, 0.22);
            border-radius: 12px;
            box-shadow: 0 14px 40px rgba(0, 0, 0, 0.55);
            padding: 14px 16px;
            color: #f8fafc;
            animation: fadeInDown 0.2s ease-out;
        }

        @keyframes fadeInDown {
            from { opacity: 0; transform: translateY(-8px); }
            to { opacity: 1; transform: translateY(0); }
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
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .btn-close-drawer {
            background: transparent;
            border: none;
            color: #94a3b8;
            font-size: 1.1rem;
            cursor: pointer;
            line-height: 1;
        }
        .btn-close-drawer:hover {
            color: #ffffff;
        }

        /* ─── Pestañas de Navegación del Drawer ─── */
        .drawer-tabs-nav {
            display: flex;
            gap: 4px;
            background: rgba(30, 41, 59, 0.9);
            padding: 3px;
            border-radius: 8px;
            margin-bottom: 12px;
            border: 1px solid rgba(255, 255, 255, 0.15);
        }

        .drawer-tab-btn {
            flex: 1;
            background: transparent;
            color: #94a3b8;
            border: none;
            padding: 5px 6px;
            font-size: 0.72rem;
            font-weight: 800;
            border-radius: 6px;
            cursor: pointer;
            text-align: center;
            transition: all 0.15s ease;
        }

        .drawer-tab-btn:hover {
            color: #ffffff;
            background: rgba(255, 255, 255, 0.08);
        }

        .drawer-tab-btn.active {
            background: #2563eb;
            color: #ffffff !important;
            box-shadow: 0 2px 8px rgba(37, 99, 235, 0.4);
        }

        .drawer-tab-content {
            display: none;
        }

        .drawer-tab-content.active {
            display: block;
            animation: fadeInTab 0.15s ease-in;
        }

        @keyframes fadeInTab {
            from { opacity: 0; transform: translateY(-3px); }
            to { opacity: 1; transform: translateY(0); }
        }

        /* ─── Tiradores de Redimensión Manual de Columnas ─── */
        .th-resizable {
            position: relative;
            user-select: none;
        }

        .col-resizer {
            position: absolute;
            top: 0;
            right: 0;
            bottom: 0;
            width: 7px;
            cursor: col-resize;
            user-select: none;
            z-index: 30;
            background: transparent;
            touch-action: none;
        }

        .col-resizer:hover,
        .col-resizer.is-resizing {
            background-color: #2563eb !important;
            box-shadow: 0 0 6px rgba(37, 99, 235, 0.6);
        }

        .format-section-title {
            font-size: 0.76rem;
            font-weight: 800;
            color: #a78bfa;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-top: 10px;
            margin-bottom: 6px;
            border-bottom: 1px dashed rgba(255, 255, 255, 0.15);
            padding-bottom: 2px;
        }

        .format-control-row {
            margin-bottom: 9px;
        }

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

        .panel-format-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-top: 1px solid rgba(255, 255, 255, 0.15);
            padding-top: 10px;
            margin-top: 12px;
        }

        .btn-reset-format {
            background: #334155;
            color: #f1f5f9;
            border: none;
            font-size: 0.72rem;
            font-weight: 700;
            padding: 5px 10px;
            border-radius: 6px;
            cursor: pointer;
            transition: background 0.15s;
        }
        .btn-reset-format:hover {
            background: #475569;
        }

        /* ─── Contenedor de Hoja de Impresión ─── */
        .print-page-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 55px 10px 40px 10px;
            gap: 22px;
        }

        .print-page {
            width: var(--at2r-page-width, 8.5in);
            height: var(--at2r-page-height, 12.4in);
            max-height: var(--at2r-page-height, 12.4in);
            background: #ffffff;
            padding: 3mm 4.5mm 2.5mm 4.5mm;
            box-shadow: 0 6px 24px rgba(0, 0, 0, 0.25);
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            box-sizing: border-box;
            page-break-inside: avoid;
            page-break-after: always;
            position: relative;
            overflow: hidden;
            transition: all 0.2s ease;
        }

        .print-page:last-of-type {
            page-break-after: avoid;
        }

        .header-container {
            flex: 0 0 auto;
            margin-bottom: 2px;
        }

        /* ─── Encabezado Institucional ─── */
        .header-top-grid {
            display: grid;
            grid-template-columns: 95px 1fr 80px;
            align-items: center;
            margin-bottom: 2px;
            position: relative;
        }

        /* Caja de Logo con Soporte Arrastrable Libre y Redimensionable Manual */
        .header-logo-box {
            text-align: left;
            position: relative;
            display: inline-block;
            cursor: move;
            cursor: grab;
            user-select: none;
            transform: translate(var(--at2r-logo-pos-x), var(--at2r-logo-pos-y));
            touch-action: none;
            z-index: 100;
            border-radius: 4px;
            padding: 2px;
            transition: outline-color 0.15s;
        }

        .header-logo-box:hover,
        .header-logo-box.is-selected {
            outline: 2px solid #2563eb !important;
            outline-offset: 2px;
            background: rgba(37, 99, 235, 0.04);
        }

        .header-logo-box.is-dragging {
            cursor: grabbing !important;
            z-index: 1000 !important;
            opacity: 0.9;
            outline: 2px dashed #2563eb !important;
            box-shadow: 0 4px 20px rgba(37, 99, 235, 0.35);
        }

        .header-logo-box .logo-edit-hint {
            display: none;
            position: absolute;
            bottom: -22px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(15, 23, 42, 0.95);
            color: #ffffff;
            font-size: 0.60rem;
            font-weight: 700;
            padding: 2px 7px;
            border-radius: 4px;
            white-space: nowrap;
            z-index: 1002;
            pointer-events: none;
            box-shadow: 0 3px 10px rgba(0,0,0,0.4);
            border: 1px solid rgba(255,255,255,0.2);
        }

        .header-logo-box:hover .logo-edit-hint,
        .header-logo-box.is-selected .logo-edit-hint {
            display: block;
        }

        /* HUD flotante de coordenadas y dimensiones durante arrastre o redimensión */
        .logo-hud-badge {
            display: none;
            position: absolute;
            top: -26px;
            left: 50%;
            transform: translateX(-50%);
            background: #2563eb;
            color: #ffffff;
            font-size: 0.62rem;
            font-weight: 800;
            padding: 2px 8px;
            border-radius: 4px;
            white-space: nowrap;
            z-index: 1003;
            pointer-events: none;
            box-shadow: 0 3px 8px rgba(0,0,0,0.35);
        }

        .header-logo-box.is-dragging .logo-hud-badge,
        .header-logo-box.is-resizing .logo-hud-badge {
            display: block !important;
        }

        /* ─── 8 Tiradores de Redimensionamiento Manual (Transform Handles) ─── */
        .logo-handle {
            position: absolute;
            width: 10px;
            height: 10px;
            background: #ffffff;
            border: 2px solid #2563eb;
            border-radius: 2px;
            z-index: 1001;
            display: none;
            box-shadow: 0 1px 4px rgba(0,0,0,0.3);
        }

        .header-logo-box:hover .logo-handle,
        .header-logo-box.is-selected .logo-handle {
            display: block;
        }

        /* Esquinas */
        .logo-handle.handle-tl { top: -5px; left: -5px; cursor: nwse-resize; }
        .logo-handle.handle-tr { top: -5px; right: -5px; cursor: nesw-resize; }
        .logo-handle.handle-bl { bottom: -5px; left: -5px; cursor: nesw-resize; }
        .logo-handle.handle-br { bottom: -5px; right: -5px; cursor: nwse-resize; }

        /* Bordes */
        .logo-handle.handle-tc { top: -5px; left: calc(50% - 5px); cursor: ns-resize; }
        .logo-handle.handle-bc { bottom: -5px; left: calc(50% - 5px); cursor: ns-resize; }
        .logo-handle.handle-ml { top: calc(50% - 5px); left: -5px; cursor: ew-resize; }
        .logo-handle.handle-mr { top: calc(50% - 5px); right: -5px; cursor: ew-resize; }

        .header-logo-img {
            height: var(--at2r-logo-height);
            width: auto;
            max-width: none;
            object-fit: contain;
            pointer-events: none;
            display: block;
        }

        .header-title-box {
            text-align: center;
            line-height: 1.12;
        }

        .header-title-box .inst-line1 {
            font-size: var(--at2r-title-size) !important;
            font-weight: 800;
            color: #000000;
            letter-spacing: 0.5px;
            text-transform: uppercase;
        }

        .header-title-box .inst-line2 {
            font-size: var(--at2r-subtitle-size) !important;
            font-weight: 700;
            color: #000000;
            text-transform: uppercase;
        }

        .header-title-box .inst-line3 {
            font-size: var(--at2r-subtitle-size) !important;
            font-weight: 700;
            color: #000000;
            text-transform: uppercase;
        }

        .header-title-box .inst-report-title {
            font-size: var(--at2r-title-size) !important;
            font-weight: 900;
            color: #000000;
            letter-spacing: 0.3px;
            margin-top: 1px;
            text-transform: uppercase;
        }

        .header-act-box {
            text-align: right;
            font-size: 0.82rem;
            font-weight: 900;
            color: #000000;
        }

        /* ─── Bloque de Metadatos del Formulario Oficial ─── */
        .header-meta-table {
            width: 100%;
            margin-top: 2px;
            margin-bottom: 3px;
            font-size: var(--at2r-subtitle-size) !important;
            line-height: 1.22;
            color: #000000;
        }

        .meta-row {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            margin-bottom: 1.5px;
            width: 100%;
        }

        .meta-field {
            display: inline-flex;
            align-items: baseline;
            gap: 2px;
            white-space: nowrap;
        }

        .meta-lbl {
            font-weight: 700;
            color: #000000;
        }

        .meta-val {
            font-weight: 700;
            color: #000000;
            border-bottom: 1px solid #000000;
            padding: 0 4px;
            min-height: 14px;
            display: inline-block;
            text-transform: uppercase;
        }

        .meta-val[contenteditable="true"]:hover {
            background-color: #fef08a;
            cursor: text;
        }

        /* ─── Tabla Oficial AT-2R N ─── */
        .table-container-flex {
            flex: 1 1 auto;
            display: flex;
            flex-direction: column;
            margin: 0;
        }

        .table-at2rn {
            width: 100%;
            height: 100%;
            border-collapse: collapse !important;
            border: 1.2px solid #000000 !important;
            table-layout: fixed;
            margin-bottom: 0 !important;
            font-family: Arial, Helvetica, sans-serif !important;
        }

        .table-at2rn th,
        .table-at2rn td {
            font-family: Arial, Helvetica, sans-serif !important;
            border: 1px solid #000000 !important;
            vertical-align: middle !important;
            word-wrap: break-word;
            overflow-wrap: break-word;
            padding-top: var(--at2r-table-padding-y) !important;
            padding-bottom: var(--at2r-table-padding-y) !important;
        }

        .table-at2rn thead th {
            font-family: Arial, Helvetica, sans-serif !important;
            background-color: #ffffff !important;
            color: #000000 !important;
            font-weight: 800 !important;
            text-align: center !important;
            border-bottom: 1.2px solid #000000 !important;
            text-transform: uppercase;
            padding-left: 1px !important;
            padding-right: 1px !important;
            font-size: var(--at2r-thead-size) !important;
            line-height: 1.1 !important;
        }

        .table-at2rn thead th.th-num {
            width: 4.2%;
        }
        .table-at2rn thead th.th-concepto {
            width: 47.8%;
        }
        .table-at2rn thead th.th-group {
            width: 19.2%;
        }
        .table-at2rn thead th.th-sub {
            width: 9.6%;
            font-size: calc(var(--at2r-thead-size) - 0.5px) !important;
            font-weight: 700 !important;
            text-transform: capitalize !important;
        }
        .table-at2rn thead th.th-total {
            width: 9.6%;
            font-weight: 900 !important;
        }

        .table-at2rn tbody td.col-num {
            font-family: Arial, Helvetica, sans-serif !important;
            text-align: center !important;
            color: #000000 !important;
            font-weight: 700 !important;
            font-size: var(--at2r-tbody-size) !important;
            padding-left: 1px !important;
            padding-right: 1px !important;
        }

        .table-at2rn tbody td.col-label {
            font-family: Arial, Helvetica, sans-serif !important;
            text-align: left !important;
            color: #000000 !important;
            font-weight: 700 !important;
            font-size: var(--at2r-concepto-size) !important;
            padding-left: 3px !important;
            padding-right: 3px !important;
            line-height: 1.12 !important;
            white-space: normal !important;
            word-wrap: break-word !important;
            overflow-wrap: break-word !important;
            height: auto !important;
        }

        .table-at2rn tbody td.col-val {
            font-family: Arial, Helvetica, sans-serif !important;
            text-align: center !important;
            color: #000000 !important;
            font-weight: 700 !important;
            font-size: var(--at2r-tbody-size) !important;
            padding-left: 2px !important;
            padding-right: 2px !important;
        }

        .table-at2rn tbody td.col-tot {
            font-family: Arial, Helvetica, sans-serif !important;
            text-align: center !important;
            font-weight: 900 !important;
            color: #000000 !important;
            font-size: var(--at2r-tbody-size) !important;
            padding-left: 2px !important;
            padding-right: 2px !important;
        }

        /* Filas Especiales y Totales */
        .table-at2rn tr.row-total-print td {
            background-color: #f1f5f9 !important;
            font-weight: 900 !important;
        }

        .table-at2rn tr.row-etnias-header td {
            font-family: Arial, Helvetica, sans-serif !important;
            background-color: #e2e8f0 !important;
            color: #000000 !important;
            font-weight: 900 !important;
            font-size: calc(var(--at2r-tbody-size) + 0.5px) !important;
            text-align: center !important;
            letter-spacing: 1.5px;
            padding-left: 0 !important;
            padding-right: 0 !important;
            border: 1px solid #000000 !important;
            text-transform: uppercase;
        }

        /* ─── Calibración Específica y Compacta para Hoja 2 (53 Filas + Etnias) ─── */
        .print-page-2 {
            padding: 2.5mm 4.5mm 2mm 4.5mm !important;
        }

        .print-page-2 .header-container {
            margin-bottom: 1px !important;
        }

        .print-page-2 .header-top-grid {
            margin-bottom: 1px !important;
        }

        .print-page-2 .header-meta-table {
            margin-top: 1px !important;
            margin-bottom: 1px !important;
            line-height: 1.15 !important;
            font-size: calc(var(--at2r-subtitle-size) - 0.5px) !important;
        }

        .print-page-2 .header-meta-table .meta-row {
            margin-bottom: 1px !important;
        }

        .print-page-2 .header-title-box .inst-line1,
        .print-page-2 .header-title-box .inst-report-title {
            font-size: var(--at2r-p2-title-size, 12px) !important;
        }

        .print-page-2 .header-title-box .inst-line2,
        .print-page-2 .header-title-box .inst-line3,
        .print-page-2 .header-meta-table {
            font-size: var(--at2r-p2-subtitle-size, 9.0px) !important;
        }

        .print-page-2 .table-at2rn {
            height: auto !important;
            flex: 1 1 auto;
        }

        .print-page-2 .table-at2rn th,
        .print-page-2 .table-at2rn td {
            font-family: Arial, Helvetica, sans-serif !important;
            padding-top: var(--at2r-p2-table-padding-y, 0.2px) !important;
            padding-bottom: var(--at2r-p2-table-padding-y, 0.2px) !important;
            line-height: 1.05 !important;
        }

        .print-page-2 .table-at2rn thead th {
            font-size: var(--at2r-p2-thead-size, 9.0px) !important;
            padding-top: 0.5px !important;
            padding-bottom: 0.5px !important;
        }

        .print-page-2 .table-at2rn thead th.th-sub {
            font-size: calc(var(--at2r-p2-thead-size, 9.0px) - 0.5px) !important;
        }

        .print-page-2 .table-at2rn tbody td {
            font-family: Arial, Helvetica, sans-serif !important;
            font-size: var(--at2r-p2-tbody-size, 8.5px) !important;
        }

        .print-page-2 .table-at2rn tbody td.col-label {
            font-family: Arial, Helvetica, sans-serif !important;
            font-size: var(--at2r-p2-concepto-size, 8.5px) !important;
            font-weight: 700 !important;
            line-height: 1.04 !important;
            padding-left: 2px !important;
            padding-right: 2px !important;
            white-space: normal !important;
            word-wrap: break-word !important;
            overflow-wrap: break-word !important;
            height: auto !important;
        }

        .print-page-2 .table-at2rn tr.row-etnias-header td {
            font-size: var(--at2r-p2-tbody-size, 8.5px) !important;
            padding-top: 0.5px !important;
            padding-bottom: 0.5px !important;
        }

        /* ─── Pie de Página Hoja 2 (Notas y Etnia) ─── */
        .footer-page-2-notes {
            flex: 0 0 auto;
            margin-top: 1.5px !important;
            font-size: 7.2px !important;
            color: #000000;
            line-height: 1.15;
        }

        .footer-page-2-notes .etnia-note {
            font-weight: 700;
            margin-bottom: 1px;
        }

        .footer-page-2-notes .bottom-rev {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-weight: 700;
            font-size: 7.0px !important;
            border-top: 0.8px solid #cbd5e1;
            padding-top: 1px;
            margin-top: 1px;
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
            .floating-print-controls,
            .panel-format-drawer,
            .logo-edit-hint,
            .logo-handle,
            .logo-hud-badge,
            .logo-resize-handle {
                display: none !important;
            }

            .header-logo-box,
            .header-logo-box:hover,
            .header-logo-box.is-selected,
            .header-logo-box.is-dragging {
                outline: none !important;
                background: transparent !important;
                box-shadow: none !important;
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
                padding: 3mm 4.5mm 2.5mm 4.5mm !important;
                width: 100% !important;
                max-width: 100% !important;
                height: 100vh !important;
                max-height: 100vh !important;
                page-break-after: always !important;
                break-after: page !important;
                page-break-inside: avoid !important;
                break-inside: avoid !important;
                display: flex !important;
                flex-direction: column !important;
                justify-content: space-between !important;
                box-sizing: border-box !important;
                overflow: hidden !important;
            }

            .print-page:last-of-type {
                page-break-after: avoid !important;
                break-after: avoid !important;
            }
        }
    </style>
</head>
<body>

    <!-- Input Oculto para Cargar Nuevo Logo -->
    <input type="file" id="logo-file-input" accept="image/*" style="display: none;" onchange="handleLogoUpload(this)">

    <!-- Toolbar Flotante en Pantalla -->
    <div class="floating-print-controls no-print">
        <!-- Selector Rápido de Tamaño de Papel -->
        <div class="paper-preset-select-box" title="Selecciona el tamaño de hoja para calibrar automáticamente todo el documento">
            <i class="fas fa-file-alt" style="color: #f59e0b;"></i>
            <span>Papel:</span>
            <select id="select-paper-preset" onchange="applyPaperPreset(this.value)">
                <option value="oficio9" {{ ($settings['at2r_paper_preset'] ?? 'oficio9') === 'oficio9' ? 'selected' : '' }}>📄 Oficio 9 (12.4" EPSON)</option>
                <option value="legal14" {{ ($settings['at2r_paper_preset'] ?? '') === 'legal14' ? 'selected' : '' }}>📄 Legal (14" Largo)</option>
                <option value="carta" {{ ($settings['at2r_paper_preset'] ?? '') === 'carta' ? 'selected' : '' }}>📄 Carta (11" Letter)</option>
                <option value="a4" {{ ($settings['at2r_paper_preset'] ?? '') === 'a4' ? 'selected' : '' }}>📄 A4 (297 mm)</option>
            </select>
        </div>

        <!-- Botón Cambiar Logo -->
        <button onclick="triggerLogoUpload()" class="btn-ctrl btn-ctrl-accent" title="Subir nuevo logo oficial">
            <i class="fas fa-image"></i> Cambiar Logo
        </button>

        <!-- Control de Tamaño Rápido de Logo -->
        <div class="logo-size-control-box" title="Ajustar tamaño manual del logo">
            <span><i class="fas fa-expand-arrows-alt"></i> Alto:</span>
            <button type="button" class="btn-size-step" onclick="adjustLogoSize(-2)" title="Reducir">−</button>
            <input type="range" id="logo-size-range" min="15" max="150" value="{{ (int)str_replace('px', '', $settings['at2r_logo_height'] ?? '32') }}" oninput="setLogoSize(this.value)">
            <button type="button" class="btn-size-step" onclick="adjustLogoSize(2)" title="Aumentar">+</button>
            <input type="number" id="input-num-logo-h" min="15" max="250" value="{{ (int)str_replace('px', '', $settings['at2r_logo_height'] ?? '32') }}" onchange="setLogoSize(this.value)" style="width: 44px; height: 20px; font-size: 0.72rem; text-align: center; border-radius: 4px; border: 1px solid #475569; background: #0f172a; color: #38bdf8; font-weight: 800;">
            <span style="font-size: 0.68rem; color: #94a3b8;">px</span>
        </div>

        <!-- Botón Desplegar Ajustes de Tipografía, Padding y Posición -->
        <button onclick="toggleFormatDrawer()" class="btn-ctrl btn-ctrl-format" title="Ajustar tipografía, padding y posición exacta del logo">
            <i class="fas fa-sliders-h"></i> Ajustes de Formato
        </button>

        <!-- Botones de Acción -->
        <button onclick="window.print()" class="btn-ctrl btn-ctrl-primary">
            <i class="bi bi-printer-fill"></i> Imprimir
        </button>
        <button onclick="window.close()" class="btn-ctrl btn-ctrl-secondary">
            <i class="bi bi-x-circle"></i> Cerrar
        </button>
    </div>

    <!-- Panel Flotante de Ajustes de Formato con Pestañas Independientes para Hoja 1, Hoja 2 y Columnas -->
    <div id="panel-formato-ajustes" class="panel-format-drawer no-print">
        <div class="panel-format-header">
            <h6><i class="fas fa-sliders-h"></i> Calibración de Formato e Impresión</h6>
            <button type="button" class="btn-close-drawer" onclick="toggleFormatDrawer()" title="Cerrar panel">×</button>
        </div>

        <!-- Pestañas de Navegación -->
        <div class="drawer-tabs-nav">
            <button type="button" class="drawer-tab-btn active" onclick="switchDrawerTab('tab-page-1')">
                <i class="fas fa-file-alt me-1"></i> Hoja 1
            </button>
            <button type="button" class="drawer-tab-btn" onclick="switchDrawerTab('tab-page-2')">
                <i class="fas fa-file-medical-alt me-1"></i> Hoja 2
            </button>
            <button type="button" class="drawer-tab-btn" onclick="switchDrawerTab('tab-general')">
                <i class="fas fa-columns me-1"></i> Columnas & Logo
            </button>
        </div>

        <!-- ════════════ PESTAÑA 1: AJUSTES EXCLUSIVOS DE HOJA 1 ════════════ -->
        <div id="tab-page-1" class="drawer-tab-content active">
            <div class="format-section-title"><i class="fas fa-table me-1"></i> Espaciado de Filas (Hoja 1)</div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Altura Filas (Padding Tabla)</span>
                    <span id="lbl-val-padding" class="val-badge">{{ $settings['at2r_table_padding_y'] ?? '3.5px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-table-padding-y', 'at2r_table_padding_y', -0.2, 'lbl-val-padding', 'slider-padding')">−</button>
                    <input type="range" id="slider-padding" min="0.5" max="8.0" step="0.1" value="{{ (float)str_replace('px', '', $settings['at2r_table_padding_y'] ?? '3.5') }}" oninput="updateFormatVar('--at2r-table-padding-y', 'at2r_table_padding_y', this.value + 'px', 'lbl-val-padding')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-table-padding-y', 'at2r_table_padding_y', 0.2, 'lbl-val-padding', 'slider-padding')">+</button>
                </div>
            </div>

            <div class="format-section-title"><i class="fas fa-font me-1"></i> Tipografías (Hoja 1)</div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Título Principal</span>
                    <span id="lbl-val-title" class="val-badge">{{ $settings['at2r_title_size'] ?? '12px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-title-size', 'at2r_title_size', -0.5, 'lbl-val-title', 'slider-title')">−</button>
                    <input type="range" id="slider-title" min="9" max="18" step="0.5" value="{{ (float)str_replace('px', '', $settings['at2r_title_size'] ?? '12') }}" oninput="updateFormatVar('--at2r-title-size', 'at2r_title_size', this.value + 'px', 'lbl-val-title')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-title-size', 'at2r_title_size', 0.5, 'lbl-val-title', 'slider-title')">+</button>
                </div>
            </div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Subtítulos y Metadatos</span>
                    <span id="lbl-val-subtitle" class="val-badge">{{ $settings['at2r_subtitle_size'] ?? '9.5px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-subtitle-size', 'at2r_subtitle_size', -0.5, 'lbl-val-subtitle', 'slider-subtitle')">−</button>
                    <input type="range" id="slider-subtitle" min="7" max="14" step="0.5" value="{{ (float)str_replace('px', '', $settings['at2r_subtitle_size'] ?? '9.5') }}" oninput="updateFormatVar('--at2r-subtitle-size', 'at2r_subtitle_size', this.value + 'px', 'lbl-val-subtitle')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-subtitle-size', 'at2r_subtitle_size', 0.5, 'lbl-val-subtitle', 'slider-subtitle')">+</button>
                </div>
            </div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Encabezados de Tabla (TH)</span>
                    <span id="lbl-val-thead" class="val-badge">{{ $settings['at2r_thead_size'] ?? '10px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-thead-size', 'at2r_thead_size', -0.5, 'lbl-val-thead', 'slider-thead')">−</button>
                    <input type="range" id="slider-thead" min="7" max="14" step="0.5" value="{{ (float)str_replace('px', '', $settings['at2r_thead_size'] ?? '10') }}" oninput="updateFormatVar('--at2r-thead-size', 'at2r_thead_size', this.value + 'px', 'lbl-val-thead')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-thead-size', 'at2r_thead_size', 0.5, 'lbl-val-thead', 'slider-thead')">+</button>
                </div>
            </div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Texto Columna CONCEPTO (Hoja 1)</span>
                    <span id="lbl-val-concepto" class="val-badge">{{ $settings['at2r_concepto_size'] ?? '9.5px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-concepto-size', 'at2r_concepto_size', -0.5, 'lbl-val-concepto', 'slider-concepto')">−</button>
                    <input type="range" id="slider-concepto" min="7" max="15" step="0.5" value="{{ (float)str_replace('px', '', $settings['at2r_concepto_size'] ?? '9.5') }}" oninput="updateFormatVar('--at2r-concepto-size', 'at2r_concepto_size', this.value + 'px', 'lbl-val-concepto')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-concepto-size', 'at2r_concepto_size', 0.5, 'lbl-val-concepto', 'slider-concepto')">+</button>
                </div>
            </div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Números y Datos de Filas (Hoja 1)</span>
                    <span id="lbl-val-tbody" class="val-badge">{{ $settings['at2r_tbody_size'] ?? '9.5px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-tbody-size', 'at2r_tbody_size', -0.5, 'lbl-val-tbody', 'slider-tbody')">−</button>
                    <input type="range" id="slider-tbody" min="7" max="14" step="0.5" value="{{ (float)str_replace('px', '', $settings['at2r_tbody_size'] ?? '9.5') }}" oninput="updateFormatVar('--at2r-tbody-size', 'at2r_tbody_size', this.value + 'px', 'lbl-val-tbody')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-tbody-size', 'at2r_tbody_size', 0.5, 'lbl-val-tbody', 'slider-tbody')">+</button>
                </div>
            </div>
        </div>

        <!-- ════════════ PESTAÑA 2: AJUSTES EXCLUSIVOS DE HOJA 2 ════════════ -->
        <div id="tab-page-2" class="drawer-tab-content">
            <div class="format-section-title"><i class="fas fa-table me-1"></i> Espaciado de Filas (Hoja 2)</div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Altura Filas (Padding Tabla Hoja 2)</span>
                    <span id="lbl-val-p2-padding" class="val-badge">{{ $settings['at2r_p2_table_padding_y'] ?? '0.2px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-table-padding-y', 'at2r_p2_table_padding_y', -0.05, 'lbl-val-p2-padding', 'slider-p2-padding')">−</button>
                    <input type="range" id="slider-p2-padding" min="0.05" max="3.0" step="0.05" value="{{ (float)str_replace('px', '', $settings['at2r_p2_table_padding_y'] ?? '0.2') }}" oninput="updateFormatVar('--at2r-p2-table-padding-y', 'at2r_p2_table_padding_y', this.value + 'px', 'lbl-val-p2-padding')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-table-padding-y', 'at2r_p2_table_padding_y', 0.05, 'lbl-val-p2-padding', 'slider-p2-padding')">+</button>
                </div>
            </div>

            <div class="format-section-title"><i class="fas fa-font me-1"></i> Tipografías (Hoja 2)</div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Título Principal Hoja 2</span>
                    <span id="lbl-val-p2-title" class="val-badge">{{ $settings['at2r_p2_title_size'] ?? '12px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-title-size', 'at2r_p2_title_size', -0.5, 'lbl-val-p2-title', 'slider-p2-title')">−</button>
                    <input type="range" id="slider-p2-title" min="8" max="16" step="0.5" value="{{ (float)str_replace('px', '', $settings['at2r_p2_title_size'] ?? '12') }}" oninput="updateFormatVar('--at2r-p2-title-size', 'at2r_p2_title_size', this.value + 'px', 'lbl-val-p2-title')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-title-size', 'at2r_p2_title_size', 0.5, 'lbl-val-p2-title', 'slider-p2-title')">+</button>
                </div>
            </div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Subtítulos y Metadatos Hoja 2</span>
                    <span id="lbl-val-p2-subtitle" class="val-badge">{{ $settings['at2r_p2_subtitle_size'] ?? '9.0px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-subtitle-size', 'at2r_p2_subtitle_size', -0.5, 'lbl-val-p2-subtitle', 'slider-p2-subtitle')">−</button>
                    <input type="range" id="slider-p2-subtitle" min="6.5" max="14" step="0.5" value="{{ (float)str_replace('px', '', $settings['at2r_p2_subtitle_size'] ?? '9.0') }}" oninput="updateFormatVar('--at2r-p2-subtitle-size', 'at2r_p2_subtitle_size', this.value + 'px', 'lbl-val-p2-subtitle')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-subtitle-size', 'at2r_p2_subtitle_size', 0.5, 'lbl-val-p2-subtitle', 'slider-p2-subtitle')">+</button>
                </div>
            </div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Encabezados de Tabla (TH) Hoja 2</span>
                    <span id="lbl-val-p2-thead" class="val-badge">{{ $settings['at2r_p2_thead_size'] ?? '9.0px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-thead-size', 'at2r_p2_thead_size', -0.5, 'lbl-val-p2-thead', 'slider-p2-thead')">−</button>
                    <input type="range" id="slider-p2-thead" min="6.5" max="14" step="0.5" value="{{ (float)str_replace('px', '', $settings['at2r_p2_thead_size'] ?? '9.0') }}" oninput="updateFormatVar('--at2r-p2-thead-size', 'at2r_p2_thead_size', this.value + 'px', 'lbl-val-p2-thead')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-thead-size', 'at2r_p2_thead_size', 0.5, 'lbl-val-p2-thead', 'slider-p2-thead')">+</button>
                </div>
            </div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Texto Columna CONCEPTO (Hoja 2)</span>
                    <span id="lbl-val-p2-concepto" class="val-badge">{{ $settings['at2r_p2_concepto_size'] ?? '8.5px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-concepto-size', 'at2r_p2_concepto_size', -0.5, 'lbl-val-p2-concepto', 'slider-p2-concepto')">−</button>
                    <input type="range" id="slider-p2-concepto" min="6.5" max="14" step="0.5" value="{{ (float)str_replace('px', '', $settings['at2r_p2_concepto_size'] ?? '8.5') }}" oninput="updateFormatVar('--at2r-p2-concepto-size', 'at2r_p2_concepto_size', this.value + 'px', 'lbl-val-p2-concepto')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-concepto-size', 'at2r_p2_concepto_size', 0.5, 'lbl-val-p2-concepto', 'slider-p2-concepto')">+</button>
                </div>
            </div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Números y Datos de Filas (Hoja 2)</span>
                    <span id="lbl-val-p2-tbody" class="val-badge">{{ $settings['at2r_p2_tbody_size'] ?? '8.5px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-tbody-size', 'at2r_p2_tbody_size', -0.5, 'lbl-val-p2-tbody', 'slider-p2-tbody')">−</button>
                    <input type="range" id="slider-p2-tbody" min="6.5" max="14" step="0.5" value="{{ (float)str_replace('px', '', $settings['at2r_p2_tbody_size'] ?? '8.5') }}" oninput="updateFormatVar('--at2r-p2-tbody-size', 'at2r_p2_tbody_size', this.value + 'px', 'lbl-val-p2-tbody')">
                    <button type="button" class="btn-size-step" onclick="stepFormatVar('--at2r-p2-tbody-size', 'at2r_p2_tbody_size', 0.5, 'lbl-val-p2-tbody', 'slider-p2-tbody')">+</button>
                </div>
            </div>
        </div>

        <!-- ════════════ PESTAÑA 3: COLUMNAS & LOGO ════════════ -->
        <div id="tab-general" class="drawer-tab-content">
            <!-- SECCIÓN: REDIMENSIÓN MANUAL DE COLUMNAS -->
            <div class="format-section-title"><i class="fas fa-arrows-alt-h me-1"></i> Ajuste Manual de Columnas</div>
            <div style="font-size: 0.68rem; color: #94a3b8; margin-bottom: 8px; line-height: 1.35;">
                <i class="fas fa-info-circle text-info"></i> Puedes <strong>arrastrar los bordes de cualquier columna directamente en la tabla</strong> con el cursor para hacerla más ancha o angosta.
            </div>
            <button type="button" class="btn-ctrl btn-ctrl-secondary" style="width: 100%; font-size: 0.70rem; padding: 4px 6px; justify-content: center; margin-bottom: 12px;" onclick="resetColWidths()">
                <i class="fas fa-columns me-1"></i> Restablecer Anchos de Columnas por Defecto
            </button>

            <!-- SECCIÓN: PRESETS DE PAPEL RÁPIDOS -->
            <div class="format-section-title"><i class="fas fa-file-alt me-1"></i> Formato de Hoja Predefinido</div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 12px;">
                <button type="button" class="btn-ctrl btn-ctrl-secondary" style="font-size: 0.70rem; padding: 4px 6px; justify-content: center;" onclick="applyPaperPreset('oficio9')">
                    📄 Oficio 9 (12.4")
                </button>
                <button type="button" class="btn-ctrl btn-ctrl-secondary" style="font-size: 0.70rem; padding: 4px 6px; justify-content: center;" onclick="applyPaperPreset('legal14')">
                    📄 Legal (14")
                </button>
                <button type="button" class="btn-ctrl btn-ctrl-secondary" style="font-size: 0.70rem; padding: 4px 6px; justify-content: center;" onclick="applyPaperPreset('carta')">
                    📄 Carta (11")
                </button>
                <button type="button" class="btn-ctrl btn-ctrl-secondary" style="font-size: 0.70rem; padding: 4px 6px; justify-content: center;" onclick="applyPaperPreset('a4')">
                    📄 A4 (297 mm)
                </button>
            </div>

            <!-- SECCIÓN: POSICIÓN Y TAMAÑO DEL LOGO -->
            <div class="format-section-title"><i class="fas fa-arrows-alt me-1"></i> Posición y Tamaño Manual del Logo</div>
            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Posición Horizontal (X)</span>
                    <div style="display: flex; align-items: center; gap: 4px;">
                        <input type="number" id="input-num-logo-x" value="{{ (int)str_replace('px', '', $settings['at2r_logo_pos_x'] ?? '0') }}" onchange="setLogoPosX(this.value)" style="width: 48px; height: 19px; font-size: 0.70rem; text-align: center; border-radius: 4px; border: 1px solid #475569; background: #1e293b; color: #38bdf8; font-weight: 700;">
                        <span id="lbl-val-logo-x" class="val-badge">{{ $settings['at2r_logo_pos_x'] ?? '0px' }}</span>
                    </div>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepLogoPos('x', -2)">−</button>
                    <input type="range" id="slider-logo-x" min="-150" max="650" step="1" value="{{ (int)str_replace('px', '', $settings['at2r_logo_pos_x'] ?? '0') }}" oninput="setLogoPosX(this.value)">
                    <button type="button" class="btn-size-step" onclick="stepLogoPos('x', 2)">+</button>
                </div>
            </div>

            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Posición Vertical (Y)</span>
                    <div style="display: flex; align-items: center; gap: 4px;">
                        <input type="number" id="input-num-logo-y" value="{{ (int)str_replace('px', '', $settings['at2r_logo_pos_y'] ?? '0') }}" onchange="setLogoPosY(this.value)" style="width: 48px; height: 19px; font-size: 0.70rem; text-align: center; border-radius: 4px; border: 1px solid #475569; background: #1e293b; color: #38bdf8; font-weight: 700;">
                        <span id="lbl-val-logo-y" class="val-badge">{{ $settings['at2r_logo_pos_y'] ?? '0px' }}</span>
                    </div>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="stepLogoPos('y', -2)">−</button>
                    <input type="range" id="slider-logo-y" min="-100" max="600" step="1" value="{{ (int)str_replace('px', '', $settings['at2r_logo_pos_y'] ?? '0') }}" oninput="setLogoPosY(this.value)">
                    <button type="button" class="btn-size-step" onclick="stepLogoPos('y', 2)">+</button>
                </div>
            </div>

            <div class="format-control-row">
                <div class="format-control-lbl">
                    <span>Alto / Escala del Logo</span>
                    <span id="lbl-val-logo-h" class="val-badge">{{ $settings['at2r_logo_height'] ?? '32px' }}</span>
                </div>
                <div class="format-slider-wrap">
                    <button type="button" class="btn-size-step" onclick="adjustLogoSize(-2)">−</button>
                    <input type="range" id="slider-logo-h-drawer" min="15" max="150" step="1" value="{{ (int)str_replace('px', '', $settings['at2r_logo_height'] ?? '32') }}" oninput="setLogoSize(this.value)">
                    <button type="button" class="btn-size-step" onclick="adjustLogoSize(2)">+</button>
                </div>
            </div>

            <div style="margin-bottom: 12px; display: flex; justify-content: flex-end; gap: 6px;">
                <button type="button" class="btn-reset-format" style="padding: 2px 8px; font-size: 0.68rem;" onclick="resetLogoPosition()" title="Centrar o devolver logo a su esquina">
                    <i class="fas fa-crosshairs me-1"></i> Posición 0,0
                </button>
                <button type="button" class="btn-reset-format" style="padding: 2px 8px; font-size: 0.68rem;" onclick="setLogoSize(32)" title="Restablecer tamaño por defecto">
                    <i class="fas fa-compress-arrows-alt me-1"></i> Alto Estándar (32px)
                </button>
            </div>
        </div>

        <div class="panel-format-footer">
            <button type="button" class="btn-reset-format" onclick="resetDefaultFormat()" title="Restaurar tamaños estándar SESAL 2026">
                <i class="fas fa-undo me-1"></i> Restablecer Todo
            </button>
            <button type="button" class="btn-ctrl btn-ctrl-primary" onclick="toggleFormatDrawer()" style="padding: 4px 10px; font-size: 0.74rem;">
                <i class="fas fa-check"></i> Listo
            </button>
        </div>
    </div>

    @php
        $nombreEstablecimiento = $settings['nombre_establecimiento'] ?? 'CIS SAN MIGUEL';
        $rups = $settings['rups'] ?? '';
        $tipoEstablecimiento = $settings['tipo_establecimiento'] ?? 'CIS';
        $departamento = $settings['departamento'] ?? 'FRANCISCO MORAZÁN';
        $directorNombre = $settings['director_jefe'] ?? ($settings['nombre_director'] ?? '');
        $regionSalud = $settings['region_salud'] ?? ($settings['region_sanitaria'] ?? 'METROPOLITANA DEL DISTRITO CENTRAL');
        $municipio = $settings['municipio'] ?? 'DISTRITO CENTRAL';
        $red = $settings['red_salud'] ?? ($settings['red'] ?? '');
        $logoSrc = $settings['at2r_logo_url'] ?? asset('img/logos/logo_sesal.png');

        // Columnas con anchos configurables por el usuario
        $defaultColWidths = ['4.2%', '47.8%', '9.6%', '9.6%', '9.6%', '9.6%', '9.6%'];
        $colWidths = $defaultColWidths;
        if (!empty($settings['at2r_col_widths'])) {
            $parsedWidths = json_decode($settings['at2r_col_widths'], true);
            if (is_array($parsedWidths) && count($parsedWidths) === 7) {
                $colWidths = $parsedWidths;
            }
        }

        // Determinar mes en formato numérico o string
        $mesNum = '';
        if (!empty($mes)) {
            $mesesMap = [
                'ENERO' => '01', 'FEBRERO' => '02', 'MARZO' => '03', 'ABRIL' => '04',
                'MAYO' => '05', 'JUNIO' => '06', 'JULIO' => '07', 'AGOSTO' => '08',
                'SEPTIEMBRE' => '09', 'OCTUBRE' => '10', 'NOVIEMBRE' => '11', 'DICIEMBRE' => '12'
            ];
            $mesUpper = strtoupper(trim($mes));
            $mesNum = $mesesMap[$mesUpper] ?? $mes;
        }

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
        {{-- HOJA 1: PÁGINA 1 DE 2 (Filas 1 a 40)                              --}}
        {{-- ══════════════════════════════════════════════════════════════════ --}}
        <div class="print-page">
            <div class="header-container">
                <!-- Encabezado Institucional -->
                <div class="header-top-grid">
                    <div class="header-logo-box" tabindex="0" title="Arrastra libremente para mover el logo • Redimensiona desde cualquier esquina">
                        <div class="logo-hud-badge">X: <span class="hud-x">{{ $settings['at2r_logo_pos_x'] ?? '0px' }}</span> | Y: <span class="hud-y">{{ $settings['at2r_logo_pos_y'] ?? '0px' }}</span> | H: <span class="hud-h">{{ $settings['at2r_logo_height'] ?? '32px' }}</span></div>
                        <img src="{{ $logoSrc }}" alt="SESAL" class="header-logo-img">
                        <div class="logo-handle handle-tl" data-handle="tl" title="Redimensionar esquina superior izquierda"></div>
                        <div class="logo-handle handle-tr" data-handle="tr" title="Redimensionar esquina superior derecha"></div>
                        <div class="logo-handle handle-bl" data-handle="bl" title="Redimensionar esquina inferior izquierda"></div>
                        <div class="logo-handle handle-br" data-handle="br" title="Redimensionar esquina inferior derecha"></div>
                        <div class="logo-handle handle-tc" data-handle="tc" title="Redimensionar borde superior"></div>
                        <div class="logo-handle handle-bc" data-handle="bc" title="Redimensionar borde inferior"></div>
                        <div class="logo-handle handle-ml" data-handle="ml" title="Redimensionar lateral izquierdo"></div>
                        <div class="logo-handle handle-mr" data-handle="mr" title="Redimensionar lateral derecho"></div>
                        <div class="logo-edit-hint no-print"><i class="fas fa-arrows-alt"></i> Arrastrar libremente • 8 esquinas para tamaño</div>
                    </div>
                    <div class="header-title-box">
                        <div class="inst-line1">SECRETARÍA DE SALUD</div>
                        <div class="inst-line2">UNIDAD DE GESTIÓN DE LA INFORMACIÓN</div>
                        <div class="inst-line3">ÁREA ESTADÍSTICA DE LA SALUD</div>
                        <div class="inst-report-title">C-3: INFORME MENSUAL DE ATENCIONES AMBULATORIAS (AT2-R)</div>
                    </div>
                    <div class="header-act-box">
                        ACT. 2026
                    </div>
                </div>

                <!-- Bloque de Metadatos Oficiales -->
                <div class="header-meta-table">
                    <div class="meta-row">
                        <div class="meta-field" style="flex: 1.8;">
                            <span class="meta-lbl">Establecimiento:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 120px;">{{ $nombreEstablecimiento }}</span>
                        </div>
                        <div class="meta-field" style="flex: 0.9;">
                            <span class="meta-lbl">RUPS:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 60px;">{{ $rups }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.2;">
                            <span class="meta-lbl">Tipo de Establecimiento:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 70px;">{{ $tipoEstablecimiento }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.2;">
                            <span class="meta-lbl">Departamento:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 90px;">{{ $departamento }}</span>
                        </div>
                    </div>
                    <div class="meta-row">
                        <div class="meta-field" style="flex: 2.7;">
                            <span class="meta-lbl">Nombre y Apellidos del Director ó Jefe del ES:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 150px;">{{ $directorNombre }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.2;">
                            <span class="meta-lbl">Región de Salud:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 90px;">{{ $regionSalud }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.2;">
                            <span class="meta-lbl">Municipio:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 90px;">{{ $municipio }}</span>
                        </div>
                    </div>
                    <div class="meta-row">
                        <div class="meta-field" style="flex: 2;">
                            <span class="meta-lbl">Servicio:</span>
                            <span style="font-weight: 700; margin-left: 6px;">Consulta Externa:</span>
                            <span style="font-weight: 900; font-size: 0.82rem; margin: 0 4px;">&#9746;</span>
                            <span style="font-weight: 700; margin-left: 8px;">Emergencia:</span>
                            <span style="font-weight: 900; font-size: 0.82rem; margin: 0 4px;">&#9744;</span>
                        </div>
                        <div class="meta-field" style="flex: 1.3;">
                            <span class="meta-lbl">Fecha: (mm/aa):</span>
                            <span class="meta-val" contenteditable="true" style="min-width: 45px; text-align: center;">{{ $mesNum }}</span>
                            <span style="font-weight: 700; margin: 0 2px;">/</span>
                            <span class="meta-val" contenteditable="true" style="min-width: 45px; text-align: center;">{{ $ano }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.8;">
                            <span class="meta-lbl">Red:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 100px;">{{ $red }}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Tabla Oficial Página 1 (Filas 1 a 40) -->
            <div class="table-container-flex">
                <table class="table-at2rn">
                    <colgroup>
                        <col class="col-w-0" style="width: {{ $colWidths[0] }};">  <!-- No. -->
                        <col class="col-w-1" style="width: {{ $colWidths[1] }};"> <!-- CONCEPTO -->
                        <col class="col-w-2" style="width: {{ $colWidths[2] }};">  <!-- Auxiliar -->
                        <col class="col-w-3" style="width: {{ $colWidths[3] }};">  <!-- Profesional -->
                        <col class="col-w-4" style="width: {{ $colWidths[4] }};">  <!-- General -->
                        <col class="col-w-5" style="width: {{ $colWidths[5] }};">  <!-- Especialista -->
                        <col class="col-w-6" style="width: {{ $colWidths[6] }};">  <!-- TOTAL -->
                    </colgroup>
                    <thead>
                        <tr>
                            <th rowspan="2" class="th-num th-resizable" data-col="0">
                                No.
                                <div class="col-resizer no-print" data-col="0" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                            <th rowspan="2" class="th-concepto th-resizable" data-col="1">
                                CONCEPTO
                                <div class="col-resizer no-print" data-col="1" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                            <th colspan="2" class="th-group">PERSONAL DE ENFERMERÍA</th>
                            <th colspan="2" class="th-group">MÉDICO</th>
                            <th rowspan="2" class="th-total th-resizable" data-col="6">
                                TOTAL
                            </th>
                        </tr>
                        <tr>
                            <th class="th-sub th-resizable" data-col="2">
                                Auxiliar
                                <div class="col-resizer no-print" data-col="2" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                            <th class="th-sub th-resizable" data-col="3">
                                Profesional
                                <div class="col-resizer no-print" data-col="3" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                            <th class="th-sub th-resizable" data-col="4">
                                General
                                <div class="col-resizer no-print" data-col="4" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                            <th class="th-sub th-resizable" data-col="5">
                                Especialista
                                <div class="col-resizer no-print" data-col="5" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach($page1Rows as $row)
                            @if($row['header'] ?? false)
                                <tr class="row-etnias-header">
                                    <td colspan="7">{{ $row['label'] }}</td>
                                </tr>
                            @else
                                @php
                                    $lbl = mb_strtolower(trim($row['label'] ?? ''));
                                    $isTotRow = str_starts_with($lbl, 'total') || in_array($lbl, ['total pacientes atendidos', 'total de menores de 5 años atendidos']);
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
        </div>

        {{-- ══════════════════════════════════════════════════════════════════ --}}
        {{-- HOJA 2: PÁGINA 2 DE 2 (Filas 41 a 92 + Etnias + Nota al pie)      --}}
        {{-- ══════════════════════════════════════════════════════════════════ --}}
        <div class="print-page print-page-2">
            <div class="header-container">
                <!-- Encabezado Institucional Hoja 2 -->
                <div class="header-top-grid">
                    <div class="header-logo-box" tabindex="0" title="Arrastra libremente para mover el logo • Redimensiona desde cualquier esquina">
                        <div class="logo-hud-badge">X: <span class="hud-x">{{ $settings['at2r_logo_pos_x'] ?? '0px' }}</span> | Y: <span class="hud-y">{{ $settings['at2r_logo_pos_y'] ?? '0px' }}</span> | H: <span class="hud-h">{{ $settings['at2r_logo_height'] ?? '32px' }}</span></div>
                        <img src="{{ $logoSrc }}" alt="SESAL" class="header-logo-img">
                        <div class="logo-handle handle-tl" data-handle="tl" title="Redimensionar esquina superior izquierda"></div>
                        <div class="logo-handle handle-tr" data-handle="tr" title="Redimensionar esquina superior derecha"></div>
                        <div class="logo-handle handle-bl" data-handle="bl" title="Redimensionar esquina inferior izquierda"></div>
                        <div class="logo-handle handle-br" data-handle="br" title="Redimensionar esquina inferior derecha"></div>
                        <div class="logo-handle handle-tc" data-handle="tc" title="Redimensionar borde superior"></div>
                        <div class="logo-handle handle-bc" data-handle="bc" title="Redimensionar borde inferior"></div>
                        <div class="logo-handle handle-ml" data-handle="ml" title="Redimensionar lateral izquierdo"></div>
                        <div class="logo-handle handle-mr" data-handle="mr" title="Redimensionar lateral derecho"></div>
                        <div class="logo-edit-hint no-print"><i class="fas fa-arrows-alt"></i> Arrastrar libremente • 8 esquinas para tamaño</div>
                    </div>
                    <div class="header-title-box">
                        <div class="inst-line1">SECRETARÍA DE SALUD</div>
                        <div class="inst-line2">UNIDAD DE GESTIÓN DE LA INFORMACIÓN</div>
                        <div class="inst-line3">ÁREA ESTADÍSTICA DE LA SALUD</div>
                        <div class="inst-report-title">C-3: INFORME MENSUAL DE ATENCIONES AMBULATORIAS (AT2-R)</div>
                    </div>
                    <div class="header-act-box">
                        ACT. 2026
                    </div>
                </div>

                <!-- Bloque de Metadatos Oficiales Hoja 2 -->
                <div class="header-meta-table">
                    <div class="meta-row">
                        <div class="meta-field" style="flex: 1.8;">
                            <span class="meta-lbl">Establecimiento:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 120px;">{{ $nombreEstablecimiento }}</span>
                        </div>
                        <div class="meta-field" style="flex: 0.9;">
                            <span class="meta-lbl">RUPS:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 60px;">{{ $rups }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.2;">
                            <span class="meta-lbl">Tipo de Establecimiento:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 70px;">{{ $tipoEstablecimiento }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.2;">
                            <span class="meta-lbl">Departamento:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 90px;">{{ $departamento }}</span>
                        </div>
                    </div>
                    <div class="meta-row">
                        <div class="meta-field" style="flex: 2.7;">
                            <span class="meta-lbl">Nombre y Apellidos del Director ó Jefe del ES:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 150px;">{{ $directorNombre }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.2;">
                            <span class="meta-lbl">Región de Salud:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 90px;">{{ $regionSalud }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.2;">
                            <span class="meta-lbl">Municipio:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 90px;">{{ $municipio }}</span>
                        </div>
                    </div>
                    <div class="meta-row">
                        <div class="meta-field" style="flex: 2;">
                            <span class="meta-lbl">Servicio:</span>
                            <span style="font-weight: 700; margin-left: 6px;">Consulta Externa:</span>
                            <span style="font-weight: 900; font-size: 0.82rem; margin: 0 4px;">&#9746;</span>
                            <span style="font-weight: 700; margin-left: 8px;">Emergencia:</span>
                            <span style="font-weight: 900; font-size: 0.82rem; margin: 0 4px;">&#9744;</span>
                        </div>
                        <div class="meta-field" style="flex: 1.3;">
                            <span class="meta-lbl">Fecha: (mm/aa):</span>
                            <span class="meta-val" contenteditable="true" style="min-width: 45px; text-align: center;">{{ $mesNum }}</span>
                            <span style="font-weight: 700; margin: 0 2px;">/</span>
                            <span class="meta-val" contenteditable="true" style="min-width: 45px; text-align: center;">{{ $ano }}</span>
                        </div>
                        <div class="meta-field" style="flex: 1.8;">
                            <span class="meta-lbl">Red:</span>
                            <span class="meta-val" contenteditable="true" style="flex: 1; min-width: 100px;">{{ $red }}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Tabla Oficial Página 2 (Filas 41 a 92) -->
            <div class="table-container-flex">
                <table class="table-at2rn">
                    <colgroup>
                        <col class="col-w-0" style="width: {{ $colWidths[0] }};">  <!-- No. -->
                        <col class="col-w-1" style="width: {{ $colWidths[1] }};"> <!-- CONCEPTO -->
                        <col class="col-w-2" style="width: {{ $colWidths[2] }};">  <!-- Auxiliar -->
                        <col class="col-w-3" style="width: {{ $colWidths[3] }};">  <!-- Profesional -->
                        <col class="col-w-4" style="width: {{ $colWidths[4] }};">  <!-- General -->
                        <col class="col-w-5" style="width: {{ $colWidths[5] }};">  <!-- Especialista -->
                        <col class="col-w-6" style="width: {{ $colWidths[6] }};">  <!-- TOTAL -->
                    </colgroup>
                    <thead>
                        <tr>
                            <th rowspan="2" class="th-num th-resizable" data-col="0">
                                No.
                                <div class="col-resizer no-print" data-col="0" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                            <th rowspan="2" class="th-concepto th-resizable" data-col="1">
                                CONCEPTO
                                <div class="col-resizer no-print" data-col="1" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                            <th colspan="2" class="th-group">PERSONAL DE ENFERMERÍA</th>
                            <th colspan="2" class="th-group">MÉDICO</th>
                            <th rowspan="2" class="th-total th-resizable" data-col="6">
                                TOTAL
                            </th>
                        </tr>
                        <tr>
                            <th class="th-sub th-resizable" data-col="2">
                                Auxiliar
                                <div class="col-resizer no-print" data-col="2" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                            <th class="th-sub th-resizable" data-col="3">
                                Profesional
                                <div class="col-resizer no-print" data-col="3" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                            <th class="th-sub th-resizable" data-col="4">
                                General
                                <div class="col-resizer no-print" data-col="4" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                            <th class="th-sub th-resizable" data-col="5">
                                Especialista
                                <div class="col-resizer no-print" data-col="5" title="Arrastrar para ensanchar o reducir"></div>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach($page2Rows as $row)
                            @if($row['header'] ?? false)
                                <tr class="row-etnias-header">
                                    <td colspan="7">{{ $row['label'] }}</td>
                                </tr>
                            @else
                                @php
                                    $lbl = mb_strtolower(trim($row['label'] ?? ''));
                                    $isTotRow = str_starts_with($lbl, 'total') || in_array($lbl, ['total de controles puerperales']);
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

            <!-- Notas al pie y revisión Oficial Hoja 2 -->
            <div class="footer-page-2-notes">
                <div class="etnia-note">
                    1. Etnia: Garífuna (01), Negro Inglés (02), Tolupán (03), Pech(Paya) (04), Misquito(05), Nahoa (06), Lenca (07), Tawaka(Sumo) (08), Maya Chortí (09), Otro(especifique) (96), No Sabe/Ninguno (98)
                </div>
                <div class="bottom-rev">
                    <span>Rev. Mayo 2025</span>
                    <span>C-3: INFORME MENSUAL DE ATENCIONES AMBULATORIAS (AT2-R) • Página 2 de 2</span>
                </div>
            </div>
        </div>

    </div>

    <!-- Scripts para interactividad, ajustes de formato, arrastrar logo y guardado persistente -->
    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script>
        // Cambiar pestañas del panel de formato
        function switchDrawerTab(tabId) {
            $('.drawer-tab-btn').removeClass('active');
            $('.drawer-tab-content').removeClass('active');
            $(`button[onclick*="${tabId}"]`).addClass('active');
            $('#' + tabId).addClass('active');
        }

        // Disparar selección de archivo para cambio de logo
        function triggerLogoUpload() {
            document.getElementById('logo-file-input').click();
        }

        // Subida y actualización inmediata del logo
        function handleLogoUpload(input) {
            if (!input.files || !input.files[0]) return;
            const file = input.files[0];
            const formData = new FormData();
            formData.append('image', file);
            formData.append('name', 'logo_at2r_' + Date.now());
            formData.append('_token', '{{ csrf_token() }}');

            // Feedback visual
            $('.header-logo-img').css('opacity', '0.4');

            $.ajax({
                url: '{{ route("informes.hora-medico.upload-logo") }}',
                type: 'POST',
                data: formData,
                processData: false,
                contentType: false,
                success: function(response) {
                    $('.header-logo-img').css('opacity', '1');
                    if (response.success) {
                        const newUrl = response.url + '?t=' + new Date().getTime();
                        $('.header-logo-img').attr('src', newUrl);
                        // Guardar preferencia persistente
                        saveSetting('at2r_logo_url', response.url);
                    }
                },
                error: function() {
                    $('.header-logo-img').css('opacity', '1');
                    alert('Error al subir la imagen. Por favor intente con otra imagen.');
                }
            });
        }

        // ─── Control de Tamaño y Posición del Logo ───
        function setLogoSize(val) {
            val = parseInt(val, 10);
            if (isNaN(val)) return;
            val = Math.max(12, Math.min(250, val));
            const sizeStr = val + 'px';
            
            document.documentElement.style.setProperty('--at2r-logo-height', sizeStr);
            $('#lbl-logo-size').text(sizeStr);
            $('#lbl-val-logo-h').text(sizeStr);
            $('#logo-size-range').val(val);
            $('#slider-logo-h-drawer').val(val);
            $('#input-num-logo-h').val(val);
            $('.hud-h').text(sizeStr);
            
            clearTimeout(window._logoSaveTimeout);
            window._logoSaveTimeout = setTimeout(() => {
                saveSetting('at2r_logo_height', sizeStr);
            }, 600);
        }

        function adjustLogoSize(step) {
            const current = parseInt($('#logo-size-range').val(), 10) || 32;
            setLogoSize(current + step);
        }

        function setLogoPosX(val) {
            val = parseInt(val, 10);
            if (isNaN(val)) return;
            const posStr = val + 'px';
            document.documentElement.style.setProperty('--at2r-logo-pos-x', posStr);
            $('#lbl-val-logo-x').text(posStr);
            $('#slider-logo-x').val(val);
            $('#input-num-logo-x').val(val);
            $('.hud-x').text(posStr);

            clearTimeout(window._logoPosXTimeout);
            window._logoPosXTimeout = setTimeout(() => {
                saveSetting('at2r_logo_pos_x', posStr);
            }, 600);
        }

        function setLogoPosY(val) {
            val = parseInt(val, 10);
            if (isNaN(val)) return;
            const posStr = val + 'px';
            document.documentElement.style.setProperty('--at2r-logo-pos-y', posStr);
            $('#lbl-val-logo-y').text(posStr);
            $('#slider-logo-y').val(val);
            $('#input-num-logo-y').val(val);
            $('.hud-y').text(posStr);

            clearTimeout(window._logoPosYTimeout);
            window._logoPosYTimeout = setTimeout(() => {
                saveSetting('at2r_logo_pos_y', posStr);
            }, 600);
        }

        function stepLogoPos(axis, step) {
            if (axis === 'x') {
                const cur = parseInt($('#slider-logo-x').val(), 10) || 0;
                setLogoPosX(cur + step);
            } else {
                const cur = parseInt($('#slider-logo-y').val(), 10) || 0;
                setLogoPosY(cur + step);
            }
        }

        function resetLogoPosition() {
            setLogoPosX(0);
            setLogoPosY(0);
        }

        // Mostrar / Ocultar panel de ajustes de formato
        function toggleFormatDrawer() {
            $('#panel-formato-ajustes').slideToggle(180);
        }

        // Actualizar variable CSS y guardar configuración con debounce
        function updateFormatVar(cssVar, settingKey, val, lblId) {
            document.documentElement.style.setProperty(cssVar, val);
            $('#' + lblId).text(val);

            clearTimeout(window['_t_' + settingKey]);
            window['_t_' + settingKey] = setTimeout(() => {
                saveSetting(settingKey, val);
            }, 600);
        }

        // Incrementar o decrementar variable con botones +/-
        function stepFormatVar(cssVar, settingKey, step, lblId, sliderId) {
            const slider = $('#' + sliderId);
            let current = parseFloat(slider.val()) || 0;
            let stepDecimals = (step.toString().split('.')[1] || '').length;
            let nextVal = parseFloat((current + step).toFixed(Math.max(1, stepDecimals)));
            
            const min = parseFloat(slider.attr('min'));
            const max = parseFloat(slider.attr('max'));
            if (nextVal < min) nextVal = min;
            if (nextVal > max) nextVal = max;

            slider.val(nextVal);
            updateFormatVar(cssVar, settingKey, nextVal + 'px', lblId);
        }

        // ─── Calibración Automática por Tamaño de Papel ───
        const PAPER_PRESETS = {
            'oficio9': {
                name: 'Oficio 9 (12.4" / EPSON)',
                width: '8.5in',
                height: '12.4in',
                padding: '3.8px',
                concepto: '9.5px',
                tbody: '9.5px',
                thead: '10.0px',
                subtitle: '9.5px',
                title: '12.0px',
                p2Padding: '0.2px',
                p2Concepto: '8.5px',
                p2Tbody: '8.5px',
                p2Thead: '9.0px',
                p2Subtitle: '9.0px',
                p2Title: '12.0px',
                logoH: 32
            },
            'legal14': {
                name: 'Legal / Oficio Largo (14")',
                width: '8.5in',
                height: '13.75in',
                padding: '5.2px',
                concepto: '11.0px',
                tbody: '11.0px',
                thead: '11.5px',
                subtitle: '11.0px',
                title: '14.0px',
                p2Padding: '0.8px',
                p2Concepto: '10.0px',
                p2Tbody: '10.0px',
                p2Thead: '10.5px',
                p2Subtitle: '10.5px',
                p2Title: '13.0px',
                logoH: 38
            },
            'carta': {
                name: 'Carta / Letter (11")',
                width: '8.5in',
                height: '10.8in',
                padding: '2.4px',
                concepto: '8.2px',
                tbody: '8.2px',
                thead: '8.8px',
                subtitle: '8.4px',
                title: '10.5px',
                p2Padding: '0.05px',
                p2Concepto: '7.5px',
                p2Tbody: '7.5px',
                p2Thead: '8.0px',
                p2Subtitle: '7.8px',
                p2Title: '10.0px',
                logoH: 22
            },
            'a4': {
                name: 'A4 (210 x 297 mm)',
                width: '8.27in',
                height: '11.5in',
                padding: '3.0px',
                concepto: '8.8px',
                tbody: '8.8px',
                thead: '9.2px',
                subtitle: '9.0px',
                title: '11.0px',
                p2Padding: '0.1px',
                p2Concepto: '8.0px',
                p2Tbody: '8.0px',
                p2Thead: '8.5px',
                p2Subtitle: '8.5px',
                p2Title: '11.0px',
                logoH: 26
            }
        };

        function applyPaperPreset(presetKey) {
            const p = PAPER_PRESETS[presetKey] || PAPER_PRESETS['oficio9'];
            
            // Aplicar variables CSS de página
            document.documentElement.style.setProperty('--at2r-page-width', p.width);
            document.documentElement.style.setProperty('--at2r-page-height', p.height);

            // Hoja 1
            updateFormatVar('--at2r-table-padding-y', 'at2r_table_padding_y', p.padding, 'lbl-val-padding');
            $('#slider-padding').val(parseFloat(p.padding));

            updateFormatVar('--at2r-title-size', 'at2r_title_size', p.title, 'lbl-val-title');
            $('#slider-title').val(parseFloat(p.title));

            updateFormatVar('--at2r-subtitle-size', 'at2r_subtitle_size', p.subtitle, 'lbl-val-subtitle');
            $('#slider-subtitle').val(parseFloat(p.subtitle));

            updateFormatVar('--at2r-thead-size', 'at2r_thead_size', p.thead, 'lbl-val-thead');
            $('#slider-thead').val(parseFloat(p.thead));

            updateFormatVar('--at2r-concepto-size', 'at2r_concepto_size', p.concepto, 'lbl-val-concepto');
            $('#slider-concepto').val(parseFloat(p.concepto));

            updateFormatVar('--at2r-tbody-size', 'at2r_tbody_size', p.tbody, 'lbl-val-tbody');
            $('#slider-tbody').val(parseFloat(p.tbody));

            // Hoja 2
            updateFormatVar('--at2r-p2-table-padding-y', 'at2r_p2_table_padding_y', p.p2Padding, 'lbl-val-p2-padding');
            $('#slider-p2-padding').val(parseFloat(p.p2Padding));

            updateFormatVar('--at2r-p2-title-size', 'at2r_p2_title_size', p.p2Title, 'lbl-val-p2-title');
            $('#slider-p2-title').val(parseFloat(p.p2Title));

            updateFormatVar('--at2r-p2-subtitle-size', 'at2r_p2_subtitle_size', p.p2Subtitle, 'lbl-val-p2-subtitle');
            $('#slider-p2-subtitle').val(parseFloat(p.p2Subtitle));

            updateFormatVar('--at2r-p2-thead-size', 'at2r_p2_thead_size', p.p2Thead, 'lbl-val-p2-thead');
            $('#slider-p2-thead').val(parseFloat(p.p2Thead));

            updateFormatVar('--at2r-p2-concepto-size', 'at2r_p2_concepto_size', p.p2Concepto, 'lbl-val-p2-concepto');
            $('#slider-p2-concepto').val(parseFloat(p.p2Concepto));

            updateFormatVar('--at2r-p2-tbody-size', 'at2r_p2_tbody_size', p.p2Tbody, 'lbl-val-p2-tbody');
            $('#slider-p2-tbody').val(parseFloat(p.p2Tbody));

            setLogoSize(p.logoH);

            // Sincronizar select
            $('#select-paper-preset').val(presetKey);

            saveSetting('at2r_paper_preset', presetKey);
            saveSetting('at2r_page_width', p.width);
            saveSetting('at2r_page_height', p.height);
        }

        // Restablecer valores estándar por defecto
        function resetDefaultFormat() {
            applyPaperPreset('oficio9');
        }

        // ─── Gestión de Anchos de Columnas (Redimensión Manual con Cursor) ───
        const DEFAULT_COL_WIDTHS = ['4.2%', '47.8%', '9.6%', '9.6%', '9.6%', '9.6%', '9.6%'];

        function applyColWidths(widths) {
            for (let i = 0; i < widths.length; i++) {
                let w = widths[i];
                if (typeof w === 'number') w = w.toFixed(2) + '%';
                $('.col-w-' + i).css('width', w);
            }
        }

        function resetColWidths() {
            applyColWidths(DEFAULT_COL_WIDTHS);
            saveSetting('at2r_col_widths', JSON.stringify(DEFAULT_COL_WIDTHS));
        }

        // Guardar configuración en la base de datos
        function saveSetting(key, value) {
            $.post('{{ route("informes.hora-medico.save-setting") }}', {
                _token: '{{ csrf_token() }}',
                key: key,
                value: value
            });
        }

        // ─── Funcionalidad Avanzada: Redimensión de Columnas, Logo y Teclado ───
        $(document).ready(function() {
            // ─── Redimensionamiento Interactivo de Columnas con Mouse ───
            let isResizingCol = false;
            let resizeColIdx = null;
            let colStartX = 0;
            let colStartWidths = [];
            let currentTableWidth = 0;

            $(document).on('mousedown', '.col-resizer', function(e) {
                e.stopPropagation();
                e.preventDefault();

                isResizingCol = true;
                resizeColIdx = parseInt($(this).data('col'), 10);
                colStartX = e.clientX;

                const $table = $(this).closest('table');
                currentTableWidth = $table.width() || 1;

                // Capturar anchos actuales en porcentajes
                colStartWidths = [];
                for (let i = 0; i < 7; i++) {
                    const colStyle = $('.col-w-' + i).first()[0].style.width;
                    let w = parseFloat(colStyle);
                    if (isNaN(w) || w <= 0) {
                        w = parseFloat(DEFAULT_COL_WIDTHS[i]);
                    }
                    colStartWidths.push(w);
                }

                $(this).addClass('is-resizing');
                $('body').css('cursor', 'col-resize');
            });

            // ─── Arrastre y Redimensión de Logo ───
            let isDraggingLogo = false;
            let dragStartX, dragStartY, initialPosX, initialPosY;
            let dragTargetBox = null;

            let isResizingLogo = false;
            let resizeHandleType = null;
            let resizeStartX, resizeStartY, initialLogoH;

            // 1. Iniciar arrastre del logo
            $(document).on('mousedown', '.header-logo-box', function(e) {
                if ($(e.target).hasClass('logo-handle') || $(e.target).hasClass('col-resizer')) return;
                
                isDraggingLogo = true;
                dragTargetBox = $(this);
                $('.header-logo-box').addClass('is-selected is-dragging');

                dragStartX = e.clientX;
                dragStartY = e.clientY;

                initialPosX = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--at2r-logo-pos-x')) || 0;
                initialPosY = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--at2r-logo-pos-y')) || 0;

                e.preventDefault();
            });

            // 2. Iniciar redimensionamiento de logo desde cualquiera de sus 8 esquinas
            $(document).on('mousedown', '.logo-handle', function(e) {
                e.stopPropagation();
                e.preventDefault();
                
                isResizingLogo = true;
                resizeHandleType = $(this).data('handle') || 'br';
                resizeStartX = e.clientX;
                resizeStartY = e.clientY;
                initialLogoH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--at2r-logo-height')) || 32;
                
                $('.header-logo-box').addClass('is-selected is-resizing');
            });

            // 3. Movimiento del cursor global
            $(document).on('mousemove', function(e) {
                if (isResizingCol && resizeColIdx !== null) {
                    const deltaX = e.clientX - colStartX;
                    const deltaPercent = (deltaX / currentTableWidth) * 100;
                    
                    const nextColIdx = resizeColIdx < 6 ? resizeColIdx + 1 : null;
                    if (nextColIdx !== null) {
                        const minW = 2.0; // Ancho mínimo 2%
                        let newW1 = colStartWidths[resizeColIdx] + deltaPercent;
                        let newW2 = colStartWidths[nextColIdx] - deltaPercent;

                        if (newW1 >= minW && newW2 >= minW) {
                            let updatedWidths = [...colStartWidths];
                            updatedWidths[resizeColIdx] = newW1;
                            updatedWidths[nextColIdx] = newW2;
                            applyColWidths(updatedWidths);
                        }
                    }
                } else if (isDraggingLogo && dragTargetBox) {
                    const deltaX = e.clientX - dragStartX;
                    const deltaY = e.clientY - dragStartY;

                    const newX = Math.round(initialPosX + deltaX);
                    const newY = Math.round(initialPosY + deltaY);

                    document.documentElement.style.setProperty('--at2r-logo-pos-x', newX + 'px');
                    document.documentElement.style.setProperty('--at2r-logo-pos-y', newY + 'px');
                    $('#lbl-val-logo-x').text(newX + 'px');
                    $('#lbl-val-logo-y').text(newY + 'px');
                    $('#slider-logo-x').val(newX);
                    $('#slider-logo-y').val(newY);
                    $('#input-num-logo-x').val(newX);
                    $('#input-num-logo-y').val(newY);
                    $('.hud-x').text(newX + 'px');
                    $('.hud-y').text(newY + 'px');
                } else if (isResizingLogo) {
                    const deltaX = e.clientX - resizeStartX;
                    const deltaY = e.clientY - resizeStartY;
                    let scaleDelta = 0;

                    if (resizeHandleType === 'br' || resizeHandleType === 'bc') {
                        scaleDelta = deltaY;
                    } else if (resizeHandleType === 'mr') {
                        scaleDelta = deltaX * 0.5;
                    } else if (resizeHandleType === 'tl' || resizeHandleType === 'tc') {
                        scaleDelta = -deltaY;
                    } else if (resizeHandleType === 'ml') {
                        scaleDelta = -deltaX * 0.5;
                    } else if (resizeHandleType === 'tr') {
                        scaleDelta = (-deltaY + deltaX) * 0.5;
                    } else if (resizeHandleType === 'bl') {
                        scaleDelta = (deltaY - deltaX) * 0.5;
                    }

                    const newHeight = Math.max(15, Math.min(220, Math.round(initialLogoH + scaleDelta)));
                    setLogoSize(newHeight);
                }
            });

            // 4. Fin de interacción con mouse
            $(document).on('mouseup', function(e) {
                if (isResizingCol) {
                    isResizingCol = false;
                    resizeColIdx = null;
                    $('.col-resizer').removeClass('is-resizing');
                    $('body').css('cursor', 'default');

                    let finalWidths = [];
                    for (let i = 0; i < 7; i++) {
                        finalWidths.push($('.col-w-' + i).first()[0].style.width);
                    }
                    saveSetting('at2r_col_widths', JSON.stringify(finalWidths));
                }

                if (isDraggingLogo && dragTargetBox) {
                    isDraggingLogo = false;
                    $('.header-logo-box').removeClass('is-dragging');
                    dragTargetBox = null;

                    const finalX = getComputedStyle(document.documentElement).getPropertyValue('--at2r-logo-pos-x').trim();
                    const finalY = getComputedStyle(document.documentElement).getPropertyValue('--at2r-logo-pos-y').trim();

                    saveSetting('at2r_logo_pos_x', finalX);
                    saveSetting('at2r_logo_pos_y', finalY);
                }

                if (isResizingLogo) {
                    isResizingLogo = false;
                    resizeHandleType = null;
                    $('.header-logo-box').removeClass('is-resizing');

                    const finalH = getComputedStyle(document.documentElement).getPropertyValue('--at2r-logo-height').trim();
                    saveSetting('at2r_logo_height', finalH);
                }
            });

            // 5. Clic afuera para deseleccionar logo
            $(document).on('mousedown', function(e) {
                if (!$(e.target).closest('.header-logo-box, .floating-print-controls, #panel-formato-ajustes').length) {
                    $('.header-logo-box').removeClass('is-selected is-dragging is-resizing');
                }
            });

            // 6. Control por Teclado para Logo
            $(document).on('keydown', function(e) {
                if (!$('.header-logo-box.is-selected').length) return;
                if ($(e.target).is('input, textarea, [contenteditable="true"]')) return;

                const step = e.shiftKey ? 5 : 1;
                let curX = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--at2r-logo-pos-x')) || 0;
                let curY = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--at2r-logo-pos-y')) || 0;
                let curH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--at2r-logo-height')) || 32;

                if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    setLogoPosX(curX - step);
                } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    setLogoPosX(curX + step);
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setLogoPosY(curY - step);
                } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setLogoPosY(curY + step);
                } else if (e.key === '+' || e.key === '=') {
                    e.preventDefault();
                    setLogoSize(curH + step);
                } else if (e.key === '-' || e.key === '_') {
                    e.preventDefault();
                    setLogoSize(curH - step);
                } else if (e.key === 'Escape') {
                    $('.header-logo-box').removeClass('is-selected is-dragging is-resizing');
                }
            });

            // 7. Doble clic para cambiar logo directamente
            $(document).on('dblclick', '.header-logo-box', function(e) {
                if ($(e.target).hasClass('logo-handle')) return;
                triggerLogoUpload();
            });

            // 8. Auto-guardado de campos de texto editables en pantalla
            $('[contenteditable="true"]').on('blur', function() {
                const text = $(this).text().trim();
                const fieldIdx = $(this).closest('.meta-field').index();
                const rowIdx = $(this).closest('.meta-row').index();
                
                $('.print-page').each(function() {
                    $(this).find('.meta-row').eq(rowIdx).find('.meta-field').eq(fieldIdx).find('.meta-val').text(text);
                });
            });
        });
    </script>
</body>
</html>
