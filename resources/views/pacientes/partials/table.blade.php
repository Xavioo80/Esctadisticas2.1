<div id="pacientes-table-root" 
    class="h-100 d-flex flex-column justify-content-between overflow-hidden w-100" 
    style="display: flex !important; flex-direction: column !important; width: 100% !important;"
    data-current-page="{{ $pacientes->currentPage() }}"
    data-has-more="{{ $pacientes->hasMorePages() ? '1' : '0' }}"
    data-total="{{ $totalFiltrados ?? $totalPacientes }}"
    data-loaded="{{ $pacientes->lastItem() ?? count($pacientes) }}">

    <!-- Contenedor con Scroll Vertical para carga dinámica de 100 en 100 -->
    <div id="pacientes-scroll-container" 
        class="table-responsive flex-grow-1 w-100" 
        style="border-radius: var(--radius-md); border: 1px solid var(--border-color); background-color: var(--bg-surface); overflow-y: auto; max-height: calc(100vh - 170px); width: 100% !important;">
        
        <table class="table table-hover table-sing pacientes-compact-table mb-0 w-100" style="width: 100% !important; min-width: 100% !important;">
            <thead style="position: sticky; top: 0; z-index: 10; background-color: var(--bg-subtle); border-bottom: 2px solid var(--border-color);">
                <tr>
                    <th class="text-center" style="width: 38px;">N°</th>
                    <th style="width: 135px;">DNI Formateado</th>
                    <th class="text-center font-monospace" style="width: 90px;">Expediente</th>
                    <th style="min-width: 220px;">Nombre Completo</th>
                    <th class="text-center" style="width: 95px;">Fecha Nac.</th>
                    <th class="text-center" style="width: 75px;">Edad</th>
                    <th class="text-center" style="width: 110px;">Teléfono</th>
                    <th style="min-width: 160px;">Colonia / Dirección</th>
                    <th style="width: 150px;">Departamento</th>
                    <th style="width: 140px;">Municipio</th>
                    <th class="text-center" style="width: 80px;">Acciones</th>
                </tr>
            </thead>
            <tbody id="pacientes-tbody" style="color: var(--text-primary);">
                @include('pacientes.partials.rows')
            </tbody>
        </table>

        <!-- Sentinel invisible para detección ultra rápida con IntersectionObserver -->
        <div id="infinite-scroll-sentinel" style="height: 2px; width: 100%; pointer-events: none; opacity: 0;"></div>

        <!-- Loader dinámico al final del scroll -->
        <div id="infinite-scroll-loader" class="d-none py-2 text-center w-100" style="background: var(--bg-subtle); border-top: 1px dashed var(--border-color);">
            <span class="badge badge-subtle-primary px-3 py-1 font-weight-bold" style="font-size: 0.76rem;">
                <i class="spinner-border spinner-border-sm me-1" style="width: 0.75rem; height: 0.75rem; border-width: 1.5px;"></i>
                Cargando 100 pacientes más...
            </span>
        </div>

        <!-- Indicador de fin de lista -->
        <div id="infinite-scroll-end" class="{{ $pacientes->hasMorePages() ? 'd-none' : '' }} py-2 text-center w-100" style="background: var(--bg-subtle); border-top: 1px solid var(--border-color); color: var(--text-muted); font-size: 0.72rem;">
            <i class="bi bi-check-circle-fill text-success me-1"></i> Se han cargado todos los registros ({{ number_format($totalFiltrados ?? $totalPacientes) }} pacientes).
        </div>
    </div>

    <!-- Barra de Estado y Progreso de Carga Dinámica al 100% de ancho -->
    <div class="mt-2 w-100 d-flex flex-column flex-md-row align-items-center justify-content-between py-1 px-3 rounded" style="background-color: var(--bg-surface); border: 1px solid var(--border-color); gap: 0.5rem; width: 100% !important; flex-shrink: 0 !important;">
        <div style="color: var(--text-secondary); font-size: 0.78rem; font-weight: 500;">
            Mostrando <span id="lbl-cargados" class="font-weight-bold" style="color: var(--color-primary);">{{ number_format($pacientes->lastItem() ?? count($pacientes)) }}</span> de <span id="lbl-total" class="font-weight-bold" style="color: var(--color-primary);">{{ number_format($totalFiltrados ?? $totalPacientes) }}</span> pacientes
        </div>

        <div class="d-flex align-items-center gap-2">
            <span id="badge-scroll-status" class="badge badge-subtle-info px-2 py-0.5" style="font-size: 0.72rem; font-weight: 600;">
                <i class="bi bi-arrow-down-up me-1"></i> Desplazamiento dinámico (100 en 100)
            </span>
            <button type="button" id="btn-scroll-top" class="btn btn-icon btn-xs btn-subtle" title="Volver al inicio de la tabla" style="width: 24px; height: 24px; border-radius: 4px; padding: 0;">
                <i class="bi bi-chevron-bar-up" style="font-size: 0.75rem;"></i>
            </button>
        </div>
    </div>
</div>


