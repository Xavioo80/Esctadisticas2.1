@extends('layouts.app')

@section('title', 'Informe Mensual AT2-r N - Estadísticas 1.7')

@push('styles')
<style>
  /* ── Título Superior Independiente ── */
  .informe-title-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
    padding: 0 0.25rem;
    flex-shrink: 0;
  }

  .informe-title-box h2 {
    font-size: 1.05rem;
    font-weight: 800;
    color: var(--text-primary);
    margin: 0;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    white-space: nowrap;
  }

  .informe-title-box p {
    font-size: 0.70rem;
    color: var(--text-muted);
    margin: 0.1rem 0 0 0;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    font-weight: 600;
    white-space: nowrap;
  }

  /* ── Barra de Filtros Independiente ── */
  .informe-header-at2rn {
    background: var(--bg-surface);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md, 10px);
    padding: 0.45rem 0.75rem;
    margin-bottom: 8px;
    display: flex;
    align-items: center;
    width: 100%;
    flex-wrap: nowrap !important;
    flex-shrink: 0;
    position: relative;
    z-index: 100;
    overflow: visible !important;
  }

  .filter-form-at2rn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    gap: 0.5rem;
    flex-wrap: nowrap !important;
    margin: 0;
    flex-shrink: 0;
  }

  .filter-left-controls {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    flex-wrap: nowrap !important;
    flex-shrink: 0;
  }

  .filter-group-at2rn {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    flex-wrap: nowrap !important;
    flex-shrink: 0;
  }

  .filter-actions-at2rn {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    flex-wrap: nowrap !important;
    flex-shrink: 0;
  }

  .filter-actions-desktop {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    flex-wrap: nowrap !important;
    flex-shrink: 0;
  }

  .filter-actions-toggle-container {
    display: none;
    position: relative;
    align-items: center;
    flex-shrink: 0;
  }

  @media (max-width: 1240px) {
    .filter-actions-desktop {
      display: none !important;
    }
    .filter-actions-toggle-container {
      display: inline-flex !important;
    }
  }

  .actions-popover {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 9999 !important;
    min-width: 250px;
    width: 260px;
    background: var(--bg-surface, #1e293b);
    border: 1px solid var(--border-color, #334155);
    border-radius: var(--radius-md, 10px);
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4);
    padding: 10px;
    backdrop-filter: blur(8px);
  }

  .actions-popover-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.78rem;
    font-weight: 800;
    color: var(--text-primary, #f8fafc);
    margin-bottom: 8px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--border-color, #334155);
  }

  .actions-popover-grid {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .action-menu-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 6px 8px;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 6px;
    color: var(--text-primary, #f8fafc);
    text-decoration: none;
    cursor: pointer;
    text-align: left;
    transition: all 0.15s ease;
  }

  .action-menu-item:hover {
    background: var(--bg-subtle, rgba(255, 255, 255, 0.05));
    border-color: var(--border-color, #334155);
    color: var(--text-primary, #f8fafc);
  }

  [data-theme="light"] .action-menu-item:hover {
    background: #f1f5f9;
    border-color: #e2e8f0;
  }

  .action-menu-icon {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.85rem;
    flex-shrink: 0;
  }

  .action-menu-text {
    display: flex;
    flex-direction: column;
    line-height: 1.15;
  }

  .action-menu-text strong {
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .action-menu-text small {
    font-size: 0.65rem;
    color: var(--text-muted);
  }

  .filter-divider-at2rn {
    height: 18px;
    width: 1px;
    background: var(--border-color);
    flex-shrink: 0;
    margin: 0 2px;
  }

  /* ── Select2 Múltiple para Selección de Años ── */
  .ano-select2-container {
    width: auto;
    min-width: 75px;
    max-width: 160px;
    flex-shrink: 0;
  }

  .ano-select2-container .select2-container {
    width: auto !important;
    min-width: 75px !important;
  }

  .ano-select2-container .select2-container--default .select2-selection--multiple {
    display: inline-flex !important;
    align-items: center !important;
    min-height: 30px !important;
    height: 30px !important;
    max-height: 30px !important;
    width: auto !important;
    min-width: 75px !important;
    padding: 0 4px !important;
    box-sizing: border-box !important;
    background-color: var(--input-bg, #111827) !important;
    border: 1px solid var(--border-color, #334155) !important;
    border-radius: var(--radius-sm, 6px) !important;
    transition: border-color 0.2s, box-shadow 0.2s;
  }

  .ano-select2-container .select2-container--default.select2-container--focus .select2-selection--multiple {
    border-color: var(--primary, #3b82f6) !important;
    box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2) !important;
  }

  .ano-select2-container .select2-container--default .select2-selection--multiple .select2-selection__rendered {
    display: inline-flex !important;
    flex-direction: row !important;
    flex-wrap: nowrap !important;
    align-items: center !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
    padding: 0 !important;
    margin: 0 !important;
    gap: 3px !important;
    scrollbar-width: none !important;
  }
  .ano-select2-container .select2-container--default .select2-selection--multiple .select2-selection__rendered::-webkit-scrollbar {
    display: none !important;
  }

  .ano-select2-container .select2-container--default .select2-selection--multiple .select2-selection__choice {
    display: inline-flex !important;
    align-items: center !important;
    flex-shrink: 0 !important;
    margin: 0 !important;
    padding: 1px 5px !important;
    font-size: 0.75rem !important;
    font-weight: 700 !important;
    border-radius: 4px !important;
    white-space: nowrap !important;
    gap: 3px !important;
    background-color: rgba(36, 48, 73, 0.9) !important;
    border: 1px solid rgba(59, 77, 113, 0.9) !important;
    color: #f8fafc !important;
    height: 20px !important;
    line-height: 1 !important;
  }

  [data-theme="light"] .ano-select2-container .select2-container--default .select2-selection--multiple .select2-selection__choice {
    background-color: #e0e7ff !important;
    border: 1px solid #c7d2fe !important;
    color: #1e3a8a !important;
  }

  .ano-select2-container .select2-container--default .select2-selection--multiple .select2-selection__choice__remove {
    position: static !important;
    margin: 0 !important;
    padding: 0 !important;
    color: #94a3b8 !important;
    font-weight: 700 !important;
    font-size: 0.80rem !important;
    line-height: 1 !important;
    border: none !important;
    background: transparent !important;
    cursor: pointer !important;
  }

  .ano-select2-container .select2-container--default .select2-selection--multiple .select2-selection__choice__remove:hover {
    color: #ef4444 !important;
  }

  .ano-select2-container .select2-container--default .select2-search--inline {
    margin: 0 !important;
    padding: 0 !important;
    height: 22px !important;
  }

  .ano-select2-container .select2-container--default .select2-search--inline .select2-search__field {
    height: 22px !important;
    margin: 0 !important;
    padding: 0 2px !important;
    font-size: 0.72rem !important;
    color: var(--text-primary, #f8fafc) !important;
    width: 0.75em !important;
    min-width: 0 !important;
  }

  /* ── Dropdown Popover para Filtro por Fechas ── */
  .date-dropdown-container {
    position: relative;
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
  }

  .btn-filter-date {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 30px;
    padding: 0 8px;
    font-size: 0.75rem;
    font-weight: 700;
    border-radius: var(--radius-sm, 6px);
    background-color: var(--input-bg, #111827);
    border: 1px solid var(--border-color, #334155);
    color: var(--text-primary, #f8fafc);
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.2s ease;
  }

  .btn-filter-date:hover {
    border-color: var(--primary, #3b82f6);
    color: var(--primary, #3b82f6);
  }

  .btn-filter-date.active-date-filter {
    background-color: rgba(59, 130, 246, 0.15);
    border-color: var(--primary, #3b82f6);
    color: #60a5fa;
    box-shadow: 0 0 0 1px rgba(59, 130, 246, 0.3);
  }

  [data-theme="light"] .btn-filter-date.active-date-filter {
    background-color: #eff6ff;
    border-color: #3b82f6;
    color: #1d4ed8;
  }

  .date-filter-popover {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 9999 !important;
    min-width: 290px;
    width: 300px;
    background: var(--bg-surface, #1e293b);
    border: 1px solid var(--border-color, #334155);
    border-radius: var(--radius-md, 10px);
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4);
    padding: 12px;
    backdrop-filter: blur(8px);
  }

  .date-popover-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.8rem;
    font-weight: 800;
    color: var(--text-primary, #f8fafc);
    margin-bottom: 10px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--border-color, #334155);
  }

  .btn-close-popover {
    background: transparent;
    border: none;
    color: var(--text-muted, #94a3b8);
    cursor: pointer;
    font-size: 1.1rem;
    line-height: 1;
    padding: 2px 4px;
    border-radius: 4px;
  }

  .btn-close-popover:hover {
    color: #ef4444;
  }

  .date-input-group {
    margin-bottom: 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .date-input-group label {
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--text-muted, #94a3b8);
    display: flex;
    align-items: center;
    gap: 4px;
    margin: 0;
  }

  .date-picker-input {
    height: 32px;
    background-color: var(--input-bg, #111827) !important;
    border: 1px solid var(--border-color, #334155) !important;
    border-radius: var(--radius-sm, 6px) !important;
    color: var(--text-primary, #f8fafc) !important;
    font-size: 0.8rem !important;
    font-weight: 600 !important;
    padding: 4px 8px !important;
    width: 100% !important;
    outline: none !important;
    color-scheme: dark;
  }

  [data-theme="light"] .date-picker-input {
    color-scheme: light;
  }

  .date-picker-input:focus {
    border-color: var(--primary, #3b82f6) !important;
    box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2) !important;
  }

  .date-quick-actions {
    display: flex;
    gap: 6px;
    margin-bottom: 12px;
  }

  .btn-date-quick {
    flex: 1;
    height: 24px;
    font-size: 0.7rem;
    font-weight: 700;
    background: var(--bg-subtle, rgba(255, 255, 255, 0.05));
    border: 1px solid var(--border-color, #334155);
    border-radius: 4px;
    color: var(--text-secondary, #cbd5e1);
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .btn-date-quick:hover {
    background: var(--primary, #3b82f6);
    color: #ffffff;
    border-color: var(--primary, #3b82f6);
  }

  .date-popover-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 8px;
    border-top: 1px solid var(--border-color, #334155);
  }

  .filter-select-sm {
    height: 30px !important;
    font-size: 0.75rem !important;
    padding: 0 6px !important;
  }

  .manual-input {
    width: 58px;
    height: 24px;
    background: var(--input-bg, #111827);
    color: var(--text-primary, #f8fafc);
    border: 1px solid var(--border-color, #334155);
    border-radius: var(--radius-sm, 4px);
    font-weight: 700;
    font-size: 0.8rem;
    text-align: center;
    transition: all 0.2s ease-in-out;
  }
  .manual-input:focus {
    border-color: var(--primary, #3b82f6) !important;
    background: var(--bg-surface, #1e293b) !important;
    outline: none;
    box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.3) !important;
  }
  [data-theme="light"] .manual-input {
    background: #ffffff;
    color: #0f172a;
    border-color: #cbd5e1;
  }
  [data-theme="light"] .manual-input:focus {
    background: #f8fafc !important;
    border-color: #3b82f6 !important;
  }

  /* ── Tabla AT2-r N con Sticky Header Sólido y Z-Index Robusto ── */
  #at2rTable {
    border-collapse: separate !important;
    border-spacing: 0 !important;
    table-layout: fixed !important;
    width: 100% !important;
    margin: 0 !important;
    background-color: var(--bg-surface) !important;
  }

  #at2rTable th,
  #at2rTable td {
    border: 1px solid var(--border-color) !important;
    background-clip: padding-box !important;
    box-sizing: border-box;
  }

  /* thead sticky completo y 100% opaco */
  #at2rTable thead {
    position: sticky !important;
    top: 0 !important;
    z-index: 50 !important;
  }

  #at2rTable thead th {
    background-color: var(--bg-surface) !important;
    background: var(--bg-surface) !important;
    color: var(--text-primary) !important;
    opacity: 1 !important;
    font-size: 0.72rem !important;
    font-weight: 800 !important;
    height: 24px !important;
    line-height: 24px !important;
    padding: 0 4px !important;
    text-align: center !important;
  }

  #at2rTable thead tr:nth-child(1) th {
    position: sticky !important;
    top: 0 !important;
    z-index: 50 !important;
    background-color: var(--bg-surface) !important;
  }

  #at2rTable thead tr:nth-child(2) th {
    position: sticky !important;
    top: 24px !important;
    z-index: 49 !important;
    background-color: var(--bg-subtle) !important;
    color: var(--text-secondary) !important;
    font-size: 0.68rem !important;
    font-weight: 700 !important;
    height: 22px !important;
    line-height: 22px !important;
    padding: 0 2px !important;
  }

  /* ── Columnas Congeladas (Sticky N° y Concepto) ── */
  .sticky-col-num {
    position: sticky !important;
    left: 0 !important;
    z-index: 20 !important;
    width: 36px !important;
    min-width: 34px !important;
    max-width: 38px !important;
    text-align: center !important;
    background-color: var(--bg-surface) !important;
    color: var(--text-muted) !important;
    font-weight: 700 !important;
    font-size: 0.72rem !important;
    border-right: 1px solid var(--border-color) !important;
  }
  thead .sticky-col-num,
  #at2rTable thead th.sticky-col-num {
    z-index: 70 !important;
    background-color: var(--bg-surface) !important;
    color: var(--text-primary) !important;
  }

  .sticky-col-first {
    position: sticky !important;
    left: 36px !important;
    z-index: 20 !important;
    width: 210px !important;
    min-width: 190px !important;
    background-color: var(--bg-surface) !important;
    color: var(--text-primary) !important;
    text-align: left !important;
    padding: 2px 6px !important;
    font-size: 0.72rem !important;
    font-weight: 600 !important;
    line-height: 1.15 !important;
    white-space: normal !important;
    word-break: break-word !important;
    border-right: 1px solid var(--border-color) !important;
  }
  thead .sticky-col-first,
  #at2rTable thead th.sticky-col-first {
    z-index: 70 !important;
    background-color: var(--bg-surface) !important;
    color: var(--text-primary) !important;
    font-size: 0.72rem !important;
    font-weight: 800 !important;
    padding-left: 6px !important;
  }

  /* ── HOVER EXCLUSIVO POR CELDA: Resalta únicamente la celda activa sin desplazar celdas sticky ── */
  #at2rTable tbody td:hover {
    background-color: rgba(59, 130, 246, 0.22) !important;
    box-shadow: inset 0 0 0 2px #3b82f6 !important;
    position: relative !important;
    z-index: 35 !important;
  }
  #at2rTable tbody td.sticky-col-num:hover {
    position: sticky !important;
    left: 0 !important;
    background-color: rgba(30, 58, 138, 0.65) !important;
    box-shadow: inset 0 0 0 2px #3b82f6 !important;
    color: #93c5fd !important;
    z-index: 36 !important;
  }
  #at2rTable tbody td.sticky-col-first:hover {
    position: sticky !important;
    left: 36px !important;
    text-align: left !important;
    padding-left: 10px !important;
    padding-right: 6px !important;
    background-color: rgba(30, 58, 138, 0.65) !important;
    box-shadow: inset 0 0 0 2px #3b82f6 !important;
    color: #93c5fd !important;
    z-index: 36 !important;
  }
  #at2rTable tbody td.col-total:hover {
    background-color: rgba(59, 130, 246, 0.35) !important;
    box-shadow: inset 0 0 0 2px #3b82f6 !important;
    z-index: 35 !important;
  }

  /* Hover de celda en modo claro */
  [data-theme="light"] #at2rTable tbody td:hover {
    background-color: rgba(37, 99, 235, 0.14) !important;
    box-shadow: inset 0 0 0 2px #2563eb !important;
    position: relative !important;
    z-index: 35 !important;
  }
  [data-theme="light"] #at2rTable tbody td.sticky-col-num:hover {
    position: sticky !important;
    left: 0 !important;
    background-color: rgba(219, 234, 254, 0.95) !important;
    box-shadow: inset 0 0 0 2px #2563eb !important;
    color: #1d4ed8 !important;
    z-index: 36 !important;
  }
  [data-theme="light"] #at2rTable tbody td.sticky-col-first:hover {
    position: sticky !important;
    left: 36px !important;
    text-align: left !important;
    padding-left: 10px !important;
    padding-right: 6px !important;
    background-color: rgba(219, 234, 254, 0.95) !important;
    box-shadow: inset 0 0 0 2px #2563eb !important;
    color: #1d4ed8 !important;
    z-index: 36 !important;
  }
  [data-theme="light"] #at2rTable tbody td.col-total:hover {
    background-color: rgba(191, 219, 254, 0.95) !important;
    box-shadow: inset 0 0 0 2px #2563eb !important;
    z-index: 35 !important;
  }

  #at2rTable tbody td {
    height: 24px !important;
    line-height: 24px !important;
    font-size: 0.90rem !important;
    font-weight: 400 !important;
    font-variant-numeric: tabular-nums;
    text-align: center !important;
    vertical-align: middle !important;
    padding: 0 !important;
    background-color: var(--bg-surface);
    color: var(--text-primary);
  }

  /* Asegurar alineación a la izquierda y espaciado correcto para Conceptos */
  #at2rTable tbody td.sticky-col-first,
  #at2rTable thead th.sticky-col-first {
    text-align: left !important;
    padding-left: 8px !important;
    padding-right: 6px !important;
  }

  #at2rTable tbody td.cell-clickable {
    color: var(--color-primary, #0284c7) !important;
    font-weight: 500 !important;
    cursor: pointer;
  }
  [data-theme="dark"] #at2rTable tbody td.cell-clickable {
    color: #38bdf8 !important;
    font-weight: 500 !important;
  }

  #at2rTable .col-total {
    font-size: 0.90rem !important;
    font-weight: 700 !important;
    background-color: var(--bg-subtle) !important;
  }

  /* ── FILAS DE TOTALES (row-total-highlight): Sin recuadro ni resaltado invasivo ── */
  #at2rTable tbody tr.row-total-highlight td {
    background-color: var(--bg-surface) !important;
    color: var(--text-primary) !important;
    font-weight: 700 !important;
    box-shadow: none !important;
  }
  #at2rTable tbody tr.row-total-highlight td:first-child,
  #at2rTable tbody tr.row-total-highlight td.sticky-col-num {
    background-color: var(--bg-surface) !important;
    box-shadow: none !important;
  }
  #at2rTable tbody tr.row-total-highlight td.sticky-col-first {
    background-color: var(--bg-surface) !important;
    color: var(--text-primary) !important;
    font-weight: 800 !important;
    box-shadow: none !important;
    text-align: left !important;
    padding-left: 8px !important;
  }
  #at2rTable tbody tr.row-total-highlight td.col-total {
    background-color: var(--bg-subtle) !important;
    color: var(--text-primary) !important;
    font-weight: 800 !important;
    box-shadow: none !important;
  }

  /* Modo claro para row-total-highlight */
  [data-theme="light"] #at2rTable tbody tr.row-total-highlight td {
    background-color: #ffffff !important;
    color: var(--text-primary) !important;
    box-shadow: none !important;
  }
  [data-theme="light"] #at2rTable tbody tr.row-total-highlight td:first-child,
  [data-theme="light"] #at2rTable tbody tr.row-total-highlight td.sticky-col-num {
    background-color: #ffffff !important;
    box-shadow: none !important;
  }
  [data-theme="light"] #at2rTable tbody tr.row-total-highlight td.sticky-col-first {
    background-color: #ffffff !important;
    color: var(--text-primary) !important;
    box-shadow: none !important;
    text-align: left !important;
    padding-left: 8px !important;
  }
  [data-theme="light"] #at2rTable tbody tr.row-total-highlight td.col-total {
    background-color: #f8fafc !important;
    color: var(--text-primary) !important;
    box-shadow: none !important;
  }

  /* ── MORBILIDAD SUMMARY BOX ── */
  .morb-summary-box,
  .morb-summary-box-compact {
    border: 1.5px solid #3b82f6 !important;
  }
  .morb-summary-box:hover,
  .morb-summary-box-compact:hover {
    border-color: #60a5fa !important;
    box-shadow: 0 0 10px rgba(59, 130, 246, 0.4) !important;
  }
  [data-theme="light"] .morb-summary-box,
  [data-theme="light"] .morb-summary-box-compact {
    border: 1.5px solid #2563eb !important;
  }
  [data-theme="light"] .morb-summary-box:hover,
  [data-theme="light"] .morb-summary-box-compact:hover {
    border-color: #1d4ed8 !important;
    box-shadow: 0 0 10px rgba(37, 99, 235, 0.3) !important;
  }
</style>
@endpush

@section('content')
<div style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column; overflow: hidden;">
    <!-- Barra de Filtros Independiente (1 sola fila limpia: Título + Filtros + Botones) -->
    <div class="informe-header-at2rn no-print" style="margin-bottom: 8px;">
        <form id="filter-form" class="filter-form-at2rn" action="{{ route('informes.at2r-n') }}" method="GET">
            <!-- 1. Título e Ícono Oficial (Sin subtítulo) -->
            <div style="display: flex; align-items: center; gap: 0.45rem; flex-shrink: 0; margin-right: 0.25rem;">
                <i class="bi bi-card-checklist text-primary" style="font-size: 1.15rem;"></i>
                <span style="font-size: 0.95rem; font-weight: 800; color: var(--text-primary); margin: 0; white-space: nowrap; letter-spacing: -0.01em;">
                    Informe AT2-r N
                </span>
            </div>

            <div style="height: 20px; width: 1px; background: var(--border-color); flex-shrink: 0; margin: 0 2px;"></div>

            <div class="filter-left-controls">
                <!-- Grupo 1: Tiempo (Años, Rango, Mes, Fechas) -->
                <div class="filter-group-at2rn">
                    <!-- 1. Multi-select de Años con Select2 -->
                    <div class="ano-select2-container">
                        <select name="anos[]" id="selectAnos" class="form-control select2-anos" multiple="multiple" data-placeholder="AÑOS" style="width: 100%;">
                            @foreach($anos as $a)
                                <option value="{{ $a }}" {{ in_array($a, $anosSeleccionados) ? 'selected' : '' }}>{{ $a }}</option>
                            @endforeach
                        </select>
                    </div>

                    <!-- 2. Select de Rango / Período (Anual, Semestres, Trimestres) -->
                    <div style="width: 135px; flex-shrink: 0;">
                        <select name="rango" id="selectRango" class="filter-select filter-select-sm w-full" style="font-weight: 600;">
                            <option value="">RANGO / PERÍODO</option>
                            <option value="ANUAL" {{ $isRango && $rangoSeleccionado === 'ANUAL' ? 'selected' : '' }}>🌟 TODO EL AÑO</option>
                            <option value="S1" {{ $isRango && $rangoSeleccionado === 'S1' ? 'selected' : '' }}>⚡ I SEMESTRE</option>
                            <option value="S2" {{ $isRango && $rangoSeleccionado === 'S2' ? 'selected' : '' }}>⚡ II SEMESTRE</option>
                            <option value="T1" {{ $isRango && $rangoSeleccionado === 'T1' ? 'selected' : '' }}>🔹 I TRIMESTRE</option>
                            <option value="T2" {{ $isRango && $rangoSeleccionado === 'T2' ? 'selected' : '' }}>🔹 II TRIMESTRE</option>
                            <option value="T3" {{ $isRango && $rangoSeleccionado === 'T3' ? 'selected' : '' }}>🔹 III TRIMESTRE</option>
                            <option value="T4" {{ $isRango && $rangoSeleccionado === 'T4' ? 'selected' : '' }}>🔹 IV TRIMESTRE</option>
                        </select>
                    </div>

                    <!-- 3. Select de Meses Individuales (un poco más ancho para nombres completos) -->
                    <div style="width: 108px; flex-shrink: 0;">
                        <select name="mes" id="selectMes" class="filter-select filter-select-sm w-full" style="font-weight: 600;">
                            <option value="">MES</option>
                            @php
                                $todosMeses = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
                            @endphp
                            @foreach($todosMeses as $m)
                                <option value="{{ $m }}" {{ !$isRango && !$isFecha && $mesSeleccionado === $m ? 'selected' : '' }}>{{ ucfirst(strtolower($m)) }}</option>
                            @endforeach
                        </select>
                    </div>

                    <!-- 4. Botón y Popover para Selección por Rango de Fechas o Fecha Específica -->
                    <div class="date-dropdown-container">
                        <button type="button" id="btnDateFilter" class="btn-filter-date {{ $isFecha ? 'active-date-filter' : '' }}" title="Seleccionar por rango de fechas o fecha específica">
                            <i class="bi bi-calendar-range text-primary"></i>
                            <span id="dateFilterLabel">
                                @if($isFecha)
                                    @if($fechaInicio && $fechaFin)
                                        @if($fechaInicio === $fechaFin)
                                            📅 {{ date('d/m/y', strtotime($fechaInicio)) }}
                                        @else
                                            📅 {{ date('d/m', strtotime($fechaInicio)) }} - {{ date('d/m/y', strtotime($fechaFin)) }}
                                        @endif
                                    @elseif($fechaInicio)
                                        📅 &ge; {{ date('d/m/y', strtotime($fechaInicio)) }}
                                    @elseif($fechaFin)
                                        📅 &le; {{ date('d/m/y', strtotime($fechaFin)) }}
                                    @endif
                                @else
                                    FECHAS
                                @endif
                            </span>
                            <i class="bi bi-chevron-down" style="font-size: 0.65rem; opacity: 0.7;"></i>
                        </button>

                        <!-- Popover Dropdown -->
                        <div id="dateFilterPopover" class="date-filter-popover" style="display: none;">
                            <div class="date-popover-header">
                                <span><i class="bi bi-calendar3 text-primary me-1"></i> Selección por Fechas</span>
                                <button type="button" class="btn-close-popover" id="btnCloseDatePopover" title="Cerrar"><i class="bi bi-x-lg"></i></button>
                            </div>
                            <div class="date-popover-body">
                                <div class="date-input-group">
                                    <label for="fecha_inicio"><i class="bi bi-calendar-event"></i> Fecha Inicial:</label>
                                    <input type="date" name="fecha_inicio" id="fecha_inicio" class="form-control date-picker-input" value="{{ $fechaInicio ?? '' }}">
                                </div>
                                <div class="date-input-group">
                                    <label for="fecha_fin"><i class="bi bi-calendar-check"></i> Fecha Final:</label>
                                    <input type="date" name="fecha_fin" id="fecha_fin" class="form-control date-picker-input" value="{{ $fechaFin ?? '' }}">
                                </div>
                                <div class="date-quick-actions">
                                    <button type="button" class="btn-date-quick" id="btnQuickHoy">Hoy</button>
                                    <button type="button" class="btn-date-quick" id="btnQuickAyer">Ayer</button>
                                    <button type="button" class="btn-date-quick" id="btnQuickMesActual">Mes Actual</button>
                                </div>
                            </div>
                            <div class="date-popover-footer">
                                <button type="button" class="btn btn-sm btn-subtle-secondary" id="btnClearDates" style="height: 28px; font-size: 0.75rem; font-weight: 700; padding: 0 10px;">
                                    <i class="bi bi-trash3"></i> Limpiar
                                </button>
                                <button type="button" class="btn btn-sm btn-primary" id="btnApplyDates" style="height: 28px; font-size: 0.75rem; font-weight: 700; padding: 0 12px;">
                                    <i class="bi bi-check2"></i> Aplicar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Separador -->
                <div class="filter-divider-at2rn"></div>

                <!-- Grupo 2: Filtros Clínicos (Profesión, Médico, Sexo, Jornada) -->
                <div class="filter-group-at2rn">
                    <div style="width: 130px; flex-shrink: 0;">
                        <select name="prof" class="filter-select filter-select-sm w-full ajax-filter" style="font-weight: 600;">
                            <option value="TODAS">PROFESIÓN</option>
                            <option value="SOLO_AT2RN" {{ in_array($profFilter, ['SOLO_AT2RN', 'CONJUNTO_AT2R', 'CLINICOS', 'GENERALES_LICENCIADAS_AUXILIARES_ESPECIALISTAS']) ? 'selected' : '' }}>
                                🩺 GENERALES, LICENCIADAS, AUXILIARES Y ESPECIALISTAS
                            </option>
                            <optgroup label="── PROFESIONES INDIVIDUALES ──">
                                @foreach($profesiones as $p)
                                    <option value="{{ $p }}" {{ $p == $profFilter ? 'selected' : '' }}>{{ $p }}</option>
                                @endforeach
                            </optgroup>
                        </select>
                    </div>
                    <!-- Filtros de Médico y Sexo ocultos a petición -->
                    <div style="display: none;">
                        <select name="medico" class="filter-select filter-select-sm w-full ajax-filter">
                            <option value="TODOS">MÉDICO</option>
                            @foreach($nombresMedicos as $nm)
                                <option value="{{ $nm }}" {{ $nm == $medicoFilter ? 'selected' : '' }}>{{ $nm }}</option>
                            @endforeach
                        </select>
                    </div>
                    <div style="display: none;">
                        <select name="sexo" class="filter-select filter-select-sm w-full ajax-filter">
                            <option value="AMBOS">SEXO</option>
                            <option value="M" {{ $sexoFilter == 'M' ? 'selected' : '' }}>MUJER</option>
                            <option value="H" {{ $sexoFilter == 'H' ? 'selected' : '' }}>HOMBRE</option>
                        </select>
                    </div>
                    <div style="width: 82px; flex-shrink: 0;">
                        <select name="jornada" class="filter-select filter-select-sm w-full ajax-filter">
                            <option value="TODAS">JORNADA</option>
                            @foreach($jornadas as $j)
                                <option value="{{ $j }}" {{ $j == $jornada ? 'selected' : '' }}>{{ $j }}</option>
                            @endforeach
                        </select>
                    </div>
                </div>
            </div>

            <!-- Grupo 3: Botones de Acción (Desktop Completo + Toggle Compacto en Pantallas Pequeñas) -->
            <div class="filter-actions-at2rn">
                <!-- 1. Versión Desktop Completa (>= 1240px) -->
                <div class="filter-actions-desktop">
                    <button type="button" class="btn btn-sm btn-subtle-primary" onclick="abrirModalComparacion()" title="Auditoría y Comparación Cruzada (AT2-R, Morbilidad, TRANS-2 y AT1)" style="height: 30px; font-weight: 700; font-size: 0.72rem; display: inline-flex; align-items: center; gap: 3px; padding: 0 8px; white-space: nowrap;">
                        <i class="bi bi-diagram-3-fill"></i> Comparar
                    </button>
                    <button type="button" id="btn-refresh-report" class="btn-action-fullscreen" title="Actualizar datos" style="width: 30px; height: 30px;">
                        <i class="bi bi-arrow-clockwise"></i>
                    </button>
                    <button type="button" id="toggle-fullscreen" class="btn-action-fullscreen" title="Pantalla Completa" style="width: 30px; height: 30px;">
                        <i class="bi bi-arrows-fullscreen" id="fullScreenIcon"></i>
                    </button>
                    <button type="button" onclick="imprimirReporteOficio()" class="btn-action-print" title="Imprimir Informe (Oficio 2 Páginas)" style="width: 30px; height: 30px;">
                        <i class="bi bi-printer"></i>
                    </button>
                    <a href="{{ route('informes.at2r-n.audit', request()->all()) }}" target="_blank" class="btn-action-audit" title="Auditar Discrepancias" style="width: 30px; height: 30px;">
                        <i class="bi bi-search-heart"></i>
                    </a>
                    <a href="{{ route('informes.at2r-n.export', request()->all()) }}" class="btn-action-excel" title="Exportar Excel" style="width: 30px; height: 30px;">
                        <i class="bi bi-file-earmark-excel-fill"></i>
                    </a>
                </div>

                <!-- 2. Versión Toggle Compacto (< 1240px) -->
                <div class="filter-actions-toggle-container">
                    <button type="button" id="btnToggleActions" class="btn-filter-date" title="Más opciones y acciones" style="padding: 0 8px; height: 30px; gap: 5px;">
                        <i class="bi bi-grid-3x3-gap-fill text-primary" style="font-size: 0.85rem;"></i>
                        <span style="font-size: 0.72rem; font-weight: 700;">ACCIONES</span>
                        <i class="bi bi-chevron-down" style="font-size: 0.62rem; opacity: 0.7;"></i>
                    </button>

                    <div id="actionsPopover" class="actions-popover" style="display: none;">
                        <div class="actions-popover-header">
                            <span><i class="bi bi-grid-fill text-primary me-1"></i> Acciones del Informe</span>
                            <button type="button" class="btn-close-popover" id="btnCloseActionsPopover" title="Cerrar"><i class="bi bi-x-lg"></i></button>
                        </div>
                        <div class="actions-popover-grid">
                            <button type="button" class="action-menu-item" onclick="abrirModalComparacion(); $('#actionsPopover').hide();">
                                <span class="action-menu-icon" style="background: rgba(59, 130, 246, 0.15); color: #3b82f6;"><i class="bi bi-diagram-3-fill"></i></span>
                                <div class="action-menu-text">
                                    <strong>Comparar</strong>
                                    <small>Auditoría cruzada y conciliación</small>
                                </div>
                            </button>
                            <button type="button" class="action-menu-item" onclick="refreshReport(); $('#actionsPopover').hide();">
                                <span class="action-menu-icon" style="background: rgba(148, 163, 184, 0.15); color: #94a3b8;"><i class="bi bi-arrow-clockwise"></i></span>
                                <div class="action-menu-text">
                                    <strong>Actualizar Datos</strong>
                                    <small>Recargar informe vía AJAX</small>
                                </div>
                            </button>
                            <button type="button" class="action-menu-item" onclick="$('#toggle-fullscreen').trigger('click'); $('#actionsPopover').hide();">
                                <span class="action-menu-icon" style="background: rgba(99, 102, 241, 0.15); color: #818cf8;"><i class="bi bi-arrows-fullscreen"></i></span>
                                <div class="action-menu-text">
                                    <strong>Pantalla Completa</strong>
                                    <small>Maximizar espacio de visualización</small>
                                </div>
                            </button>
                            <button type="button" class="action-menu-item" onclick="imprimirReporteOficio(); $('#actionsPopover').hide();">
                                <span class="action-menu-icon" style="background: rgba(71, 85, 105, 0.2); color: #cbd5e1;"><i class="bi bi-printer"></i></span>
                                <div class="action-menu-text">
                                    <strong>Imprimir Informe</strong>
                                    <small>Vista oficial Oficio 2 páginas</small>
                                </div>
                            </button>
                            <a href="{{ route('informes.at2r-n.audit', request()->all()) }}" target="_blank" class="action-menu-item" onclick="$('#actionsPopover').hide();">
                                <span class="action-menu-icon" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b;"><i class="bi bi-search-heart"></i></span>
                                <div class="action-menu-text">
                                    <strong>Auditar Discrepancias</strong>
                                    <small>Revisar inconsistencias y morbilidad</small>
                                </div>
                            </a>
                            <a href="{{ route('informes.at2r-n.export', request()->all()) }}" class="action-menu-item" onclick="$('#actionsPopover').hide();">
                                <span class="action-menu-icon" style="background: rgba(16, 185, 129, 0.15); color: #10b981;"><i class="bi bi-file-earmark-excel-fill"></i></span>
                                <div class="action-menu-text">
                                    <strong>Exportar Excel</strong>
                                    <small>Descargar archivo en .xlsx</small>
                                </div>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </form>
    </div>

    <!-- Centered Card Container -->
    <div class="informe-container-centered" style="flex: 1 1 0%; min-height: 0;">
        <div class="informe-card-centered">
            <!-- Dynamic Content Area -->
            <div id="dynamic-content" style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; position: relative;">
                <!-- Loading Overlay -->
                <div id="table-loader" style="display: none; position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: var(--bg-surface); opacity: 0.8; z-index: 1000; align-items: center; justify-content: center;">
                    <div class="spinner-border text-primary" role="status">
                        <span class="sr-only">Cargando...</span>
                    </div>
                </div>

                @include('informes.at2r_n_content')
            </div>
        </div>
    </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/js/select2.min.js"></script>
<script>
        document.addEventListener('DOMContentLoaded', function () {

            // Inicializar Select2 Múltiple para Años
            const $selectAnos = $('#selectAnos');
            if ($selectAnos.length) {
                $selectAnos.select2({
                    placeholder: 'AÑOS',
                    width: 'auto',
                    closeOnSelect: false
                });

                $selectAnos.on('change', function () {
                    const vals = $(this).val();
                    if (!vals || vals.length === 0) {
                        return; // Evitar disparar sin años
                    }
                    refreshReport();
                });
            }

            // Exclusividad Mutua: Rango / Período vs Mes vs Fechas
            const $selectRango = $('#selectRango');
            const $selectMes = $('#selectMes');
            const $btnDateFilter = $('#btnDateFilter');
            const $dateFilterPopover = $('#dateFilterPopover');
            const $btnCloseDatePopover = $('#btnCloseDatePopover');
            const $fechaInicioInput = $('#fecha_inicio');
            const $fechaFinInput = $('#fecha_fin');
            const $btnApplyDates = $('#btnApplyDates');
            const $btnClearDates = $('#btnClearDates');
            const $dateFilterLabel = $('#dateFilterLabel');

            // Eventos del Popover de Selección de Fechas
            $(document).on('click', '#btnDateFilter', function(e) {
                e.preventDefault();
                e.stopPropagation();
                const $pop = $('#dateFilterPopover');
                if ($pop.is(':visible')) {
                    $pop.hide();
                } else {
                    $pop.show();
                }
            });

            $(document).on('click', '#btnCloseDatePopover', function(e) {
                e.preventDefault();
                e.stopPropagation();
                $('#dateFilterPopover').hide();
            });

            $(document).on('click', '#dateFilterPopover', function(e) {
                e.stopPropagation();
            });

            $(document).on('click', function(e) {
                if (!$(e.target).closest('#dateFilterPopover, #btnDateFilter').length) {
                    $('#dateFilterPopover').hide();
                }
                if (!$(e.target).closest('#actionsPopover, #btnToggleActions').length) {
                    $('#actionsPopover').hide();
                }
            });

            // Eventos del Popover de Acciones (Pantallas compactas)
            $(document).on('click', '#btnToggleActions', function(e) {
                e.preventDefault();
                e.stopPropagation();
                const $pop = $('#actionsPopover');
                if ($pop.is(':visible')) {
                    $pop.hide();
                } else {
                    $('#dateFilterPopover').hide(); // Cerrar el de fechas si estuviese abierto
                    $pop.show();
                }
            });

            $(document).on('click', '#btnCloseActionsPopover', function(e) {
                e.preventDefault();
                e.stopPropagation();
                $('#actionsPopover').hide();
            });

            $(document).on('click', '#actionsPopover', function(e) {
                e.stopPropagation();
            });

            // Función Global para Imprimir Reporte en Oficio 2 Páginas
            window.imprimirReporteOficio = function() {
                const $form = $('#filter-form');
                const queryString = $form.length ? $form.serialize() : '';
                const printUrl = "{{ route('informes.at2r-n.imprimir') }}" + (queryString ? '?' + queryString : '');
                window.open(printUrl, '_blank');
            };

            // Accesos directos de fechas
            function formatDateYMD(d) {
                const year = d.getFullYear();
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            }

            $(document).on('click', '#btnQuickHoy', function(e) {
                e.preventDefault();
                const today = formatDateYMD(new Date());
                $('#fecha_inicio').val(today);
                $('#fecha_fin').val(today);
            });

            $(document).on('click', '#btnQuickAyer', function(e) {
                e.preventDefault();
                const d = new Date();
                d.setDate(d.getDate() - 1);
                const yesterday = formatDateYMD(d);
                $('#fecha_inicio').val(yesterday);
                $('#fecha_fin').val(yesterday);
            });

            $(document).on('click', '#btnQuickMesActual', function(e) {
                e.preventDefault();
                const now = new Date();
                const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
                $('#fecha_inicio').val(formatDateYMD(firstDay));
                $('#fecha_fin').val(formatDateYMD(now));
            });

            // Aplicar rango de fechas
            $(document).on('click', '#btnApplyDates', function(e) {
                e.preventDefault();
                const fIni = $('#fecha_inicio').val();
                const fFin = $('#fecha_fin').val();

                if (!fIni && !fFin) {
                    $('#btnClearDates').trigger('click');
                    return;
                }

                // Al aplicar fechas, deseleccionamos Rango y Mes
                $('#selectRango').val('');
                $('#selectMes').val('');

                // Actualizar etiqueta del botón
                if (fIni && fFin) {
                    if (fIni === fFin) {
                        const parts = fIni.split('-');
                        $('#dateFilterLabel').text(`📅 ${parts[2]}/${parts[1]}/${parts[0].slice(-2)}`);
                    } else {
                        const pIni = fIni.split('-');
                        const pFin = fFin.split('-');
                        $('#dateFilterLabel').text(`📅 ${pIni[2]}/${pIni[1]} - ${pFin[2]}/${pFin[1]}/${pFin[0].slice(-2)}`);
                    }
                } else if (fIni) {
                    const pIni = fIni.split('-');
                    $('#dateFilterLabel').text(`📅 ≥ ${pIni[2]}/${pIni[1]}/${pIni[0].slice(-2)}`);
                } else if (fFin) {
                    const pFin = fFin.split('-');
                    $('#dateFilterLabel').text(`📅 ≤ ${pFin[2]}/${pFin[1]}/${pFin[0].slice(-2)}`);
                }

                $('#btnDateFilter').addClass('active-date-filter');
                $('#dateFilterPopover').hide();
                refreshReport();
            });

            // Limpiar fechas
            $(document).on('click', '#btnClearDates', function(e) {
                e.preventDefault();
                $('#fecha_inicio').val('');
                $('#fecha_fin').val('');
                $('#btnDateFilter').removeClass('active-date-filter');
                $('#dateFilterLabel').text('FECHAS');
                $('#dateFilterPopover').hide();
                refreshReport();
            });

            // Si se selecciona un Rango o un Mes, se limpian las fechas personalizadas
            $selectRango.on('change', function () {
                const val = $(this).val();
                if (val) {
                    $selectMes.val(''); // Deseleccionar mes
                    $fechaInicioInput.val('');
                    $fechaFinInput.val('');
                    $btnDateFilter.removeClass('active-date-filter');
                    $dateFilterLabel.text('FECHAS');
                }
                refreshReport();
            });

            $selectMes.on('change', function () {
                const val = $(this).val();
                if (val) {
                    $selectRango.val(''); // Deseleccionar rango
                    $fechaInicioInput.val('');
                    $fechaFinInput.val('');
                    $btnDateFilter.removeClass('active-date-filter');
                    $dateFilterLabel.text('FECHAS');
                }
                refreshReport();
            });

            function refreshReport(silent = false) {
                const $form = $('#filter-form');
                if (!$form.length) return;

                const url = $form.attr('action');
                const data = $form.serialize();

                // Guardar posición del scroll
                const $scroller = $('.table-responsive');
                const scrollTop = $scroller.scrollTop();
                const scrollLeft = $scroller.scrollLeft();

                // Guardar foco de input manual si estuviera activo
                const $focusedManual = $(':focus.manual-input');
                const focusedCol = $focusedManual.length ? $focusedManual.data('col') : null;
                const focusedKey = $focusedManual.length ? ($focusedManual.data('key') || 'rehidratados') : null;

                if (!silent) {
                    $('#table-loader').css('display', 'flex').fadeIn(200);
                }

                $.ajax({
                    url: url + (url.indexOf('?') >= 0 ? '&' : '?') + '_t=' + new Date().getTime(),
                    type: 'GET',
                    cache: false,
                    data: data,
                    headers: {
                        'Cache-Control': 'no-cache, no-store, must-revalidate',
                        'Pragma': 'no-cache'
                    },
                    success: function (response) {
                        $('#dynamic-content').html(response);
                        initTableFeatures();

                        // Restaurar posición del scroll
                        const $newScroller = $('.table-responsive');
                        $newScroller.scrollTop(scrollTop);
                        $newScroller.scrollLeft(scrollLeft);

                        // Restaurar foco del input manual si estaba activo
                        if (focusedCol && focusedKey) {
                            const $targetInput = $('input.manual-input[data-key="' + focusedKey + '"][data-col="' + focusedCol + '"]');
                            if ($targetInput.length) {
                                $targetInput.focus();
                            }
                        }

                        if (!silent) {
                            $('#table-loader').fadeOut(200);
                        }
                    },
                    error: function () {
                        if (!silent) alert('Error al actualizar los datos');
                        $('#table-loader').fadeOut(200);
                    }
                });
            }

            $(document).on('change', '.ajax-filter', function () {
                refreshReport();
            });

            $(document).on('click', '#btn-refresh-report', function () {
                refreshReport();
            });

            $(document).on('submit', '#filter-form', function (e) {
                e.preventDefault();
                refreshReport();
            });

            function initTableFeatures() {
                var table = document.getElementById('at2rTable');
                if (table) {
                    $(table).off('mouseenter mouseleave', 'td');
                    $(table).on('mouseenter', 'td', function () {
                        var $this = $(this);
                        var $parent = $this.parent();
                        if ($this.hasClass('sticky-col-first') || $this.hasClass('sticky-col-num')) return;

                        var idx = $this.index();
                        $this.addClass('hover-cell');
                        $parent.addClass('hover-row');

                        $(table).find('tbody tr').each(function () {
                            $(this).find('td').eq(idx).addClass('hover-col');
                        });
                    }).on('mouseleave', 'td', function () {
                        var $this = $(this);
                        var idx = $this.index();
                        $this.removeClass('hover-cell');
                        $this.parent().removeClass('hover-row');
                        $(table).find('tbody tr').each(function () {
                            $(this).find('td').eq(idx).removeClass('hover-col');
                        });
                    });
                }

            }

            var wrapper = document.querySelector('.informe-card-centered') || document.getElementById('dynamic-content');

            $(document).on('click', '#toggle-fullscreen', function () {
                if (!document.fullscreenElement) {
                    if (wrapper.requestFullscreen) {
                        wrapper.requestFullscreen().catch(err => console.error(err));
                    }
                    $('#fullScreenIcon').removeClass('bi-arrows-fullscreen').addClass('bi-fullscreen-exit');
                } else {
                    document.exitFullscreen();
                }
            });

            document.addEventListener('fullscreenchange', function () {
                const modal = document.getElementById('cellDetailModal');
                const morbModal = document.getElementById('morbilidadAuditModal');
                if (document.fullscreenElement) {
                    // Mover modales dentro del elemento fullscreen para que sean visibles
                    if (modal) document.fullscreenElement.appendChild(modal);
                    if (morbModal) document.fullscreenElement.appendChild(morbModal);
                    $('#fullScreenIcon').removeClass('bi-arrows-fullscreen').addClass('bi-fullscreen-exit');
                } else {
                    // Devolver modales al body al salir de fullscreen
                    if (modal) document.body.appendChild(modal);
                    if (morbModal) document.body.appendChild(morbModal);
                    $('#fullScreenIcon').removeClass('bi-fullscreen-exit').addClass('bi-arrows-fullscreen');
                }
            });

            var manualSaveTimer = null;
            function triggerManualSave($input) {
                var $row = $input.closest('tr');
                var manualKey = $input.data('key') || 'rehidratados';
                var col1 = parseInt($row.find('input[data-col="1"]').val()) || 0;
                var col2 = parseInt($row.find('input[data-col="2"]').val()) || 0;
                var col3 = parseInt($row.find('input[data-col="3"]').val()) || 0;
                var col4 = parseInt($row.find('input[data-col="4"]').val()) || 0;
                
                var total = col1 + col2 + col3 + col4;
                $row.find('.manual-total').text(total);

                $input.css({
                    'outline': '2px solid #eab308',
                    'box-shadow': '0 0 6px rgba(234, 179, 8, 0.4)'
                });

                var data = {
                    _token: '{{ csrf_token() }}',
                    manual_key: manualKey,
                    col1: col1,
                    col2: col2,
                    col3: col3,
                    col4: col4,
                    anos: $('#selectAnos').val() || [],
                    rango: $('#selectRango').val() || '',
                    mes: $('#selectMes').val() || '',
                    prof: $('select[name="prof"]').val() || 'TODAS',
                    medico: $('select[name="medico"]').val() || 'TODOS',
                    sexo: $('select[name="sexo"]').val() || 'AMBOS',
                    jornada: $('select[name="jornada"]').val() || 'TODAS'
                };

                $.ajax({
                    url: '{{ route("informes.at2r-n.save-manual") }}',
                    type: 'POST',
                    data: data,
                    headers: {
                        'X-CSRF-TOKEN': '{{ csrf_token() }}'
                    },
                    success: function(response) {
                        $input.css({
                            'outline': '2px solid #22c55e',
                            'box-shadow': '0 0 6px rgba(34, 197, 94, 0.5)'
                        });
                        setTimeout(function() {
                            $input.css({'outline': '', 'box-shadow': ''});
                        }, 1000);
                    },
                    error: function(xhr) {
                        $input.css({
                            'outline': '2px solid #ef4444',
                            'box-shadow': '0 0 6px rgba(239, 68, 68, 0.5)'
                        });
                        console.error('Error al guardar dato manual:', xhr.responseText);
                    }
                });
            }

            $(document).on('input', '.manual-input', function() {
                var $input = $(this);
                var $row = $input.closest('tr');
                var col1 = parseInt($row.find('input[data-col="1"]').val()) || 0;
                var col2 = parseInt($row.find('input[data-col="2"]').val()) || 0;
                var col3 = parseInt($row.find('input[data-col="3"]').val()) || 0;
                var col4 = parseInt($row.find('input[data-col="4"]').val()) || 0;
                $row.find('.manual-total').text(col1 + col2 + col3 + col4);

                clearTimeout(manualSaveTimer);
                manualSaveTimer = setTimeout(function() {
                    triggerManualSave($input);
                }, 400);
            });

            $(document).on('change', '.manual-input', function() {
                clearTimeout(manualSaveTimer);
                triggerManualSave($(this));
            });

            $(document).on('keydown', '.manual-input', function(e) {
                if (e.which === 13) {
                    $(this).blur();
                }
            });

            initTableFeatures();
        });
    </script>

@include('informes.partials.modal_comparacion_cruzada')
@endsection
