@extends('layouts.app')

@section('title', 'Directorio de Referencias - Estadísticas 1.7')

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
    }    /* ─── CONTENEDOR & TABLA DIRECTOTIO UNIFORME ─── */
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
    .directory-table tbody td.cell-obs {
        color: var(--text-secondary) !important;
        font-weight: 400 !important;
        font-size: 0.68rem !important;
        line-height: 1.25 !important;
        white-space: normal !important;
        word-break: break-word !important;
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
                <i class="bi bi-hospital-fill text-primary" style="font-size: 1.25rem;"></i> Catálogo de Centros de Referencia
                <span id="referenciaCountBadge" class="badge badge-subtle-primary" style="font-size: 0.78rem; font-weight: 700; padding: 4px 8px; border-radius: 6px; margin-left: 6px;">
                    <span id="totalReferencias">...</span> Referencias
                </span>
            </h2>
        </div>

        <!-- Filtros y Acciones en la Misma Fila -->
        <div style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 8px !important; flex-shrink: 0 !important;">
            <!-- Buscar Referencia -->
            <div style="position: relative; width: 240px; display: inline-block;">
                <i class="bi bi-search" style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 0.8rem; pointer-events: none; z-index: 2;"></i>
                <input type="search" id="buscadorReferencia" class="form-control form-control-sm"
                    style="padding-left: 2rem !important; height: 32px !important; font-size: 0.82rem !important; background-color: var(--input-bg) !important; color: var(--text-primary) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-sm) !important;"
                    placeholder="Buscar por centro, contacto...">
            </div>

            <!-- Filtro de Tipo -->
            <div style="width: 175px; display: inline-block;">
                <select id="filtroTipo" class="form-control form-control-sm font-weight-semibold text-uppercase"
                    style="height: 32px !important; font-size: 0.82rem !important; background-color: var(--input-bg) !important; color: var(--text-primary) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-sm) !important;"
                    onchange="applyFilters()">
                    <option value="">TODOS LOS TIPOS</option>
                    @foreach($tipos as $tipo)
                        <option value="{{ $tipo }}">{{ $tipo }}</option>
                    @endforeach
                </select>
            </div>

            <!-- Filtro de Estado -->
            <div style="width: 145px; display: inline-block;">
                <select id="filtroEstado" class="form-control form-control-sm font-weight-semibold"
                    style="height: 32px !important; font-size: 0.82rem !important; background-color: var(--input-bg) !important; color: var(--text-primary) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-sm) !important;"
                    onchange="applyFilters()">
                    <option value="">TODOS</option>
                    <option value="1">Solo Activos</option>
                    <option value="0">Solo Inactivos</option>
                </select>
            </div>

            <!-- Botón Nueva Referencia (Abre Modal) -->
            <button type="button" onclick="openCreateModal()" class="btn btn-primary btn-sm"
                style="height: 32px !important; display: inline-flex !important; align-items: center !important; gap: 6px !important; font-weight: 700 !important; font-size: 0.82rem !important; white-space: nowrap !important; border-radius: var(--radius-sm) !important; padding: 0 14px !important;">
                <i class="bi bi-plus-circle-fill"></i> Nueva Referencia
            </button>
        </div>
    </div>

    <!-- Contenedor Principal de la Tabla -->
    <div class="table-responsive flex-grow-1" style="border-radius: var(--radius-md); border: 1px solid var(--border-color); background-color: var(--bg-surface); overflow-y: auto; overflow-x: hidden; max-height: calc(100vh - 170px); width: 100%;">
        <table id="referencias-table" class="table table-hover directory-table mb-0">
            <thead style="position: sticky; top: 0; z-index: 10;">
                <tr>
                    <th class="text-center" style="width: 4%;">N°</th>
                    <th class="text-left" style="width: 26%; text-align: left !important;">Institución / Centro</th>
                    <th class="text-left" style="width: 12%; text-align: left !important;">Tipo</th>
                    <th class="text-left" style="width: 11%; text-align: left !important;">Teléfono</th>
                    <th class="text-left" style="width: 13%; text-align: left !important;">Contacto</th>
                    <th class="text-left" style="width: 22%; text-align: left !important;">Dirección</th>
                    <th class="text-center" style="width: 6%;">Estado</th>
                    <th class="text-center" style="width: 6%;">Acciones</th>
                </tr>
            </thead>
            <tbody id="referenciasTableBody">
                <tr>
                    <td colspan="8" class="text-center py-3 text-muted">
                        <div class="spinner-border spinner-border-sm text-primary mr-2" role="status"></div>
                        Cargando catálogo de referencias...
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
     MODAL: CREAR NUEVA REFERENCIA
     ========================================== -->
<div id="createReferenciaModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <!-- Header -->
        <div class="modal-header-custom" style="display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 14px !important; padding: 1.15rem 1.6rem !important;">
            <div style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 14px !important; flex: 1 1 auto !important; min-width: 0 !important;">
                <div class="modal-icon-badge">
                    <i class="bi bi-hospital-fill"></i>
                </div>
                <div style="display: flex !important; flex-direction: column !important; justify-content: center !important; min-width: 0 !important;">
                    <h5 class="mb-0 font-weight-bold" style="font-size: 1.1rem !important; color: #ffffff !important; line-height: 1.25 !important; letter-spacing: -0.2px !important; margin: 0 !important;">Registrar Centro de Referencia</h5>
                    <small style="opacity: 0.92 !important; font-size: 0.8rem !important; color: rgba(255,255,255,0.95) !important; font-weight: 500 !important; margin-top: 3px !important; line-height: 1.2 !important;">Alta de hospital o establecimiento de salud para traslados</small>
                </div>
            </div>
            <button type="button" onclick="closeCreateModal()" class="modal-close-btn" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Form Body -->
        <form id="createReferenciaForm" onsubmit="saveCreateReferencia(event)">
            @csrf
            <div class="modal-form-grid" style="padding-top: 1.5rem !important;">
                <div class="modal-field grid-col-8">
                    <label><i class="bi bi-building"></i> NOMBRE DE LA INSTITUCIÓN / CENTRO <span class="text-danger">*</span></label>
                    <input type="text" id="create_nombre" name="nombre" required
                        placeholder="Ej: HOSPITAL ESCUELA UNIVERSITARIO"
                        class="text-uppercase font-weight-semibold">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-tags"></i> TIPO DE CENTRO <span class="text-danger">*</span></label>
                    <input type="text" id="create_tipo" name="tipo" required list="listaTipos"
                        placeholder="Ej: HOSPITAL"
                        class="text-uppercase font-weight-semibold">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-telephone"></i> TELÉFONO</label>
                    <input type="text" id="create_telefono" name="telefono"
                        placeholder="Ej: 2232-0000 / 9999-9999">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-envelope"></i> CORREO ELECTRÓNICO</label>
                    <input type="email" id="create_email" name="email"
                        placeholder="contacto@hospital.gob.hn">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-person-badge"></i> CONTACTO / ENCARGADO</label>
                    <input type="text" id="create_contacto" name="contacto"
                        placeholder="Ej: DRA. ENCARGADA ADMISION">
                </div>

                <div class="modal-field grid-col-8">
                    <label><i class="bi bi-geo-alt"></i> DIRECCIÓN / UBICACIÓN</label>
                    <input type="text" id="create_direccion" name="direccion"
                        placeholder="Ej: Bulevar Suyapa, Tegucigalpa">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-activity"></i> ESTADO</label>
                    <select id="create_estado" name="estado" class="text-uppercase font-weight-bold">
                        <option value="1">ACTIVO</option>
                        <option value="0">INACTIVO</option>
                    </select>
                </div>
            </div>

            <!-- Footer -->
            <div class="d-flex align-items-center justify-content-between px-4 py-3" style="background-color: var(--bg-surface);">
                <button type="button" onclick="closeCreateModal()" class="btn-modal-cancel">
                    Cancelar
                </button>
                <button type="submit" id="btnSaveCreateReferencia" class="btn-modal-submit">
                    <i class="bi bi-check-circle-fill"></i> Guardar Referencia
                </button>
            </div>
        </form>
    </div>
</div>

<!-- ==========================================
     MODAL: EDITAR REFERENCIA
     ========================================== -->
<div id="editReferenciaModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <!-- Header -->
        <div class="modal-header-custom" style="background: #0284c7; display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 14px !important; padding: 1.15rem 1.6rem !important;">
            <div style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 14px !important; flex: 1 1 auto !important; min-width: 0 !important;">
                <div class="modal-icon-badge">
                    <i class="bi bi-pencil-square"></i>
                </div>
                <div style="display: flex !important; flex-direction: column !important; justify-content: center !important; min-width: 0 !important;">
                    <h5 class="mb-0 font-weight-bold" style="font-size: 1.1rem !important; color: #ffffff !important; line-height: 1.25 !important; letter-spacing: -0.2px !important; margin: 0 !important;">Editar Centro de Referencia</h5>
                    <small id="editModalSubhead" style="opacity: 0.92 !important; font-size: 0.8rem !important; color: rgba(255,255,255,0.95) !important; font-weight: 500 !important; margin-top: 3px !important; line-height: 1.2 !important;">Modificar datos institucionales</small>
                </div>
            </div>
            <button type="button" onclick="closeEditModal()" class="modal-close-btn" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Form Body -->
        <form id="editReferenciaForm" onsubmit="saveEditReferencia(event)">
            @csrf
            <input type="hidden" id="edit_referencia_id" name="id">

            <div class="modal-form-grid" style="padding-top: 1.5rem !important;">
                <div class="modal-field grid-col-8">
                    <label><i class="bi bi-building"></i> NOMBRE DE LA INSTITUCIÓN / CENTRO <span class="text-danger">*</span></label>
                    <input type="text" id="edit_nombre" name="nombre" required
                        class="text-uppercase font-weight-semibold">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-tags"></i> TIPO DE CENTRO <span class="text-danger">*</span></label>
                    <input type="text" id="edit_tipo" name="tipo" required list="listaTipos"
                        class="text-uppercase font-weight-semibold">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-telephone"></i> TELÉFONO</label>
                    <input type="text" id="edit_telefono" name="telefono">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-envelope"></i> CORREO ELECTRÓNICO</label>
                    <input type="email" id="edit_email" name="email">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-person-badge"></i> CONTACTO / ENCARGADO</label>
                    <input type="text" id="edit_contacto" name="contacto">
                </div>

                <div class="modal-field grid-col-8">
                    <label><i class="bi bi-geo-alt"></i> DIRECCIÓN / UBICACIÓN</label>
                    <input type="text" id="edit_direccion" name="direccion">
                </div>

                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-activity"></i> ESTADO</label>
                    <select id="edit_estado" name="estado" class="text-uppercase font-weight-bold">
                        <option value="1">ACTIVO</option>
                        <option value="0">INACTIVO</option>
                    </select>
                </div>
            </div>

            <!-- Footer -->
            <div class="d-flex align-items-center justify-content-between px-4 py-3" style="background-color: var(--bg-surface);">
                <button type="button" onclick="closeEditModal()" class="btn-modal-cancel">
                    Cancelar
                </button>
                <button type="submit" id="btnSaveEditReferencia" class="btn-modal-submit" style="background-color: #0284c7;">
                    <i class="bi bi-check-circle-fill"></i> Guardar Cambios
                </button>
            </div>
        </form>
    </div>
</div>

<!-- ==========================================
     MODAL: VER DETALLES DE LA REFERENCIA (SHOW)
     ========================================== -->
<div id="showReferenciaModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom" style="max-width: 650px;">
        <!-- Header -->
        <div class="modal-header-custom" style="background: linear-gradient(135deg, #6366f1, #4f46e5);">
            <div class="d-flex align-items-center gap-2.5">
                <div class="d-inline-flex align-items-center justify-content-center" style="width: 36px; height: 36px; border-radius: 9px; background: rgba(255,255,255,0.2); color: #fff;">
                    <i class="bi bi-hospital" style="font-size: 1.25rem;"></i>
                </div>
                <div>
                    <h5 class="mb-0 font-weight-bold" style="font-size: 0.96rem; color: #fff;" id="show_modal_title">Ficha del Centro de Referencia</h5>
                    <small style="opacity: 0.9; font-size: 0.75rem; color: rgba(255,255,255,0.9);">Directorio institucional de derivación</small>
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
                    <i class="bi bi-building-fill" style="font-size: 1.65rem;"></i>
                </div>
                <div class="flex-grow-1">
                    <div class="d-flex align-items-center justify-content-between flex-wrap gap-1">
                        <h4 class="mb-0 font-weight-bold text-uppercase" id="show_nombre" style="font-size: 1.05rem; color: var(--text-primary);"></h4>
                        <span id="show_estado_badge"></span>
                    </div>
                    <div class="d-flex align-items-center gap-2 mt-1">
                        <span class="badge badge-subtle-primary font-weight-bold text-uppercase" id="show_tipo"></span>
                    </div>
                </div>
            </div>

            <div class="row">
                <div class="col-sm-4 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="small font-weight-bold text-muted text-uppercase" style="font-size: 0.68rem;"><i class="bi bi-telephone-fill text-primary mr-0.5"></i> Teléfono</div>
                        <div class="font-weight-semibold font-monospace" id="show_telefono" style="font-size: 0.85rem;">—</div>
                    </div>
                </div>
                <div class="col-sm-4 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="small font-weight-bold text-muted text-uppercase" style="font-size: 0.68rem;"><i class="bi bi-person-fill text-primary mr-0.5"></i> Contacto</div>
                        <div class="font-weight-semibold" id="show_contacto" style="font-size: 0.85rem;">—</div>
                    </div>
                </div>
                <div class="col-sm-4 col-12 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="small font-weight-bold text-muted text-uppercase" style="font-size: 0.68rem;"><i class="bi bi-envelope-fill text-primary mr-0.5"></i> Correo</div>
                        <div class="font-weight-medium text-truncate" id="show_email" style="font-size: 0.82rem;" title="">—</div>
                    </div>
                </div>
                <div class="col-12 mb-2.5">
                    <div class="p-2.5 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="small font-weight-bold text-muted text-uppercase" style="font-size: 0.68rem;"><i class="bi bi-geo-alt-fill text-primary mr-0.5"></i> Dirección</div>
                        <div class="font-weight-medium text-muted" id="show_direccion" style="font-size: 0.82rem;">—</div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Footer -->
        <div class="d-flex align-items-center justify-content-between px-3.5 py-2.5 border-top" style="background-color: var(--bg-subtle); border-color: var(--border-color) !important;">
            <button type="button" onclick="closeShowModal()" class="btn btn-secondary btn-sm" style="font-weight: 600;">
                Cerrar
            </button>
            <button type="button" id="btnShowToEdit" onclick="" class="btn btn-primary btn-sm" style="font-weight: 600; padding: 0 16px;">
                <i class="bi bi-pencil-square mr-1"></i> Editar Referencia
            </button>
        </div>
    </div>
</div>

<datalist id="listaTipos">
    @foreach($tipos as $tipo)
        <option value="{{ $tipo }}"></option>
    @endforeach
    <option value="HOSPITAL"></option>
    <option value="CENTRO DE SALUD"></option>
    <option value="CLINICA MATERNO INFANTIL"></option>
    <option value="POLICLINICO"></option>
    <option value="PRIVADO"></option>
    <option value="OTRO"></option>
</datalist>
@endsection

@push('scripts')
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
<script>
let allReferencias = [];
let filtered = [];
let page = 1;
const perPage = 50;

function loadReferencias() {
    $.ajax({
        url: '{{ route('referencias.index') }}',
        type: 'GET',
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(json) {
            allReferencias = json.data || json.referencias || [];
            applyFilters();
        },
        error: function(xhr, status, error) {
            $('#referenciasTableBody').html(`<tr><td colspan="8" class="text-center py-4 text-danger">Error al cargar datos: ${error || 'Error de conexión'}</td></tr>`);
        }
    });
}

function applyFilters() {
    const q = ($('#buscadorReferencia').val() || '').toLowerCase();
    const tipo = $('#filtroTipo').val();
    const est = $('#filtroEstado').val();

    filtered = allReferencias.filter(r => {
        const matchQ = !q || (r.nombre||'').toLowerCase().includes(q) || (r.tipo||'').toLowerCase().includes(q) || (r.contacto||'').toLowerCase().includes(q) || (r.telefono||'').toLowerCase().includes(q) || (r.direccion||'').toLowerCase().includes(q);
        const matchTipo = !tipo || r.tipo === tipo;
        
        let matchEst = true;
        if (est === '1') {
            matchEst = r.estado == 1 || r.estado === true;
        } else if (est === '0') {
            matchEst = r.estado == 0 || r.estado === false;
        }

        return matchQ && matchTipo && matchEst;
    });

    page = 1;
    render();
}

function render() {
    const tbody = document.getElementById('referenciasTableBody');
    if (!tbody) return;

    const start = (page - 1) * perPage;
    const pageData = filtered.slice(start, start + perPage);

    if (pageData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-muted">No se encontraron referencias</td></tr>`;
    } else {
        tbody.innerHTML = pageData.map((r, i) => {
            const rowNum = start + i + 1;
            const safeNom = (r.nombre || '').replace(/'/g, "\\'");
            const isActivo = r.estado == 1 || r.estado === true;
            const estadoBadge = isActivo
                ? '<span class="badge badge-subtle-success font-weight-bold" style="font-size: 0.64rem; padding: 1px 4px;">ACTIVO</span>'
                : '<span class="badge badge-subtle-danger font-weight-bold" style="font-size: 0.64rem; padding: 1px 4px;">INACTIVO</span>';

            return `<tr>
                <td class="text-center cell-muted">${rowNum}</td>
                <td class="text-left cell-name text-uppercase" style="white-space: nowrap; text-align: left !important;">
                    ${r.nombre || ''}
                </td>
                <td class="text-left text-uppercase" style="white-space: nowrap; text-align: left !important;">
                    <span class="badge badge-subtle-primary font-weight-bold">${r.tipo || 'GENERAL'}</span>
                </td>
                <td class="text-left cell-muted font-weight-medium" style="white-space: nowrap; text-align: left !important;">
                    ${r.telefono || '—'}
                </td>
                <td class="text-left text-uppercase" style="white-space: nowrap; text-align: left !important;">
                    ${r.contacto || '—'}
                </td>
                <td class="text-left cell-obs" style="text-align: left !important;" title="${r.direccion || ''}">
                    ${r.direccion || '—'}
                </td>
                <td class="text-center" style="white-space: nowrap;">
                    ${estadoBadge}
                </td>
                <td class="text-center" style="white-space: nowrap;">
                    <div class="d-inline-flex align-items-center justify-content-center gap-1">
                        <button onclick="openShowModal(${r.id})" class="btn btn-icon btn-sm btn-subtle-primary" title="Ver Detalles">
                            <i class="bi bi-eye-fill" style="font-size: 0.72rem;"></i>
                        </button>
                        <button onclick="openEditModalById(${r.id})" class="btn btn-icon btn-sm btn-subtle-warning" title="Editar">
                            <i class="bi bi-pencil-square" style="font-size: 0.72rem;"></i>
                        </button>
                        <button onclick="confirmDelete(${r.id}, '${safeNom}')" class="btn btn-icon btn-sm btn-subtle-danger" title="Eliminar">
                            <i class="bi bi-trash3-fill" style="font-size: 0.72rem;"></i>
                        </button>
                    </div>
                </td>
            </tr>`;
        }).join('');
    }

    const totalEl = document.getElementById('totalReferencias');
    if (totalEl) totalEl.textContent = filtered.length;

    const totalPages = Math.ceil(filtered.length / perPage) || 1;
    const infoEl = document.getElementById('tableInfo');
    if (infoEl) infoEl.textContent = `Mostrando ${Math.min(start + 1, filtered.length)}–${Math.min(start + perPage, filtered.length)} de ${filtered.length} referencias`;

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
// MODAL: CREAR REFERENCIA
// ──────────────────────────────────────────
function openCreateModal() {
    $('#createReferenciaForm')[0].reset();
    $('#create_estado').val('1');
    $('#createReferenciaModal').addClass('active');
    setTimeout(() => $('#create_nombre').focus(), 100);
}

function closeCreateModal() {
    $('#createReferenciaModal').removeClass('active');
}

function saveCreateReferencia(e) {
    e.preventDefault();
    const formData = $('#createReferenciaForm').serialize();
    $('#btnSaveCreateReferencia').prop('disabled', true);

    $.ajax({
        url: '{{ route('referencias.store') }}',
        type: 'POST',
        data: formData,
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(res) {
            closeCreateModal();
            $('#btnSaveCreateReferencia').prop('disabled', false);
            Swal.fire({
                icon: 'success',
                title: '¡Registrado!',
                text: 'Centro de referencia agregado correctamente al directorio.',
                timer: 1600,
                showConfirmButton: false
            });
            loadReferencias();
        },
        error: function(xhr) {
            $('#btnSaveCreateReferencia').prop('disabled', false);
            Swal.fire({
                icon: 'error',
                title: 'Error al registrar',
                text: xhr.responseJSON?.message || 'Error al guardar la referencia. Verifique los datos.'
            });
        }
    });
}

// ──────────────────────────────────────────
// MODAL: EDITAR REFERENCIA
// ──────────────────────────────────────────
function openEditModalById(id) {
    const r = allReferencias.find(item => item.id == id);
    if (!r) return;

    $('#edit_referencia_id').val(r.id);
    $('#edit_nombre').val(r.nombre);
    $('#edit_tipo').val(r.tipo || '');
    $('#edit_telefono').val(r.telefono || '');
    $('#edit_email').val(r.email || '');
    $('#edit_contacto').val(r.contacto || '');
    $('#edit_direccion').val(r.direccion || '');
    $('#edit_estado').val(r.estado == 1 || r.estado === true ? '1' : '0');

    $('#editModalSubhead').text(r.nombre);
    closeShowModal();
    $('#editReferenciaModal').addClass('active');
}

function closeEditModal() {
    $('#editReferenciaModal').removeClass('active');
}

function saveEditReferencia(e) {
    e.preventDefault();
    const id = $('#edit_referencia_id').val();
    const formData = $('#editReferenciaForm').serialize();

    $('#btnSaveEditReferencia').prop('disabled', true);

    $.ajax({
        url: '/referencias/' + id,
        type: 'POST',
        data: formData + '&_method=PUT',
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(res) {
            closeEditModal();
            $('#btnSaveEditReferencia').prop('disabled', false);
            Swal.fire({
                icon: 'success',
                title: '¡Guardado!',
                text: 'Información de la referencia actualizada con éxito.',
                timer: 1500,
                showConfirmButton: false
            });
            loadReferencias();
        },
        error: function(xhr) {
            $('#btnSaveEditReferencia').prop('disabled', false);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: xhr.responseJSON?.message || 'Error al guardar los cambios'
            });
        }
    });
}

// ──────────────────────────────────────────
// MODAL: SHOW / DETALLES DE LA REFERENCIA
// ──────────────────────────────────────────
function openShowModal(id) {
    const r = allReferencias.find(item => item.id == id);
    if (!r) return;

    $('#show_nombre').text(r.nombre || '—');
    $('#show_tipo').text(r.tipo || 'GENERAL');
    $('#show_telefono').text(r.telefono || 'No registrado');
    $('#show_contacto').text(r.contacto || 'No registrado');
    $('#show_email').text(r.email || 'No registrado').attr('title', r.email || '');
    $('#show_direccion').text(r.direccion || 'Sin dirección registrada');

    const isActivo = r.estado == 1 || r.estado === true;
    const estadoHtml = isActivo
        ? '<span class="badge badge-subtle-success font-weight-bold px-2 py-1">ACTIVO</span>'
        : '<span class="badge badge-subtle-danger font-weight-bold px-2 py-1">INACTIVO</span>';
    $('#show_estado_badge').html(estadoHtml);

    $('#btnShowToEdit').attr('onclick', `openEditModalById(${r.id})`);
    $('#showReferenciaModal').addClass('active');
}

function closeShowModal() {
    $('#showReferenciaModal').removeClass('active');
}

// ──────────────────────────────────────────
// ELIMINAR REFERENCIA
// ──────────────────────────────────────────
function confirmDelete(id, nom) {
    Swal.fire({
        title: '¿Eliminar Referencia?',
        text: `¿Estás seguro de eliminar "${nom}" del directorio?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            $.ajax({
                url: '/referencias/' + id,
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
                        text: 'Centro de referencia eliminado.',
                        timer: 1500,
                        showConfirmButton: false
                    });
                    loadReferencias();
                },
                error: function(xhr) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: xhr.responseJSON?.message || 'No se pudo eliminar la referencia.'
                    });
                }
            });
        }
    });
}

$(document).ready(function() {
    loadReferencias();

    let searchTimer;
    $('#buscadorReferencia').on('keyup', function() {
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
