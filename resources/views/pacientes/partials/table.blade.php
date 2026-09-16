<div class="h-100 d-flex flex-column justify-content-between overflow-hidden w-100" style="display: flex !important; flex-direction: column !important; width: 100% !important;">
    <div class="table-responsive flex-grow-1 w-100" style="border-radius: var(--radius-md); border: 1px solid var(--border-color); background-color: var(--bg-surface); overflow-y: auto; max-height: calc(100vh - 170px); width: 100% !important;">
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
            <tbody style="color: var(--text-primary);">
                @forelse($pacientes as $idx => $p)
                    @php $resyncUrl = route('pacientes.resync', $p->id); @endphp
                    <tr data-paciente-id="{{ $p->id }}" style="border-bottom: 1px solid var(--border-color); height: 28px;">
                        <td class="text-center font-monospace" style="color: var(--text-muted); font-size: 0.70rem;">
                            {{ $pacientes->firstItem() + $idx }}
                        </td>
                        <td class="font-monospace font-weight-bold" style="color: var(--color-primary);">
                            {{ $p->dni ?: '-' }}
                        </td>
                        <td class="text-center font-monospace" style="color: var(--text-primary); font-weight: 700;">
                            {{ $p->expediente ?: '-' }}
                        </td>
                        <td>
                            @php
                                $nombreLimpio = trim((string)$p->nombre_completo);
                                $esSinNombre = empty($nombreLimpio) || in_array(strtoupper($nombreLimpio), ['PACIENTE SIN NOMBRE', 'PACIENTE S/N', 'SIN NOMBRE', 'PACIENTE', 'N/A', 'NULL']);
                            @endphp
                            @if($esSinNombre)
                                <span class="badge badge-subtle-secondary d-inline-flex align-items-center gap-1" style="font-size: 0.68rem; font-weight: 500; font-style: italic; opacity: 0.85;" title="Sin nombre registrado en BD local. Presione 'Resync' para consultar en SESAL/SNVS">
                                    <i class="bi bi-person-x"></i> Sin nombre
                                </span>
                            @else
                                <span class="table-text-truncate font-weight-semibold" title="{{ $p->nombre_completo }}">
                                    {{ $p->nombre_completo }}
                                </span>
                            @endif
                        </td>
                        <td class="text-center" style="color: var(--text-secondary);">
                            {{ $p->fecha_nacimiento ?: '-' }}
                        </td>
                        <td class="text-center">
                            @php
                                $edadCalculada = null;
                                if (!empty($p->fecha_nacimiento)) {
                                    try {
                                        $fechaNac = \Carbon\Carbon::createFromFormat('d/m/Y', $p->fecha_nacimiento);
                                        $edadCalculada = $fechaNac->age;
                                    } catch (\Exception $e) {
                                        try {
                                            $fechaNac = \Carbon\Carbon::parse($p->fecha_nacimiento);
                                            $edadCalculada = ($fechaNac->year > 1900 && $fechaNac->year <= now()->year)
                                                ? $fechaNac->age : null;
                                        } catch (\Exception $e2) {}
                                    }
                                }
                                $edadMostrar = $edadCalculada ?? $p->edad;
                            @endphp
                            @if($edadMostrar !== null && $edadMostrar !== '')
                                <span class="font-weight-bold" style="color: var(--text-primary);">
                                    {{ $edadMostrar }} Años
                                </span>
                            @else
                                <span style="color: var(--text-muted);">-</span>
                            @endif
                        </td>
                        <td class="font-monospace text-center">
                            @php
                                $telMostrar = $p->telefono;
                                $telValido = !empty($telMostrar) && !in_array($telMostrar, ['-', 'null', 'NULL', '0000-0000', '00000000', '0']);
                            @endphp
                            <div class="d-inline-flex align-items-center position-relative">
                                <input type="text" 
                                    class="form-control form-control-sm tel-direct-input font-monospace text-center" 
                                    data-id="{{ $p->id }}" 
                                    data-original="{{ $telValido ? $telMostrar : '' }}"
                                    value="{{ $telValido ? $telMostrar : '' }}" 
                                    placeholder="----" 
                                    maxlength="20"
                                    title="Editar teléfono (Enter para guardar)"
                                    style="background-color: var(--input-bg); color: var(--text-primary); border: 1px solid var(--border-color); border-radius: var(--radius-sm, 4px);">
                                <span class="tel-direct-saving position-absolute d-none" style="right: 3px; pointer-events: none;">
                                    <i class="spinner-border spinner-border-sm text-primary" style="width: 8px; height: 8px; border-width: 1.5px;"></i>
                                </span>
                                <span class="tel-direct-check position-absolute d-none" style="right: 3px; pointer-events: none; color: #10b981;">
                                    <i class="bi bi-check-lg" style="font-size: 0.65rem;"></i>
                                </span>
                            </div>
                        </td>
                        <td>
                            <span class="table-text-truncate-sm" title="{{ $p->colonia }}">
                                {{ $p->colonia ?: '-' }}
                            </span>
                        </td>
                        <td style="color: var(--text-secondary);">
                            <span class="table-text-truncate-sm" title="{{ $p->departamento }}">
                                {{ $p->departamento ?: 'FRANCISCO MORAZAN' }}
                            </span>
                        </td>
                        <td style="color: var(--text-secondary);">
                            <span class="table-text-truncate-sm" title="{{ $p->municipio }}">
                                {{ $p->municipio ?: 'DISTRITO CENTRAL' }}
                            </span>
                        </td>
                        {{-- Botones de Acción Compactos --}}
                        <td class="text-center">
                            <div class="d-inline-flex align-items-center justify-content-center" style="gap: 2px;">
                                <button type="button"
                                    class="btn-guardar-fila btn btn-icon btn-sm btn-subtle-warning btn-action-cell"
                                    data-id="{{ $p->id }}"
                                    title="Guardar cambios editados en esta fila">
                                    <i class="bi bi-save"></i>
                                </button>
                                <button type="button"
                                    class="btn-recalc-edad btn btn-icon btn-sm btn-subtle-info btn-action-cell"
                                    data-id="{{ $p->id }}"
                                    data-url="{{ route('pacientes.recalcular_edad', $p->id) }}"
                                    title="Recalcular la edad de este paciente">
                                    <i class="bi bi-calculator"></i>
                                </button>
                                <button type="button"
                                    class="btn-resync btn btn-icon btn-sm btn-subtle-primary btn-action-cell"
                                    data-id="{{ $p->id }}"
                                    data-url="{{ route('pacientes.resync', $p->id) }}"
                                    title="Volver a consultar datos en SESAL/SNVS">
                                    <i class="bi bi-arrow-repeat"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="11" class="py-5 text-center" style="color: var(--text-muted);">
                            <div class="d-flex flex-column align-items-center justify-content-center gap-2">
                                <i class="bi bi-people" style="font-size: 2rem; opacity: 0.4;"></i>
                                <span style="font-size: 0.85rem; font-weight: 500;">No se encontraron pacientes registrados</span>
                            </div>
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <!-- Paginación Compacta al 100% de ancho -->
    @if($pacientes->hasPages())
        <div class="mt-2 w-100 d-flex flex-column flex-md-row align-items-center justify-content-between py-1 px-3 rounded" style="background-color: var(--bg-surface); border: 1px solid var(--border-color); gap: 0.5rem; width: 100% !important; flex-shrink: 0 !important;">
            <div style="color: var(--text-secondary); font-size: 0.78rem; font-weight: 500;">
                Mostrando del <span class="font-weight-bold" style="color: var(--color-primary);">{{ number_format($pacientes->firstItem()) }}</span> al <span class="font-weight-bold" style="color: var(--color-primary);">{{ number_format($pacientes->lastItem()) }}</span> de <span class="font-weight-bold" style="color: var(--color-primary);">{{ number_format($pacientes->total()) }}</span> pacientes
            </div>
            <div class="pagination-wrapper" style="transform: scale(0.9); transform-origin: right center;">
                {{ $pacientes->links() }}
            </div>
        </div>
    @endif
</div>

