<!-- Modal Buscador de Médicos -->
<div class="modal fade modal-buscador-custom" id="modalBuscadorMedicos" tabindex="-1" role="dialog" aria-labelledby="modalMedicosLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" role="document" style="max-width: 680px;">
        <div class="modal-content border-0 shadow-lg">
            <div class="modal-header d-flex align-items-center justify-content-between py-2 px-3">
                <div class="d-flex align-items-center gap-2">
                    <div class="modal-icon-badge bg-primary-subtle text-primary">
                        <i class="bi bi-person-badge"></i>
                    </div>
                    <div>
                        <h5 class="modal-title font-weight-bold mb-0" id="modalMedicosLabel">Buscar Médico</h5>
                        <small class="text-muted">Seleccione un médico del directorio (Alt+M)</small>
                    </div>
                </div>
                <button type="button" class="btn-close-modal" data-dismiss="modal" aria-label="Cerrar">
                    <i class="bi bi-x-lg"></i>
                </button>
            </div>
            <div class="modal-body p-3">
                <div class="input-group mb-2">
                    <div class="input-group-prepend">
                        <span class="input-group-text modal-search-addon">
                            <i class="bi bi-search text-muted"></i>
                        </span>
                    </div>
                    <input type="text" class="form-control modal-search-input" id="searchMedico"
                        placeholder="Buscar por código, nombre o especialidad..." ng-model="searchMedicoText" autocomplete="off">
                    <div class="input-group-append" ng-show="searchMedicoText">
                        <button class="btn btn-outline-secondary btn-clear-search" type="button" ng-click="searchMedicoText = ''" title="Limpiar búsqueda">
                            <i class="bi bi-x"></i>
                        </button>
                    </div>
                </div>

                <div class="d-flex align-items-center justify-content-between mb-2 px-1">
                    <span class="text-muted small">
                        <i class="bi bi-filter mr-1"></i> Resultados: <strong class="text-primary">@{{ (medicosList | filter:searchMedicoText).length }}</strong> médicos
                    </span>
                    <span class="badge badge-subtle-secondary small">Clic en la fila para seleccionar</span>
                </div>

                <div class="table-responsive modal-table-wrapper">
                    <table class="table table-sm table-hover w-100 sing-modal-table mb-0">
                        <thead>
                            <tr>
                                <th style="width: 80px;" class="text-center">Código</th>
                                <th>Nombre del Médico</th>
                                <th style="width: 170px;">Especialidad</th>
                                <th style="width: 100px;" class="text-center">Jornada</th>
                                <th style="width: 110px;" class="text-center">Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr ng-repeat="medico in medicosList | filter:searchMedicoText" 
                                ng-click="seleccionarMedico(medico)"
                                class="cursor-pointer modal-table-row">
                                <td class="text-center font-weight-bold">
                                    <span class="badge badge-soft-primary">@{{medico.COD_MED}}</span>
                                </td>
                                <td class="font-weight-bold text-truncate" style="max-width: 260px;" title="@{{medico.NOM_MED}}">
                                    @{{medico.NOM_MED}}
                                </td>
                                <td class="text-truncate" style="max-width: 170px;" title="@{{medico.ESPECIALIDAD}}">
                                    @{{medico.ESPECIALIDAD || '-'}}
                                </td>
                                <td class="text-center">
                                    <span class="badge badge-soft-info" ng-if="medico.JORNADA">@{{medico.JORNADA}}</span>
                                    <span class="text-muted small" ng-if="!medico.JORNADA">-</span>
                                </td>
                                <td class="text-center">
                                    <button type="button" class="btn btn-xs btn-primary d-inline-flex align-items-center gap-1 font-weight-semibold"
                                        ng-click="seleccionarMedico(medico); $event.stopPropagation();">
                                        <i class="bi bi-check2"></i> Seleccionar
                                    </button>
                                </td>
                            </tr>
                            <tr ng-if="(medicosList | filter:searchMedicoText).length === 0">
                                <td colspan="5" class="text-center py-4 text-muted">
                                    <i class="bi bi-search font-size-24 d-block mb-1 text-muted opacity-50"></i>
                                    No se encontraron médicos que coincidan con "<strong>@{{searchMedicoText}}</strong>"
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <div class="modal-footer py-2 px-3 d-flex justify-content-between align-items-center bg-subtle">
                <small class="text-muted"><kbd>Esc</kbd> para cerrar</small>
                <button type="button" class="btn btn-sm btn-subtle" data-dismiss="modal">Cerrar</button>
            </div>
        </div>
    </div>
</div>

<!-- Modal Buscador de Diagnósticos -->
<div class="modal fade modal-buscador-custom" id="modalBuscadorDiagnosticos" tabindex="-1" role="dialog" aria-labelledby="modalDiagnosticosLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" role="document" style="max-width: 640px;">
        <div class="modal-content border-0 shadow-lg">
            <div class="modal-header d-flex align-items-center justify-content-between py-2 px-3">
                <div class="d-flex align-items-center gap-2">
                    <div class="modal-icon-badge bg-info-subtle text-info">
                        <i class="bi bi-heart-pulse"></i>
                    </div>
                    <div>
                        <h5 class="modal-title font-weight-bold mb-0" id="modalDiagnosticosLabel">Buscar Diagnóstico (CIE-10 / AT-1)</h5>
                        <small class="text-muted">Consulte y seleccione patologías del catálogo (Alt+D)</small>
                    </div>
                </div>
                <button type="button" class="btn-close-modal" data-dismiss="modal" aria-label="Cerrar">
                    <i class="bi bi-x-lg"></i>
                </button>
            </div>
            <div class="modal-body p-3">
                <div class="input-group mb-2">
                    <div class="input-group-prepend">
                        <span class="input-group-text modal-search-addon">
                            <i class="bi bi-search text-muted"></i>
                        </span>
                    </div>
                    <input type="text" class="form-control modal-search-input" id="searchDiagnostico"
                        placeholder="Buscar por código CIE, auxiliar, patología..." ng-model="searchDiagnosticoText" autocomplete="off">
                    <div class="input-group-append" ng-show="searchDiagnosticoText">
                        <button class="btn btn-outline-secondary btn-clear-search" type="button" ng-click="searchDiagnosticoText = ''" title="Limpiar búsqueda">
                            <i class="bi bi-x"></i>
                        </button>
                    </div>
                </div>

                <div class="d-flex align-items-center justify-content-between mb-2 px-1">
                    <span class="text-muted small">
                        <i class="bi bi-filter mr-1"></i> Resultados: <strong class="text-info">@{{ (diagnosticosList | filter:searchDiagnosticoText).length }}</strong> (máx. 100)
                    </span>
                    <span class="badge badge-subtle-secondary small">Clic en la fila para seleccionar</span>
                </div>

                <div class="table-responsive modal-table-wrapper">
                    <table class="table table-sm table-hover w-100 sing-modal-table mb-0">
                        <thead>
                            <tr>
                                <th style="width: 70px;" class="text-center">Código</th>
                                <th style="width: 70px;" class="text-center">Auxiliar</th>
                                <th>Patología / Descripción</th>
                                <th style="width: 100px;" class="text-center">Categoría</th>
                                <th style="width: 95px;" class="text-center">Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr ng-repeat="diagnostico in diagnosticosList | filter:searchDiagnosticoText | limitTo:100"
                                ng-click="seleccionarDiagnostico(diagnostico)"
                                class="cursor-pointer modal-table-row">
                                <td class="text-center font-weight-bold">
                                    <span class="badge badge-soft-primary">@{{diagnostico.codigo}}</span>
                                </td>
                                <td class="text-center">
                                    <span class="badge badge-soft-secondary" ng-if="diagnostico.auxiliar">@{{diagnostico.auxiliar}}</span>
                                    <span class="text-muted small" ng-if="!diagnostico.auxiliar">-</span>
                                </td>
                                <td class="font-weight-bold text-truncate" style="max-width: 320px;" title="@{{diagnostico.patologia}}">
                                    @{{diagnostico.patologia}}
                                </td>
                                <td class="text-center">
                                    <span class="badge badge-soft-info" ng-if="diagnostico.categoria">@{{diagnostico.categoria}}</span>
                                    <span class="text-muted small" ng-if="!diagnostico.categoria">-</span>
                                </td>
                                <td class="text-center">
                                    <button type="button" class="btn btn-xs btn-success d-inline-flex align-items-center gap-1 font-weight-semibold"
                                        ng-click="seleccionarDiagnostico(diagnostico); $event.stopPropagation();">
                                        <i class="bi bi-check2"></i> Seleccionar
                                    </button>
                                </td>
                            </tr>
                            <tr ng-if="(diagnosticosList | filter:searchDiagnosticoText).length === 0">
                                <td colspan="5" class="text-center py-4 text-muted">
                                    <i class="bi bi-search font-size-24 d-block mb-1 text-muted opacity-50"></i>
                                    No se encontraron diagnósticos que coincidan con "<strong>@{{searchDiagnosticoText}}</strong>"
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <div class="modal-footer py-2 px-3 d-flex justify-content-between align-items-center bg-subtle">
                <small class="text-muted"><kbd>Esc</kbd> para cerrar</small>
                <button type="button" class="btn btn-sm btn-subtle" data-dismiss="modal">Cerrar</button>
            </div>
        </div>
    </div>
</div>

<!-- Modal Buscador de Colonias -->
<div class="modal fade modal-buscador-custom" id="modalBuscadorColonias" tabindex="-1" role="dialog" aria-labelledby="modalColoniasLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" role="document" style="max-width: 580px;">
        <div class="modal-content border-0 shadow-lg">
            <div class="modal-header d-flex align-items-center justify-content-between py-2 px-3">
                <div class="d-flex align-items-center gap-2">
                    <div class="modal-icon-badge bg-warning-subtle text-warning">
                        <i class="bi bi-geo-alt"></i>
                    </div>
                    <div>
                        <h5 class="modal-title font-weight-bold mb-0" id="modalColoniasLabel">Buscar Colonia / Comunidad</h5>
                        <small class="text-muted">Catálogo geográfico de procedencia (Alt+C)</small>
                    </div>
                </div>
                <button type="button" class="btn-close-modal" data-dismiss="modal" aria-label="Cerrar">
                    <i class="bi bi-x-lg"></i>
                </button>
            </div>
            <div class="modal-body p-3">
                <div class="input-group mb-2">
                    <div class="input-group-prepend">
                        <span class="input-group-text modal-search-addon">
                            <i class="bi bi-search text-muted"></i>
                        </span>
                    </div>
                    <input type="text" class="form-control modal-search-input" id="searchColonia"
                        placeholder="Buscar por código o nombre de colonia..." ng-model="searchColoniaText" autocomplete="off">
                    <div class="input-group-append" ng-show="searchColoniaText">
                        <button class="btn btn-outline-secondary btn-clear-search" type="button" ng-click="searchColoniaText = ''" title="Limpiar búsqueda">
                            <i class="bi bi-x"></i>
                        </button>
                    </div>
                </div>

                <div class="d-flex align-items-center justify-content-between mb-2 px-1">
                    <span class="text-muted small">
                        <i class="bi bi-filter mr-1"></i> Resultados: <strong class="text-warning">@{{ (coloniasList | filter:searchColoniaText).length }}</strong> colonias
                    </span>
                    <span class="badge badge-subtle-secondary small">Clic en la fila para seleccionar</span>
                </div>

                <div class="table-responsive modal-table-wrapper">
                    <table class="table table-sm table-hover w-100 sing-modal-table mb-0">
                        <thead>
                            <tr>
                                <th style="width: 90px;" class="text-center">Código</th>
                                <th>Nombre de Colonia / Aldea / Caserío</th>
                                <th style="width: 110px;" class="text-center">Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr ng-repeat="colonia in coloniasList | filter:searchColoniaText"
                                ng-click="seleccionarColonia(colonia)"
                                class="cursor-pointer modal-table-row">
                                <td class="text-center font-weight-bold">
                                    <span class="badge badge-soft-warning">@{{colonia.COD_COL}}</span>
                                </td>
                                <td class="font-weight-bold text-truncate" style="max-width: 380px;" title="@{{colonia.COLONIA}}">
                                    @{{colonia.COLONIA}}
                                </td>
                                <td class="text-center">
                                    <button type="button" class="btn btn-xs btn-warning d-inline-flex align-items-center gap-1 font-weight-semibold text-dark"
                                        ng-click="seleccionarColonia(colonia); $event.stopPropagation();">
                                        <i class="bi bi-check2"></i> Seleccionar
                                    </button>
                                </td>
                            </tr>
                            <tr ng-if="(coloniasList | filter:searchColoniaText).length === 0">
                                <td colspan="3" class="text-center py-4 text-muted">
                                    <i class="bi bi-search font-size-24 d-block mb-1 text-muted opacity-50"></i>
                                    No se encontraron colonias que coincidan con "<strong>@{{searchColoniaText}}</strong>"
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <div class="modal-footer py-2 px-3 d-flex justify-content-between align-items-center bg-subtle">
                <small class="text-muted"><kbd>Esc</kbd> para cerrar</small>
                <button type="button" class="btn btn-sm btn-subtle" data-dismiss="modal">Cerrar</button>
            </div>
        </div>
    </div>
</div>

<!-- Modal Buscador de Referencias -->
<div class="modal fade modal-buscador-custom" id="modalBuscadorReferencias" tabindex="-1" role="dialog" aria-labelledby="modalReferenciasLabel" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" role="document" style="max-width: 620px;">
        <div class="modal-content border-0 shadow-lg">
            <div class="modal-header d-flex align-items-center justify-content-between py-2 px-3">
                <div class="d-flex align-items-center gap-2">
                    <div class="modal-icon-badge bg-purple-subtle text-purple">
                        <i class="bi bi-arrow-left-right"></i>
                    </div>
                    <div>
                        <h5 class="modal-title font-weight-bold mb-0" id="modalReferenciasLabel">Buscar Referencia Hospitalaria</h5>
                        <small class="text-muted">Establecimientos y centros de salud</small>
                    </div>
                </div>
                <button type="button" class="btn-close-modal" data-dismiss="modal" aria-label="Cerrar">
                    <i class="bi bi-x-lg"></i>
                </button>
            </div>
            <div class="modal-body p-3">
                <div class="input-group mb-2">
                    <div class="input-group-prepend">
                        <span class="input-group-text modal-search-addon">
                            <i class="bi bi-search text-muted"></i>
                        </span>
                    </div>
                    <input type="text" class="form-control modal-search-input" id="searchReferencia"
                        placeholder="Buscar establecimiento de salud..." ng-model="searchReferenciaText" autocomplete="off">
                    <div class="input-group-append" ng-show="searchReferenciaText">
                        <button class="btn btn-outline-secondary btn-clear-search" type="button" ng-click="searchReferenciaText = ''" title="Limpiar búsqueda">
                            <i class="bi bi-x"></i>
                        </button>
                    </div>
                </div>

                <div class="d-flex align-items-center justify-content-between mb-2 px-1">
                    <span class="text-muted small">
                        <i class="bi bi-filter mr-1"></i> Resultados: <strong class="text-purple">@{{ (referenciasList | filter:searchReferenciaText).length }}</strong> establecimientos
                    </span>
                </div>

                <div class="table-responsive modal-table-wrapper">
                    <table class="table table-sm table-hover w-100 sing-modal-table mb-0">
                        <thead>
                            <tr>
                                <th>Nombre del Establecimiento</th>
                                <th style="width: 220px;" class="text-center">Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr ng-repeat="referencia in referenciasList | filter:searchReferenciaText" class="modal-table-row">
                                <td class="font-weight-bold text-truncate" style="max-width: 350px;" title="@{{referencia.nombre}}">
                                    @{{referencia.nombre}}
                                </td>
                                <td class="text-center">
                                    <div class="btn-group btn-group-sm">
                                        <button type="button" class="btn btn-xs btn-primary d-inline-flex align-items-center gap-1"
                                            ng-click="seleccionarReferencia(referencia, 'referido_de')" title="Asignar como Referido DE">
                                            <i class="bi bi-box-arrow-in-right"></i> Ref. DE
                                        </button>
                                        <button type="button" class="btn btn-xs btn-success d-inline-flex align-items-center gap-1"
                                            ng-click="seleccionarReferencia(referencia, 'referido_a')" title="Asignar como Referido A">
                                            <i class="bi bi-box-arrow-right"></i> Ref. A
                                        </button>
                                    </div>
                                </td>
                            </tr>
                            <tr ng-if="(referenciasList | filter:searchReferenciaText).length === 0">
                                <td colspan="2" class="text-center py-4 text-muted">
                                    <i class="bi bi-search font-size-24 d-block mb-1 text-muted opacity-50"></i>
                                    No se encontraron establecimientos que coincidan con "<strong>@{{searchReferenciaText}}</strong>"
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <div class="modal-footer py-2 px-3 d-flex justify-content-between align-items-center bg-subtle">
                <small class="text-muted"><kbd>Esc</kbd> para cerrar</small>
                <button type="button" class="btn btn-sm btn-subtle" data-dismiss="modal">Cerrar</button>
            </div>
        </div>
    </div>
</div>

<style>
/* Estilos globales y adaptables para los modales de búsqueda */
.modal-buscador-custom .modal-content {
    background-color: var(--bg-surface, #ffffff) !important;
    border: 1px solid var(--border-color, #e2e8f0) !important;
    border-radius: var(--radius-lg, 12px) !important;
    overflow: hidden;
}

.modal-buscador-custom .modal-header {
    background-color: var(--bg-surface-elevated, var(--bg-surface, #ffffff)) !important;
    border-bottom: 1px solid var(--border-color, #e2e8f0) !important;
}

.modal-buscador-custom .modal-title {
    color: var(--text-primary, #1e293b) !important;
    font-size: 0.96rem !important;
}

.modal-buscador-custom .modal-body {
    background-color: var(--bg-surface, #ffffff) !important;
}

.modal-buscador-custom .modal-footer {
    background-color: var(--bg-subtle, #f8fafc) !important;
    border-top: 1px solid var(--border-color, #e2e8f0) !important;
}

.modal-icon-badge {
    width: 32px;
    height: 32px;
    min-width: 32px;
    border-radius: var(--radius-sm, 6px);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 1rem;
}

.bg-primary-subtle { background: rgba(77, 124, 254, 0.12) !important; color: var(--color-primary, #4d7cfe) !important; }
.bg-info-subtle { background: rgba(6, 182, 212, 0.12) !important; color: #06b6d4 !important; }
.bg-warning-subtle { background: rgba(245, 158, 11, 0.12) !important; color: #f59e0b !important; }
.bg-purple-subtle { background: rgba(139, 92, 246, 0.12) !important; color: #8b5cf6 !important; }

.modal-search-addon {
    background-color: var(--input-bg, var(--bg-subtle, #f1f5f9)) !important;
    border-color: var(--input-border, var(--border-color, #cbd5e1)) !important;
    border-right: none !important;
    border-top-left-radius: var(--radius-sm, 6px) !important;
    border-bottom-left-radius: var(--radius-sm, 6px) !important;
}

.modal-search-input {
    background-color: var(--input-bg, #ffffff) !important;
    color: var(--text-primary, #1e293b) !important;
    border-color: var(--input-border, var(--border-color, #cbd5e1)) !important;
    border-left: none !important;
    font-size: 0.85rem !important;
    font-weight: 500 !important;
    height: 38px !important;
}

.modal-search-input:focus {
    background-color: var(--input-bg, #ffffff) !important;
    color: var(--text-primary, #1e293b) !important;
    border-color: var(--color-primary, #4d7cfe) !important;
    box-shadow: none !important;
}

.btn-clear-search {
    border-color: var(--input-border, var(--border-color, #cbd5e1)) !important;
    background: var(--input-bg, #ffffff) !important;
    color: var(--text-muted) !important;
}

.btn-close-modal {
    background: transparent;
    border: none;
    color: var(--text-muted, #64748b);
    width: 28px;
    height: 28px;
    border-radius: var(--radius-xs, 4px);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.85rem;
    transition: all var(--transition-fast, 0.15s);
    cursor: pointer;
}

.btn-close-modal:hover {
    color: var(--text-primary, #1e293b);
    background: var(--bg-surface-hover, rgba(0,0,0,0.06));
}

.modal-table-wrapper {
    max-height: 420px;
    overflow-y: auto;
    border: 1px solid var(--border-color, #e2e8f0);
    border-radius: var(--radius-sm, 6px);
}

.sing-modal-table {
    border-collapse: separate;
    border-spacing: 0;
    width: 100% !important;
}

.sing-modal-table thead th {
    position: sticky;
    top: 0;
    z-index: 10;
    background-color: var(--bg-subtle, #f1f5f9) !important;
    color: var(--text-secondary, #475569) !important;
    border-bottom: 2px solid var(--border-color, #cbd5e1) !important;
    font-size: 0.72rem !important;
    font-weight: 700 !important;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    padding: 0.45rem 0.6rem !important;
    white-space: nowrap;
}

.sing-modal-table tbody td {
    padding: 0.4rem 0.6rem !important;
    border-bottom: 1px solid var(--border-color, #e2e8f0) !important;
    color: var(--text-primary, #1e293b) !important;
    font-size: 0.80rem !important;
    vertical-align: middle !important;
}

.sing-modal-table tbody tr.modal-table-row {
    transition: background-color var(--transition-fast, 0.12s);
}

.sing-modal-table tbody tr.modal-table-row:hover {
    background-color: rgba(77, 124, 254, 0.08) !important;
}

.btn-xs {
    padding: 2px 7px !important;
    font-size: 0.70rem !important;
    border-radius: var(--radius-xs, 4px) !important;
    line-height: 1.3 !important;
}

.badge-subtle-secondary {
    background: var(--bg-subtle, #f1f5f9);
    color: var(--text-muted, #64748b);
    border: 1px solid var(--border-color, #cbd5e1);
}

.cursor-pointer {
    cursor: pointer !important;
}

/* Modo Oscuro específico */
[data-theme="dark"] .modal-buscador-custom .modal-content {
    background-color: var(--bg-surface, #151b2e) !important;
    border-color: var(--border-color, #1e293b) !important;
}

[data-theme="dark"] .sing-modal-table thead th {
    background-color: #1a233a !important;
    color: var(--text-secondary, #94a3b8) !important;
    border-color: #2e3c59 !important;
}

[data-theme="dark"] .sing-modal-table tbody td {
    border-color: #1e293b !important;
}

[data-theme="dark"] .modal-table-wrapper {
    border-color: #1e293b !important;
}

[data-theme="dark"] .sing-modal-table tbody tr.modal-table-row:hover {
    background-color: rgba(77, 124, 254, 0.15) !important;
}
</style>
