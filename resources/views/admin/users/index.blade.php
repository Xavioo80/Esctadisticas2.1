@extends('layouts.app')

@section('title', 'Gestión de Usuarios y Roles - Estadísticas 1.7')

@push('styles')
<style>
    /* ─── CONTENEDOR PRINCIPAL DIRECTOTIO SING APP ─── */
    .directory-page-wrapper {
        display: flex !important;
        flex-direction: column !important;
        height: calc(100vh - var(--navbar-height, 56px) - var(--footer-height, 28px) - 10px) !important;
        max-height: calc(100vh - var(--navbar-height, 56px) - var(--footer-height, 28px) - 10px) !important;
        overflow: hidden !important;
        gap: 10px;
        padding: 0.4rem 0.65rem;
    }

    .directory-header {
        flex-shrink: 0 !important;
        background: var(--bg-surface);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md, 10px);
        padding: 0.65rem 1.15rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: nowrap;
        box-shadow: 0 2px 6px rgba(0,0,0,0.03);
    }

    /* ─── KPI STATS GRID COMPACTO ─── */
    .kpi-stats-grid {
        flex-shrink: 0 !important;
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 10px;
    }
    @media (max-width: 992px) {
        .kpi-stats-grid {
            grid-template-columns: repeat(2, 1fr);
        }
    }
    @media (max-width: 576px) {
        .kpi-stats-grid {
            grid-template-columns: 1fr;
        }
    }

    .kpi-stat-card {
        background: var(--bg-surface);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md, 10px);
        padding: 0.65rem 0.95rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.03);
        transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .kpi-stat-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 5px 15px rgba(0,0,0,0.08);
    }
    .kpi-icon-box {
        width: 38px;
        height: 38px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.15rem;
        flex-shrink: 0;
    }

    /* ─── TABLA DE USUARIOS CON SCROLL INTERNO Y THEAD FIJO ─── */
    .directory-table-container {
        flex: 1 1 0% !important;
        min-height: 0 !important;
        border-radius: var(--radius-md, 10px);
        border: 1px solid var(--border-color);
        background-color: var(--bg-surface);
        overflow: hidden !important;
        display: flex !important;
        flex-direction: column !important;
        box-shadow: 0 2px 8px rgba(0,0,0,0.04);
    }

    .table-scroll-container {
        flex: 1 1 0% !important;
        min-height: 0 !important;
        overflow-y: auto !important;
        overflow-x: auto !important;
        width: 100% !important;
    }
    .table-scroll-container::-webkit-scrollbar {
        width: 6px;
        height: 6px;
    }
    .table-scroll-container::-webkit-scrollbar-track {
        background: var(--bg-subtle, rgba(0,0,0,0.03));
    }
    .table-scroll-container::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, 0.4);
        border-radius: 3px;
    }
    .table-scroll-container::-webkit-scrollbar-thumb:hover {
        background: rgba(148, 163, 184, 0.7);
    }

    .directory-table {
        width: 100% !important;
        border-collapse: collapse !important;
        margin: 0 !important;
    }
    .directory-table thead th {
        position: sticky !important;
        top: 0 !important;
        z-index: 10 !important;
        font-size: 0.74rem !important;
        font-weight: 700 !important;
        text-transform: uppercase !important;
        letter-spacing: 0.5px !important;
        color: var(--text-muted) !important;
        padding: 9px 12px !important;
        vertical-align: middle !important;
        background-color: var(--bg-surface) !important;
        border-bottom: 2px solid var(--border-color) !important;
        border-top: none !important;
        box-shadow: 0 1px 0 var(--border-color) !important;
    }
    .directory-table tbody td {
        font-size: 0.82rem !important;
        line-height: 1.35 !important;
        padding: 9px 12px !important;
        vertical-align: middle !important;
        border-bottom: 1px solid var(--border-color) !important;
        color: var(--text-secondary) !important;
    }
    .directory-table tbody tr:hover {
        background-color: var(--bg-subtle, rgba(0,0,0,0.02)) !important;
    }
    .directory-table tbody tr:last-child td {
        border-bottom: none !important;
    }

    /* ─── BADGES Y BOTONES DE ENTORNO ─── */
    .entorno-badge {
        font-size: 0.72rem;
        font-weight: 600;
        padding: 3px 8px;
        border-radius: 6px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        line-height: 1.2;
    }
    .entorno-badge-super {
        background: linear-gradient(135deg, #f59e0b, #d97706);
        color: #ffffff;
        font-weight: 700;
        box-shadow: 0 2px 6px rgba(245, 158, 11, 0.3);
    }
    .entorno-badge-estadisticas {
        background: rgba(59, 130, 246, 0.12);
        color: #3b82f6;
        border: 1px solid rgba(59, 130, 246, 0.28);
    }
    .entorno-badge-clubdm {
        background: rgba(16, 185, 129, 0.12);
        color: #10b981;
        border: 1px solid rgba(16, 185, 129, 0.28);
    }
    .entorno-badge-uta {
        background: rgba(245, 158, 11, 0.12);
        color: #f59e0b;
        border: 1px solid rgba(245, 158, 11, 0.28);
    }
    .entorno-badge-esfam {
        background: rgba(14, 165, 233, 0.12);
        color: #0284c7;
        border: 1px solid rgba(14, 165, 233, 0.28);
    }

    .btn-action-icon {
        width: 30px;
        height: 30px;
        padding: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 8px;
        border: 1px solid var(--border-color);
        background: var(--bg-surface);
        color: var(--text-secondary);
        font-size: 0.85rem;
        cursor: pointer;
        transition: all 0.15s ease;
    }
    .btn-action-icon:hover {
        background: var(--bg-subtle);
        transform: translateY(-1px);
    }
    .btn-action-icon.btn-edit:hover {
        border-color: #3b82f6;
        color: #3b82f6;
        background: rgba(59, 130, 246, 0.08);
    }
    .btn-action-icon.btn-delete:hover {
        border-color: #ef4444;
        color: #ef4444;
        background: rgba(239, 68, 68, 0.08);
    }

    /* ─── MODALES PERSONALIZADOS SING APP ─── */
    .modal-backdrop-custom {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background-color: rgba(11, 17, 32, 0.78);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 1.25rem;
    }
    .modal-backdrop-custom.active {
        display: flex;
    }
    .modal-dialog-custom {
        background-color: var(--bg-surface);
        border: 1px solid var(--border-color);
        border-radius: 18px;
        width: 100%;
        max-width: 720px;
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
        background: linear-gradient(135deg, #2563eb, #1d4ed8);
        color: #ffffff;
        padding: 1rem 1.4rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-shrink: 0;
    }
    .modal-header-custom.header-edit {
        background: linear-gradient(135deg, #4f46e5, #4338ca);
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
        transform: scale(1.05);
    }
    .modal-body-custom {
        padding: 1.25rem 1.4rem;
        overflow-y: auto;
    }
    .modal-footer-custom {
        padding: 0.85rem 1.4rem;
        border-top: 1px solid var(--border-color);
        background-color: var(--bg-subtle, rgba(0,0,0,0.02));
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 10px;
    }

    .form-label-custom {
        font-size: 0.74rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.3px;
        color: var(--text-secondary, #64748b);
        margin-bottom: 4px;
        display: block;
    }
    .form-control-custom {
        height: 38px;
        border-radius: 8px;
        background-color: var(--input-bg);
        border: 1px solid var(--border-color);
        color: var(--text-primary);
        font-size: 0.84rem;
        padding: 0 12px;
        width: 100%;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .form-control-custom:focus {
        border-color: #3b82f6;
        outline: none;
        box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.15);
    }

    .entorno-card-select {
        border: 1px solid var(--border-color);
        border-radius: 10px;
        padding: 8px 12px;
        background: var(--bg-surface);
        display: flex;
        align-items: center;
        justify-content: space-between;
        cursor: pointer;
        transition: all 0.15s ease;
    }
    .entorno-card-select:hover {
        border-color: #3b82f6;
        background: var(--bg-subtle);
    }
</style>
@endpush

@section('content')
<div class="directory-page-wrapper">
    <!-- 1. Header y Barra de Herramientas Principal -->
    <div class="directory-header">
        <!-- Título e Icono -->
        <div class="d-flex align-items-center gap-3">
            <div class="rounded-3 p-2 d-flex align-items-center justify-content-center" style="width: 40px; height: 40px; background: linear-gradient(135deg, #3b82f6, #6366f1); color: #fff; box-shadow: 0 2px 8px rgba(59, 130, 246, 0.35);">
                <i class="bi bi-people-fill fs-5"></i>
            </div>
            <div>
                <div class="d-flex align-items-center gap-2">
                    <h2 class="h5 fw-bold mb-0" style="color: var(--text-primary); letter-spacing: -0.3px;">Gestión de Usuarios & Roles</h2>
                    <span class="badge" style="background: rgba(59, 130, 246, 0.15); color: #3b82f6; font-weight: 700; font-size: 0.74rem;">
                        {{ $users->count() }} Registrados
                    </span>
                </div>
                <small class="text-muted" style="font-size: 0.74rem;">Administra accesos individuales y multi-proyecto a Estadísticas, ClubDM, GEOCIS y ESFAM</small>
            </div>
        </div>

        <!-- Filtros y Botón Nuevo Usuario -->
        <div class="d-flex align-items-center gap-2 flex-wrap">
            <div style="position: relative; width: 220px;">
                <i class="bi bi-search" style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 0.8rem; pointer-events: none;"></i>
                <input type="search" id="filterUserTable" class="form-control-custom" style="padding-left: 2rem; height: 34px; font-size: 0.8rem;" placeholder="Buscar usuario o correo..." onkeyup="filtrarTablaUsuarios()">
            </div>

            <button type="button" onclick="openCreateModal()" class="btn btn-primary d-inline-flex align-items-center gap-2 px-3" style="height: 34px; font-size: 0.82rem; font-weight: 700; border-radius: 8px; box-shadow: 0 2px 6px rgba(37, 99, 235, 0.3);">
                <i class="bi bi-person-plus-fill"></i>
                <span>Nuevo Usuario</span>
            </button>
        </div>
    </div>

    <!-- Alert Messages -->
    @if(session('success'))
        <div class="alert alert-success alert-dismissible fade show d-flex align-items-center gap-2 py-2 px-3 shadow-sm rounded-3 mb-0" role="alert" style="font-size: 0.85rem;">
            <i class="bi bi-check-circle-fill fs-5 text-success"></i>
            <div>{{ session('success') }}</div>
            <button type="button" class="btn-close ms-auto" data-bs-dismiss="alert" aria-label="Close" style="padding: 0.75rem;"></button>
        </div>
    @endif

    @if(session('error'))
        <div class="alert alert-danger alert-dismissible fade show d-flex align-items-center gap-2 py-2 px-3 shadow-sm rounded-3 mb-0" role="alert" style="font-size: 0.85rem;">
            <i class="bi bi-exclamation-triangle-fill fs-5 text-danger"></i>
            <div>{{ session('error') }}</div>
            <button type="button" class="btn-close ms-auto" data-bs-dismiss="alert" aria-label="Close" style="padding: 0.75rem;"></button>
        </div>
    @endif

    @if(isset($errors) && $errors->any())
        <div class="alert alert-danger alert-dismissible fade show py-2 px-3 shadow-sm rounded-3 mb-0" role="alert" style="font-size: 0.84rem;">
            <div class="fw-bold mb-1"><i class="bi bi-exclamation-octagon-fill me-1"></i> Corrige los siguientes errores:</div>
            <ul class="mb-0 ps-3">
                @foreach($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
            <button type="button" class="btn-close ms-auto" data-bs-dismiss="alert" aria-label="Close" style="padding: 0.75rem;"></button>
        </div>
    @endif

    <!-- 2. Tarjetas KPI Horizontales (4 Columnas) -->
    <div class="kpi-stats-grid">
        <div class="kpi-stat-card">
            <div>
                <div class="text-muted text-uppercase fw-bold" style="font-size: 0.68rem; letter-spacing: 0.5px;">Total Usuarios</div>
                <div class="h4 fw-bold mb-0 mt-0.5" style="color: var(--text-primary);">{{ $users->count() }}</div>
            </div>
            <div class="kpi-icon-box" style="background: rgba(59, 130, 246, 0.12); color: #3b82f6;">
                <i class="bi bi-people-fill"></i>
            </div>
        </div>

        <div class="kpi-stat-card">
            <div>
                <div class="text-muted text-uppercase fw-bold" style="font-size: 0.68rem; letter-spacing: 0.5px;">Superusuarios / Admins</div>
                <div class="h4 fw-bold mb-0 mt-0.5" style="color: #6366f1;">{{ $users->filter(fn($u) => $u->isAdmin() || $u->isSuperUsuario())->count() }}</div>
            </div>
            <div class="kpi-icon-box" style="background: rgba(99, 102, 241, 0.12); color: #6366f1;">
                <i class="bi bi-shield-lock-fill"></i>
            </div>
        </div>

        <div class="kpi-stat-card">
            <div>
                <div class="text-muted text-uppercase fw-bold" style="font-size: 0.68rem; letter-spacing: 0.5px;">Analistas Clínicos</div>
                <div class="h4 fw-bold mb-0 mt-0.5" style="color: #10b981;">{{ $users->where('role', 'analista')->count() }}</div>
            </div>
            <div class="kpi-icon-box" style="background: rgba(16, 185, 129, 0.12); color: #10b981;">
                <i class="bi bi-person-badge-fill"></i>
            </div>
        </div>

        <div class="kpi-stat-card">
            <div>
                <div class="text-muted text-uppercase fw-bold" style="font-size: 0.68rem; letter-spacing: 0.5px;">Módulos Conectados</div>
                <div class="h4 fw-bold mb-0 mt-0.5" style="color: #f59e0b;">4 Proyectos</div>
            </div>
            <div class="kpi-icon-box" style="background: rgba(245, 158, 11, 0.12); color: #f59e0b;">
                <i class="bi bi-grid-3x3-gap-fill"></i>
            </div>
        </div>
    </div>

    <!-- 3. Contenedor Principal de la Tabla con Scroll Interno -->
    <div class="directory-table-container">
        <div class="table-scroll-container">
            <table class="table directory-table" id="usersTable">
                <thead>
                    <tr>
                        <th style="width: 20%; text-align: left;">Usuario</th>
                        <th style="width: 20%; text-align: left;">Correo Electrónico</th>
                        <th style="width: 15%; text-align: left;">Rol del Sistema</th>
                        <th style="width: 32%; text-align: left;">Entornos / Proyectos Autorizados</th>
                        <th style="width: 7%; text-align: center;">Estado</th>
                        <th style="width: 6%; text-align: center;">Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($users as $u)
                        @php
                            $isSuper = $u->isSuperUsuario();
                            $rawEntornos = strtolower(trim($u->entorno ?? 'estadisticas'));
                            $userEntornos = array_map('trim', explode(',', $rawEntornos));
                        @endphp
                        <tr>
                            <!-- Usuario -->
                            <td>
                                <div style="display: flex; align-items: center;">
                                    <div style="width: 34px; height: 34px; min-width: 34px; border-radius: 50% !important; background: linear-gradient(135deg, {{ $u->isAdmin() ? '#6366f1, #3b82f6' : '#10b981, #059669' }}); color: #ffffff; font-size: 0.85rem; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; margin-right: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.15);">
                                        {{ strtoupper(substr($u->name, 0, 1)) }}
                                    </div>
                                    <div style="display: inline-flex; align-items: center; gap: 6px; font-weight: 600; color: var(--text-primary); font-size: 0.85rem; white-space: nowrap;">
                                        <span>{{ $u->name }}</span>
                                        @if($u->id === auth()->id())
                                            <span class="badge" style="background: rgba(59, 130, 246, 0.15); color: #3b82f6; font-size: 0.65rem; padding: 2px 6px; border-radius: 4px; margin-left: 6px;">Tú</span>
                                        @endif
                                    </div>
                                </div>
                            </td>

                            <!-- Correo Electrónico -->
                            <td>
                                <div style="display: flex; align-items: center; color: var(--text-secondary); font-size: 0.82rem;">
                                    <i class="bi bi-envelope text-muted" style="font-size: 0.85rem; margin-right: 8px; flex-shrink: 0;"></i>
                                    <span>{{ $u->email }}</span>
                                </div>
                            </td>

                            <!-- Rol -->
                            <td>
                                @if($u->role === 'administrador')
                                    <span class="badge px-2 py-1 rounded-pill d-inline-flex align-items-center gap-1" style="background: rgba(99, 102, 241, 0.15); color: #6366f1; font-size: 0.74rem; font-weight: 600;">
                                        <i class="bi bi-shield-fill-check"></i> Administrador
                                    </span>
                                @else
                                    <span class="badge px-2 py-1 rounded-pill d-inline-flex align-items-center gap-1" style="background: rgba(16, 185, 129, 0.15); color: #10b981; font-size: 0.74rem; font-weight: 600;">
                                        <i class="bi bi-person-badge"></i> Analista Clínico
                                    </span>
                                @endif
                            </td>

                            <!-- Entornos -->
                            <td>
                                <div class="d-flex flex-wrap gap-1 align-items-center">
                                    @if($isSuper)
                                        <span class="entorno-badge entorno-badge-super">
                                            <i class="bi bi-stars"></i> Superusuario (Todos los Proyectos)
                                        </span>
                                    @else
                                        @if(in_array('estadisticas', $userEntornos))
                                            <span class="entorno-badge entorno-badge-estadisticas">
                                                <i class="bi bi-bar-chart-fill"></i> Estadísticas (:8000)
                                            </span>
                                        @endif

                                        @if(in_array('clubdm', $userEntornos))
                                            <span class="entorno-badge entorno-badge-clubdm">
                                                <i class="bi bi-heart-pulse-fill"></i> ClubDM (:8001)
                                            </span>
                                        @endif

                                        @if(in_array('uta', $userEntornos))
                                            <span class="entorno-badge entorno-badge-uta">
                                                <i class="bi bi-geo-alt-fill"></i> GEOCIS (:8002)
                                            </span>
                                        @endif

                                        @if(in_array('esfam', $userEntornos))
                                            <span class="entorno-badge entorno-badge-esfam">
                                                <i class="bi bi-people-fill"></i> ESFAM (:8003)
                                            </span>
                                        @endif

                                        @if(!$isSuper && !in_array('estadisticas', $userEntornos) && !in_array('clubdm', $userEntornos) && !in_array('uta', $userEntornos) && !in_array('esfam', $userEntornos))
                                            <span class="badge bg-secondary text-white" style="font-size: 0.7rem;">Sin accesos</span>
                                        @endif
                                    @endif
                                </div>
                            </td>

                            <!-- Estado -->
                            <td class="text-center">
                                <span class="badge d-inline-flex align-items-center gap-1" style="background: rgba(16, 185, 129, 0.12); color: #10b981; font-size: 0.72rem; font-weight: 600;">
                                    <span class="rounded-circle" style="width: 5px; height: 5px; background: #10b981;"></span>
                                    Activo
                                </span>
                            </td>

                            <!-- Acciones -->
                            <td class="text-center">
                                <div class="d-inline-flex align-items-center gap-1">
                                    <button type="button" class="btn-action-icon btn-edit" onclick="openEditUserModal({{ json_encode($u) }})" title="Editar usuario">
                                        <i class="bi bi-pencil-square"></i>
                                    </button>

                                    @if($u->id !== auth()->id())
                                        <button type="button" class="btn-action-icon btn-delete" onclick="confirmDeleteUser({{ $u->id }}, '{{ addslashes($u->name) }}')" title="Eliminar usuario">
                                            <i class="bi bi-trash3"></i>
                                        </button>
                                    @endif
                                </div>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="6" class="text-center py-5 text-muted">
                                <i class="bi bi-people fs-2 d-block mb-1 opacity-50"></i>
                                No se encontraron usuarios registrados.
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
</div>

<!-- ======================================================== -->
<!-- MODAL PERSONALIZADO: CREAR USUARIO                       -->
<!-- ======================================================== -->
<div id="modalCreateUser" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <div class="modal-header-custom">
            <div class="d-flex align-items-center gap-2.5">
                <div class="rounded-3 p-1.5 d-flex align-items-center justify-content-center" style="width: 34px; height: 34px; background: rgba(255,255,255,0.2); color: #fff;">
                    <i class="bi bi-person-plus-fill fs-5"></i>
                </div>
                <div>
                    <h5 class="fw-bold mb-0" style="font-size: 1rem; color: #fff;">Crear Nuevo Usuario</h5>
                    <small style="font-size: 0.72rem; color: rgba(255,255,255,0.85);">Configura credenciales y permisos por proyecto</small>
                </div>
            </div>
            <button type="button" class="modal-close-btn" onclick="closeCreateModal()">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <form action="{{ route('admin.users.store') }}" method="POST">
            @csrf
            <div class="modal-body-custom">
                <div class="row g-2.5">
                    <!-- Nombre Completo -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Nombre Completo <span class="text-danger">*</span></label>
                        <input type="text" name="name" class="form-control-custom" placeholder="Ej. Dr. Mario Santos" required>
                    </div>

                    <!-- Correo Electrónico -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Correo Electrónico <span class="text-danger">*</span></label>
                        <input type="email" name="email" class="form-control-custom" placeholder="usuario@cissm.com" required>
                    </div>

                    <!-- Rol del Sistema -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Rol Principal <span class="text-danger">*</span></label>
                        <select name="role" id="create_role" class="form-control-custom" required onchange="handleRoleChange('create')">
                            <option value="analista" selected>Analista Clínico / Digitador</option>
                            <option value="administrador">Administrador del Sistema</option>
                        </select>
                    </div>

                    <!-- Superusuario Switch -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Acceso Global</label>
                        <div class="entorno-card-select" style="height: 38px;" onclick="toggleSuperSwitchClick('create')">
                            <div class="fw-bold" style="font-size: 0.8rem; color: var(--text-primary);"><i class="bi bi-stars text-warning me-1"></i> Superusuario (Todos)</div>
                            <div class="form-check form-switch m-0 p-0" style="min-height: auto;">
                                <input class="form-check-input ms-0" type="checkbox" name="es_superusuario" id="create_es_superusuario" value="1" onchange="toggleSuperusuarioCheckboxes('create')" onclick="event.stopPropagation()">
                            </div>
                        </div>
                    </div>

                    <!-- Contraseña -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Contraseña <span class="text-danger">*</span></label>
                        <input type="password" name="password" class="form-control-custom" placeholder="Mínimo 6 caracteres" required minlength="6">
                    </div>

                    <!-- Confirmar Contraseña -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Confirmar Contraseña <span class="text-danger">*</span></label>
                        <input type="password" name="password_confirmation" class="form-control-custom" placeholder="Repite la contraseña" required minlength="6">
                    </div>

                    <!-- SECCIÓN: ACCESOS A PROYECTOS -->
                    <div class="col-12 mt-2">
                        <label class="form-label-custom mb-1"><i class="bi bi-grid-fill text-primary me-1"></i> Asignación de Entornos / Proyectos Autorizados</label>
                        <div class="row g-2" id="create_entornos_container">
                            @foreach($availableEntornos as $key => $ent)
                                <div class="col-12 col-sm-6">
                                    <label class="entorno-card-select mb-0" for="create_ent_{{ $key }}">
                                        <div class="d-flex align-items-center gap-2">
                                            <i class="bi {{ $ent['icon'] }} fs-5 text-primary"></i>
                                            <div>
                                                <div class="fw-bold" style="font-size: 0.8rem; color: var(--text-primary);">{{ $ent['name'] }}</div>
                                                <small class="text-muted" style="font-size: 0.68rem;">Puerto {{ $ent['port'] }}</small>
                                            </div>
                                        </div>
                                        <input class="form-check-input create-entorno-checkbox" type="checkbox" name="entornos[]" value="{{ $key }}" id="create_ent_{{ $key }}" {{ $key === 'estadisticas' ? 'checked' : '' }}>
                                    </label>
                                </div>
                            @endforeach
                        </div>
                    </div>
                </div>
            </div>

            <div class="modal-footer-custom">
                <button type="button" class="btn btn-sm btn-outline-secondary px-3" onclick="closeCreateModal()">Cancelar</button>
                <button type="submit" class="btn btn-sm btn-primary px-4 fw-bold">
                    <i class="bi bi-check2 me-1"></i> Guardar Usuario
                </button>
            </div>
        </form>
    </div>
</div>

<!-- ======================================================== -->
<!-- MODAL PERSONALIZADO: EDITAR USUARIO                      -->
<!-- ======================================================== -->
<div id="modalEditUser" class="modal-backdrop-custom">
    <div class="modal-dialog-custom">
        <div class="modal-header-custom header-edit">
            <div class="d-flex align-items-center gap-2.5">
                <div class="rounded-3 p-1.5 d-flex align-items-center justify-content-center" style="width: 34px; height: 34px; background: rgba(255,255,255,0.2); color: #fff;">
                    <i class="bi bi-person-gear fs-5"></i>
                </div>
                <div>
                    <h5 class="fw-bold mb-0" style="font-size: 1rem; color: #fff;">Editar Usuario & Permisos</h5>
                    <small style="font-size: 0.72rem; color: rgba(255,255,255,0.85);">Actualiza credenciales, roles y accesos multi-proyecto</small>
                </div>
            </div>
            <button type="button" class="modal-close-btn" onclick="closeEditModal()">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <form id="formEditUser" method="POST" action="">
            @csrf
            @method('PUT')
            <div class="modal-body-custom">
                <div class="row g-2.5">
                    <!-- Nombre Completo -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Nombre Completo <span class="text-danger">*</span></label>
                        <input type="text" name="name" id="edit_name" class="form-control-custom" required>
                    </div>

                    <!-- Correo Electrónico -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Correo Electrónico <span class="text-danger">*</span></label>
                        <input type="email" name="email" id="edit_email" class="form-control-custom" required>
                    </div>

                    <!-- Rol del Sistema -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Rol Principal <span class="text-danger">*</span></label>
                        <select name="role" id="edit_role" class="form-control-custom" required onchange="handleRoleChange('edit')">
                            <option value="analista">Analista Clínico / Digitador</option>
                            <option value="administrador">Administrador del Sistema</option>
                        </select>
                    </div>

                    <!-- Superusuario Switch -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Acceso Global</label>
                        <div class="entorno-card-select" style="height: 38px;" onclick="toggleSuperSwitchClick('edit')">
                            <div class="fw-bold" style="font-size: 0.8rem; color: var(--text-primary);"><i class="bi bi-stars text-warning me-1"></i> Superusuario (Todos)</div>
                            <div class="form-check form-switch m-0 p-0" style="min-height: auto;">
                                <input class="form-check-input ms-0" type="checkbox" name="es_superusuario" id="edit_es_superusuario" value="1" onchange="toggleSuperusuarioCheckboxes('edit')" onclick="event.stopPropagation()">
                            </div>
                        </div>
                    </div>

                    <!-- Nueva Contraseña (Opcional) -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Nueva Contraseña <small class="text-muted fw-normal">(opcional)</small></label>
                        <input type="password" name="password" id="edit_password" class="form-control-custom" placeholder="En blanco para no cambiar" minlength="6">
                    </div>

                    <!-- Confirmar Contraseña -->
                    <div class="col-12 col-md-6 mb-2">
                        <label class="form-label-custom">Confirmar Contraseña</label>
                        <input type="password" name="password_confirmation" id="edit_password_confirmation" class="form-control-custom" placeholder="Repite la contraseña" minlength="6">
                    </div>

                    <!-- SECCIÓN: ACCESOS A PROYECTOS -->
                    <div class="col-12 mt-2">
                        <label class="form-label-custom mb-1"><i class="bi bi-grid-fill text-primary me-1"></i> Asignación de Entornos / Proyectos Autorizados</label>
                        <div class="row g-2" id="edit_entornos_container">
                            @foreach($availableEntornos as $key => $ent)
                                <div class="col-12 col-sm-6">
                                    <label class="entorno-card-select mb-0" for="edit_ent_{{ $key }}">
                                        <div class="d-flex align-items-center gap-2">
                                            <i class="bi {{ $ent['icon'] }} fs-5 text-primary"></i>
                                            <div>
                                                <div class="fw-bold" style="font-size: 0.8rem; color: var(--text-primary);">{{ $ent['name'] }}</div>
                                                <small class="text-muted" style="font-size: 0.68rem;">Puerto {{ $ent['port'] }}</small>
                                            </div>
                                        </div>
                                        <input class="form-check-input edit-entorno-checkbox" type="checkbox" name="entornos[]" value="{{ $key }}" id="edit_ent_{{ $key }}">
                                    </label>
                                </div>
                            @endforeach
                        </div>
                    </div>
                </div>
            </div>

            <div class="modal-footer-custom">
                <button type="button" class="btn btn-sm btn-outline-secondary px-3" onclick="closeEditModal()">Cancelar</button>
                <button type="submit" class="btn btn-sm btn-primary px-4 fw-bold" style="background: #4f46e5; border-color: #4f46e5;">
                    <i class="bi bi-check2 me-1"></i> Actualizar Usuario
                </button>
            </div>
        </form>
    </div>
</div>

<!-- Formulario Oculto para Eliminar -->
<form id="formDeleteUser" method="POST" action="" style="display: none;">
    @csrf
    @method('DELETE')
</form>

<script>
    // Filtro en vivo de la tabla
    function filtrarTablaUsuarios() {
        const input = document.getElementById('filterUserTable');
        const filter = input.value.toLowerCase();
        const table = document.getElementById('usersTable');
        const trs = table.getElementsByTagName('tr');

        for (let i = 1; i < trs.length; i++) {
            const td = trs[i];
            if (td) {
                const text = td.textContent || td.innerText;
                trs[i].style.display = text.toLowerCase().indexOf(filter) > -1 ? '' : 'none';
            }
        }
    }

    // Modal Crear
    function openCreateModal() {
        document.getElementById('modalCreateUser').classList.add('active');
    }
    function closeCreateModal() {
        document.getElementById('modalCreateUser').classList.remove('active');
    }

    // Modal Editar
    function openEditUserModal(user) {
        const form = document.getElementById('formEditUser');
        form.action = "{{ url('admin/users') }}/" + user.id;

        document.getElementById('edit_name').value = user.name || '';
        document.getElementById('edit_email').value = user.email || '';
        document.getElementById('edit_role').value = user.role || 'analista';
        document.getElementById('edit_password').value = '';
        document.getElementById('edit_password_confirmation').value = '';

        const isSuper = (user.entorno === 'superusuario' || user.email === 'admin@admin.com');
        const superSwitch = document.getElementById('edit_es_superusuario');
        superSwitch.checked = isSuper;

        const rawEntorno = (user.entorno || 'estadisticas').toLowerCase();
        const entornosList = rawEntorno.split(',').map(s => s.trim());

        const checkboxes = document.querySelectorAll('.edit-entorno-checkbox');
        checkboxes.forEach(cb => {
            if (isSuper) {
                cb.checked = true;
                cb.disabled = true;
            } else {
                cb.disabled = false;
                cb.checked = entornosList.includes(cb.value);
            }
        });

        document.getElementById('modalEditUser').classList.add('active');
    }
    function closeEditModal() {
        document.getElementById('modalEditUser').classList.remove('active');
    }

    // Helpers de Superusuario
    function toggleSuperSwitchClick(prefix) {
        const sw = document.getElementById(prefix + '_es_superusuario');
        sw.checked = !sw.checked;
        toggleSuperusuarioCheckboxes(prefix);
    }

    function toggleSuperusuarioCheckboxes(prefix) {
        const isSuper = document.getElementById(prefix + '_es_superusuario').checked;
        const checkboxes = document.querySelectorAll('.' + prefix + '-entorno-checkbox');
        
        checkboxes.forEach(cb => {
            if (isSuper) {
                cb.checked = true;
                cb.disabled = true;
            } else {
                cb.disabled = false;
            }
        });
    }

    function handleRoleChange(prefix) {
        const role = document.getElementById(prefix + '_role').value;
        const superSwitch = document.getElementById(prefix + '_es_superusuario');
        if (role === 'administrador') {
            superSwitch.checked = true;
            toggleSuperusuarioCheckboxes(prefix);
        }
    }

    // Confirmación de eliminación
    function confirmDeleteUser(userId, userName) {
        if (confirm(`¿Estás seguro de que deseas eliminar al usuario "${userName}"?\nEsta acción es irreversible.`)) {
            const form = document.getElementById('formDeleteUser');
            form.action = "{{ url('admin/users') }}/" + userId;
            form.submit();
        }
    }

    // Cerrar modales con tecla Escape o clic fuera
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeCreateModal();
            closeEditModal();
        }
    });
    document.querySelectorAll('.modal-backdrop-custom').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
            }
        });
    });
</script>
@endsection
