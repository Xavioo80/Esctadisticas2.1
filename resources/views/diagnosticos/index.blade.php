@extends('layouts.app')

@section('title', 'Catálogo de Diagnósticos CIE-10 - Estadísticas 1.7')

@push('styles')
<style>
    .modal-backdrop-custom {
        position: fixed;
        inset: 0;
        z-index: 1050;
        background-color: rgba(11, 17, 32, 0.78);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: none !important;
        align-items: center;
        justify-content: center;
        padding: 1.25rem;
    }
    .modal-backdrop-custom.active {
        display: flex !important;
    }
    .modal-dialog-custom {
        background-color: var(--bg-surface);
        border: 1px solid var(--border-color);
        border-radius: 20px;
        width: 100%;
        max-width: 780px;
        max-height: 94vh;
        box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.05);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        animation: modalFadeIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes modalFadeIn {
        from { opacity: 0; transform: scale(0.96) translateY(-8px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
    }
    .modal-header-custom {
        background: #2563eb;
        color: #ffffff;
        padding: 1.15rem 1.6rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-shrink: 0;
        border-top-left-radius: 20px;
        border-top-right-radius: 20px;
    }
    .modal-icon-badge {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.2);
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.3rem;
        flex-shrink: 0;
    }
    .modal-close-btn {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.2);
        color: #ffffff;
        border: none;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1rem;
        cursor: pointer;
        transition: all 0.15s ease;
    }
    .modal-close-btn:hover {
        background: rgba(255, 255, 255, 0.35);
        color: #ffffff;
        transform: scale(1.05);
    }
    .modal-form-grid {
        display: grid;
        grid-template-columns: repeat(12, 1fr);
        gap: 14px;
        padding: 1.35rem 1.65rem 0.85rem 1.65rem;
        overflow-y: auto;
    }
    .modal-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
    }
    .modal-field label {
        font-size: 0.72rem;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--text-secondary, #64748b);
        margin: 0;
        display: flex;
        align-items: center;
        gap: 5px;
        letter-spacing: 0.3px;
    }
    .modal-field label i {
        font-size: 0.85rem;
        color: var(--text-muted, #94a3b8);
    }
    .modal-field input,
    .modal-field select,
    .modal-field textarea {
        background-color: var(--input-bg);
        color: var(--text-primary);
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 10px;
        padding: 0.45rem 0.75rem;
        font-size: 0.84rem;
        height: 38px;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .modal-field input:focus,
    .modal-field select:focus,
    .modal-field textarea:focus {
        border-color: #2563eb;
        outline: none;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.16);
    }
    .grid-col-12 { grid-column: span 12; }
    .grid-col-8  { grid-column: span 8; }
    .grid-col-6  { grid-column: span 6; }
    .grid-col-4  { grid-column: span 4; }
    .grid-col-3  { grid-column: span 3; }

    @media (max-width: 768px) {
        .grid-col-8, .grid-col-6, .grid-col-4, .grid-col-3 {
            grid-column: span 12;
        }
    }

    .btn-modal-cancel {
        background: transparent;
        border: none;
        color: var(--text-secondary, #64748b);
        font-weight: 700;
        font-size: 0.84rem;
        padding: 0.5rem 1rem;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.15s ease;
    }
    .btn-modal-cancel:hover {
        background-color: var(--bg-subtle, #f1f5f9);
        color: var(--text-primary, #0f172a);
    }
    .btn-modal-submit {
        background-color: #2563eb;
        color: #ffffff;
        font-weight: 700;
        font-size: 0.84rem;
        padding: 0.55rem 1.4rem;
        border-radius: 10px;
        border: none;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        cursor: pointer;
        box-shadow: 0 3px 10px rgba(37, 99, 235, 0.28);
        transition: all 0.15s ease;
    }
    .btn-modal-submit:hover {
        background-color: #1d4ed8;
        box-shadow: 0 5px 14px rgba(37, 99, 235, 0.38);
        transform: translateY(-1px);
    }
    /* ─── CONTENEDOR & TABLA DIRECTOTIO UNIFORME ─── */
    .directory-page-wrapper {
        display: flex;
        flex-direction: column;
        height: 100%;
        max-height: calc(100vh - 80px);
        gap: 10px;
        padding: 0.25rem 0.5rem;
    }
    .directory-header {
        background: var(--bg-surface);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        padding: 0.6rem 1rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: nowrap;
        min-height: 48px;
    }
    .directory-table {
        table-layout: fixed !important;
        width: 100% !important;
        border-collapse: separate !important;
        border-spacing: 0 !important;
        margin: 0 !important;
    }
    .directory-table thead th {
        font-size: 0.74rem !important;
        font-weight: 700 !important;
        text-transform: uppercase !important;
        letter-spacing: 0.3px !important;
        color: var(--text-muted) !important;
        padding: 6px 6px !important;
        vertical-align: middle !important;
        background-color: var(--bg-subtle) !important;
        border-bottom: 2px solid var(--border-color) !important;
        border-right: 1px solid var(--border-color) !important;
    }
    .directory-table thead th:last-child {
        border-right: none !important;
    }
    .directory-table tbody td {
        font-size: 0.78rem !important;
        line-height: 1.3 !important;
        padding: 5px 6px !important;
        vertical-align: middle !important;
        border-bottom: 1px solid var(--border-color) !important;
        border-right: 1px solid var(--border-color) !important;
        font-weight: 500 !important;
        color: var(--text-secondary) !important;
    }
    .directory-table tbody td:last-child {
        border-right: none !important;
    }
    .directory-table tbody td span,
    .directory-table tbody td div {
        font-size: inherit !important;
    }
    .directory-table tbody td.cell-name {
        color: var(--text-primary) !important;
        font-weight: 600 !important;
        font-size: 0.78rem !important;
    }
    .directory-table tbody td.cell-muted {
        color: var(--text-muted) !important;
        font-family: monospace;
        font-size: 0.78rem !important;
    }
    .directory-table .badge {
        font-size: 0.65rem !important;
        font-weight: 700 !important;
        padding: 2px 5px !important;
        line-height: 1 !important;
    }
    .directory-table .btn-icon {
        width: 22px !important;
        height: 22px !important;
        padding: 0 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        border-radius: 4px !important;
    }
</style>
@endpush

@section('content')
<div class="directory-page-wrapper">
    <!-- Header y Barra de Herramientas Unificada en 1 Sola Fila -->
    <div class="directory-header">
        <!-- Título y Contador -->
        <div style="display: inline-flex !important; align-items: center !important; gap: 8px !important; flex-shrink: 0 !important; white-space: nowrap !important;">
            <h2 style="margin: 0 !important; font-size: 1.05rem !important; font-weight: 800 !important; display: inline-flex !important; align-items: center !important; gap: 8px !important; white-space: nowrap !important; color: var(--text-primary) !important;">
                <i class="bi bi-clipboard-data-fill text-primary" style="font-size: 1.25rem;"></i> Catálogo de Diagnósticos CIE-10
                <span id="diagnosticoCountBadge" class="badge badge-subtle-primary" style="font-size: 0.78rem; font-weight: 700; padding: 4px 8px; border-radius: 6px; margin-left: 6px;">
                    <span id="totalDiagnosticos">...</span> Diagnósticos
                </span>
            </h2>
        </div>

        <!-- Filtros y Acciones en la Misma Fila -->
        <div style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 8px !important; flex-shrink: 0 !important;">
            <!-- Buscar diagnóstico -->
            <div style="position: relative; width: 240px; display: inline-block;">
                <i class="bi bi-search" style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 0.8rem; pointer-events: none; z-index: 2;"></i>
                <input type="search" id="buscadorDiagnostico" class="form-control form-control-sm"
                    style="padding-left: 2rem !important; height: 32px !important; font-size: 0.82rem !important; background-color: var(--input-bg) !important; color: var(--text-primary) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-sm) !important;"
                    placeholder="Buscar por código, patología...">
            </div>

            <!-- Filtro de Categoría -->
            <div style="width: 175px; display: inline-block;">
                <select id="filtroCategoria" class="form-control form-control-sm font-weight-semibold text-uppercase"
                    style="height: 32px !important; font-size: 0.82rem !important; background-color: var(--input-bg) !important; color: var(--text-primary) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-sm) !important;"
                    onchange="applyFilters()">
                    <option value="">TODAS LAS CATEGORÍAS</option>
                    @foreach($categorias as $cat)
                        <option value="{{ $cat }}">{{ $cat }}</option>
                    @endforeach
                </select>
            </div>

            <!-- Botón Normalizar -->
            <button type="button" onclick="ejecutarNormalizacion()" class="btn btn-subtle btn-sm"
                title="Normalizar catálogo con norma epidemiológica"
                style="height: 32px !important; display: inline-flex !important; align-items: center !important; gap: 5px !important; font-weight: 700 !important; font-size: 0.80rem !important; white-space: nowrap !important; border-radius: var(--radius-sm) !important; padding: 0 10px !important;">
                <i class="bi bi-arrow-repeat"></i> Normalizar
            </button>

            <!-- Botón Reglas Globales -->
            <a href="{{ route('diagnosticos.condicionamientos') }}" class="btn btn-subtle-info btn-sm"
                style="height: 32px !important; display: inline-flex !important; align-items: center !important; gap: 5px !important; font-weight: 700 !important; font-size: 0.80rem !important; white-space: nowrap !important; border-radius: var(--radius-sm) !important; padding: 0 10px !important;">
                <i class="bi bi-shield-check"></i> Reglas
            </a>

            <!-- Botón Nuevo Diagnóstico (Abre Modal) -->
            <button type="button" onclick="openCreateModal()" class="btn btn-primary btn-sm"
                style="height: 32px !important; display: inline-flex !important; align-items: center !important; gap: 6px !important; font-weight: 700 !important; font-size: 0.82rem !important; white-space: nowrap !important; border-radius: var(--radius-sm) !important; padding: 0 12px !important;">
                <i class="bi bi-plus-circle-fill"></i> Nuevo CIE-10
            </button>
        </div>
    </div>

    <!-- Contenedor Principal de la Tabla -->
    <div class="table-responsive flex-grow-1" style="border-radius: var(--radius-md); border: 1px solid var(--border-color); background-color: var(--bg-surface); overflow-y: auto; overflow-x: hidden; max-height: calc(100vh - 170px); width: 100%;">
        <table id="diagnosticos-table" class="table table-hover directory-table mb-0">
            <thead style="position: sticky; top: 0; z-index: 10;">
                <tr>
                    <th class="text-center" style="width: 4%;">N°</th>
                    <th class="text-center" style="width: 9%;">CIE-10</th>
                    <th class="text-center" style="width: 5%;">Aux</th>
                    <th class="text-left" style="width: 45%; text-align: left !important;">Patología / Diagnóstico</th>
                    <th class="text-center" style="width: 14%;">Categoría</th>
                    <th class="text-left" style="width: 14%; text-align: left !important;">Secundario</th>
                    <th class="text-center" style="width: 9%;">Acciones</th>
                </tr>
            </thead>
            <tbody id="diagnosticosTableBody">
                <tr>
                    <td colspan="7" class="text-center py-3 text-muted">
                        <div class="spinner-border spinner-border-sm text-primary mr-2" role="status"></div>
                        Cargando catálogo nosológico CIE-10...
                    </td>
                </tr>
            </tbody>
        </table>
    </div>

    <!-- Pie de tabla / Paginación -->
    <div class="mt-2.5 d-flex flex-column flex-md-row align-items-center justify-content-between p-2 rounded" style="background-color: var(--bg-surface); border: 1px solid var(--border-color); font-size: 0.82rem;">
        <span id="tableInfo" style="color: var(--text-secondary); font-weight: 500;">Cargando...</span>
        <div class="d-flex align-items-center gap-2">
            <button id="prevPage" onclick="changePage(-1)" class="btn btn-subtle btn-sm px-2 py-1" style="font-weight: 600;">
                <i class="bi bi-chevron-left"></i> Anterior
            </button>
            <span id="pageIndicator" class="badge badge-subtle-primary font-weight-bold px-2 py-1">1</span>
            <button id="nextPage" onclick="changePage(1)" class="btn btn-subtle btn-sm px-2 py-1" style="font-weight: 600;">
                Siguiente <i class="bi bi-chevron-right"></i>
            </button>
        </div>
    </div>
</div>

<!-- ==========================================
     MODAL: CREAR NUEVO DIAGNÓSTICO
     ========================================== -->
<div id="createDiagnosticoModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <!-- Header -->
        <div class="modal-header-custom" style="display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 14px !important; padding: 1.15rem 1.6rem !important;">
            <div style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 14px !important; flex: 1 1 auto !important; min-width: 0 !important;">
                <div class="modal-icon-badge">
                    <i class="bi bi-journal-medical"></i>
                </div>
                <div style="display: flex !important; flex-direction: column !important; justify-content: center !important; min-width: 0 !important;">
                    <h5 class="mb-0 font-weight-bold" style="font-size: 1.1rem !important; color: #ffffff !important; line-height: 1.25 !important; letter-spacing: -0.2px !important; margin: 0 !important;">Registrar Diagnóstico CIE-10</h5>
                    <small style="opacity: 0.92 !important; font-size: 0.8rem !important; color: rgba(255,255,255,0.95) !important; font-weight: 500 !important; margin-top: 3px !important; line-height: 1.2 !important;">Alta en catálogo nosológico institucional</small>
                </div>
            </div>
            <button type="button" onclick="closeCreateModal()" class="modal-close-btn" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Form Body -->
        <form id="createDiagnosticoForm" onsubmit="saveCreateDiagnostico(event)">
            @csrf
            <div class="modal-form-grid" style="padding-top: 1.5rem !important;">
                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-hash"></i> CÓDIGO CIE-10 <span class="text-danger">*</span></label>
                    <input type="text" id="create_codigo" name="codigo" required
                        placeholder="Ej: A09"
                        class="font-monospace font-weight-bold text-uppercase"
                        style="color: #2563eb; font-size: 1rem; font-weight: 800;">
                </div>

                <div class="modal-field grid-col-8">
                    <label><i class="bi bi-heart-pulse"></i> PATOLOGÍA / DIAGNÓSTICO <span class="text-danger">*</span></label>
                    <input type="text" id="create_patologia" name="patologia" required
                        placeholder="Ej: DIARREA Y GASTROENTERITIS DE PRESUNTO ORIGEN INFECCIOSO"
                        class="text-uppercase font-weight-semibold">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-tags"></i> CATEGORÍA <span class="text-danger">*</span></label>
                    <input type="text" id="create_categoria" name="categoria" required list="listaCategorias"
                        placeholder="Ej: AT2"
                        class="text-uppercase font-weight-semibold">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-input-cursor-text"></i> CÓDIGO AUXILIAR</label>
                    <input type="text" id="create_auxiliar" name="auxiliar"
                        placeholder="Ej: 101"
                        class="font-monospace text-uppercase">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-link-45deg"></i> SECUNDARIO</label>
                    <input type="text" id="create_secundario" name="secundario"
                        placeholder="Opcional..."
                        class="text-uppercase">
                </div>

                <div class="modal-field grid-col-6">
                    <label><i class="bi bi-diagram-3"></i> TIPO</label>
                    <input type="text" id="create_tipo" name="tipo"
                        placeholder="Ej: MORBILIDAD, VIGILANCIA..."
                        class="text-uppercase">
                </div>

                <div class="modal-field grid-col-6">
                    <label><i class="bi bi-card-text"></i> OBSERVACIONES</label>
                    <input type="text" id="create_observaciones" name="observaciones"
                        placeholder="Notas o directrices adicionales...">
                </div>
            </div>

            <!-- Footer -->
            <div class="d-flex align-items-center justify-content-between px-4 py-3" style="background-color: var(--bg-surface);">
                <button type="button" onclick="closeCreateModal()" class="btn-modal-cancel">
                    Cancelar
                </button>
                <button type="submit" id="btnSaveCreateDiagnostico" class="btn-modal-submit">
                    <i class="bi bi-check-circle-fill"></i> Guardar Diagnóstico
                </button>
            </div>
        </form>
    </div>
</div>

<!-- ==========================================
     MODAL: EDITAR DIAGNÓSTICO
     ========================================== -->
<div id="editDiagnosticoModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <!-- Header -->
        <div class="modal-header-custom" style="background: #0284c7; display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 14px !important; padding: 1.15rem 1.6rem !important;">
            <div style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 14px !important; flex: 1 1 auto !important; min-width: 0 !important;">
                <div class="modal-icon-badge">
                    <i class="bi bi-pencil-square"></i>
                </div>
                <div style="display: flex !important; flex-direction: column !important; justify-content: center !important; min-width: 0 !important;">
                    <h5 class="mb-0 font-weight-bold" style="font-size: 1.1rem !important; color: #ffffff !important; line-height: 1.25 !important; letter-spacing: -0.2px !important; margin: 0 !important;">Editar Diagnóstico CIE-10</h5>
                    <small id="editModalSubhead" style="opacity: 0.92 !important; font-size: 0.8rem !important; color: rgba(255,255,255,0.95) !important; font-weight: 500 !important; margin-top: 3px !important; line-height: 1.2 !important;">Modificar datos nosológicos</small>
                </div>
            </div>
            <button type="button" onclick="closeEditModal()" class="modal-close-btn" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Form Body -->
        <form id="editDiagnosticoForm" onsubmit="saveEditDiagnostico(event)">
            @csrf
            <input type="hidden" id="edit_diagnostico_id" name="id">

            <div class="modal-form-grid" style="padding-top: 1.5rem !important;">
                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-hash"></i> CÓDIGO CIE-10 <span class="text-danger">*</span></label>
                    <input type="text" id="edit_codigo" name="codigo" required
                        class="font-monospace font-weight-bold text-uppercase"
                        style="color: #0284c7; font-size: 1rem; font-weight: 800;">
                </div>

                <div class="modal-field grid-col-8">
                    <label><i class="bi bi-heart-pulse"></i> PATOLOGÍA / DIAGNÓSTICO <span class="text-danger">*</span></label>
                    <input type="text" id="edit_patologia" name="patologia" required
                        class="text-uppercase font-weight-semibold">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-tags"></i> CATEGORÍA <span class="text-danger">*</span></label>
                    <input type="text" id="edit_categoria" name="categoria" required list="listaCategorias"
                        class="text-uppercase font-weight-semibold">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-input-cursor-text"></i> CÓDIGO AUXILIAR</label>
                    <input type="text" id="edit_auxiliar" name="auxiliar"
                        class="font-monospace text-uppercase">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-link-45deg"></i> SECUNDARIO</label>
                    <input type="text" id="edit_secundario" name="secundario"
                        class="text-uppercase">
                </div>

                <div class="modal-field grid-col-6">
                    <label><i class="bi bi-diagram-3"></i> TIPO</label>
                    <input type="text" id="edit_tipo" name="tipo"
                        class="text-uppercase">
                </div>

                <div class="modal-field grid-col-6">
                    <label><i class="bi bi-card-text"></i> OBSERVACIONES</label>
                    <input type="text" id="edit_observaciones" name="observaciones">
                </div>
            </div>

            <!-- Footer -->
            <div class="d-flex align-items-center justify-content-between px-4 py-3" style="background-color: var(--bg-surface);">
                <button type="button" onclick="closeEditModal()" class="btn-modal-cancel">
                    Cancelar
                </button>
                <button type="submit" id="btnSaveEditDiagnostico" class="btn-modal-submit" style="background-color: #0284c7;">
                    <i class="bi bi-check-circle-fill"></i> Guardar Cambios
                </button>
            </div>
        </form>
    </div>
</div>

<!-- ==========================================
     MODAL: VER DETALLES DEL DIAGNÓSTICO (SHOW)
     ========================================== -->
<div id="showDiagnosticoModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom" style="max-width: 650px;">
        <!-- Header -->
        <div class="modal-header-custom" style="background: linear-gradient(135deg, #6366f1, #4f46e5);">
            <div class="d-flex align-items-center gap-2.5">
                <div class="d-inline-flex align-items-center justify-content-center" style="width: 36px; height: 36px; border-radius: 9px; background: rgba(255,255,255,0.2); color: #fff;">
                    <i class="bi bi-journal-check" style="font-size: 1.25rem;"></i>
                </div>
                <div>
                    <h5 class="mb-0 font-weight-bold" style="font-size: 0.96rem; color: #fff;" id="show_modal_title">Ficha del Diagnóstico CIE-10</h5>
                    <small style="opacity: 0.9; font-size: 0.75rem; color: rgba(255,255,255,0.9);">Catálogo nosológico institucional</small>
                </div>
            </div>
            <button type="button" onclick="closeShowModal()" class="btn btn-icon btn-sm" style="color: #fff; background: rgba(255,255,255,0.18); width: 30px; height: 30px; border-radius: 8px; border: none; display: flex; align-items: center; justify-content: center;" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Body -->
        <div class="p-3.5 overflow-auto" style="max-height: calc(85vh - 120px);">
            <div class="d-flex align-items-center gap-3 p-3 mb-3 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                <div class="d-inline-flex align-items-center justify-content-center shrink-0" style="width: 48px; height: 48px; border-radius: var(--radius-md); background: rgba(77, 124, 254, 0.15); color: var(--color-primary);">
                    <i class="bi bi-heart-pulse-fill" style="font-size: 1.65rem;"></i>
                </div>
                <div class="flex-grow-1">
                    <h4 class="mb-1 font-weight-bold text-uppercase" id="show_patologia" style="font-size: 1.05rem; color: var(--text-primary);"></h4>
                    <div class="d-flex align-items-center gap-2">
                        <span class="badge badge-subtle-primary font-monospace font-weight-bold" id="show_codigo"></span>
                        <span class="badge badge-subtle-secondary font-weight-bold text-uppercase" id="show_categoria"></span>
                    </div>
                </div>
            </div>

            <div class="row">
                <div class="col-sm-4 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="small font-weight-bold text-muted text-uppercase" style="font-size: 0.68rem;"><i class="bi bi-input-cursor-text text-primary mr-0.5"></i> Auxiliar</div>
                        <div class="font-weight-bold text-primary font-monospace" id="show_auxiliar" style="font-size: 0.85rem;">—</div>
                    </div>
                </div>
                <div class="col-sm-4 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="small font-weight-bold text-muted text-uppercase" style="font-size: 0.68rem;"><i class="bi bi-link-45deg text-primary mr-0.5"></i> Secundario</div>
                        <div class="font-weight-semibold text-uppercase" id="show_secundario" style="font-size: 0.85rem;">—</div>
                    </div>
                </div>
                <div class="col-sm-4 col-12 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="small font-weight-bold text-muted text-uppercase" style="font-size: 0.68rem;"><i class="bi bi-diagram-3 text-primary mr-0.5"></i> Tipo</div>
                        <div class="font-weight-semibold text-uppercase" id="show_tipo" style="font-size: 0.85rem;">—</div>
                    </div>
                </div>
                <div class="col-12 mb-2.5" id="show_observaciones_container">
                    <div class="p-2.5 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="small font-weight-bold text-muted text-uppercase" style="font-size: 0.68rem;"><i class="bi bi-card-text text-primary mr-0.5"></i> Observaciones</div>
                        <div class="font-weight-medium text-muted" id="show_observaciones" style="font-size: 0.82rem; white-space: pre-wrap;">—</div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Footer -->
        <div class="d-flex align-items-center justify-content-between px-3.5 py-2.5 border-top" style="background-color: var(--bg-subtle); border-color: var(--border-color) !important;">
            <button type="button" onclick="closeShowModal()" class="btn btn-secondary btn-sm" style="font-weight: 600;">
                Cerrar
            </button>
            <div class="d-flex align-items-center gap-2">
                <button type="button" id="btnShowToCond" onclick="" class="btn btn-subtle-success btn-sm" style="font-weight: 600;">
                    <i class="bi bi-shield-check mr-1"></i> Reglas Validación
                </button>
                <button type="button" id="btnShowToEdit" onclick="" class="btn btn-primary btn-sm" style="font-weight: 600; padding: 0 16px;">
                    <i class="bi bi-pencil-square mr-1"></i> Editar Diagnóstico
                </button>
            </div>
        </div>
    </div>
</div>

<datalist id="listaCategorias">
    @foreach($categorias as $cat)
        <option value="{{ $cat }}"></option>
    @endforeach
</datalist>
@endsection

@push('scripts')
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
<script>
let allDiagnosticos = [];
let filtered = [];
let page = 1;
const perPage = 50;

function loadDiagnosticos() {
    $.ajax({
        url: '{{ route('diagnosticos.index') }}',
        type: 'GET',
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(json) {
            allDiagnosticos = json.data || json.diagnosticos || [];
            applyFilters();
        },
        error: function(xhr, status, error) {
            $('#diagnosticosTableBody').html(`<tr><td colspan="7" class="text-center py-4 text-danger">Error al cargar datos: ${error || 'Error de conexión'}</td></tr>`);
        }
    });
}

function applyFilters() {
    const q = ($('#buscadorDiagnostico').val() || '').toLowerCase();
    const cat = $('#filtroCategoria').val();

    filtered = allDiagnosticos.filter(d => {
        const matchQ = !q || (d.patologia||'').toLowerCase().includes(q) || String(d.codigo||'').toLowerCase().includes(q) || String(d.auxiliar||'').toLowerCase().includes(q);
        const matchCat = !cat || d.categoria === cat;
        return matchQ && matchCat;
    });

    page = 1;
    render();
}

function render() {
    const tbody = document.getElementById('diagnosticosTableBody');
    if (!tbody) return;

    const start = (page - 1) * perPage;
    const pageData = filtered.slice(start, start + perPage);

    if (pageData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">No se encontraron diagnósticos</td></tr>`;
    } else {
        tbody.innerHTML = pageData.map((d, i) => {
            const rowNum = start + i + 1;
            const safeNom = (d.patologia || '').replace(/'/g, "\\'");
            const safeCod = (d.codigo || '').replace(/'/g, "\\'");

            return `<tr>
                <td class="text-center cell-muted">${rowNum}</td>
                <td class="text-center" style="white-space: nowrap;">
                    <span class="badge badge-subtle-primary font-monospace font-weight-bold">#${d.codigo || '—'}</span>
                </td>
                <td class="text-center cell-muted font-weight-bold" style="white-space: nowrap;">
                    ${d.auxiliar || '-'}
                </td>
                <td class="text-left cell-name text-uppercase" style="white-space: nowrap; text-align: left !important;">
                    ${d.patologia || ''}
                </td>
                <td class="text-center" style="white-space: nowrap;">
                    <span class="badge badge-subtle-secondary font-weight-bold text-uppercase">
                        ${d.categoria || 'GENERAL'}
                    </span>
                </td>
                <td class="text-left text-uppercase" style="white-space: nowrap; text-align: left !important;">
                    ${d.secundario || '—'}
                </td>
                <td class="text-center" style="white-space: nowrap;">
                    <div class="d-inline-flex align-items-center justify-content-center gap-1">
                        <button onclick="openShowModal(${d.id})" class="btn btn-icon btn-sm btn-subtle-primary" title="Ver Detalles">
                            <i class="bi bi-eye-fill" style="font-size: 0.72rem;"></i>
                        </button>
                        <button onclick="openEditModalById(${d.id})" class="btn btn-icon btn-sm btn-subtle-warning" title="Editar">
                            <i class="bi bi-pencil-square" style="font-size: 0.72rem;"></i>
                        </button>
                        <button onclick="abrirModalCondicionamientoDirecto(${d.id})" class="btn btn-icon btn-sm btn-subtle-success" title="Configurar Reglas">
                            <i class="bi bi-shield-check" style="font-size: 0.72rem;"></i>
                        </button>
                        <button onclick="confirmDelete(${d.id}, '${safeNom}', '${safeCod}')" class="btn btn-icon btn-sm btn-subtle-danger" title="Eliminar">
                            <i class="bi bi-trash3-fill" style="font-size: 0.72rem;"></i>
                        </button>
                    </div>
                </td>
            </tr>`;
        }).join('');
    }

    const totalEl = document.getElementById('totalDiagnosticos');
    if (totalEl) totalEl.textContent = filtered.length;

    const totalPages = Math.ceil(filtered.length / perPage) || 1;
    const infoEl = document.getElementById('tableInfo');
    if (infoEl) infoEl.textContent = `Mostrando ${Math.min(start + 1, filtered.length)}–${Math.min(start + perPage, filtered.length)} de ${filtered.length} diagnósticos`;

    const pageEl = document.getElementById('pageIndicator');
    if (pageEl) pageEl.textContent = `${page} / ${totalPages}`;
}

function changePage(delta) {
    const totalPages = Math.ceil(filtered.length / perPage) || 1;
    const newPage = page + delta;
    if (newPage >= 1 && newPage <= totalPages) {
        page = newPage;
        render();
    }
}

// ──────────────────────────────────────────
// MODAL: CREAR DIAGNÓSTICO
// ──────────────────────────────────────────
function openCreateModal() {
    $('#createDiagnosticoForm')[0].reset();
    $('#createDiagnosticoModal').addClass('active');
    setTimeout(() => $('#create_codigo').focus(), 100);
}

function closeCreateModal() {
    $('#createDiagnosticoModal').removeClass('active');
}

function saveCreateDiagnostico(e) {
    e.preventDefault();
    const formData = $('#createDiagnosticoForm').serialize();
    $('#btnSaveCreateDiagnostico').prop('disabled', true);

    $.ajax({
        url: '{{ route('diagnosticos.store') }}',
        type: 'POST',
        data: formData,
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(res) {
            closeCreateModal();
            $('#btnSaveCreateDiagnostico').prop('disabled', false);
            Swal.fire({
                icon: 'success',
                title: '¡Registrado!',
                text: 'Diagnóstico agregado correctamente al catálogo.',
                timer: 1600,
                showConfirmButton: false
            });
            loadDiagnosticos();
        },
        error: function(xhr) {
            $('#btnSaveCreateDiagnostico').prop('disabled', false);
            Swal.fire({
                icon: 'error',
                title: 'Error al registrar',
                text: xhr.responseJSON?.message || 'Error al guardar el diagnóstico. Verifique los datos.'
            });
        }
    });
}

// ──────────────────────────────────────────
// MODAL: EDITAR DIAGNÓSTICO
// ──────────────────────────────────────────
function openEditModalById(id) {
    const d = allDiagnosticos.find(item => item.id == id);
    if (!d) return;

    $('#edit_diagnostico_id').val(d.id);
    $('#edit_codigo').val(d.codigo);
    $('#edit_patologia').val(d.patologia);
    $('#edit_categoria').val(d.categoria || '');
    $('#edit_auxiliar').val(d.auxiliar || '');
    $('#edit_secundario').val(d.secundario || '');
    $('#edit_tipo').val(d.tipo || '');
    $('#edit_observaciones').val(d.observaciones || '');

    $('#editModalSubhead').text(`${d.codigo} - ${d.patologia}`);
    closeShowModal();
    $('#editDiagnosticoModal').addClass('active');
}

function closeEditModal() {
    $('#editDiagnosticoModal').removeClass('active');
}

function saveEditDiagnostico(e) {
    e.preventDefault();
    const id = $('#edit_diagnostico_id').val();
    const formData = $('#editDiagnosticoForm').serialize();

    $('#btnSaveEditDiagnostico').prop('disabled', true);

    $.ajax({
        url: '/diagnosticos/' + id,
        type: 'POST',
        data: formData + '&_method=PUT',
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(res) {
            closeEditModal();
            $('#btnSaveEditDiagnostico').prop('disabled', false);
            Swal.fire({
                icon: 'success',
                title: '¡Guardado!',
                text: 'Diagnóstico actualizado con éxito.',
                timer: 1500,
                showConfirmButton: false
            });
            loadDiagnosticos();
        },
        error: function(xhr) {
            $('#btnSaveEditDiagnostico').prop('disabled', false);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: xhr.responseJSON?.message || 'Error al guardar los cambios'
            });
        }
    });
}

// ──────────────────────────────────────────
// MODAL: SHOW / DETALLES DEL DIAGNÓSTICO
// ──────────────────────────────────────────
function openShowModal(id) {
    const d = allDiagnosticos.find(item => item.id == id);
    if (!d) return;

    $('#show_patologia').text(d.patologia || '—');
    $('#show_codigo').text('CIE: ' + (d.codigo || '—'));
    $('#show_categoria').text(d.categoria || 'GENERAL');
    $('#show_auxiliar').text(d.auxiliar || '—');
    $('#show_secundario').text(d.secundario || '—');
    $('#show_tipo').text(d.tipo || '—');
    $('#show_observaciones').text(d.observaciones || 'Sin observaciones');

    $('#btnShowToEdit').attr('onclick', `openEditModalById(${d.id})`);
    $('#btnShowToCond').attr('onclick', `abrirModalCondicionamientoDirecto(${d.id})`);
    $('#showDiagnosticoModal').addClass('active');
}

function closeShowModal() {
    $('#showDiagnosticoModal').removeClass('active');
}

// ──────────────────────────────────────────
// REGLAS Y CONDICIONAMIENTOS
// ──────────────────────────────────────────
function abrirModalCondicionamientoDirecto(id) {
    const diagnostico = allDiagnosticos.find(item => item.id == id);
    if (!diagnostico) return;

    Swal.fire({
        title: `Reglas de Validación - CIE: ${diagnostico.codigo}`,
        html: `
            <div style="text-align: left; font-size: 0.85rem;">
                <div class="p-2 mb-3 rounded" style="background: var(--bg-subtle); border: 1px solid var(--border-color);">
                    <strong style="color: var(--text-primary);">${diagnostico.patologia}</strong>
                </div>

                <div class="form-group mb-3">
                    <label style="font-weight: 600; color: var(--text-primary);">Rango de Edad:</label>
                    <div class="row">
                        <div class="col-6">
                            <label class="small text-muted mb-1">Edad Mínima</label>
                            <div class="input-group input-group-sm">
                                <input type="number" id="swal_edad_minima" class="form-control"
                                       value="${diagnostico.edad_minima ?? ''}"
                                       min="0" max="120" placeholder="0" style="background: var(--input-bg); color: var(--text-primary); border-color: var(--border-color);">
                                <div class="input-group-append">
                                    <select id="swal_tipo_edad_min" class="form-control" style="background: var(--input-bg); color: var(--text-primary); border-color: var(--border-color);">
                                        <option value="A" ${(diagnostico.tipo_edad === 'A' || !diagnostico.tipo_edad) ? 'selected' : ''}>Años</option>
                                        <option value="M" ${diagnostico.tipo_edad === 'M' ? 'selected' : ''}>Meses</option>
                                        <option value="D" ${diagnostico.tipo_edad === 'D' ? 'selected' : ''}>Días</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div class="col-6">
                            <label class="small text-muted mb-1">Edad Máxima</label>
                            <div class="input-group input-group-sm">
                                <input type="number" id="swal_edad_maxima" class="form-control"
                                       value="${diagnostico.edad_maxima ?? ''}"
                                       min="0" max="120" placeholder="120" style="background: var(--input-bg); color: var(--text-primary); border-color: var(--border-color);">
                                <div class="input-group-append">
                                    <select id="swal_tipo_edad_max" class="form-control" style="background: var(--input-bg); color: var(--text-primary); border-color: var(--border-color);">
                                        <option value="A" ${(diagnostico.tipo_edad === 'A' || !diagnostico.tipo_edad) ? 'selected' : ''}>Años</option>
                                        <option value="M" ${diagnostico.tipo_edad === 'M' ? 'selected' : ''}>Meses</option>
                                        <option value="D" ${diagnostico.tipo_edad === 'D' ? 'selected' : ''}>Días</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="form-group mb-3">
                    <label style="font-weight: 600; color: var(--text-primary);">Sexo Permitido:</label>
                    <select id="swal_sexo_permitido" class="form-control form-control-sm" style="background: var(--input-bg); color: var(--text-primary); border-color: var(--border-color);">
                        <option value="ambos" ${diagnostico.sexo_permitido === 'ambos' || !diagnostico.sexo_permitido ? 'selected' : ''}>Ambos Sexos</option>
                        <option value="H" ${diagnostico.sexo_permitido === 'H' ? 'selected' : ''}>Solo Hombres</option>
                        <option value="M" ${diagnostico.sexo_permitido === 'M' ? 'selected' : ''}>Solo Mujeres</option>
                    </select>
                </div>

                <div class="form-group mb-2">
                    <label style="font-weight: 600; color: var(--text-primary);">Condiciones Especiales:</label>
                    <div class="d-flex flex-column gap-2 p-2 rounded" style="background: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="form-check">
                            <input type="checkbox" id="swal_requiere_embarazo" class="form-check-input" ${diagnostico.requiere_embarazo ? 'checked' : ''}>
                            <label class="form-check-label small" for="swal_requiere_embarazo" style="color: var(--text-primary);">Requiere Embarazo</label>
                        </div>
                        <div class="form-check">
                            <input type="checkbox" id="swal_es_pediatrico" class="form-check-input" ${diagnostico.es_pediatrico ? 'checked' : ''}>
                            <label class="form-check-label small" for="swal_es_pediatrico" style="color: var(--text-primary);">Es Pediátrico</label>
                        </div>
                        <div class="form-check">
                            <input type="checkbox" id="swal_es_adulto" class="form-check-input" ${diagnostico.es_adulto ? 'checked' : ''}>
                            <label class="form-check-label small" for="swal_es_adulto" style="color: var(--text-primary);">Es Adulto Mayor</label>
                        </div>
                    </div>
                </div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: '<i class="bi bi-save mr-1"></i> Guardar Reglas',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#2563eb',
        preConfirm: () => {
            return {
                edad_minima: document.getElementById('swal_edad_minima').value || null,
                edad_maxima: document.getElementById('swal_edad_maxima').value || null,
                tipo_edad: document.getElementById('swal_tipo_edad_min').value,
                sexo_permitido: document.getElementById('swal_sexo_permitido').value,
                requiere_embarazo: document.getElementById('swal_requiere_embarazo').checked,
                es_pediatrico: document.getElementById('swal_es_pediatrico').checked,
                es_adulto: document.getElementById('swal_es_adulto').checked
            };
        }
    }).then((result) => {
        if (result.isConfirmed) {
            guardarCondicionamiento(diagnostico.id, result.value);
        }
    });
}

function guardarCondicionamiento(id, data) {
    $.ajax({
        url: `/diagnosticos/${id}/condicionamiento`,
        method: 'PUT',
        headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content') },
        data: data,
        dataType: 'json',
        success: function(res) {
            Swal.fire({
                icon: 'success',
                title: '¡Guardado!',
                text: 'Condicionamientos actualizados correctamente',
                timer: 1500,
                showConfirmButton: false
            });
            loadDiagnosticos();
        },
        error: function(xhr) {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: xhr.responseJSON?.message || 'Error al guardar los cambios'
            });
        }
    });
}

// ──────────────────────────────────────────
// ELIMINAR DIAGNÓSTICO
// ──────────────────────────────────────────
function confirmDelete(id, nom, cod) {
    Swal.fire({
        title: '¿Eliminar Diagnóstico?',
        text: `¿Estás seguro de eliminar "${nom}" (CIE: ${cod})?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            $.ajax({
                url: '/diagnosticos/' + id,
                type: 'POST',
                data: {
                    _token: '{{ csrf_token() }}',
                    _method: 'DELETE'
                },
                dataType: 'json',
                headers: { 'X-Requested-With': 'XMLHttpRequest' },
                success: function() {
                    Swal.fire({
                        icon: 'success',
                        title: 'Eliminado',
                        text: 'Diagnóstico eliminado del catálogo.',
                        timer: 1500,
                        showConfirmButton: false
                    });
                    loadDiagnosticos();
                },
                error: function(xhr) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: xhr.responseJSON?.message || 'No se pudo eliminar el diagnóstico.'
                    });
                }
            });
        }
    });
}

// ──────────────────────────────────────────
// NORMALIZACIÓN
// ──────────────────────────────────────────
function ejecutarNormalizacion() {
    Swal.fire({
        title: '¿Normalizar Códigos y Categorías?',
        text: 'Se actualizarán las descripciones CIE-10 y categorías según la norma epidemiológica oficial.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, normalizar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#2563eb'
    }).then((result) => {
        if (result.isConfirmed) {
            Swal.fire({
                title: 'Normalizando catálogo...',
                didOpen: () => Swal.showLoading(),
                allowOutsideClick: false
            });
            $.ajax({
                url: "{{ route('diagnosticos.normalizar') }}",
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content') },
                success: function(res) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Normalización completada',
                        text: res.message || 'Catálogo actualizado.',
                        confirmButtonColor: '#2563eb'
                    }).then(() => loadDiagnosticos());
                },
                error: function() {
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: 'No se pudo completar la normalización.'
                    });
                }
            });
        }
    });
}

$(document).ready(function() {
    loadDiagnosticos();

    let searchTimer;
    $('#buscadorDiagnostico').on('keyup', function() {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(applyFilters, 250);
    });

    // Cerrar modales con tecla Escape
    $(document).on('keydown', function(e) {
        if (e.key === 'Escape') {
            closeCreateModal();
            closeEditModal();
            closeShowModal();
        }
    });
});
</script>
@endpush
