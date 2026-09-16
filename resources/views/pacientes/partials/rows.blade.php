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
    @if(request()->input('append') != '1')
        <tr id="tr-no-pacientes">
            <td colspan="11" class="py-5 text-center" style="color: var(--text-muted);">
                <div class="d-flex flex-column align-items-center justify-content-center gap-2">
                    <i class="bi bi-people" style="font-size: 2rem; opacity: 0.4;"></i>
                    <span style="font-size: 0.85rem; font-weight: 500;">No se encontraron pacientes registrados</span>
                </div>
            </td>
        </tr>
    @endif
@endforelse
