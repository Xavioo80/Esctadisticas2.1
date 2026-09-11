<!-- 1. Barra de Título, Filtros y Acciones en 1 Sola Línea Horizontal -->
<div class="svs-filter-card no-print">
    <div style="display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 8px; width: 100%;">
        <!-- Título e Ícono (Sin subtítulo) -->
        <div class="d-flex align-items-center gap-2 flex-shrink-0 mr-2" style="font-weight: 700; font-size: 0.95rem; color: var(--text-primary); white-space: nowrap;">
            <i class="fas fa-file-medical text-primary" style="font-size: 1.15rem;"></i>
            <span>Consulta y Registro SNVS</span>
        </div>

        <form id="filter-form-svs" action="{{ route('informes.notificacion_svs') }}" method="GET" class="svs-filter-form" style="flex: 1 1 auto; min-width: 0;">
            <!-- Búsqueda General con Icono Integrado -->
            <div style="position: relative; flex: 2; min-width: 180px; display: flex; align-items: center;">
                <i class="bi bi-search" style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 0.8rem; pointer-events: none;"></i>
                <input type="text" name="search" value="{{ $search }}" placeholder="Buscar DNI, Paciente, Expediente..." 
                       class="ajax-filter-svs svs-filter-input font-weight-bold" style="padding-left: 30px;">
            </div>

            <!-- Filtro Año -->
            <div style="width: 85px; flex-shrink: 0;">
                <select name="ano" class="ajax-filter-svs svs-filter-select font-weight-bold">
                    @foreach($anos as $a)
                        <option value="{{ $a }}" {{ $a == $ano ? 'selected' : '' }}>{{ $a }}</option>
                    @endforeach
                </select>
            </div>

            <!-- Filtro Mes -->
            <div style="width: 110px; flex-shrink: 0;">
                <select name="mes" class="ajax-filter-svs svs-filter-select font-weight-bold">
                    @foreach($meses as $m)
                        <option value="{{ $m }}" {{ $m == $mes ? 'selected' : '' }}>{{ $m }}</option>
                    @endforeach
                </select>
            </div>

            <!-- Filtro SE -->
            <div style="width: 130px; flex-shrink: 0;">
                <select name="se" class="ajax-filter-svs svs-filter-select font-weight-bold">
                    <option value="TODAS">SEMANA (TODAS)</option>
                    @foreach($semanas as $s)
                        <option value="{{ $s }}" {{ $s == $se ? 'selected' : '' }}>SE {{ $s }}</option>
                    @endforeach
                </select>
            </div>

            <!-- Filtro Enfermedad SNVS -->
            <div style="width: 200px; flex-shrink: 0;">
                <select name="enfermedad" class="ajax-filter-svs svs-filter-select font-weight-bold">
                    <option value="TODAS">ENFERMEDAD (TODAS)</option>
                    @foreach($enfermedadesList as $enf)
                        <option value="{{ $enf }}" {{ $enf == $enfermedadFiltro ? 'selected' : '' }}>{{ $enf }}</option>
                    @endforeach
                </select>
            </div>
        </form>

        <!-- Botones de Acción -->
        <div class="d-flex align-items-center gap-1.5 flex-shrink-0">
            <button type="button" id="btn-refresh-report" class="btn-action-fullscreen" title="Actualizar datos" style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-sm, 6px); color: var(--text-primary); cursor: pointer;">
                <i class="bi bi-arrow-clockwise"></i>
            </button>
            <button type="button" onclick="window.print()" class="btn-action-fullscreen" title="Imprimir informe" style="width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-sm, 6px); color: var(--text-primary); cursor: pointer;">
                <i class="bi bi-printer"></i>
            </button>
        </div>
    </div>
</div>

<!-- 2. Tarjetas de Métricas en 1 Sola Línea Horizontal -->
<div class="svs-stat-grid no-print">
    <div class="svs-stat-card">
        <div>
            <span class="text-xs text-muted font-weight-bold uppercase d-block" style="font-size: 0.68rem;">TOTAL CASOS</span>
            <span class="font-weight-bold font-size-16" style="color: var(--text-primary);">{{ number_format($totalCasos ?? count($rows)) }}</span>
        </div>
        <div class="svs-stat-icon icon-grad-blue">
            <i class="fas fa-users"></i>
        </div>
    </div>

    <div class="svs-stat-card">
        <div>
            <span class="text-xs text-muted font-weight-bold uppercase d-block" style="font-size: 0.68rem;">NOTIFICADOS</span>
            <span class="font-weight-bold font-size-16 text-success">{{ number_format($totalNotificados ?? 0) }}</span>
        </div>
        <div class="svs-stat-icon icon-grad-emerald">
            <i class="fas fa-check-circle"></i>
        </div>
    </div>

    <div class="svs-stat-card">
        <div>
            <span class="text-xs text-muted font-weight-bold uppercase d-block" style="font-size: 0.68rem;">PENDIENTES</span>
            <span class="font-weight-bold font-size-16 text-warning">{{ number_format($totalPendientes ?? 0) }}</span>
        </div>
        <div class="svs-stat-icon icon-grad-amber">
            <i class="fas fa-clock"></i>
        </div>
    </div>

    <div class="svs-stat-card">
        <div>
            <span class="text-xs text-muted font-weight-bold uppercase d-block" style="font-size: 0.68rem;">DIARREAS</span>
            <span class="font-weight-bold font-size-16 text-danger">{{ number_format($totalDiarreas ?? 0) }}</span>
        </div>
        <div class="svs-stat-icon icon-grad-rose">
            <i class="fas fa-biohazard"></i>
        </div>
    </div>

    <div class="svs-stat-card">
        <div>
            <span class="text-xs text-muted font-weight-bold uppercase d-block" style="font-size: 0.68rem;">DENGUE / ARBO</span>
            <span class="font-weight-bold font-size-16" style="color: #8b5cf6;">{{ number_format($totalDengue ?? 0) }}</span>
        </div>
        <div class="svs-stat-icon icon-grad-purple">
            <i class="fas fa-mosquito"></i>
        </div>
    </div>
</div>

<!-- 4. Tabla de Notificaciones Sanitarias Obligatorias: Estructura Pura de Rejilla Sin Diseño Artificial -->
<div class="svs-table-container">
    <div class="svs-table-scroll custom-scrollbar">
        <table class="svs-table">
            <thead>
                <tr>
                    <th style="width: 32px; text-align: center;">#</th>
                    <th style="width: 75px; text-align: center;">NOTIFICACIÓN</th>
                    <th style="width: 45px; text-align: center;">ANO</th>
                    <th style="width: 80px; text-align: center;">MES</th>
                    <th style="width: 75px; text-align: center;">FECHA</th>
                    <th style="width: 40px; text-align: center;">SE</th>
                    <th style="width: 100px; text-align: center;">INICIO SÍNTOMAS</th>
                    <th style="width: 70px; text-align: center;">EXP</th>
                    <th style="width: 125px; text-align: center;">IDENTIDAD</th>
                    <th style="width: 220px;">NOMBRE PACIENTE</th>
                    <th style="width: 80px; text-align: center;">FECHA NAC.</th>
                    <th style="width: 50px; text-align: center;">EDAD</th>
                    <th style="width: 55px; text-align: center;">SEXO</th>
                    <th style="width: 95px; text-align: center;">TELÉFONO</th>
                    <th style="width: 170px;">COLONIA / PROCEDENCIA</th>
                    <th style="width: 160px;">MÉDICO</th>
                    <th style="width: 170px;">DIAGNÓSTICO CONSIGNADO</th>
                    <th style="width: 200px;">DIAGNÓSTICO CORRESPONDIENTE (SNVS)</th>
                    <th style="width: 120px;">OBSERVACIONES</th>
                </tr>
            </thead>
            <tbody>
                @forelse($rows as $idx => $r)
                    <tr data-informe-id="{{ $r->informe_id }}">
                        <!-- # -->
                        <td class="text-center" style="color: #94a3b8;">
                            {{ $idx + 1 }}
                        </td>

                        <!-- NOTIFICACIÓN: Botón Verde Enviar en Modo Oscuro -->
                        <td class="text-center">
                            <button type="button" 
                                    class="btn-notificar-toggle font-weight-bold {{ $r->estado_notificacion === 'Notificado' ? 'is-notificado' : 'is-pendiente' }}" 
                                    data-informe-id="{{ $r->informe_id }}" 
                                    onclick="toggleEstadoNotificacion(this, '{{ $r->informe_id }}')" 
                                    title="Clic para cambiar estado de notificación">
                                @if($r->estado_notificacion === 'Notificado')
                                    <i class="bi bi-check-circle-fill"></i> Enviado
                                @else
                                    <i class="bi bi-send-fill"></i> Enviar
                                @endif
                            </button>
                        </td>

                        <!-- ANO -->
                        <td class="text-center">
                            {{ $r->ano }}
                        </td>

                        <!-- MES -->
                        <td class="text-center">
                            {{ $r->mes }}
                        </td>

                        <!-- FECHA -->
                        <td class="text-center">
                            {{ $r->fecha_consulta ?: '-' }}
                        </td>

                        <!-- SE -->
                        <td class="text-center">
                            {{ $r->se }}
                        </td>
                        
                        <!-- INICIO SÍNTOMAS -->
                        <td class="text-center">
                            <input type="date" 
                                   class="table-input-plain input-fecha-sintomas-row" 
                                   style="width: 95px;"
                                   value="{{ $r->fecha_inicio_sintomas }}" 
                                   data-informe-id="{{ $r->informe_id }}" 
                                   onchange="guardarFechaSintomasFila(this, '{{ $r->informe_id }}')">
                        </td>

                        <!-- Expediente (Texto plano) -->
                        <td class="cell-expediente text-center font-weight-bold">
                            {{ !empty($r->expediente) && $r->expediente !== '-' ? $r->expediente : '-' }}
                        </td>
                        
                        <!-- DNI / Identidad (Texto plano editable) -->
                        <td class="text-center">
                            <input type="text" 
                                   class="table-input-plain input-dni-row font-monospace text-center" 
                                   style="width: 120px;"
                                   value="{{ $r->no_documento }}" 
                                   data-informe-id="{{ $r->informe_id }}" 
                                   placeholder="-" 
                                   maxlength="15" 
                                   oninput="formatearDniFila(this)" 
                                   onkeydown="if(event.key==='Enter'){ buscarPacienteEnFila(this, '{{ $r->informe_id }}'); }">
                        </td>

                        <!-- Nombre Paciente (Texto plano) -->
                        <td>
                            <span class="cell-paciente font-weight-bold d-block text-truncate" style="max-width: 215px;" title="{{ $r->nombre_paciente }}">
                                {{ $r->nombre_paciente }}
                            </span>
                        </td>

                        <!-- Fecha Nacimiento (Texto plano) -->
                        <td class="cell-fecha-nac text-center text-muted" style="font-size: 0.73rem;">
                            {{ $r->fecha_nacimiento ?: '-' }}
                        </td>

                        <!-- Edad (Texto plano) -->
                        <td class="cell-edad text-center font-weight-bold">
                            {{ ($r->edad !== null && $r->edad !== '') ? $r->edad . ' a' : '-' }}
                        </td>

                        <!-- Sexo (Texto plano) -->
                        <td class="cell-sexo text-center font-weight-bold" style="color: {{ $r->sexo === 'M' ? '#ec4899' : ($r->sexo === 'H' ? '#3b82f6' : 'inherit') }};">
                            {{ $r->sexo === 'M' ? 'Mujer' : ($r->sexo === 'H' ? 'Hombre' : ($r->sexo ?: '-')) }}
                        </td>

                        <!-- Teléfono con Edición Inline -->
                        <td class="cell-telefono text-center">
                            <div class="inline-edit-tel-wrap position-relative d-inline-flex align-items-center justify-content-center gap-1 cursor-pointer" 
                                 data-informe-id="{{ $r->informe_id }}" 
                                 data-value="{{ $r->telefono }}"
                                 title="Clic para editar teléfono">
                                <span class="inline-edit-tel-disp font-monospace {{ $r->telefono && $r->telefono !== '-' ? 'font-weight-bold' : 'text-muted' }}" style="font-size: 0.73rem;">{{ $r->telefono ?: '-' }}</span>
                                <input type="text" 
                                       class="table-input-plain inline-edit-tel-input d-none text-center font-monospace" 
                                       style="width: 85px;" 
                                       value="{{ $r->telefono !== '-' ? $r->telefono : '' }}" 
                                       placeholder="Teléfono...">
                            </div>
                        </td>

                        <!-- Colonia / Procedencia (Texto plano) -->
                        <td>
                            <span class="cell-direccion font-weight-bold d-block text-truncate" style="max-width: 175px;" title="{{ $r->direccion }}">
                                {{ $r->direccion }}
                            </span>
                        </td>

                        <!-- Médico (Texto plano) -->
                        <td>
                            <span class="d-block text-truncate" style="max-width: 165px;" title="{{ $r->medico }}">
                                {{ $r->medico }}
                            </span>
                        </td>
                        
                        <!-- Diagnóstico Consignado (Texto plano) -->
                        <td>
                            <span class="cell-diagnostico-consignado d-block text-truncate text-muted" style="max-width: 175px;" title="{{ $r->diagnostico_consignado }}">
                                {{ $r->diagnostico_consignado }}
                            </span>
                        </td>

                        <!-- Diagnóstico Correspondiente SNVS (Compact Select) -->
                        <td>
                            <select data-informe-id="{{ $r->informe_id }}" 
                                    class="svs-disease-select table-select-plain w-100 font-weight-bold">
                                @foreach($enfermedadesList as $enf)
                                    <option value="{{ $enf }}" {{ $enf == $r->enfermedad_svs ? 'selected' : '' }}>
                                        {{ $enf }}
                                    </option>
                                @endforeach
                            </select>
                        </td>

                        <!-- Observaciones (Texto plano) -->
                        <td>
                            <span class="d-block text-truncate text-muted" style="max-width: 125px;" title="{{ $r->observaciones }}">
                                {{ $r->observaciones ?: '-' }}
                            </span>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="17" class="text-center py-4 text-muted">
                            <i class="fas fa-clipboard-check fa-2x mb-2 d-block opacity-50"></i>
                            No se encontraron casos de notificación obligatoria para los filtros seleccionados
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <!-- Pie Informativo con Scroll Fijo -->
    <div class="svs-pagination-wrapper no-print">
        <div>
            Mostrando <strong class="text-primary">{{ count($rows) }}</strong> casos de notificación obligatoria
        </div>
        <div class="d-flex align-items-center gap-3">
            <span><i class="fas fa-circle text-success" style="font-size: 0.5rem;"></i> Notificados: <strong class="text-success">{{ $totalNotificados ?? 0 }}</strong></span>
            <span><i class="fas fa-circle text-warning" style="font-size: 0.5rem;"></i> Pendientes: <strong class="text-warning">{{ $totalPendientes ?? 0 }}</strong></span>
        </div>
    </div>
</div>
