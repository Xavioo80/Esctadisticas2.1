@extends('layouts.app')

@section('title', 'Base de Datos de Pacientes - Estadísticas 1.7')

@push('styles')
<style>
    .pacientes-unified-header {
        background-color: var(--bg-surface) !important;
        border: 1px solid var(--border-color) !important;
        border-radius: var(--radius-md, 10px) !important;
        padding: 0.5rem 0.85rem !important;
        box-shadow: var(--shadow-sm) !important;
        margin-bottom: 8px !important;
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: space-between !important;
        flex-wrap: wrap !important;
        gap: 8px 12px !important;
        width: 100% !important;
    }
    .pacientes-brand-block {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
        min-width: 0;
    }
    .pacientes-header-icon-box {
        width: 44px;
        min-height: 44px;
        border-radius: var(--radius-md, 8px);
        background: rgba(77, 124, 254, 0.12);
        color: var(--color-primary);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        align-self: stretch;
    }
    .pacientes-brand-text {
        display: flex;
        flex-direction: column;
        justify-content: center;
        min-width: 0;
    }
    .pacientes-brand-title {
        margin: 0;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        font-size: 1.05rem;
        font-weight: 800;
        color: var(--text-primary);
        line-height: 1.25;
    }
    .pacientes-brand-subtitle {
        margin: 2px 0 0 0;
        font-size: 0.70rem;
        color: var(--text-muted);
        font-weight: 500;
        line-height: 1.2;
    }
    .pacientes-controls-block {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px 8px;
        flex-shrink: 0;
    }
    /* Contenedor unificado para inputs con icono adentro en posición exacta */
    .pacientes-input-box {
        position: relative !important;
        display: inline-flex !important;
        align-items: center !important;
        height: 34px !important;
    }
    .pacientes-input-box .input-icon-inner {
        position: absolute !important;
        left: 10px !important;
        top: 0 !important;
        bottom: 0 !important;
        margin: auto 0 !important;
        height: 16px !important;
        width: 16px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        pointer-events: none !important;
        z-index: 4 !important;
        font-size: 0.85rem !important;
        line-height: 1 !important;
    }
    .pacientes-input-box input {
        height: 34px !important;
        padding-left: 2.05rem !important;
        padding-right: 0.75rem !important;
        font-size: 0.79rem !important;
        background-color: var(--input-bg) !important;
        color: var(--text-primary) !important;
        border: 1px solid var(--border-color) !important;
        border-radius: var(--radius-sm, 6px) !important;
        width: 100% !important;
        line-height: normal !important;
        transition: border-color var(--transition-fast), box-shadow var(--transition-fast) !important;
    }
    .pacientes-input-box input:focus {
        border-color: var(--color-primary) !important;
        box-shadow: 0 0 0 3px rgba(77, 124, 254, 0.18) !important;
        outline: none !important;
    }
    .pacientes-header-sep {
        height: 24px;
        width: 1px;
        background: var(--border-color);
        flex-shrink: 0;
    }
    /* Botones de acción unificados simétricos */
    .btn-unified-action {
        height: 34px !important;
        font-size: 0.76rem !important;
        font-weight: 600 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 0.35rem !important;
        border-radius: var(--radius-sm, 6px) !important;
        border: 1px solid var(--border-color) !important;
        transition: all var(--transition-fast) !important;
        white-space: nowrap !important;
        flex-shrink: 0 !important;
    }
    .btn-unified-action i {
        font-size: 0.85rem !important;
    }
    /* En pantallas normales, medianas y pequeñas (< 1600px): mostrar SOLO ICONOS simétricos */
    @media (max-width: 1599px) {
        .btn-unified-action .btn-text-label {
            display: none !important;
        }
        .btn-unified-action {
            width: 34px !important;
            min-width: 34px !important;
            padding: 0 !important;
        }
    }
    /* Solo en pantallas grandes (>= 1600px): mostrar con texto completo */
    @media (min-width: 1600px) {
        .btn-unified-action .btn-text-label {
            display: inline !important;
        }
        .btn-unified-action {
            width: auto !important;
            min-width: auto !important;
            padding: 0 0.75rem !important;
        }
    }
    /* Tabla ultra compacta, responsiva y al 100% de ancho */
    .pacientes-compact-table {
        width: 100% !important;
        min-width: 100% !important;
        font-size: 0.73rem !important;
        border-collapse: separate !important;
        border-spacing: 0 !important;
        table-layout: auto !important;
    }
    .pacientes-compact-table th {
        padding: 5px 8px !important;
        font-size: 0.72rem !important;
        font-weight: 700 !important;
        color: var(--text-muted) !important;
        border-right: 1px solid var(--border-color) !important;
        white-space: nowrap !important;
        letter-spacing: 0.02em;
    }
    .pacientes-compact-table th:last-child {
        border-right: none !important;
    }
    .pacientes-compact-table td {
        padding: 4px 8px !important;
        font-size: 0.73rem !important;
        border-right: 1px solid var(--border-color) !important;
        white-space: nowrap !important;
        vertical-align: middle !important;
    }
    .pacientes-compact-table td:last-child {
        border-right: none !important;
    }
    .pacientes-compact-table tr:hover td {
        background-color: var(--bg-hover, rgba(77, 124, 254, 0.05)) !important;
    }
    .pacientes-compact-table .table-text-truncate {
        display: inline-block;
        max-width: 320px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        vertical-align: middle;
    }
    .pacientes-compact-table .table-text-truncate-sm {
        display: inline-block;
        max-width: 200px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        vertical-align: middle;
    }
    .pacientes-compact-table .tel-direct-input {
        width: 95px;
        height: 24px;
        font-size: 0.72rem;
        padding: 0 4px;
    }
    .pacientes-compact-table .btn-action-cell {
        width: 24px;
        height: 24px;
        border-radius: var(--radius-sm, 4px);
        padding: 0;
    }
    .pacientes-compact-table .btn-action-cell i {
        font-size: 0.75rem;
    }

    /* En pantallas medianas y laptops (<= 1366px): compactar TODO */
    @media (max-width: 1366px) {
        .pacientes-unified-header {
            padding: 0.4rem 0.65rem !important;
            gap: 6px 10px !important;
        }
        .pacientes-header-icon-box {
            width: 36px !important;
            min-height: 36px !important;
            font-size: 1.3rem !important;
        }
        .pacientes-brand-title {
            font-size: 0.95rem !important;
        }
        .pacientes-brand-subtitle {
            font-size: 0.66rem !important;
        }
        .pacientes-search-wrap {
            width: 190px !important;
        }
        .pacientes-dni-wrap {
            width: 155px !important;
        }
        .pacientes-input-box {
            height: 30px !important;
        }
        .pacientes-input-box input {
            height: 30px !important;
            font-size: 0.73rem !important;
            padding-left: 1.85rem !important;
        }
        .pacientes-input-box .input-icon-inner {
            left: 8px !important;
            font-size: 0.78rem !important;
        }
        .btn-unified-action {
            height: 30px !important;
            width: 30px !important;
            min-width: 30px !important;
        }
        .btn-unified-action i {
            font-size: 0.78rem !important;
        }
        .pacientes-header-sep {
            height: 20px !important;
        }

        /* Tabla compacta en pantallas medianas */
        .pacientes-compact-table {
            font-size: 0.67rem !important;
        }
        .pacientes-compact-table th {
            padding: 2.5px 4px !important;
            font-size: 0.68rem !important;
        }
        .pacientes-compact-table td {
            padding: 1.5px 4px !important;
            font-size: 0.67rem !important;
        }
        .pacientes-compact-table .table-text-truncate {
            max-width: 160px !important;
        }
        .pacientes-compact-table .table-text-truncate-sm {
            max-width: 100px !important;
        }
        .pacientes-compact-table .tel-direct-input {
            width: 76px !important;
            height: 21px !important;
            font-size: 0.67rem !important;
        }
        .pacientes-compact-table .btn-action-cell {
            width: 20px !important;
            height: 20px !important;
        }
        .pacientes-compact-table .btn-action-cell i {
            font-size: 0.65rem !important;
        }
    }

    /* En pantallas pequeñas (<= 991px): ultra compacto */
    @media (max-width: 991px) {
        .pacientes-search-wrap {
            width: 150px !important;
        }
        .pacientes-dni-wrap {
            width: 135px !important;
        }
        .pacientes-compact-table {
            font-size: 0.64rem !important;
        }
        .pacientes-compact-table th {
            padding: 2px 3px !important;
            font-size: 0.65rem !important;
        }
        .pacientes-compact-table td {
            padding: 1px 3px !important;
            font-size: 0.64rem !important;
        }
        .pacientes-compact-table .table-text-truncate {
            max-width: 120px !important;
        }
        .pacientes-compact-table .table-text-truncate-sm {
            max-width: 80px !important;
        }
        .pacientes-compact-table .tel-direct-input {
            width: 68px !important;
            height: 19px !important;
            font-size: 0.63rem !important;
        }
    }
    @media (max-width: 768px) {
        .pacientes-header-sep {
            display: none !important;
        }
        .pacientes-brand-block {
            width: 100% !important;
        }
        .pacientes-controls-block {
            width: 100% !important;
            justify-content: flex-start !important;
        }
    }
    .tel-direct-input:focus {
        border-color: var(--color-primary) !important;
        box-shadow: 0 0 0 2px rgba(77, 124, 254, 0.2) !important;
        outline: none !important;
    }
    .modal-backdrop-custom {
        position: fixed;
        inset: 0;
        z-index: 1050;
        background-color: var(--modal-backdrop-bg, rgba(3, 7, 18, 0.8));
        backdrop-filter: blur(4px);
        display: none !important;
        align-items: center;
        justify-content: center;
        padding: 1rem;
    }
    .modal-backdrop-custom.active {
        display: flex !important;
    }
    .modal-dialog-custom {
        background-color: var(--modal-bg, var(--bg-surface-elevated, #1e293b));
        border: 1px solid var(--modal-border, rgba(255, 255, 255, 0.22));
        border-radius: var(--radius-lg);
        width: 100%;
        max-width: 650px;
        max-height: 90vh;
        box-shadow: var(--modal-shadow, 0 30px 60px -12px rgba(0, 0, 0, 0.85));
        overflow: hidden;
        display: flex;
        flex-direction: column;
    }
</style>
@endpush

@section('content')
<div class="informe-page-wrapper">
    <!-- Header y Barra de Herramientas Unificada y Adaptativa -->
    <div class="informe-header pacientes-unified-header no-print mb-2">
        
        <!-- Bloque Izquierdo: Icono Grande + Título y Subtítulo (Si no cabe pasa a otra fila sin desbordar) -->
        <div class="pacientes-brand-block">
            <!-- Icono Grande que adapta su altura al texto -->
            <div class="pacientes-header-icon-box" title="Base de Datos de Pacientes">
                <i class="bi bi-person-lines-fill"></i>
            </div>

            <!-- Datos: Título, Badge y Subtítulo -->
            <div class="pacientes-brand-text">
                <h2 class="pacientes-brand-title">
                    <span>Base de Datos de Pacientes</span>
                    <span id="badge-total-pacientes" class="badge badge-subtle-primary" style="font-size: 0.76rem; font-weight: 700; padding: 2px 7px; border-radius: 6px;">
                        {{ number_format($totalPacientes) }} Pacientes
                    </span>
                </h2>
                <p class="pacientes-brand-subtitle">
                    Registro local sincronizado automáticamente desde SNVS/SESAL
                </p>
            </div>
        </div>

        <!-- Separador Vertical -->
        <div class="pacientes-header-sep"></div>

        <!-- Bloque Derecho / Controles: Buscador + DNI + Acciones -->
        <div class="pacientes-controls-block ms-auto">
            
            <!-- Buscador General con icono integrado en posición exacta -->
            <div class="pacientes-search-wrap" style="width: 240px; max-width: 100%;">
                <form id="search-pacientes-form" action="{{ route('pacientes.index') }}" method="GET" class="mb-0">
                    <div class="pacientes-input-box">
                        <i class="bi bi-search input-icon-inner text-muted"></i>
                        <input type="text" id="input-search-pacientes" name="search" value="{{ $search }}"
                            placeholder="Buscar DNI, Expediente, Nombre..."
                            title="Buscar por DNI, Expediente, Nombre o Colonia">
                        @if($search)
                            <a href="{{ route('pacientes.index') }}"
                                class="position-absolute" style="right: 10px; top: 50%; transform: translateY(-50%); color: var(--text-muted); z-index: 5;"
                                title="Limpiar búsqueda">
                                <i class="bi bi-x-circle-fill"></i>
                            </a>
                        @endif
                    </div>
                </form>
            </div>

            <!-- Separador Vertical -->
            <div class="pacientes-header-sep"></div>

            <!-- Input DNI + Botón Consultar con icono integrado en posición exacta -->
            <div class="d-flex align-items-center gap-1">
                <div class="pacientes-input-box pacientes-dni-wrap" style="width: 175px;">
                    <i class="bi bi-person-badge input-icon-inner text-warning"></i>
                    <input type="text" id="input-nuevo-dni" maxlength="19"
                        placeholder="DNI (0801-1990-00000)..."
                        class="font-monospace"
                        title="Ingrese DNI para consultar en SESAL/SNVS">
                </div>
                <button type="button" id="btn-buscar-nuevo" class="btn btn-warning btn-sm font-weight-bold btn-unified-action" 
                    title="Buscar este DNI en SESAL/SNVS y agregarlo">
                    <i class="bi bi-cloud-arrow-down-fill"></i>
                    <span class="btn-text-label">Consultar</span>
                </button>
            </div>

            <!-- Mensaje de estado -->
            <span id="status-message" class="badge badge-subtle-info px-2 py-1 d-none" style="font-size: 0.75rem; white-space: nowrap;"></span>

            <!-- Separador Vertical -->
            <div class="pacientes-header-sep"></div>

            <!-- Acciones Masivas simétricas en altura (34px) y con icono solo en pantallas pequeñas -->
            <div class="d-flex align-items-center gap-1">
                <button type="button" id="btn-recargar-tabla" class="btn btn-subtle btn-sm btn-unified-action" 
                    title="Recargar la tabla con los datos locales actuales">
                    <i class="bi bi-arrow-clockwise"></i>
                    <span class="btn-text-label">Recargar</span>
                </button>

                <button type="button" id="btn-recalcular-edades" class="btn btn-subtle-info btn-sm btn-unified-action" 
                    title="Recalcular todas las edades a partir de la fecha de nacimiento">
                    <i class="bi bi-calculator"></i>
                    <span class="btn-text-label">Recalc. Edades</span>
                </button>

                <button type="button" id="btn-resync-pagina" class="btn btn-subtle-primary btn-sm btn-unified-action" 
                    title="Volver a consultar los 50 pacientes de la página actual en SESAL/SNVS">
                    <i class="bi bi-arrow-repeat"></i>
                    <span class="btn-text-label">Resync Página</span>
                </button>

                <button type="button" id="btn-resync-todos" class="btn btn-subtle-danger btn-sm btn-unified-action" 
                    title="ATENCIÓN: Volver a consultar TODOS los pacientes registrados en SESAL/SNVS">
                    <i class="bi bi-cloud-arrow-down-fill"></i>
                    <span class="btn-text-label">Resync Todos</span>
                </button>
            </div>
        </div>
    </div>

    <!-- Contenedor principal de la tabla adaptativo -->
    <div id="pacientes-table-container" class="flex-grow-1 position-relative d-flex flex-column overflow-hidden w-100" style="min-height: 400px; width: 100%;">
        @include('pacientes.partials.table')
    </div>
</div>

<!-- Modal Preview / Confirmación para "Consultar / Sincronizar paciente por DNI" -->
<div id="modal-preview-paciente" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <!-- Header -->
        <div id="modal-preview-header" class="d-flex align-items-center justify-content-between p-3" style="background-color: var(--color-primary); color: #fff;">
            <div class="d-flex align-items-center gap-2">
                <i id="modal-preview-icon" class="bi bi-person-plus-fill" style="font-size: 1.25rem;"></i>
                <div>
                    <h5 id="modal-preview-title" class="mb-0 font-weight-bold" style="font-size: 0.95rem;">Confirmar acción</h5>
                    <small id="modal-preview-subtitle" style="opacity: 0.85; font-size: 0.75rem;">Revisa los datos y selecciona los campos a actualizar</small>
                </div>
            </div>
            <button type="button" id="modal-preview-close" class="btn btn-icon btn-sm" style="color: #fff; background: rgba(255,255,255,0.15);" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Body -->
        <div class="p-3 overflow-auto flex-grow-1" style="max-height: calc(90vh - 120px);">
            <!-- Badge de Estado + Fuentes -->
            <div class="d-flex align-items-center justify-content-between mb-2">
                <div id="modal-preview-badge"></div>
                <small id="modal-preview-fuentes-info" style="color: var(--text-muted); font-size: 0.75rem;"></small>
            </div>
            <p id="modal-preview-message" class="mb-3 font-weight-medium" style="font-size: 0.82rem; color: var(--text-primary);"></p>

            <!-- Barra de selección de todos los checkboxes -->
            <div class="d-flex align-items-center justify-content-between p-2 rounded mb-2" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color); font-size: 0.78rem;">
                <div class="d-flex align-items-center gap-1 font-weight-bold" style="color: var(--text-secondary);">
                    <i class="bi bi-check2-square text-primary"></i>
                    <span>Selecciona los campos a sobreescribir/guardar:</span>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <button type="button" id="btn-modal-select-all" class="btn btn-link p-0 text-primary font-weight-bold" style="font-size: 0.75rem; text-decoration: none;">
                        Seleccionar todos
                    </button>
                    <span style="color: var(--text-muted);">|</span>
                    <button type="button" id="btn-modal-deselect-all" class="btn btn-link p-0 text-muted font-weight-bold" style="font-size: 0.75rem; text-decoration: none;">
                        Deseleccionar todos
                    </button>
                </div>
            </div>

            <!-- Tabla de Campos con Checkboxes -->
            <div class="table-responsive rounded border" style="border-color: var(--border-color) !important; background-color: var(--bg-surface);">
                <table class="table table-sm table-sing mb-0" style="font-size: 0.8rem;">
                    <thead style="background-color: var(--bg-subtle);">
                        <tr>
                            <th class="py-2 px-2 text-center" style="width: 38px;">
                                <i class="bi bi-check-all"></i>
                            </th>
                            <th class="py-2 px-2" style="width: 140px; color: var(--text-muted);">Campo</th>
                            <th class="py-2 px-2" style="color: var(--text-muted);">Valor Actual (BD Local)</th>
                            <th class="py-2 px-2" style="color: var(--text-muted);">Valor Nuevo (SESAL)</th>
                            <th class="py-2 px-2 text-right" style="color: var(--text-muted);">Estado</th>
                        </tr>
                    </thead>
                    <tbody id="modal-preview-fields-tbody">
                    </tbody>
                </table>
            </div>

            <!-- Mensaje de sin cambios -->
            <div id="modal-preview-nochg" class="alert alert-success mt-2 py-2 px-3 d-none mb-0" style="font-size: 0.8rem;">
                <i class="bi bi-check-circle-fill mr-1"></i>
                <span id="modal-preview-nochg-msg">Los datos locales ya están actualizados con SESAL.</span>
            </div>
        </div>

        <!-- Footer -->
        <div class="d-flex align-items-center justify-content-end gap-2 p-3 border-top" style="background-color: var(--bg-subtle); border-color: var(--border-color) !important;">
            <button type="button" id="modal-preview-btn-cancel" class="btn btn-secondary btn-sm" style="font-weight: 600;">
                Cancelar
            </button>
            <button type="button" id="modal-preview-btn-confirm" class="btn btn-primary btn-sm" style="font-weight: 600;">
                <i id="modal-preview-btn-icon" class="bi bi-save mr-1"></i>
                <span id="modal-preview-btn-text">Guardar</span>
            </button>
        </div>
    </div>
</div>
@endsection

@push('scripts')
<script>
    const PACIENTES_UPDATE_URL = "{{ route('pacientes.update_field', ['id' => '__ID__']) }}";
    const PACIENTES_BUSCAR_NUEVO_URL = "{{ route('pacientes.buscar_nuevo') }}";
    const PACIENTES_RESYNC_MASIVO_URL = "{{ route('pacientes.resync_masivo') }}";
    const PACIENTES_RECALC_EDADES_URL = "{{ route('pacientes.recalcular_edades') }}";
    const PACIENTES_INDEX_URL = "{{ route('pacientes.index') }}";
    const CSRF_TOKEN = "{{ csrf_token() }}";

    function mostrarStatus(mensaje, tipo = 'info') {
        const $el = $('#status-message');
        $el.removeClass('d-none badge-subtle-primary badge-subtle-success badge-subtle-warning badge-subtle-danger badge-subtle-info');
        const badgeClasses = {
            info: 'badge-subtle-primary',
            success: 'badge-subtle-success',
            warn: 'badge-subtle-warning',
            error: 'badge-subtle-danger',
            loading: 'badge-subtle-info',
            calc: 'badge-subtle-info'
        };
        $el.addClass(badgeClasses[tipo] || 'badge-subtle-primary').text(mensaje).removeClass('d-none');
    }
    function ocultarStatus() { $('#status-message').addClass('d-none'); }

    // ── Estado de Scroll Infinito Dinámico (100 en 100) ────────────────
    let currentPage = 1;
    let hasMorePages = true;
    let isLoadingMore = false;
    let infiniteObserver = null;

    function initInfiniteScroll() {
        const $root = $('#pacientes-table-root');
        if ($root.length) {
            currentPage = parseInt($root.data('current-page')) || 1;
            hasMorePages = $root.data('has-more') == '1';
            isLoadingMore = false;
        }

        const scrollContainer = document.getElementById('pacientes-scroll-container');
        const sentinel = document.getElementById('infinite-scroll-sentinel');

        if (infiniteObserver) {
            infiniteObserver.disconnect();
            infiniteObserver = null;
        }

        // 1. IntersectionObserver anticipado (rootMargin 500px) para carga ultra fluida
        if ('IntersectionObserver' in window && scrollContainer && sentinel) {
            infiniteObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting && !isLoadingMore && hasMorePages) {
                        cargarSiguientesPacientes();
                    }
                });
            }, {
                root: scrollContainer,
                rootMargin: '500px 0px 0px 0px',
                threshold: 0.01
            });
            infiniteObserver.observe(sentinel);
        }

        // 2. Fallback de Scroll Event con umbral amplio (600px antes del fondo)
        const $scrollContainer = $(scrollContainer);
        $scrollContainer.off('scroll.infinite').on('scroll.infinite', function () {
            if (isLoadingMore || !hasMorePages) return;

            const scrollTop = $(this).scrollTop();
            const innerHeight = $(this).innerHeight();
            const scrollHeight = $(this)[0].scrollHeight;

            if (scrollTop + innerHeight >= scrollHeight - 600) {
                cargarSiguientesPacientes();
            }
        });

        $('#btn-scroll-top').off('click').on('click', function () {
            $('#pacientes-scroll-container').animate({ scrollTop: 0 }, 250);
        });
    }

    function cargarSiguientesPacientes() {
        if (isLoadingMore || !hasMorePages) return;

        isLoadingMore = true;
        $('#infinite-scroll-loader').removeClass('d-none');
        $('#badge-scroll-status').html('<i class="spinner-border spinner-border-sm me-1" style="width:0.65rem;height:0.65rem;border-width:1.5px;"></i> Cargando siguientes 100...');

        const s = $('#input-search-pacientes').val() || '';
        const nextPage = currentPage + 1;

        $.ajax({
            url: PACIENTES_INDEX_URL,
            type: 'GET',
            data: {
                search: s,
                page: nextPage,
                per_page: 100,
                append: 1
            },
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
            success: function (res) {
                if (res && res.success) {
                    if (res.html && res.html.trim().length > 0) {
                        $('#pacientes-tbody').append(res.html);
                        bindDirectTelInputs();
                        bindResyncRowButtons();
                        bindRecalcEdadButtons();
                        bindGuardarFilaButtons();
                    }

                    currentPage = res.current_page;
                    hasMorePages = res.has_more;

                    $('#lbl-cargados').text(Number(res.count_loaded).toLocaleString());
                    $('#lbl-total').text(Number(res.total).toLocaleString());

                    if (!hasMorePages) {
                        $('#infinite-scroll-end').removeClass('d-none');
                        $('#badge-scroll-status').html('<i class="bi bi-check2-all me-1"></i> Lista completa cargada');
                    } else {
                        $('#infinite-scroll-end').addClass('d-none');
                        $('#badge-scroll-status').html('<i class="bi bi-arrow-down-up me-1"></i> Desplazamiento dinámico (100 en 100)');
                    }
                }
            },
            error: function (xhr) {
                console.error("Error al cargar más pacientes:", xhr);
                $('#badge-scroll-status').html('<i class="bi bi-exclamation-triangle me-1"></i> Error de carga');
            },
            complete: function () {
                isLoadingMore = false;
                $('#infinite-scroll-loader').addClass('d-none');
            }
        });
    }

    function recargarTabla(appendSearch = true) {
        const $container = $('#pacientes-table-container');
        $container.css('opacity', '0.5').css('pointer-events', 'none');
        const data = { per_page: 100 };
        if (appendSearch) {
            const s = $('#input-search-pacientes').val();
            if (s) data.search = s;
        }
        $.ajax({
            url: PACIENTES_INDEX_URL,
            type: 'GET',
            data: data,
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
            success: function (html) {
                $container.html(html).css('opacity', '1').css('pointer-events', 'auto');
                bindDirectTelInputs();
                bindResyncRowButtons();
                bindRecalcEdadButtons();
                bindGuardarFilaButtons();
                initInfiniteScroll();
            },
            error: function () {
                $container.css('opacity', '1').css('pointer-events', 'auto');
                mostrarStatus('Error al recargar la tabla.', 'error');
                setTimeout(ocultarStatus, 4000);
            }
        });
    }

    function formatearDniInput(el) {
        let value = el.value.replace(/\D/g, '');
        let formatted = '';
        if (value.length > 0) formatted = value.substring(0, 4);
        if (value.length >= 5) formatted += '-' + value.substring(4, 8);
        if (value.length >= 9) formatted += '-' + value.substring(8, 13);
        el.value = formatted;
    }

    $(document).ready(function () {
        // ── Inicializar Scroll Infinito ─────────────────────────────────
        initInfiniteScroll();

        // ── Búsqueda en tiempo real ─────────────────────────────────────
        let searchTimeout = null;
        $('#input-search-pacientes').on('input', function () {
            clearTimeout(searchTimeout);
            let val = $(this).val();
            searchTimeout = setTimeout(function () {
                $('#pacientes-table-container').css('opacity', '0.5').css('pointer-events', 'none');
                $.ajax({
                    url: PACIENTES_INDEX_URL,
                    type: 'GET',
                    data: { search: val, per_page: 100 },
                    headers: { 'X-Requested-With': 'XMLHttpRequest' },
                    success: function (html) {
                        $('#pacientes-table-container').html(html).css('opacity', '1').css('pointer-events', 'auto');
                        bindDirectTelInputs();
                        bindResyncRowButtons();
                        bindRecalcEdadButtons();
                        bindGuardarFilaButtons();
                        initInfiniteScroll();
                    },
                    error: function () {
                        $('#pacientes-table-container').css('opacity', '1').css('pointer-events', 'auto');
                    }
                });
            }, 300);
        });

        // ── Edición directa de teléfono y botones ───────────────────────
        bindDirectTelInputs();
        bindResyncRowButtons();
        bindRecalcEdadButtons();
        bindGuardarFilaButtons();

        // ── Formateo de DNI en input nuevo ──────────────────────────────
        $('#input-nuevo-dni').on('input', function () { formatearDniInput(this); });
        $('#input-nuevo-dni').on('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('#btn-buscar-nuevo').click(); } });

        // ── Consultar / Agregar paciente por DNI ─────
        let ultimoDniConsultado = '';
        let ultimoIdPacienteResync = null;

        const CAMPOS_CONFIG = [
            { key: 'nombre_completo', label: 'Nombre Completo', icon: 'bi-person' },
            { key: 'fecha_nacimiento', label: 'Fecha Nacimiento', icon: 'bi-calendar-event' },
            { key: 'edad', label: 'Edad', icon: 'bi-hourglass-split' },
            { key: 'telefono', label: 'Teléfono', icon: 'bi-telephone' },
            { key: 'colonia', label: 'Colonia', icon: 'bi-geo-alt' },
            { key: 'departamento', label: 'Departamento', icon: 'bi-map' },
            { key: 'municipio', label: 'Municipio', icon: 'bi-building' },
            { key: 'cod_municipio', label: 'Cód. Municipio', icon: 'bi-upc-scan' }
        ];

        $('#btn-buscar-nuevo').on('click', function () {
            const dni = $('#input-nuevo-dni').val().trim();
            if (!dni || dni.replace(/\D/g, '').length < 5) {
                mostrarStatus('Ingrese un DNI válido (mín. 5 dígitos).', 'warn');
                setTimeout(ocultarStatus, 3500);
                return;
            }
            const $btn = $(this);
            $btn.prop('disabled', true);
            $btn.find('i').removeClass('bi-search').addClass('spinner-border spinner-border-sm');
            mostrarStatus('Consultando SESAL/SNVS...', 'loading');

            $.ajax({
                url: PACIENTES_BUSCAR_NUEVO_URL,
                type: 'POST',
                data: { _token: CSRF_TOKEN, dni: dni, modo: 'preview' },
                success: function (res) {
                    if (res && res.success) {
                        if (res.modo === 'preview') {
                            ultimoDniConsultado = dni;
                            ultimoIdPacienteResync = null;
                            abrirModalPreview(res);
                        } else {
                            postGuardarManejar(res, dni);
                        }
                    } else {
                        mostrarStatus(res?.message || 'No se encontraron datos.', 'warn');
                    }
                },
                error: function (xhr) {
                    const msg = xhr.responseJSON?.message || 'Error al consultar.';
                    mostrarStatus(msg, 'error');
                },
                complete: function () {
                    $btn.prop('disabled', false);
                    $btn.find('i').removeClass('spinner-border spinner-border-sm').addClass('bi-search');
                    setTimeout(ocultarStatus, 5500);
                }
            });
        });

        // ── Modal Preview / Confirmar con Checkboxes por campo ───────────
        function abrirModalPreview(res) {
            const $modal = $('#modal-preview-paciente');
            const $badge = $('#modal-preview-badge');
            const $msg = $('#modal-preview-message');
            const $nochg = $('#modal-preview-nochg');
            const $tbody = $('#modal-preview-fields-tbody');
            const $btnConfirm = $('#modal-preview-btn-confirm');
            const $btnIcon = $('#modal-preview-btn-icon');
            const $btnText = $('#modal-preview-btn-text');
            const $header = $('#modal-preview-header');
            const $iconTitle = $('#modal-preview-icon');
            const $title = $('#modal-preview-title');
            const $subtitle = $('#modal-preview-subtitle');
            const $fuentes = $('#modal-preview-fuentes-info');

            $nochg.addClass('d-none');

            if (res.paciente_id) {
                ultimoIdPacienteResync = res.paciente_id;
            } else if (res.existente && res.existente.id) {
                ultimoIdPacienteResync = res.existente.id;
            }

            if (res.fallback_fuentes && res.fallback_fuentes.length > 0) {
                $fuentes.text('Fuentes locales: ' + res.fallback_fuentes.join(', '));
            } else {
                $fuentes.text('');
            }

            if (res.es_nuevo) {
                $badge.html('<span class="badge badge-subtle-primary px-2 py-1"><i class="bi bi-person-plus mr-1"></i> PACIENTE NUEVO</span>');
                $title.text('Confirmar nuevo paciente');
                $subtitle.text('Selecciona los datos a registrar en la base de datos local');
                $iconTitle.attr('class', 'bi bi-person-plus-fill');
                $btnIcon.attr('class', 'bi bi-person-plus mr-1');
                $btnText.text('Agregar Paciente');
            } else {
                $badge.html('<span class="badge badge-subtle-success px-2 py-1"><i class="bi bi-check-circle mr-1"></i> PACIENTE REGISTRADO</span>');
                $title.text('Confirmar actualización de paciente');
                $subtitle.text('Combina los datos locales con los datos nuevos de SESAL');
                $iconTitle.attr('class', 'bi bi-arrow-repeat');
                $btnIcon.attr('class', 'bi bi-arrow-repeat mr-1');
                $btnText.text('Actualizar Paciente');
            }

            $msg.text(res.message || '');

            let htmlRows = '';
            let hayDiferencias = false;

            CAMPOS_CONFIG.forEach(item => {
                const k = item.key;
                const valLocRaw = res.existente ? res.existente[k] : null;
                const valNueRaw = res.preview_data ? res.preview_data[k] : null;

                const valLocStr = (valLocRaw !== null && valLocRaw !== undefined) ? String(valLocRaw).trim() : '';
                const valNueStr = (valNueRaw !== null && valNueRaw !== undefined) ? String(valNueRaw).trim() : '';

                const tieneLoc = valLocStr !== '' && valLocStr !== '-' && valLocStr.toUpperCase() !== 'NULL';
                const tieneNue = valNueStr !== '' && valNueStr !== '-' && valNueStr.toUpperCase() !== 'NULL';

                let dispLoc = tieneLoc ? valLocStr : '<span style="color: var(--text-muted); font-style: italic;">-- Vacío --</span>';
                let dispNue = tieneNue ? valNueStr : '<span style="color: var(--text-muted); font-style: italic;">-- Vacío --</span>';

                if (k === 'edad') {
                    if (tieneLoc) dispLoc = valLocStr + ' Años';
                    if (tieneNue) dispNue = valNueStr + ' Años';
                }

                let isChecked = false;
                let badgeHtml = '';

                if (res.es_nuevo) {
                    isChecked = tieneNue;
                    if (tieneNue) {
                        badgeHtml = '<span class="badge badge-subtle-primary">Dato nuevo</span>';
                    } else {
                        badgeHtml = '<span class="badge badge-subtle-secondary">Sin dato</span>';
                    }
                } else {
                    if (tieneNue && !tieneLoc) {
                        isChecked = true;
                        hayDiferencias = true;
                        badgeHtml = '<span class="badge badge-subtle-success">Completar</span>';
                    } else if (tieneNue && tieneLoc && valLocStr.toUpperCase() !== valNueStr.toUpperCase()) {
                        isChecked = true;
                        hayDiferencias = true;
                        badgeHtml = '<span class="badge badge-subtle-warning">Actualizar</span>';
                    } else if (!tieneNue && tieneLoc) {
                        isChecked = false;
                        badgeHtml = '<span class="badge badge-subtle-info">Mantener local</span>';
                    } else if (tieneNue && tieneLoc && valLocStr.toUpperCase() === valNueStr.toUpperCase()) {
                        isChecked = true;
                        badgeHtml = '<span class="badge badge-subtle-secondary">Sin cambios</span>';
                    } else {
                        isChecked = false;
                        badgeHtml = '<span class="badge badge-subtle-secondary">Sin dato</span>';
                    }
                }

                htmlRows += `
                    <tr>
                        <td class="py-2 px-2 text-center">
                            <input type="checkbox"
                                   class="chk-campo-preview"
                                   value="${k}"
                                   ${isChecked ? 'checked' : ''} style="cursor: pointer;">
                        </td>
                        <td class="py-2 px-2 font-weight-bold" style="color: var(--text-primary);">
                            <i class="bi ${item.icon} mr-1 text-muted"></i>
                            <span>${item.label}</span>
                        </td>
                        <td class="py-2 px-2" style="color: var(--text-secondary);">${dispLoc}</td>
                        <td class="py-2 px-2 font-weight-bold" style="color: var(--color-primary);">${dispNue}</td>
                        <td class="py-2 px-2 text-right">${badgeHtml}</td>
                    </tr>
                `;
            });

            $tbody.html(htmlRows);

            if (!res.es_nuevo && !hayDiferencias) {
                $nochg.removeClass('d-none');
            }

            $modal.addClass('active');
        }

        // Seleccionar / Deseleccionar todos
        $(document).on('click', '#btn-modal-select-all', function () {
            $('.chk-campo-preview').prop('checked', true);
        });
        $(document).on('click', '#btn-modal-deselect-all', function () {
            $('.chk-campo-preview').prop('checked', false);
        });

        function cerrarModalPreview() {
            $('#modal-preview-paciente').removeClass('active');
        }

        $(document).off('click.previewPac').on('click.previewPac', '#modal-preview-close, #modal-preview-btn-cancel', function () {
            cerrarModalPreview();
        });
        $(document).off('keydown.previewPac').on('keydown.previewPac', function (e) {
            if (e.key === 'Escape' && $('#modal-preview-paciente').hasClass('active')) cerrarModalPreview();
        });

        // Botón Confirmar Modal
        $(document).off('click.previewConfirm').on('click.previewConfirm', '#modal-preview-btn-confirm', function () {
            const $btn = $(this);
            if ($btn.prop('disabled')) return;

            const camposSeleccionados = [];
            $('.chk-campo-preview:checked').each(function () {
                camposSeleccionados.push($(this).val());
            });

            $btn.prop('disabled', true);
            const prevHtml = $btn.html();
            $btn.html('<i class="spinner-border spinner-border-sm mr-1"></i> Procesando...');

            if (ultimoIdPacienteResync) {
                const resyncUrl = "{{ route('pacientes.resync', ['id' => '__ID__']) }}".replace('__ID__', ultimoIdPacienteResync);
                $.ajax({
                    url: resyncUrl,
                    type: 'POST',
                    data: {
                        _token: CSRF_TOKEN,
                        modo: 'confirmar',
                        campos: camposSeleccionados
                    },
                    success: function (res) {
                        if (res && res.success) {
                            postGuardarManejar(res, res.paciente?.dni || ultimoDniConsultado);
                            cerrarModalPreview();
                        } else {
                            mostrarStatus(res?.message || 'Error al actualizar.', 'error');
                            alert(res?.message || 'Error al actualizar.');
                        }
                    },
                    error: function (xhr) {
                        const msg = xhr.responseJSON?.message || 'Error al actualizar.';
                        mostrarStatus(msg, 'error');
                        alert(msg);
                    },
                    complete: function () {
                        $btn.prop('disabled', false);
                        $btn.html(prevHtml);
                    }
                });
            } else {
                $.ajax({
                    url: PACIENTES_BUSCAR_NUEVO_URL,
                    type: 'POST',
                    data: {
                        _token: CSRF_TOKEN,
                        dni: ultimoDniConsultado,
                        modo: 'confirmar',
                        campos: camposSeleccionados
                    },
                    success: function (res) {
                        if (res && res.success) {
                            postGuardarManejar(res, ultimoDniConsultado);
                            cerrarModalPreview();
                        } else {
                            mostrarStatus(res?.message || 'Error al guardar.', 'error');
                            alert(res?.message || 'Error al guardar.');
                        }
                    },
                    error: function (xhr) {
                        const msg = xhr.responseJSON?.message || 'Error al guardar.';
                        mostrarStatus(msg, 'error');
                        alert(msg);
                    },
                    complete: function () {
                        $btn.prop('disabled', false);
                        $btn.html(prevHtml);
                    }
                });
            }
        });

        function postGuardarManejar(res, dniUsado) {
            const nuevoTxt = (res.nuevo || res.modo === 'confirmar' && res.nuevo) ? 'Paciente NUEVO agregado. ' : (res.nuevo === false ? 'Paciente actualizado. ' : '');
            mostrarStatus(nuevoTxt + (res.message || 'OK'), 'success');
            const dniLimpio = $('#input-nuevo-dni').val().replace(/\D/g, '');
            const ultLimpio = (dniUsado || '').replace(/\D/g, '');
            if (dniLimpio === ultLimpio) {
                $('#input-nuevo-dni').val('');
            }
            recargarTabla(false);
            $('#input-search-pacientes').val('');
            ultimoDniConsultado = '';
            ultimoIdPacienteResync = null;
        }

        // ── Recargar tabla ──────────────────────────────
        $('#btn-recargar-tabla').on('click', function () {
            mostrarStatus('Recargando tabla...', 'info');
            recargarTabla(true);
            setTimeout(function () {
                mostrarStatus('Tabla recargada con datos locales.', 'success');
                setTimeout(ocultarStatus, 2500);
            }, 600);
        });

        // ── Recalcular edades ───────────────────────────────────────────
        $('#btn-recalcular-edades').on('click', function () {
            const $btn = $(this);
            if ($btn.prop('disabled')) return;
            $btn.prop('disabled', true);
            const oldHtml = $btn.html();
            $btn.html('<i class="spinner-border spinner-border-sm mr-1"></i> Calculando...');
            mostrarStatus('Recalculando edades...', 'calc');

            $.ajax({
                url: PACIENTES_RECALC_EDADES_URL,
                type: 'POST',
                data: { _token: CSRF_TOKEN },
                success: function (res) {
                    if (res && res.success) {
                        mostrarStatus(res.message || 'Edades recalculadas.', 'success');
                        recargarTabla(true);
                    } else {
                        mostrarStatus(res?.message || 'No se pudo recalcular.', 'error');
                    }
                },
                error: function () {
                    mostrarStatus('Error al recalcular edades.', 'error');
                },
                complete: function () {
                    $btn.prop('disabled', false);
                    $btn.html(oldHtml);
                    setTimeout(ocultarStatus, 5000);
                }
            });
        });

        // ── Resync Página ──────────────
        $('#btn-resync-pagina').on('click', function () {
            if (!confirm('¿Volver a consultar en SESAL/SNVS los 50 pacientes de la página actual?')) return;
            ejecutarResyncMasivo({ todos: false, limite: 50 }, 'Página actual');
        });

        // ── Resync TODOS ──────────────────────────────────
        $('#btn-resync-todos').on('click', function () {
            if (!confirm('ATENCIÓN: Esto volverá a consultar TODOS los pacientes en SESAL/SNVS y puede tardar varios minutos.\n\n¿Desea continuar?')) return;
            ejecutarResyncMasivo({ todos: true, limite: 0 }, 'TODOS los pacientes');
        });

        function ejecutarResyncMasivo(payload, label) {
            const $btn = payload.todos ? $('#btn-resync-todos') : $('#btn-resync-pagina');
            if ($btn.prop('disabled')) return;
            $btn.prop('disabled', true);
            const oldHtml = $btn.html();
            $btn.html('<i class="spinner-border spinner-border-sm mr-1"></i> Procesando...');
            mostrarStatus('Resync (' + label + '): consultando SESAL...', 'loading');

            const reqPayload = { _token: CSRF_TOKEN };
            if (payload.todos) reqPayload.todos = 1;
            if (payload.limite > 0) reqPayload.limite = payload.limite;

            $.ajax({
                url: PACIENTES_RESYNC_MASIVO_URL,
                type: 'POST',
                data: reqPayload,
                timeout: 1000 * 60 * 10,
                success: function (res) {
                    if (res && res.success) {
                        mostrarStatus(res.message, 'success');
                        recargarTabla(true);
                    } else {
                        mostrarStatus(res?.message || 'Error en resync masivo.', 'error');
                    }
                },
                error: function (xhr, status) {
                    const msg = status === 'timeout'
                        ? 'Tiempo de espera agotado. Algunos pacientes sí se actualizaron. Recargue la tabla.'
                        : 'Error en resync: ' + (xhr.responseJSON?.message || 'ver LOG.');
                    mostrarStatus(msg, 'error');
                },
                complete: function () {
                    $btn.prop('disabled', false);
                    $btn.html(oldHtml);
                    setTimeout(ocultarStatus, 7000);
                }
            });
        }
    });

    // ──────────────────────────────────────────────────────────────────
    // Bindeo de botones de resync individual
    // ──────────────────────────────────────────────────────────────────
    function bindResyncRowButtons() {
        const CSRF = document.querySelector('meta[name="csrf-token"]')
            ? document.querySelector('meta[name="csrf-token"]').content
            : CSRF_TOKEN;

        document.querySelectorAll('.btn-resync').forEach(function (btn) {
            if (btn.dataset.resyncBound === '1') return;
            btn.dataset.resyncBound = '1';

            btn.addEventListener('click', function (e) {
                const id = btn.dataset.id;
                const url = btn.dataset.url || ("{{ route('pacientes.resync', ['id' => '__ID__']) }}".replace('__ID__', id));
                const icono = btn.querySelector('i');
                const resyncDirecto = e.shiftKey;

                btn.disabled = true;
                if (icono) {
                    icono.className = 'spinner-border spinner-border-sm';
                }

                const payload = resyncDirecto ? { modo: 'confirmar' } : { modo: 'preview' };

                fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': CSRF },
                    body: JSON.stringify(payload)
                })
                    .then(r => r.json())
                    .then(function (res) {
                        btn.disabled = false;
                        if (icono) {
                            icono.className = 'bi bi-arrow-repeat';
                        }

                        if (res.success) {
                            if (res.modo === 'preview') {
                                ultimoIdPacienteResync = id;
                                ultimoDniConsultado = res.existente?.dni || res.preview_data?.dni || '';
                                abrirModalPreview(res);
                            } else {
                                const row = btn.closest('tr');
                                if (res.paciente) actualizarFilaPaciente(row, res.paciente);
                                mostrarStatus(res.message || 'Paciente actualizado.', 'success');
                                setTimeout(ocultarStatus, 3000);
                            }
                        } else {
                            mostrarStatus(res.message || 'No se pudo sincronizar.', 'warn');
                        }
                    })
                    .catch(function () {
                        btn.disabled = false;
                        if (icono) {
                            icono.className = 'bi bi-arrow-repeat';
                        }
                        mostrarStatus('No se pudo conectar con SESAL.', 'warn');
                        setTimeout(ocultarStatus, 6000);
                    });
            });
        });
    }

    // ──────────────────────────────────────────────────────────────────
    // Bindeo de botones de recalcular edad por fila
    // ──────────────────────────────────────────────────────────────────
    function bindRecalcEdadButtons() {
        const CSRF = document.querySelector('meta[name="csrf-token"]')
            ? document.querySelector('meta[name="csrf-token"]').content
            : CSRF_TOKEN;

        document.querySelectorAll('.btn-recalc-edad').forEach(function (btn) {
            if (btn.dataset.recalcBound === '1') return;
            btn.dataset.recalcBound = '1';

            btn.addEventListener('click', function () {
                const id = btn.dataset.id;
                const url = btn.dataset.url || ("{{ route('pacientes.recalcular_edad', ['id' => '__ID__']) }}".replace('__ID__', id));
                const row = btn.closest('tr');
                const cells = row ? row.querySelectorAll('td') : [];
                const icono = btn.querySelector('i');

                btn.disabled = true;
                if (icono) {
                    icono.className = 'spinner-border spinner-border-sm';
                }

                fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': CSRF },
                    body: JSON.stringify({})
                })
                    .then(r => r.json())
                    .then(function (res) {
                        btn.disabled = false;
                        if (icono) {
                            icono.className = 'bi bi-calculator';
                        }

                        if (res.success) {
                            if (res.edad !== undefined && res.edad !== null && cells[5]) {
                                cells[5].innerHTML =
                                    '<span class="font-weight-bold" style="color: var(--text-primary);">' +
                                    res.edad + ' Años</span>';
                            }
                        }
                    })
                    .catch(function () {
                        btn.disabled = false;
                        if (icono) {
                            icono.className = 'bi bi-calculator';
                        }
                        alert('Error al recalcular edad.');
                    });
            });
        });
    }

    // ──────────────────────────────────────────────────────────────────
    // Bindeo de botones de Guardar edición
    // ──────────────────────────────────────────────────────────────────
    function bindGuardarFilaButtons() {
        document.querySelectorAll('.btn-guardar-fila').forEach(function (btn) {
            if (btn.dataset.guardarBound === '1') return;
            btn.dataset.guardarBound = '1';

            btn.addEventListener('click', function () {
                const row = btn.closest('tr');
                if (!row) return;

                const inputTel = row.querySelector('.tel-direct-input');
                if (inputTel) {
                    guardarTelDirecto($(inputTel), btn);
                }
            });
        });
    }

    function actualizarFilaPaciente(row, p) {
        if (!row || !p) return;
        const cells = row.querySelectorAll('td');

        // cells[1]: DNI Formateado
        if (p.dni && cells[1]) {
            cells[1].textContent = p.dni;
        }
        // cells[2]: Expediente
        if (p.expediente && cells[2]) {
            cells[2].textContent = p.expediente;
        }
        // cells[3]: Nombre Completo
        if (p.nombre_completo && cells[3]) {
            const span = cells[3].querySelector('.table-text-truncate') || cells[3];
            const nameStr = p.nombre_completo.toUpperCase ? p.nombre_completo.toUpperCase() : p.nombre_completo;
            span.textContent = nameStr;
            span.title = nameStr;
        }
        // cells[4]: Fecha Nacimiento
        if (p.fecha_nacimiento && p.fecha_nacimiento !== '-' && cells[4]) {
            cells[4].textContent = p.fecha_nacimiento;
        }
        // cells[5]: Edad
        if (cells[5]) {
            if (p.edad !== undefined && p.edad !== null && p.edad !== '') {
                cells[5].innerHTML = '<span class="font-weight-bold" style="color: var(--text-primary);">' + p.edad + ' Años</span>';
            }
        }
        // cells[6]: Teléfono
        if (cells[6]) {
            const telInput = row.querySelector('.tel-direct-input');
            if (telInput && p.telefono) {
                telInput.value = p.telefono;
                telInput.dataset.original = p.telefono;
            }
        }
        // cells[7]: Colonia / Dirección
        if (p.colonia && p.colonia !== '-' && cells[7]) {
            const span = cells[7].querySelector('.table-text-truncate-sm') || cells[7];
            const colStr = (p.colonia || '').toUpperCase ? (p.colonia || '').toUpperCase() : p.colonia;
            span.textContent = colStr;
            span.title = colStr;
        }
        // cells[8]: Departamento
        if (p.departamento && cells[8]) {
            const span = cells[8].querySelector('.table-text-truncate-sm') || cells[8];
            span.textContent = p.departamento;
            span.title = p.departamento;
        }
        // cells[9]: Municipio
        if (p.municipio && cells[9]) {
            const span = cells[9].querySelector('.table-text-truncate-sm') || cells[9];
            span.textContent = p.municipio;
            span.title = p.municipio;
        }
    }

    // ──────────────────────────────────────────────────────────────────
    // Edición Directa de Teléfono (Auto-guardado con Enter / blur)
    // ──────────────────────────────────────────────────────────────────
    function bindDirectTelInputs() {
        $(document).off('change.telDirect blur.telDirect', '.tel-direct-input')
            .on('change.telDirect blur.telDirect', '.tel-direct-input', function () {
                guardarTelDirecto($(this));
            });

        $(document).off('keydown.telDirect', '.tel-direct-input')
            .on('keydown.telDirect', '.tel-direct-input', function (e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    $(this).trigger('blur');
                } else if (e.key === 'Escape') {
                    const original = $(this).data('original') || '';
                    $(this).val(original).trigger('blur');
                }
            });
    }

    function guardarTelDirecto($input, $triggerBtn = null) {
        if ($input.data('saving')) return;

        const original = ($input.data('original') || '').toString().trim();
        const nuevo = $input.val().trim();

        // Si no ha cambiado y no viene de clic explícito en botón guardar, omitir
        if (original === nuevo && !$triggerBtn) return;

        const id = $input.data('id');
        const $wrap = $input.closest('div');
        const $spin = $wrap.find('.tel-direct-saving');
        const $check = $wrap.find('.tel-direct-check');

        $input.data('saving', true);
        $spin.removeClass('d-none');
        $check.addClass('d-none');

        let iconoBtn = null;
        if ($triggerBtn) {
            $triggerBtn.disabled = true;
            iconoBtn = $triggerBtn.querySelector('i');
            if (iconoBtn) iconoBtn.className = 'spinner-border spinner-border-sm';
        }

        const url = PACIENTES_UPDATE_URL.replace('__ID__', id);

        $.ajax({
            url: url,
            type: 'POST',
            data: { _method: 'PATCH', _token: CSRF_TOKEN, field: 'telefono', value: nuevo },
            success: function (res) {
                $input.data('saving', false);
                $spin.addClass('d-none');

                const savedVal = res.value || '';
                $input.val(savedVal);
                $input.data('original', savedVal);

                $input.css('border-color', '#10b981');
                $check.removeClass('d-none');
                setTimeout(function () {
                    $check.addClass('d-none');
                    $input.css('border-color', '');
                }, 1800);

                if ($triggerBtn) {
                    $triggerBtn.disabled = false;
                    if (iconoBtn) iconoBtn.className = 'bi bi-check-lg text-success';
                    setTimeout(function () {
                        if (iconoBtn) iconoBtn.className = 'bi bi-save';
                    }, 1800);
                }
            },
            error: function () {
                $input.data('saving', false);
                $spin.addClass('d-none');
                $input.val(original);
                $input.css('border-color', '#ef4444');
                setTimeout(function () { $input.css('border-color', ''); }, 2200);

                if ($triggerBtn) {
                    $triggerBtn.disabled = false;
                    if (iconoBtn) iconoBtn.className = 'bi bi-save';
                }
                mostrarStatus('Error al actualizar el teléfono.', 'error');
                setTimeout(ocultarStatus, 4000);
            }
        });
    }
</script>
@endpush