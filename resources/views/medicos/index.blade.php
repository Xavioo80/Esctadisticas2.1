@extends('layouts.app')

@section('title', 'Directorio de Médicos - Estadísticas 1.7')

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
        max-width: 840px;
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
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.2);
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.35rem;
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
    .modal-top-actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        margin-bottom: 0.5rem;
    }
    .btn-pill-sample {
        background-color: #eff6ff;
        color: #2563eb;
        border: 1px solid #bfdbfe;
        border-radius: 20px;
        font-size: 0.74rem;
        font-weight: 700;
        padding: 4px 14px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        cursor: pointer;
        transition: all 0.15s ease;
    }
    .btn-pill-sample:hover {
        background-color: #dbeafe;
        color: #1d4ed8;
        border-color: #93c5fd;
    }
    .btn-pill-clean {
        background-color: var(--bg-subtle, #f8fafc);
        color: var(--text-secondary, #64748b);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 20px;
        font-size: 0.74rem;
        font-weight: 700;
        padding: 4px 14px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        cursor: pointer;
        transition: all 0.15s ease;
    }
    .btn-pill-clean:hover {
        background-color: var(--border-color, #e2e8f0);
        color: var(--text-primary, #0f172a);
    }

    html.dark .btn-pill-sample,
    [data-theme="dark"] .btn-pill-sample {
        background-color: rgba(37, 99, 235, 0.2);
        color: #60a5fa;
        border-color: rgba(59, 130, 246, 0.4);
    }
    html.dark .btn-pill-sample:hover,
    [data-theme="dark"] .btn-pill-sample:hover {
        background-color: rgba(37, 99, 235, 0.35);
        color: #93c5fd;
    }

    .modal-form-grid {
        display: grid;
        grid-template-columns: repeat(12, 1fr);
        gap: 14px;
        padding: 1.25rem 1.65rem 0.75rem 1.65rem;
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
    .modal-field textarea {
        height: auto;
    }
    .modal-field input:focus,
    .modal-field select:focus,
    .modal-field textarea:focus {
        border-color: #2563eb;
        outline: none;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.16);
    }
    .modal-field input::placeholder,
    .modal-field textarea::placeholder {
        color: var(--text-muted, #94a3b8);
        opacity: 0.85;
    }

    .grid-col-12 { grid-column: span 12; }
    .grid-col-9  { grid-column: span 9; }
    .grid-col-8  { grid-column: span 8; }
    .grid-col-7  { grid-column: span 7; }
    .grid-col-6  { grid-column: span 6; }
    .grid-col-5  { grid-column: span 5; }
    .grid-col-4  { grid-column: span 4; }
    .grid-col-3  { grid-column: span 3; }
    .grid-col-2  { grid-column: span 2; }

    @media (max-width: 768px) {
        .grid-col-9, .grid-col-8, .grid-col-7, .grid-col-6, .grid-col-5, .grid-col-4, .grid-col-3, .grid-col-2 {
            grid-column: span 12;
        }
    }

    .btn-modal-cancel {
        background: transparent;
        border: none;
        color: var(--text-secondary, #64748b);
        font-weight: 700;
        font-size: 0.86rem;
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
        font-size: 0.86rem;
        padding: 0.55rem 1.45rem;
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
    .btn-modal-submit:active {
        transform: translateY(0);
    }

    .medico-info-label {
        font-size: 0.70rem;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--text-muted);
        margin-bottom: 2px;
    }
    .medico-info-val {
        font-size: 0.86rem;
        font-weight: 600;
        color: var(--text-primary);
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
        font-size: 0.82rem !important;
        font-weight: 700 !important;
        text-transform: uppercase !important;
        letter-spacing: 0.4px !important;
        color: var(--text-muted) !important;
        padding: 8px 10px !important;
        vertical-align: middle !important;
        background-color: var(--bg-subtle) !important;
        border-bottom: 2px solid var(--border-color) !important;
        border-right: 1px solid var(--border-color) !important;
    }
    .directory-table thead th:last-child {
        border-right: none !important;
    }
    .directory-table tbody td {
        font-size: 0.86rem !important;
        line-height: 1.35 !important;
        padding: 7px 10px !important;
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
        font-size: inherit;
    }
    .directory-table tbody td.cell-name {
        color: var(--text-primary) !important;
        font-weight: 700 !important;
        font-size: 0.88rem !important;
    }
    .directory-table tbody td.cell-muted {
        color: var(--text-muted) !important;
        font-family: monospace;
        font-size: 0.84rem !important;
        font-weight: 600;
    }
    .directory-table tbody td.cell-obs {
        color: var(--text-secondary) !important;
        font-weight: 400 !important;
        font-size: 0.80rem !important;
        line-height: 1.3 !important;
        white-space: normal !important;
        word-break: break-word !important;
    }
    .directory-table .badge {
        font-size: 0.74rem !important;
        font-weight: 700 !important;
        padding: 3px 7px !important;
        line-height: 1.1 !important;
    }
    .directory-table .btn-icon {
        width: 28px !important;
        height: 28px !important;
        padding: 0 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        border-radius: 6px !important;
    }
    .directory-table .btn-icon i {
        font-size: 0.82rem !important;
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
                <i class="bi bi-person-badge-fill text-primary" style="font-size: 1.25rem;"></i> Directorio del Personal Médico
                <span id="medicoCountBadge" class="badge badge-subtle-primary" style="font-size: 0.78rem; font-weight: 700; padding: 4px 8px; border-radius: 6px; margin-left: 6px;">
                    <span id="totalMedicos">...</span> Médicos
                </span>
            </h2>
        </div>

        <!-- Filtros y Acciones en la Misma Fila -->
        <div style="display: flex !important; flex-direction: row !important; align-items: center !important; flex-wrap: nowrap !important; gap: 10px !important; flex-shrink: 0 !important;">
            <!-- Buscar médico -->
            <div style="position: relative; width: 280px; display: inline-block;">
                <i class="bi bi-search" style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 0.8rem; pointer-events: none; z-index: 2;"></i>
                <input type="search" id="buscadorMedico" class="form-control form-control-sm"
                    style="padding-left: 2rem !important; height: 32px !important; font-size: 0.82rem !important; background-color: var(--input-bg) !important; color: var(--text-primary) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-sm) !important;"
                    placeholder="Buscar por nombre, código...">
            </div>

            <!-- Filtro de estado -->
            <div style="width: 175px; display: inline-block;">
                <select id="filtroEstado" class="form-control form-control-sm font-weight-semibold"
                    style="height: 32px !important; font-size: 0.82rem !important; background-color: var(--input-bg) !important; color: var(--text-primary) !important; border: 1px solid var(--border-color) !important; border-radius: var(--radius-sm) !important;"
                    onchange="applyFilters()">
                    <option value="">TODOS LOS ESTADOS</option>
                    <option value="activo">Solo Activos</option>
                    <option value="inactivo">Solo Inactivos</option>
                </select>
            </div>

            <!-- Botón Nuevo Médico (Abre Modal) -->
            <button type="button" onclick="openCreateModal()" class="btn btn-primary btn-sm"
                style="height: 32px !important; display: inline-flex !important; align-items: center !important; gap: 6px !important; font-weight: 700 !important; font-size: 0.82rem !important; white-space: nowrap !important; border-radius: var(--radius-sm) !important; padding: 0 14px !important;">
                <i class="bi bi-person-plus-fill"></i> Nuevo Médico
            </button>
        </div>
    </div>

    <!-- Contenedor Principal de la Tabla -->
    <div class="table-responsive flex-grow-1" style="border-radius: var(--radius-md); border: 1px solid var(--border-color); background-color: var(--bg-surface); overflow-y: auto; overflow-x: hidden; max-height: calc(100vh - 170px); width: 100%;">
        <table id="medicos-table" class="table table-hover directory-table mb-0">
            <thead style="position: sticky; top: 0; z-index: 10;">
                <tr>
                    <th class="text-center" style="width: 4%;">N°</th>
                    <th class="text-left" style="width: 24%; text-align: left !important;">Médico</th>
                    <th class="text-left" style="width: 11%; text-align: left !important;">Jornada</th>
                    <th class="text-left" style="width: 15%; text-align: left !important;">Especialidad</th>
                    <th class="text-left" style="width: 12%; text-align: left !important;">Modalidad</th>
                    <th class="text-left" style="width: 22%; text-align: left !important;">Observaciones</th>
                    <th class="text-center" style="width: 6%;">Estado</th>
                    <th class="text-center" style="width: 6%;">Acciones</th>
                </tr>
            </thead>
            <tbody id="medicosTableBody">
                <tr>
                    <td colspan="8" class="text-center py-4 text-muted">
                        <div class="spinner-border spinner-border-sm text-primary mr-2" role="status"></div>
                        Cargando personal médico...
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
     MODAL: CREAR NUEVO MÉDICO
     ========================================== -->
<div id="createMedicoModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <!-- Header -->
        <div class="modal-header-custom" style="display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 14px !important; padding: 1.15rem 1.6rem !important;">
            <div style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 14px !important; flex: 1 1 auto !important; min-width: 0 !important;">
                <div class="modal-icon-badge" style="width: 44px !important; height: 44px !important; min-width: 44px !important; border-radius: 12px !important; background: rgba(255, 255, 255, 0.2) !important; color: #ffffff !important; display: flex !important; align-items: center !important; justify-content: center !important; font-size: 1.35rem !important; flex-shrink: 0 !important;">
                    <i class="bi bi-person-plus-fill"></i>
                </div>
                <div style="display: flex !important; flex-direction: column !important; justify-content: center !important; min-width: 0 !important;">
                    <h5 class="mb-0 font-weight-bold" style="font-size: 1.1rem !important; color: #ffffff !important; line-height: 1.25 !important; letter-spacing: -0.2px !important; margin: 0 !important;">Registrar Nuevo Personal Médico</h5>
                    <small style="opacity: 0.92 !important; font-size: 0.8rem !important; color: rgba(255,255,255,0.95) !important; font-weight: 500 !important; margin-top: 3px !important; line-height: 1.2 !important;">Alta de facultativo y asignación de parámetros</small>
                </div>
            </div>
            <button type="button" onclick="closeCreateModal()" class="modal-close-btn" style="flex-shrink: 0 !important;" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Form Body -->
        <form id="createMedicoForm" onsubmit="saveCreateMedico(event)">
            @csrf
            <div class="modal-form-grid" style="padding-top: 1.5rem !important;">
                <!-- Fila 1: Código (Compacto) + Nombre Completo -->
                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-hash"></i> CÓDIGO <span class="text-danger">*</span></label>
                    <input type="text" id="create_COD_MED" name="COD_MED" required
                        class="font-monospace font-weight-bold"
                        style="color: #2563eb; font-size: 1rem; font-weight: 800;">
                </div>

                <div class="modal-field grid-col-8">
                    <label><i class="bi bi-person"></i> NOMBRE COMPLETO <span class="text-danger">*</span></label>
                    <input type="text" id="create_NOM_MED" name="NOM_MED" required oninput="checkMssAutoDetectCreate(this.value)"
                        placeholder="Ej: DRA. MARIA LOPEZ"
                        class="text-uppercase font-weight-semibold">
                </div>

                <!-- Fila 2: Jornada + Especialidad + Nómina + Modalidad (4 Columnas) -->
                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-clock"></i> JORNADA <span class="text-danger">*</span></label>
                    <select id="create_JORNADA" name="JORNADA" required class="text-uppercase font-weight-semibold">
                        <option value="MATUTINA">MATUTINA</option>
                        <option value="VESPERTINA">VESPERTINA</option>
                        <option value="FIN DE SEMANA">FIN DE SEMANA</option>
                        <option value="NOCTURNA">NOCTURNA</option>
                        <option value="JORNADA COMPLETA">JORNADA COMPLETA</option>
                    </select>
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-heart-pulse"></i> ESPECIALIDAD</label>
                    <select id="create_ESPECIALIDAD" name="ESPECIALIDAD" class="text-uppercase font-weight-semibold">
                        <option value="MEDICO GENERAL">MEDICO GENERAL</option>
                        <option value="GINECOLOGIA">GINECOLOGIA</option>
                        <option value="LICENCIADAS EN ENFERMERIA">LICENCIADAS EN ENFERMERIA</option>
                        <option value="ENFERMERAS AUXILIARES">ENFERMERAS AUXILIARES</option>
                        <option value="PEDIATRA">PEDIATRA</option>
                        <option value="CONSEJERIA">CONSEJERIA</option>
                        <option value="PSICOLOGIA">PSICOLOGIA</option>
                        <option value="PSIQUIATRA">PSIQUIATRA</option>
                        <option value="TRABAJADOR SOCIAL">TRABAJADOR SOCIAL</option>
                        <option value="ABOGADO">ABOGADO</option>
                        <option value="OTROS">OTROS</option>
                    </select>
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-briefcase"></i> NÓMINA</label>
                    <select id="create_NOMINA" name="NOMINA" class="text-uppercase font-weight-semibold">
                        <option value="MEDICO ASISTENCIAL">MEDICO ASISTENCIAL</option>
                        <option value="ESPECIALISTA">ESPECIALISTA</option>
                        <option value="LICENCIADA EN ENFERMERIA">LICENCIADA EN ENFERMERIA</option>
                        <option value="ENFERMERA AUXILIAR">ENFERMERA AUXILIAR</option>
                        <option value="TRABAJADOR SOCIAL">TRABAJADOR SOCIAL</option>
                        <option value="ABOGADO">ABOGADO</option>
                        <option value="ONG">ONG</option>
                        <option value="OTROS">OTROS</option>
                    </select>
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-patch-check"></i> MODALIDAD</label>
                    <select id="create_MODALIDAD" name="MODALIDAD" class="text-uppercase font-weight-semibold">
                        <option value="PERMANENTE">PERMANENTE</option>
                        <option value="CONTRATO">CONTRATO</option>
                        <option value="SERVICIO SOCIAL">SERVICIO SOCIAL</option>
                        <option value="INTERINATO">INTERINATO</option>
                        <option value="TEMPORAL">TEMPORAL</option>
                    </select>
                </div>

                <!-- Fila 3: Estado + Fecha Ingreso + Horas + Teléfono (4 Columnas) -->
                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-activity"></i> ESTADO</label>
                    <select id="create_estado" name="estado" class="text-uppercase font-weight-bold">
                        <option value="activo">ACTIVO</option>
                        <option value="inactivo">INACTIVO</option>
                    </select>
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-calendar-event"></i> FECHA INGRESO</label>
                    <input type="date" id="create_FECHA_INGRESO" name="FECHA_INGRESO" value="{{ date('Y-m-d') }}">
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-hourglass"></i> HORAS CONTRATADAS</label>
                    <input type="number" id="create_HORAS_CONTRATADAS" name="HORAS_CONTRATADAS" value="6" min="1" max="24">
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-telephone"></i> TELÉFONO</label>
                    <input type="text" id="create_TELEFONO" name="TELEFONO" placeholder="Ej: 9999-9999">
                </div>

                <!-- Fila 4: Correo + Observaciones -->
                <div class="modal-field grid-col-6">
                    <label><i class="bi bi-envelope"></i> CORREO ELECTRÓNICO</label>
                    <input type="email" id="create_CORREO" name="CORREO" placeholder="doctor@salud.gob.hn">
                </div>

                <div class="modal-field grid-col-6">
                    <label><i class="bi bi-card-text"></i> OBSERVACIONES</label>
                    <input type="text" id="create_observaciones" name="observaciones" placeholder="Detalles o notas del médico...">
                </div>

                <!-- Fila 5: Checkbox de Director -->
                <div class="grid-col-12 mt-1">
                    <label class="d-inline-flex align-items-center gap-2 p-2 px-3 rounded-lg m-0" style="background: var(--bg-subtle, #f8fafc); border: 1px solid var(--border-color, #e2e8f0); border-radius: 10px; cursor: pointer;">
                        <input type="checkbox" id="create_es_director" name="es_director" value="1" class="form-check-input mt-0" style="width: 17px; height: 17px; cursor: pointer;">
                        <span style="font-size: 0.82rem; font-weight: 700; color: var(--text-primary);">
                            <i class="bi bi-star-fill text-warning mr-1"></i> Asignar como Director / Firma Principal del Mes
                        </span>
                    </label>
                </div>
            </div>

            <!-- Footer -->
            <div class="d-flex align-items-center justify-content-between px-4 py-3" style="background-color: var(--bg-surface);">
                <button type="button" onclick="closeCreateModal()" class="btn-modal-cancel">
                    Cancelar
                </button>
                <button type="submit" id="btnSaveCreateMedico" class="btn-modal-submit">
                    <i class="bi bi-check-circle-fill"></i> Guardar Médico
                </button>
            </div>
        </form>
    </div>
</div>

<!-- ==========================================
     MODAL: EDITAR MÉDICO
     ========================================== -->
<div id="editMedicoModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <!-- Header -->
        <div class="modal-header-custom" style="background: #0284c7; display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; flex-wrap: nowrap !important; gap: 14px !important; padding: 1.15rem 1.6rem !important;">
            <div style="display: flex !important; flex-direction: row !important; align-items: center !important; gap: 14px !important; flex: 1 1 auto !important; min-width: 0 !important;">
                <div class="modal-icon-badge" style="width: 44px !important; height: 44px !important; min-width: 44px !important; border-radius: 12px !important; background: rgba(255, 255, 255, 0.2) !important; color: #ffffff !important; display: flex !important; align-items: center !important; justify-content: center !important; font-size: 1.35rem !important; flex-shrink: 0 !important;">
                    <i class="bi bi-pencil-square"></i>
                </div>
                <div style="display: flex !important; flex-direction: column !important; justify-content: center !important; min-width: 0 !important;">
                    <h5 class="mb-0 font-weight-bold" style="font-size: 1.1rem !important; color: #ffffff !important; line-height: 1.25 !important; letter-spacing: -0.2px !important; margin: 0 !important;">Editar Información del Médico</h5>
                    <small id="editModalSubhead" style="opacity: 0.92 !important; font-size: 0.8rem !important; color: rgba(255,255,255,0.95) !important; font-weight: 500 !important; margin-top: 3px !important; line-height: 1.2 !important;">Modificar datos del profesional</small>
                </div>
            </div>
            <button type="button" onclick="closeEditModal()" class="modal-close-btn" style="flex-shrink: 0 !important;" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Form Body -->
        <form id="editMedicoForm" onsubmit="saveEditMedico(event)">
            @csrf
            <input type="hidden" id="edit_medico_id" name="id">

            <div class="modal-form-grid" style="padding-top: 1.5rem !important;">
                <!-- Fila 1: Código + Nombre Completo -->
                <div class="modal-field grid-col-4">
                    <label><i class="bi bi-hash"></i> CÓDIGO <span class="text-danger">*</span></label>
                    <input type="text" id="edit_COD_MED" name="COD_MED" required
                        class="font-monospace font-weight-bold"
                        style="color: #0284c7; font-size: 1rem; font-weight: 800;">
                </div>

                <div class="modal-field grid-col-8">
                    <label><i class="bi bi-person"></i> NOMBRE COMPLETO <span class="text-danger">*</span></label>
                    <input type="text" id="edit_NOM_MED" name="NOM_MED" required oninput="checkMssAutoDetect(this.value)"
                        class="text-uppercase font-weight-semibold">
                </div>

                <!-- Fila 2: Jornada + Especialidad + Nómina + Modalidad (4 Columnas) -->
                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-clock"></i> JORNADA <span class="text-danger">*</span></label>
                    <select id="edit_JORNADA" name="JORNADA" class="text-uppercase font-weight-semibold">
                        <option value="MATUTINA">MATUTINA</option>
                        <option value="VESPERTINA">VESPERTINA</option>
                        <option value="FIN DE SEMANA">FIN DE SEMANA</option>
                        <option value="NOCTURNA">NOCTURNA</option>
                        <option value="JORNADA COMPLETA">JORNADA COMPLETA</option>
                    </select>
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-heart-pulse"></i> ESPECIALIDAD</label>
                    <select id="edit_ESPECIALIDAD" name="ESPECIALIDAD" class="text-uppercase font-weight-semibold">
                        <option value="MEDICO GENERAL">MEDICO GENERAL</option>
                        <option value="GINECOLOGIA">GINECOLOGIA</option>
                        <option value="LICENCIADAS EN ENFERMERIA">LICENCIADAS EN ENFERMERIA</option>
                        <option value="ENFERMERAS AUXILIARES">ENFERMERAS AUXILIARES</option>
                        <option value="PEDIATRA">PEDIATRA</option>
                        <option value="CONSEJERIA">CONSEJERIA</option>
                        <option value="PSICOLOGIA">PSICOLOGIA</option>
                        <option value="PSIQUIATRA">PSIQUIATRA</option>
                        <option value="TRABAJADOR SOCIAL">TRABAJADOR SOCIAL</option>
                        <option value="ABOGADO">ABOGADO</option>
                        <option value="OTROS">OTROS</option>
                    </select>
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-briefcase"></i> NÓMINA</label>
                    <select id="edit_NOMINA" name="NOMINA" class="text-uppercase font-weight-semibold">
                        <option value="MEDICO ASISTENCIAL">MEDICO ASISTENCIAL</option>
                        <option value="ESPECIALISTA">ESPECIALISTA</option>
                        <option value="LICENCIADA EN ENFERMERIA">LICENCIADA EN ENFERMERIA</option>
                        <option value="ENFERMERA AUXILIAR">ENFERMERA AUXILIAR</option>
                        <option value="TRABAJADOR SOCIAL">TRABAJADOR SOCIAL</option>
                        <option value="ABOGADO">ABOGADO</option>
                        <option value="ONG">ONG</option>
                        <option value="OTROS">OTROS</option>
                    </select>
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-patch-check"></i> MODALIDAD</label>
                    <select id="edit_MODALIDAD" name="MODALIDAD" class="text-uppercase font-weight-semibold">
                        <option value="PERMANENTE">PERMANENTE</option>
                        <option value="CONTRATO">CONTRATO</option>
                        <option value="SERVICIO SOCIAL">SERVICIO SOCIAL</option>
                        <option value="INTERINATO">INTERINATO</option>
                        <option value="TEMPORAL">TEMPORAL</option>
                    </select>
                </div>

                <!-- Fila 3: Estado + Fecha Ingreso + Horas + Teléfono -->
                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-activity"></i> ESTADO</label>
                    <select id="edit_estado" name="estado" class="text-uppercase font-weight-bold">
                        <option value="activo">ACTIVO</option>
                        <option value="inactivo">INACTIVO</option>
                    </select>
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-calendar-event"></i> FECHA INGRESO</label>
                    <input type="date" id="edit_FECHA_INGRESO" name="FECHA_INGRESO">
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-hourglass"></i> HORAS CONTRATADAS</label>
                    <input type="number" id="edit_HORAS_CONTRATADAS" name="HORAS_CONTRATADAS" min="1" max="24">
                </div>

                <div class="modal-field grid-col-3">
                    <label><i class="bi bi-telephone"></i> TELÉFONO</label>
                    <input type="text" id="edit_TELEFONO" name="TELEFONO" placeholder="Ej: 9999-9999">
                </div>

                <!-- Fila 4: Correo + Observaciones -->
                <div class="modal-field grid-col-6">
                    <label><i class="bi bi-envelope"></i> CORREO ELECTRÓNICO</label>
                    <input type="email" id="edit_CORREO" name="CORREO" placeholder="doctor@salud.gob.hn">
                </div>

                <div class="modal-field grid-col-6">
                    <label><i class="bi bi-card-text"></i> OBSERVACIONES</label>
                    <input type="text" id="edit_observaciones" name="observaciones" placeholder="Detalles o notas del médico...">
                </div>

                <!-- Fila 5: Checkbox de Director -->
                <div class="grid-col-12 mt-1">
                    <label class="d-inline-flex align-items-center gap-2 p-2 px-3 rounded-lg m-0" style="background: var(--bg-subtle, #f8fafc); border: 1px solid var(--border-color, #e2e8f0); border-radius: 10px; cursor: pointer;">
                        <input type="checkbox" id="edit_es_director" name="es_director" value="1" class="form-check-input mt-0" style="width: 17px; height: 17px; cursor: pointer;">
                        <span style="font-size: 0.82rem; font-weight: 700; color: var(--text-primary);">
                            <i class="bi bi-star-fill text-warning mr-1"></i> Asignar como Director / Firma Principal del Mes
                        </span>
                    </label>
                </div>
            </div>

            <!-- Footer -->
            <div class="d-flex align-items-center justify-content-between px-4 py-3" style="background-color: var(--bg-surface);">
                <button type="button" onclick="closeEditModal()" class="btn-modal-cancel">
                    Cancelar
                </button>
                <button type="submit" id="btnSaveEditMedico" class="btn-modal-submit" style="background-color: #0284c7;">
                    <i class="bi bi-check-circle-fill"></i> Guardar Cambios
                </button>
            </div>
        </form>
    </div>
</div>

<!-- ==========================================
     MODAL: VER DETALLES DEL MÉDICO (SHOW)
     ========================================== -->
<div id="showMedicoModal" class="modal-backdrop-custom">
    <div class="modal-dialog-custom" style="max-width: 680px;">
        <!-- Header -->
        <div class="modal-header-custom" style="background: linear-gradient(135deg, #6366f1, #4f46e5);">
            <div class="d-flex align-items-center gap-2.5">
                <div class="d-inline-flex align-items-center justify-content-center" style="width: 36px; height: 36px; border-radius: 9px; background: rgba(255,255,255,0.2); color: #fff;">
                    <i class="bi bi-person-vcard-fill" style="font-size: 1.25rem;"></i>
                </div>
                <div>
                    <h5 class="mb-0 font-weight-bold" style="font-size: 0.96rem; color: #fff;" id="show_modal_title">Perfil del Personal Médico</h5>
                    <small style="opacity: 0.9; font-size: 0.75rem; color: rgba(255,255,255,0.9);">Ficha institucional completa</small>
                </div>
            </div>
            <button type="button" onclick="closeShowModal()" class="btn btn-icon btn-sm" style="color: #fff; background: rgba(255,255,255,0.18); width: 30px; height: 30px; border-radius: 8px; border: none; display: flex; align-items: center; justify-content: center;" title="Cerrar">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <!-- Body -->
        <div class="p-3.5 overflow-auto" style="max-height: calc(85vh - 120px);">
            <!-- Tarjeta Principal del Médico -->
            <div class="d-flex align-items-center gap-3 p-3 mb-3 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                <div class="d-inline-flex align-items-center justify-content-center shrink-0" style="width: 48px; height: 48px; border-radius: var(--radius-md); background: rgba(77, 124, 254, 0.15); color: var(--color-primary);">
                    <i class="bi bi-person-fill" style="font-size: 1.65rem;"></i>
                </div>
                <div class="flex-grow-1">
                    <div class="d-flex align-items-center justify-content-between flex-wrap gap-1">
                        <h4 class="mb-0 font-weight-bold text-uppercase" id="show_NOM_MED" style="font-size: 1.05rem; color: var(--text-primary);"></h4>
                        <span id="show_estado_badge"></span>
                    </div>
                    <div class="d-flex align-items-center gap-2 mt-1">
                        <span class="badge badge-subtle-primary font-monospace font-weight-bold" id="show_COD_MED"></span>
                        <span id="show_director_badge"></span>
                    </div>
                </div>
            </div>

            <!-- Grid de Información en 4 Columnas -->
            <div class="row">
                <div class="col-sm-3 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="medico-info-label"><i class="bi bi-clock-fill text-primary mr-0.5"></i> Jornada</div>
                        <div class="medico-info-val text-uppercase" id="show_JORNADA">—</div>
                    </div>
                </div>
                <div class="col-sm-3 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="medico-info-label"><i class="bi bi-award-fill text-primary mr-0.5"></i> Especialidad</div>
                        <div class="medico-info-val text-uppercase" id="show_ESPECIALIDAD">—</div>
                    </div>
                </div>
                <div class="col-sm-3 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="medico-info-label"><i class="bi bi-briefcase-fill text-primary mr-0.5"></i> Nómina</div>
                        <div class="medico-info-val text-uppercase" id="show_NOMINA">—</div>
                    </div>
                </div>
                <div class="col-sm-3 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="medico-info-label"><i class="bi bi-file-earmark-text-fill text-primary mr-0.5"></i> Modalidad</div>
                        <div class="medico-info-val text-uppercase" id="show_MODALIDAD">—</div>
                    </div>
                </div>

                <div class="col-sm-3 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="medico-info-label"><i class="bi bi-calendar-event text-primary mr-0.5"></i> Fecha Ingreso</div>
                        <div class="medico-info-val" id="show_FECHA_INGRESO">—</div>
                    </div>
                </div>
                <div class="col-sm-3 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="medico-info-label"><i class="bi bi-hourglass-split text-primary mr-0.5"></i> Horas/Día</div>
                        <div class="medico-info-val" id="show_HORAS_CONTRATADAS">—</div>
                    </div>
                </div>
                <div class="col-sm-3 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="medico-info-label"><i class="bi bi-telephone-fill text-primary mr-0.5"></i> Teléfono</div>
                        <div class="medico-info-val" id="show_TELEFONO">—</div>
                    </div>
                </div>
                <div class="col-sm-3 col-6 mb-2.5">
                    <div class="p-2 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="medico-info-label"><i class="bi bi-envelope-fill text-primary mr-0.5"></i> Correo</div>
                        <div class="medico-info-val text-truncate" id="show_CORREO" style="font-size: 0.8rem;" title="">—</div>
                    </div>
                </div>

                <div class="col-12 mt-1">
                    <div class="p-2.5 rounded" style="background-color: var(--bg-subtle); border: 1px solid var(--border-color);">
                        <div class="medico-info-label"><i class="bi bi-card-text text-primary mr-0.5"></i> Observaciones</div>
                        <div class="medico-info-val text-muted" id="show_observaciones" style="font-size: 0.82rem; font-weight: 500; white-space: pre-wrap;">—</div>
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
                <i class="bi bi-pencil-square mr-1"></i> Editar Médico
            </button>
        </div>
    </div>
</div>
@endsection

@push('scripts')
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
<script>
let allMedicos = [];
let filtered = [];
let page = 1;
const perPage = 50;

function loadMedicos() {
    $.ajax({
        url: '{{ route('medicos.index') }}',
        type: 'GET',
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(json) {
            allMedicos = json.data || [];
            applyFilters();
        },
        error: function(xhr, status, error) {
            $('#medicosTableBody').html(`<tr><td colspan="8" class="text-center py-5 text-danger">Error al cargar datos: ${error || 'Error de conexión'}</td></tr>`);
        }
    });
}

function applyFilters() {
    const q = ($('#buscadorMedico').val() || '').toLowerCase();
    const est = $('#filtroEstado').val();

    filtered = allMedicos.filter(m => {
        const matchQ = !q || (m.NOM_MED||'').toLowerCase().includes(q) || (m.COD_MED||'').toLowerCase().includes(q) || (m.ESPECIALIDAD||'').toLowerCase().includes(q) || (m.observaciones||'').toLowerCase().includes(q);
        const matchEst = !est || m.estado === est;
        return matchQ && matchEst;
    });

    page = 1;
    render();
}

function render() {
    const tbody = document.getElementById('medicosTableBody');
    if (!tbody) return;

    const start = (page - 1) * perPage;
    const pageData = filtered.slice(start, start + perPage);

    if (pageData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center py-5 text-muted">No se encontraron médicos</td></tr>`;
    } else {
        tbody.innerHTML = pageData.map((m, i) => {
            const rowNum = start + i + 1;
            const obs = m.observaciones || '—';
            const estadoBadge = m.estado === 'activo'
                ? '<span class="badge badge-subtle-success font-weight-bold" style="font-size: 0.74rem; padding: 3px 7px;">ACTIVO</span>'
                : '<span class="badge badge-subtle-danger font-weight-bold" style="font-size: 0.74rem; padding: 3px 7px;">INACTIVO</span>';

            const directorBadge = m.es_director
                ? '<span class="badge badge-subtle-warning ml-1 font-weight-bold" style="font-size: 0.72rem; padding: 3px 6px;"><i class="bi bi-star-fill mr-0.5"></i>DIR</span>'
                : '';

            const safeNom = (m.NOM_MED || '').replace(/'/g, "\\'");

            return `<tr>
                <td class="text-center cell-muted">${rowNum}</td>
                <td class="text-left" style="white-space: nowrap; text-align: left !important;">
                    <div class="d-inline-flex align-items-center gap-1.5 justify-content-start" style="text-align: left !important;">
                        <span class="badge badge-subtle-primary font-monospace font-weight-bold" style="font-size: 0.76rem; padding: 3px 7px;">#${m.COD_MED || '—'}</span>
                        <span class="cell-name">${m.NOM_MED || ''}</span>
                        ${directorBadge}
                    </div>
                </td>
                <td class="text-left text-uppercase" style="white-space: nowrap; text-align: left !important;">${m.JORNADA || '—'}</td>
                <td class="text-left text-uppercase" style="white-space: nowrap; text-align: left !important;">${m.ESPECIALIDAD || '—'}</td>
                <td class="text-left text-uppercase" style="white-space: nowrap; text-align: left !important;">${m.MODALIDAD || '—'}</td>
                <td class="text-left cell-obs" style="text-align: left !important;" title="${obs}">${obs}</td>
                <td class="text-center" style="white-space: nowrap;">${estadoBadge}</td>
                <td class="text-center" style="white-space: nowrap;">
                    <div class="d-inline-flex align-items-center justify-content-center gap-1">
                        <button onclick="openShowModal('${m.COD_MED}')" class="btn btn-icon btn-sm btn-subtle-primary" title="Ver Detalles">
                            <i class="bi bi-eye-fill"></i>
                        </button>
                        <button onclick="openEditModalByCod('${m.COD_MED}')" class="btn btn-icon btn-sm btn-subtle-warning" title="Editar">
                            <i class="bi bi-pencil-square"></i>
                        </button>
                        <button onclick="confirmDelete('${m.COD_MED}', '${safeNom}')" class="btn btn-icon btn-sm btn-subtle-danger" title="Eliminar">
                            <i class="bi bi-trash3-fill"></i>
                        </button>
                    </div>
                </td>
            </tr>`;
        }).join('');
    }

    const totalEl = document.getElementById('totalMedicos');
    if (totalEl) totalEl.textContent = filtered.length;

    const totalPages = Math.ceil(filtered.length / perPage) || 1;
    const infoEl = document.getElementById('tableInfo');
    if (infoEl) infoEl.textContent = `Mostrando ${Math.min(start + 1, filtered.length)}–${Math.min(start + perPage, filtered.length)} de ${filtered.length} médicos`;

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
// MODAL: CREATE MÉDICO
// ──────────────────────────────────────────
function openCreateModal() {
    $('#createMedicoForm')[0].reset();
    $('#create_FECHA_INGRESO').val(new Date().toISOString().split('T')[0]);
    $('#create_HORAS_CONTRATADAS').val(6);
    $('#create_estado').val('activo');
    $('#create_ESPECIALIDAD').val('MEDICO GENERAL');
    $('#create_NOMINA').val('MEDICO ASISTENCIAL');
    $('#create_MODALIDAD').val('PERMANENTE');

    // Calcular código sugerido basado en el máximo actual numérico
    let maxCode = 0;
    allMedicos.forEach(m => {
        const num = parseInt(m.COD_MED, 10);
        if (!isNaN(num) && num > maxCode) maxCode = num;
    });
    $('#create_COD_MED').val(maxCode + 1);

    $('#createMedicoModal').addClass('active');
    setTimeout(() => $('#create_NOM_MED').focus(), 100);
}

function llenarEjemploCaptura() {
    $('#create_COD_MED').val('56');
    $('#create_NOM_MED').val('DRA. MARIA LOPEZ');
    $('#create_JORNADA').val('MATUTINA');
    $('#create_ESPECIALIDAD').val('MEDICO GENERAL');
    $('#create_NOMINA').val('MEDICO ASISTENCIAL');
    $('#create_MODALIDAD').val('PERMANENTE');
    $('#create_estado').val('activo');
    $('#create_FECHA_INGRESO').val('2026-08-31');
    $('#create_HORAS_CONTRATADAS').val(6);
    $('#create_TELEFONO').val('9999-9999');
    $('#create_CORREO').val('doctor@salud.gob.hn');
    $('#create_observaciones').val('Detalles o notas del médico...');
    $('#create_es_director').prop('checked', false);
}

function limpiarCamposCreate() {
    $('#createMedicoForm')[0].reset();
    $('#create_FECHA_INGRESO').val(new Date().toISOString().split('T')[0]);
    $('#create_HORAS_CONTRATADAS').val(6);
    $('#create_estado').val('activo');
    $('#create_ESPECIALIDAD').val('MEDICO GENERAL');
    $('#create_NOMINA').val('MEDICO ASISTENCIAL');
    $('#create_MODALIDAD').val('PERMANENTE');
    $('#create_TELEFONO').val('');
    $('#create_CORREO').val('');
    $('#create_observaciones').val('');
    $('#create_es_director').prop('checked', false);

    let maxCode = 0;
    allMedicos.forEach(m => {
        const num = parseInt(m.COD_MED, 10);
        if (!isNaN(num) && num > maxCode) maxCode = num;
    });
    $('#create_COD_MED').val(maxCode + 1);
    $('#create_NOM_MED').focus();
}

function closeCreateModal() {
    $('#createMedicoModal').removeClass('active');
}

function checkMssAutoDetectCreate(val) {
    if ((val || '').trim().toUpperCase().startsWith('MSS.')) {
        $('#create_MODALIDAD').val('SERVICIO SOCIAL');
        $('#create_ESPECIALIDAD').val('SERVICIO SOCIAL');
        $('#create_NOMINA').val('SERVICIO SOCIAL');
    }
}

function saveCreateMedico(e) {
    e.preventDefault();
    const formData = $('#createMedicoForm').serialize();
    $('#btnSaveCreateMedico').prop('disabled', true);

    $.ajax({
        url: '{{ route('medicos.store') }}',
        type: 'POST',
        data: formData,
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(res) {
            closeCreateModal();
            $('#btnSaveCreateMedico').prop('disabled', false);
            Swal.fire({
                icon: 'success',
                title: '¡Registrado!',
                text: 'Médico agregado correctamente al directorio.',
                timer: 1600,
                showConfirmButton: false
            });
            loadMedicos();
        },
        error: function(xhr) {
            $('#btnSaveCreateMedico').prop('disabled', false);
            Swal.fire({
                icon: 'error',
                title: 'Error al registrar',
                text: xhr.responseJSON?.message || 'Error al guardar el médico. Verifique los datos.'
            });
        }
    });
}

// ──────────────────────────────────────────
// MODAL: EDIT MÉDICO
// ──────────────────────────────────────────
function checkMssAutoDetect(val) {
    if ((val || '').trim().toUpperCase().startsWith('MSS.')) {
        $('#edit_MODALIDAD').val('SERVICIO SOCIAL');
        $('#edit_ESPECIALIDAD').val('SERVICIO SOCIAL');
        $('#edit_NOMINA').val('SERVICIO SOCIAL');
    }
}

function openEditModalByCod(cod) {
    const m = allMedicos.find(item => String(item.COD_MED) === String(cod) || item.id == cod);
    if (!m) return;

    $('#edit_medico_id').val(m.id);
    $('#edit_COD_MED').val(m.COD_MED);
    $('#edit_NOM_MED').val(m.NOM_MED);
    $('#edit_JORNADA').val(m.JORNADA || 'MATUTINA');
    $('#edit_ESPECIALIDAD').val(m.ESPECIALIDAD || 'MEDICO GENERAL');
    $('#edit_NOMINA').val(m.NOMINA || 'MEDICO ASISTENCIAL');
    $('#edit_MODALIDAD').val(m.MODALIDAD || 'PERMANENTE');
    $('#edit_estado').val(m.estado || 'activo');
    $('#edit_observaciones').val(m.observaciones || '');
    $('#edit_es_director').prop('checked', m.es_director == 1 || m.es_director === true);
    $('#edit_FECHA_INGRESO').val(m.FECHA_INGRESO || new Date().toISOString().split('T')[0]);
    $('#edit_HORAS_CONTRATADAS').val(m.HORAS_CONTRATADAS || 6);
    $('#edit_TELEFONO').val(m.TELEFONO || '');
    $('#edit_CORREO').val(m.CORREO || '');

    $('#editModalSubhead').text(m.NOM_MED);
    closeShowModal();
    $('#editMedicoModal').addClass('active');
}

function closeEditModal() {
    $('#editMedicoModal').removeClass('active');
}

function saveEditMedico(e) {
    e.preventDefault();
    const id = $('#edit_medico_id').val();
    const formData = $('#editMedicoForm').serialize();

    $('#btnSaveEditMedico').prop('disabled', true);

    $.ajax({
        url: '/medicos/' + id,
        type: 'POST',
        data: formData + '&_method=PUT',
        dataType: 'json',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        success: function(res) {
            closeEditModal();
            $('#btnSaveEditMedico').prop('disabled', false);
            Swal.fire({
                icon: 'success',
                title: '¡Guardado!',
                text: 'Información médica actualizada con éxito.',
                timer: 1500,
                showConfirmButton: false
            });
            loadMedicos();
        },
        error: function(xhr) {
            $('#btnSaveEditMedico').prop('disabled', false);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: xhr.responseJSON?.message || 'Error al guardar los cambios'
            });
        }
    });
}

// ──────────────────────────────────────────
// MODAL: SHOW / DETALLES DEL MÉDICO
// ──────────────────────────────────────────
function openShowModal(cod) {
    const m = allMedicos.find(item => String(item.COD_MED) === String(cod) || item.id == cod);
    if (!m) return;

    $('#show_NOM_MED').text(m.NOM_MED || '—');
    $('#show_COD_MED').text('CÓD: ' + (m.COD_MED || '—'));
    $('#show_JORNADA').text(m.JORNADA || '—');
    $('#show_ESPECIALIDAD').text(m.ESPECIALIDAD || '—');
    $('#show_NOMINA').text(m.NOMINA || '—');
    $('#show_MODALIDAD').text(m.MODALIDAD || '—');
    $('#show_FECHA_INGRESO').text(m.FECHA_INGRESO || '—');
    $('#show_HORAS_CONTRATADAS').text(m.HORAS_CONTRATADAS ? `${m.HORAS_CONTRATADAS} Horas/Día` : '—');
    $('#show_TELEFONO').text(m.TELEFONO || 'No registrado');
    $('#show_CORREO').text(m.CORREO || 'No registrado').attr('title', m.CORREO || '');
    $('#show_observaciones').text(m.observaciones || 'Sin observaciones');

    const estadoHtml = m.estado === 'activo'
        ? '<span class="badge badge-subtle-success font-weight-bold px-2 py-1">ACTIVO</span>'
        : '<span class="badge badge-subtle-danger font-weight-bold px-2 py-1">INACTIVO</span>';
    $('#show_estado_badge').html(estadoHtml);

    const dirHtml = m.es_director
        ? '<span class="badge badge-subtle-warning font-weight-bold px-2 py-1"><i class="bi bi-star-fill mr-1"></i>DIRECTOR DEL MES</span>'
        : '';
    $('#show_director_badge').html(dirHtml);

    $('#btnShowToEdit').attr('onclick', `openEditModalByCod('${m.COD_MED}')`);
    $('#showMedicoModal').addClass('active');
}

function closeShowModal() {
    $('#showMedicoModal').removeClass('active');
}

// ──────────────────────────────────────────
// ELIMINAR MÉDICO
// ──────────────────────────────────────────
function confirmDelete(cod, nom) {
    Swal.fire({
        title: '¿Eliminar Médico?',
        text: `¿Estás seguro de eliminar a ${nom} (${cod})?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            const m = allMedicos.find(item => String(item.COD_MED) === String(cod) || item.id == cod);
            if (!m) return;

            $.ajax({
                url: '/medicos/' + m.id,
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
                        text: 'Médico eliminado del directorio.',
                        timer: 1500,
                        showConfirmButton: false
                    });
                    loadMedicos();
                },
                error: function() {
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: 'No se pudo eliminar el médico.'
                    });
                }
            });
        }
    });
}

$(document).ready(function() {
    loadMedicos();

    let searchTimer;
    $('#buscadorMedico').on('keyup', function() {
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
