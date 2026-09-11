@extends('layouts.app')

@section('title', 'Catálogo de Colonias y Barrios - Estadísticas 1.7')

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
        max-width: 600px;
        max-height: 92vh;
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
    .grid-col-4  { grid-column: span 4; }

    @media (max-width: 768px) {
        .grid-col-8, .grid-col-4 {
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
                <i class="bi bi-geo-alt-fill text-primary" style="font-size: 1.25rem;"></i> Catálogo de Colonias y Barrios
                <span id="coloniaCountBadge" class="badge badge-subtle-primary" style="font-size: 0.78rem; font-weight: 700; padding: 4px 8px; border-radius: 6px; margin-left: 6px;">
                    <span id="totalColonias">...</span> Colonias
                </span>
            </h2>
        </div>

        <!-- Filtros y Acciones en la Misma Fila -->
        <div style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 10px !important; flex-shrink: 0 !important;">
            <!-- Buscar Colonia -->
            <div style="position: relative; width: 300px; display: inline-block;">
                <i class="bi bi-search" style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 0.8rem; pointer-events: none; z-index: 2;"></i>
                <input type="search" id="buscadorColonia" class="form-control form-control-sm"
                    style="padding-left: 2rem !important; height: 32px !important; font-size: 0.82rem !important; background-color: var(--input-bg) !important; color: var(--text-primary) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-sm) !important;"
                    placeholder="Buscar por colonia, código...">
            </div>

            <!-- Botón Nueva Colonia (Abre Modal) -->
            <button type="button" onclick="openCreateModal()" class="btn btn-primary btn-sm"
                style="height: 32px !important; display: inline-flex !important; align-items: center !important; gap: 6px !important; font-weight: 700 !important; font-size: 0.82rem !important; white-space: nowrap !important; border-radius: var(--radius-sm) !important; padding: 0 14px !important;">
                <i class="bi bi-plus-circle-fill"></i> Nueva Colonia
            </button>
        </div>
    </div>

    <!-- Contenedor Principal de la Tabla -->
    <div class="table-responsive flex-grow-1" style="border-radius: var(--radius-md); border: 1px solid var(--border-color); background-color: var(--bg-surface); overflow-y: auto; overflow-x: hidden; max-height: calc(100vh - 170px); width: 100%;">
        <table id="colonias-table" class="table table-hover directory-table mb-0">
            <thead style="position: sticky; top: 0; z-index: 10;">
                <tr>
                    <th class="text-center" style="width: 5%;">N°</th>
                    <th class="text-center" style="width: 12%;">Código</th>
                    <th class="text-left" style="width: 73%; text-align: left !important;">Nombre de Colonia / Barrio</th>
                    <th class="text-center" style="width: 10%;">Acciones</th>
                </tr>
            </thead>
            <tbody id="coloniasTableBody">
                <tr>
                    <td colspan="4" class="text-center py-3 text-muted">
                        <div class="spinner-border spinner-border-sm text-primary mr-2" role="status"></div>
                        Cargando catálogo de colonias...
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
     MODAL: CREAR NUEVA COLONIA
     ========================================== -->
<div id="createColoniaModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <!-- Header -->
        <div class="modal-header-custom" style="display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 14px !important; padding: 1.15rem 1.6rem !important;">
            <div style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 14px !important; flex: 1 1 auto !important; min-width: 0 !important;">
                <div class="modal-icon-badge">
                    <i class="bi bi-geo-alt-fill"></i>
                </div>
                <div style="display: flex !important; flex-direction: column !important; justify-content: center !important; min-width: 0 !important;">
                    <h5 class="mb-0 font-weight-bold" style="font-size: 1.1rem !important; color: #ffffff !important; line-height: 1.25 !important; letter-spacing: -0.2px !important; margin: 0 !important;">Registrar Nueva Colonia</h5>
                    <small style="opacity: 0.92 !important; font-size: 0.8rem !important; color: rgba(255,255,255,0.95) !important; font-weight: 500 !important; margin-top: 3px !important; line-height: 1.2 !important;">Catálogo geográfico y zonificación comunitaria</small>
                </div>
            </div>
            <button type="button" onclick="closeCreateModal()" class="modal-close-btn" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Form Body -->
        <form id="createColoniaForm" onsubmit="saveCreateColonia(event)">
            @csrf
            <div class="modal-form-grid" style="padding-top: 1.5rem !important;">
                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-hash"></i> CÓDIGO <span class="text-danger">*</span></label>
                    <input type="number" id="create_COD_COL" name="COD_COL" required
                        class="font-monospace font-weight-bold"
                        style="color: #2563eb; font-size: 1rem; font-weight: 800;">
                </div>

                <div class="modal-field grid-col-8">
                    <label><i class="bi bi-signpost-2"></i> NOMBRE DE LA COLONIA / BARRIO <span class="text-danger">*</span></label>
                    <input type="text" id="create_COLONIA" name="COLONIA" required
                        placeholder="Ej: COL. EL TRAPICHE"
                        class="text-uppercase font-weight-semibold">
                </div>
            </div>

            <!-- Footer -->
            <div class="d-flex align-items-center justify-content-between px-4 py-3" style="background-color: var(--bg-surface);">
                <button type="button" onclick="closeCreateModal()" class="btn-modal-cancel">
                    Cancelar
                </button>
                <button type="submit" id="btnSaveCreateColonia" class="btn-modal-submit">
                    <i class="bi bi-check-circle-fill"></i> Guardar Colonia
                </button>
            </div>
        </form>
    </div>
</div>

<!-- ==========================================
     MODAL: EDITAR COLONIA
     ========================================== -->
<div id="editColoniaModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <!-- Header -->
        <div class="modal-header-custom" style="background: #0284c7; display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 14px !important; padding: 1.15rem 1.6rem !important;">
            <div style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 14px !important; flex: 1 1 auto !important; min-width: 0 !important;">
                <div class="modal-icon-badge">
                    <i class="bi bi-pencil-square"></i>
                </div>
                <div style="display: flex !important; flex-direction: column !important; justify-content: center !important; min-width: 0 !important;">
                    <h5 class="mb-0 font-weight-bold" style="font-size: 1.1rem !important; color: #ffffff !important; line-height: 1.25 !important; letter-spacing: -0.2px !important; margin: 0 !important;">Editar Información de Colonia</h5>
                    <small id="editModalSubhead" style="opacity: 0.92 !important; font-size: 0.8rem !important; color: rgba(255,255,255,0.95) !important; font-weight: 500 !important; margin-top: 3px !important; line-height: 1.2 !important;">Modificar datos geográficos</small>
                </div>
            </div>
            <button type="button" onclick="closeEditModal()" class="modal-close-btn" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Form Body -->
        <form id="editColoniaForm" onsubmit="saveEditColonia(event)">
            @csrf
            <input type="hidden" id="edit_colonia_id" name="id">

            <div class="modal-form-grid" style="padding-top: 1.5rem !important;">
                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-hash"></i> CÓDIGO <span class="text-danger">*</span></label>
                    <input type="number" id="edit_COD_COL" name="COD_COL" required
                        class="font-monospace font-weight-bold"
                        style="color: #0284c7; font-size: 1rem; font-weight: 800;">
                </div>

                <div class="modal-field grid-col-8">
                    <label><i class="bi bi-signpost-2"></i> NOMBRE DE LA COLONIA / BARRIO <span class="text-danger">*</span></label>
                    <input type="text" id="edit_COLONIA" name="COLONIA" required
                        class="text-uppercase font-weight-semibold">
                </div>
            </div>

            <!-- Footer -->
            <div class="d-flex align-items-center justify-content-between px-4 py-3" style="background-color: var(--bg-surface);">
                <button type="button" onclick="closeEditModal()" class="btn-modal-cancel">
                    Cancelar
                </button>
                <button type="submit" id="btnSaveEditColonia" class="btn-modal-submit" style="background-color: #0284c7;">
                    <i class="bi bi-check-circle-fill"></i> Guardar Cambios
                </button>
            </div>
        </form>
    </div>
</div>

<!-- ==========================================
     MODAL: VER DETALLES DE LA COLONIA (SHOW)
     ========================================== -->
<div id="showColoniaModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom" style="max-width: 520px;">
        <!-- Header -->
        <div class="modal-header-custom" style="background: linear-gradient(135deg, #6366f1, #4f46e5);">
            <div class="d-flex align-items-center gap-2.5">
                <div class="d-inline-flex align-items-center justify-content-center" style="width: 36px; height: 36px; border-radius: 9px; background: rgba(255,255,255,0.2); color: #fff;">
                    <i class="bi bi-geo-alt-fill" style="font-size: 1.25rem;"></i>
                </div>
                <div>
                    <h5 class="mb-0 font-weight-bold" style="font-size: 0.96rem; color: #fff;" id="show_modal_title">Ficha de Colonia / Barrio</h5>
                    <small style="opacity: 0.9; font-size: 0.75rem; color: rgba(255,255,255,0.9);">Catálogo geográfico de salud</small>
                </div>
            </div>
            <button type="button" onclick="closeShowModal()" class="btn btn-icon btn-sm" style="color: #fff; background: rgba(255,255,255,0.18); width: 30px; height: 30px; border-radius: 8px; border: none; display: flex; align-items: center; justify-content: center;" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Body -->
        <div class="p-3.5 overflow-auto" style="max-height: calc(85vh - 120px);">
            <div class="d-flex align-items-center gap-3 p-3 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                <div class="d-inline-flex align-items-center justify-content-center shrink-0" style="width: 48px; height: 48px; border-radius: var(--radius-md); background: rgba(77, 124, 254, 0.15); color: var(--color-primary);">
                    <i class="bi bi-pin-map-fill" style="font-size: 1.65rem;"></i>
                </div>
                <div class="flex-grow-1">
                    <h4 class="mb-1 font-weight-bold text-uppercase" id="show_COLONIA" style="font-size: 1.05rem; color: var(--text-primary);"></h4>
                    <div class="d-flex align-items-center gap-2">
                        <span class="badge badge-subtle-primary font-monospace font-weight-bold" id="show_COD_COL"></span>
                        <span class="badge badge-subtle-success font-weight-bold" style="font-size: 0.70rem;">REGISTRADO</span>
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
                <i class="bi bi-pencil-square mr-1"></i> Editar Colonia
            </button>
        </div>
    </div>
</div>
@endsection

@push('scripts')
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
<script>
let allColonias = [];
let filtered = [];
let page = 1;
const perPage = 50;

function loadColonias() {
    $.ajax({
        url: '{{ route('colonias.index') }}',
        type: 'GET',
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(json) {
            allColonias = json.data || json.colonias || [];
            applyFilters();
        },
        error: function(xhr, status, error) {
            $('#coloniasTableBody').html(`<tr><td colspan="4" class="text-center py-4 text-danger">Error al cargar datos: ${error || 'Error de conexión'}</td></tr>`);
        }
    });
}

function applyFilters() {
    const q = ($('#buscadorColonia').val() || '').toLowerCase();

    filtered = allColonias.filter(c => {
        const matchQ = !q || (c.COLONIA||'').toLowerCase().includes(q) || String(c.COD_COL||'').toLowerCase().includes(q);
        return matchQ;
    });

    page = 1;
    render();
}

function render() {
    const tbody = document.getElementById('coloniasTableBody');
    if (!tbody) return;

    const start = (page - 1) * perPage;
    const pageData = filtered.slice(start, start + perPage);

    if (pageData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-muted">No se encontraron colonias que coincidan con la búsqueda</td></tr>`;
    } else {
        tbody.innerHTML = pageData.map((c, i) => {
            const rowNum = start + i + 1;
            const safeNom = (c.COLONIA || '').replace(/'/g, "\\'");

            return `<tr>
                <td class="text-center cell-muted">${rowNum}</td>
                <td class="text-center" style="white-space: nowrap;">
                    <span class="badge badge-subtle-primary font-monospace font-weight-bold">#${c.COD_COL || '—'}</span>
                </td>
                <td class="text-left cell-name text-uppercase" style="white-space: nowrap; text-align: left !important;">
                    ${c.COLONIA || ''}
                </td>
                <td class="text-center" style="white-space: nowrap;">
                    <div class="d-inline-flex align-items-center justify-content-center gap-1">
                        <button onclick="openShowModal(${c.id})" class="btn btn-icon btn-sm btn-subtle-primary" title="Ver Detalles">
                            <i class="bi bi-eye-fill" style="font-size: 0.72rem;"></i>
                        </button>
                        <button onclick="openEditModalById(${c.id})" class="btn btn-icon btn-sm btn-subtle-warning" title="Editar">
                            <i class="bi bi-pencil-square" style="font-size: 0.72rem;"></i>
                        </button>
                        <button onclick="confirmDelete(${c.id}, '${safeNom}', '${c.COD_COL}')" class="btn btn-icon btn-sm btn-subtle-danger" title="Eliminar">
                            <i class="bi bi-trash3-fill" style="font-size: 0.72rem;"></i>
                        </button>
                    </div>
                </td>
            </tr>`;
        }).join('');
    }

    const totalEl = document.getElementById('totalColonias');
    if (totalEl) totalEl.textContent = filtered.length;

    const totalPages = Math.ceil(filtered.length / perPage) || 1;
    const infoEl = document.getElementById('tableInfo');
    if (infoEl) infoEl.textContent = `Mostrando ${Math.min(start + 1, filtered.length)}–${Math.min(start + perPage, filtered.length)} de ${filtered.length} colonias`;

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
// MODAL: CREAR COLONIA
// ──────────────────────────────────────────
function openCreateModal() {
    $('#createColoniaForm')[0].reset();

    // Calcular código sugerido basado en el máximo actual numérico
    let maxCode = 0;
    allColonias.forEach(c => {
        const num = parseInt(c.COD_COL, 10);
        if (!isNaN(num) && num > maxCode) maxCode = num;
    });
    $('#create_COD_COL').val(maxCode + 1);

    $('#createColoniaModal').addClass('active');
    setTimeout(() => $('#create_COLONIA').focus(), 100);
}

function closeCreateModal() {
    $('#createColoniaModal').removeClass('active');
}

function saveCreateColonia(e) {
    e.preventDefault();
    const formData = $('#createColoniaForm').serialize();
    $('#btnSaveCreateColonia').prop('disabled', true);

    $.ajax({
        url: '{{ route('colonias.store') }}',
        type: 'POST',
        data: formData,
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(res) {
            closeCreateModal();
            $('#btnSaveCreateColonia').prop('disabled', false);
            Swal.fire({
                icon: 'success',
                title: '¡Registrado!',
                text: 'Colonia agregada correctamente al catálogo.',
                timer: 1600,
                showConfirmButton: false
            });
            loadColonias();
        },
        error: function(xhr) {
            $('#btnSaveCreateColonia').prop('disabled', false);
            Swal.fire({
                icon: 'error',
                title: 'Error al registrar',
                text: xhr.responseJSON?.message || 'Error al guardar la colonia. Verifique los datos.'
            });
        }
    });
}

// ──────────────────────────────────────────
// MODAL: EDITAR COLONIA
// ──────────────────────────────────────────
function openEditModalById(id) {
    const c = allColonias.find(item => item.id == id);
    if (!c) return;

    $('#edit_colonia_id').val(c.id);
    $('#edit_COD_COL').val(c.COD_COL);
    $('#edit_COLONIA').val(c.COLONIA);

    $('#editModalSubhead').text(c.COLONIA);
    closeShowModal();
    $('#editColoniaModal').addClass('active');
}

function closeEditModal() {
    $('#editColoniaModal').removeClass('active');
}

function saveEditColonia(e) {
    e.preventDefault();
    const id = $('#edit_colonia_id').val();
    const formData = $('#editColoniaForm').serialize();

    $('#btnSaveEditColonia').prop('disabled', true);

    $.ajax({
        url: '/colonias/' + id,
        type: 'POST',
        data: formData + '&_method=PUT',
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(res) {
            closeEditModal();
            $('#btnSaveEditColonia').prop('disabled', false);
            Swal.fire({
                icon: 'success',
                title: '¡Guardado!',
                text: 'Información de la colonia actualizada con éxito.',
                timer: 1500,
                showConfirmButton: false
            });
            loadColonias();
        },
        error: function(xhr) {
            $('#btnSaveEditColonia').prop('disabled', false);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: xhr.responseJSON?.message || 'Error al guardar los cambios'
            });
        }
    });
}

// ──────────────────────────────────────────
// MODAL: SHOW / DETALLES DE LA COLONIA
// ──────────────────────────────────────────
function openShowModal(id) {
    const c = allColonias.find(item => item.id == id);
    if (!c) return;

    $('#show_COLONIA').text(c.COLONIA || '—');
    $('#show_COD_COL').text('CÓD: ' + (c.COD_COL || '—'));

    $('#btnShowToEdit').attr('onclick', `openEditModalById(${c.id})`);
    $('#showColoniaModal').addClass('active');
}

function closeShowModal() {
    $('#showColoniaModal').removeClass('active');
}

// ──────────────────────────────────────────
// ELIMINAR COLONIA
// ──────────────────────────────────────────
function confirmDelete(id, nom, cod) {
    Swal.fire({
        title: '¿Eliminar Colonia?',
        text: `¿Estás seguro de eliminar "${nom}" (Código: ${cod})?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            $.ajax({
                url: '/colonias/' + id,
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
                        text: 'Colonia eliminada del catálogo.',
                        timer: 1500,
                        showConfirmButton: false
                    });
                    loadColonias();
                },
                error: function(xhr) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: xhr.responseJSON?.message || 'No se pudo eliminar la colonia.'
                    });
                }
            });
        }
    });
}

$(document).ready(function() {
    loadColonias();

    let searchTimer;
    $('#buscadorColonia').on('keyup', function() {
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
