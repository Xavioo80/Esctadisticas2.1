<div class="comparacion-cruzada-wrapper" style="padding: 0.25rem 0.35rem; position: relative;">

    {{-- ═══ BARRA DE FILTROS ═══ --}}
    <div class="cmp-filters-bar">

        {{-- Controles izquierda --}}
        <div class="cmp-filters-left">
            <span class="cmp-filters-label">
                <i class="bi bi-funnel-fill text-primary"></i> Filtros:
            </span>

            <select id="modal-cmp-ano" class="form-control form-control-sm cmp-select" onchange="onModalAnoChange(this.value)">
                @foreach($anos as $a)
                    <option value="{{ $a }}" {{ $a == $ano ? 'selected' : '' }}>{{ $a }}</option>
                @endforeach
            </select>

            <select id="modal-cmp-mes" class="form-control form-control-sm cmp-select text-uppercase">
                @foreach($meses as $m)
                    <option value="{{ $m }}" {{ strtoupper($m) == strtoupper($mes) ? 'selected' : '' }}>{{ $m }}</option>
                @endforeach
            </select>

            <select id="modal-cmp-jornada" class="form-control form-control-sm cmp-select">
                <option value="TODAS" {{ $jornada == 'TODAS' ? 'selected' : '' }}>TODAS LAS JORNADAS</option>
                @foreach($jornadas as $j)
                    <option value="{{ $j }}" {{ $j == $jornada ? 'selected' : '' }}>{{ $j }}</option>
                @endforeach
            </select>

            <select id="modal-cmp-condicion-filter" class="form-control form-control-sm cmp-select" onchange="aplicarFiltrosTablaCruzada()">
                <option value="ALL">TODAS LAS COND.</option>
                <option value="N">SOLO NUEVOS (N)</option>
                <option value="S">SOLO SUBSIG. (S)</option>
                <option value="TOTAL">TOTALES (N+S)</option>
            </select>

            <select id="modal-cmp-estado-filter" class="form-control form-control-sm cmp-select" onchange="aplicarFiltrosTablaCruzada()">
                <option value="ALL">TODOS LOS ESTADOS</option>
                <option value="discrepancia" {{ $resultado['resumen']['discrepancias'] > 0 ? 'selected' : '' }}>⚠️ SOLO DISCREPANCIAS</option>
                <option value="match">✅ SOLO COINCIDENTES</option>
            </select>

            <button type="button" class="btn btn-sm btn-primary cmp-btn-actualizar" onclick="recargarModalComparacion()">
                <i class="bi bi-arrow-clockwise"></i> <span class="cmp-btn-text">Actualizar</span>
            </button>
        </div>

        {{-- Badges derecha --}}
        <div class="cmp-filters-right">
            <span class="cmp-badge-stat">
                <i class="bi bi-database-check"></i> {{ $resultado['resumen']['total_informes_raw'] }} Dx
            </span>
            <span class="cmp-badge-stat cmp-badge-stat--secondary">
                <i class="bi bi-people"></i> {{ $resultado['resumen']['total_registros_globales'] }} Raw
            </span>
        </div>
    </div>

    {{-- ═══ KPI STRIP COMPACTO (una sola fila horizontal) ═══ --}}
    <div class="cmp-kpi-strip">

        <div class="cmp-kpi-item" onclick="filtrarRapidoEstado('ALL')" title="Ver todas las comparaciones" style="cursor: pointer;">
            <span class="cmp-kpi-label">Consistencia</span>
            <span class="cmp-kpi-value" style="color: {{ $resultado['resumen']['porcentaje_consistencia'] == 100 ? 'var(--color-success, #10b981)' : ($resultado['resumen']['porcentaje_consistencia'] >= 80 ? 'var(--color-warning, #f59e0b)' : 'var(--color-danger, #ef4444)') }};">
                {{ $resultado['resumen']['porcentaje_consistencia'] }}%
            </span>
            <span class="cmp-kpi-sub">{{ $resultado['resumen']['total_comparables'] }} cruces</span>
        </div>

        <div class="cmp-kpi-sep"></div>

        <div class="cmp-kpi-item" onclick="filtrarRapidoEstado('match')" title="Filtrar solo coincidencias exactas" style="cursor: pointer;">
            <span class="cmp-kpi-label">Coincidencias</span>
            <span class="cmp-kpi-value text-success">
                <i class="bi bi-check-circle-fill" style="font-size:0.75rem;"></i> {{ $resultado['resumen']['coincidencias'] }}
            </span>
            <span class="cmp-kpi-sub">100% idénticas</span>
        </div>

        <div class="cmp-kpi-sep"></div>

        <div class="cmp-kpi-item cmp-kpi-item--disc" onclick="filtrarRapidoEstado('discrepancia')" title="Click para filtrar solo filas con discrepancias y auditar errores" style="cursor: pointer; background: {{ $resultado['resumen']['discrepancias'] > 0 ? 'rgba(245,158,11,0.1)' : 'transparent' }}; border-radius: var(--radius-sm);">
            <span class="cmp-kpi-label text-warning font-weight-bold">Discrepancias</span>
            <span class="cmp-kpi-value {{ $resultado['resumen']['discrepancias'] > 0 ? 'text-warning' : 'text-muted' }}">
                <i class="bi bi-exclamation-triangle-fill" style="font-size:0.75rem;"></i> {{ $resultado['resumen']['discrepancias'] }}
            </span>
            <span class="cmp-kpi-sub" style="text-decoration: underline;">Auditar y corregir ↗</span>
        </div>

        <div class="cmp-kpi-sep"></div>

        <div class="cmp-kpi-item">
            <span class="cmp-kpi-label">Fuentes</span>
            <span class="cmp-kpi-value text-primary">5</span>
            <span class="cmp-kpi-sub">AT2RN · Morb · T2 · ITS · RG</span>
        </div>

    </div>

    {{-- ═══ TABLA COMPARATIVA COMPACTA ═══ --}}
    <div class="table-responsive custom-scrollbar cmp-table-wrap">
        <table class="table table-sm table-hover mb-0 text-center cmp-table" id="cmpDataTable">
            <thead class="sticky-top">
                <tr>
                    <th class="text-left cmp-th-cond">ENFERMEDAD / CONDICIÓN</th>
                    <th class="cmp-th-num" title="Informe Mensual AT2-R (N)">AT2-R</th>
                    <th class="cmp-th-num" title="Informe Mensual de Morbilidad">MORB.</th>
                    <th class="cmp-th-num" title="Informe Semanal TRANS-2 (Únicamente Casos Nuevos)">T-2</th>
                    <th class="cmp-th-num" title="Informe Mensual de Infecciones de Transmisión Sexual (ITS)">ITS</th>
                    <th class="cmp-th-num" title="Base de Datos Registros Globales / AT1">R. GLOB.</th>
                    <th class="cmp-th-estado">ESTADO / AUDITORÍA</th>
                </tr>
            </thead>
            <tbody>
                @php $curCat = null; @endphp
                @foreach($resultado['comparaciones'] as $cmp)
                    @if($curCat !== $cmp['categoria'])
                        @php $curCat = $cmp['categoria']; @endphp
                        <tr class="cmp-cat-row" data-cat="{{ $curCat }}">
                            <td colspan="7" class="cmp-cat-cell">
                                <i class="bi bi-folder2-open mr-1"></i>{{ $curCat }}
                            </td>
                        </tr>
                    @endif
                    <tr class="cmp-row {{ $cmp['estado'] === 'discrepancia' ? 'cmp-row--has-disc' : '' }}" 
                        data-id="{{ $cmp['id'] }}"
                        data-cond="{{ $cmp['condicion'] ?? 'ALL' }}"
                        data-estado="{{ $cmp['estado'] }}"
                        onclick="abrirDetalleDiscrepancia('{{ $cmp['id'] }}')"
                        title="Click para abrir la auditoría clínica, causas de error y resolver discrepancias">
                        
                        {{-- Celda condición --}}
                        <td class="text-left cmp-td-label">
                            <div class="cmp-label-top">
                                <span class="cmp-label-name">{{ $cmp['label'] }}</span>
                                @php $cond = $cmp['condicion'] ?? ''; @endphp
                                @if($cond === 'N')
                                    <span class="cmp-pill cmp-pill--primary">N</span>
                                @elseif($cond === 'S')
                                    <span class="cmp-pill cmp-pill--secondary">S</span>
                                @elseif($cond === 'TOTAL')
                                    <span class="cmp-pill cmp-pill--info">N+S</span>
                                @endif
                                <span class="cmp-cie">{{ $cmp['codigo_cie'] }}</span>
                            </div>
                            <div class="cmp-label-desc">{{ $cmp['descripcion'] }}</div>
                        </td>

                        {{-- AT2-R (N) --}}
                        <td class="cmp-td-num">
                            @if($cmp['at2rn'] !== null)
                                <span class="cmp-num-badge {{ $cmp['at2rn'] > 0 ? 'cmp-num--primary' : 'cmp-num--zero' }}">{{ $cmp['at2rn'] }}</span>
                            @else
                                <span class="cmp-na">—</span>
                            @endif
                        </td>

                        {{-- Morbilidad --}}
                        <td class="cmp-td-num">
                            @if($cmp['morbilidad'] !== null)
                                <span class="cmp-num-badge {{ $cmp['morbilidad'] > 0 ? 'cmp-num--info' : 'cmp-num--zero' }}">{{ $cmp['morbilidad'] }}</span>
                            @else
                                <span class="cmp-na">—</span>
                            @endif
                        </td>

                        {{-- TRANS-2 --}}
                        <td class="cmp-td-num">
                            @if(($cmp['condicion'] ?? '') === 'S' || ($cmp['condicion'] ?? '') === 'TOTAL')
                                <span class="cmp-only-new" title="TRANS-2 solo contabiliza casos nuevos">↑N</span>
                            @elseif($cmp['trans2'] !== null)
                                <span class="cmp-num-badge {{ $cmp['trans2'] > 0 ? 'cmp-num--warning' : 'cmp-num--zero' }}">{{ $cmp['trans2'] }}</span>
                            @else
                                <span class="cmp-na">—</span>
                            @endif
                        </td>

                        {{-- ITS --}}
                        <td class="cmp-td-num">
                            @if($cmp['its'] !== null)
                                <span class="cmp-num-badge {{ $cmp['its'] > 0 ? 'cmp-num--its' : 'cmp-num--zero' }}">{{ $cmp['its'] }}</span>
                            @else
                                <span class="cmp-na">—</span>
                            @endif
                        </td>

                        {{-- Registros Globales --}}
                        <td class="cmp-td-num">
                            @if($cmp['globales'] !== null)
                                <span class="cmp-num-badge cmp-num--glob">{{ $cmp['globales'] }}</span>
                            @else
                                <span class="cmp-na">—</span>
                            @endif
                        </td>

                        {{-- Estado & Botón de Inspección --}}
                        <td class="cmp-td-estado">
                            <div class="d-flex align-items-center justify-content-center" style="gap: 4px;">
                                @if($cmp['estado'] === 'match')
                                    <span class="cmp-status cmp-status--ok"><i class="bi bi-check-circle-fill"></i> OK</span>
                                @elseif($cmp['estado'] === 'discrepancia')
                                    <span class="cmp-status cmp-status--warn" title="Diferencia detectada: ±{{ $cmp['diferencia_max'] }}. Click para ver causas exactas y corregir.">
                                        <i class="bi bi-exclamation-triangle-fill"></i> ±{{ $cmp['diferencia_max'] }}
                                    </span>
                                @else
                                    <span class="cmp-status cmp-status--info">INFO</span>
                                @endif
                                <button type="button" class="btn btn-xs cmp-btn-inspect" title="Auditar pacientes y causas de error" onclick="event.stopPropagation(); abrirDetalleDiscrepancia('{{ $cmp['id'] }}')">
                                    <i class="bi bi-search"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    {{-- ═══ PIE COMPACTO ═══ --}}
    <div class="cmp-footer">
        <span class="cmp-footer-note">
            <i class="bi bi-info-circle text-primary"></i>
            <span><strong>Tip:</strong> Haz clic en cualquier fila o en <span class="text-warning font-weight-bold">±X Discrepancia</span> para ver las causas del error (duplicados, condición N/S faltante, profesiones) y el botón directo para corregir el registro.</span>
        </span>
        <button type="button" class="btn btn-sm btn-subtle" data-dismiss="modal" data-bs-dismiss="modal">
            <i class="bi bi-x-lg mr-1"></i> Cerrar
        </button>
    </div>

    {{-- ═══════════════════════════════════════════════════════════════
         MODAL / DRAWER DE AUDITORÍA DETALLADA Y RESOLUCIÓN DE ERRORES
         ═══════════════════════════════════════════════════════════════ --}}
    <div id="modalCmpDetalleAudit" class="cmp-audit-drawer hidden">
        <div class="cmp-audit-drawer-container">
            
            {{-- Header --}}
            <div class="cmp-audit-header">
                <div class="d-flex flex-column" style="gap: 2px; min-width: 0;">
                    <div class="d-flex align-items-center" style="gap: 8px; flex-wrap: wrap;">
                        <span class="badge badge-primary px-2 py-1" style="font-size:0.75rem; font-weight:800;" id="cmpAuditBadgeCie">-</span>
                        <h4 class="m-0 font-weight-bold" id="cmpAuditTitle" style="font-size: 0.98rem; color: #f8fafc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            Detalle de Auditoría
                        </h4>
                    </div>
                    <span id="cmpAuditSubtitle" style="font-size: 0.72rem; color: #94a3b8;">
                        Diagnóstico clínico y análisis de inconsistencias en registros
                    </span>
                </div>

                <div class="d-flex align-items-center" style="gap: 10px;">
                    <div id="cmpAuditHeaderBadges" class="d-flex align-items-center" style="gap: 6px;"></div>
                    <button type="button" class="btn-audit-close" onclick="cerrarDetalleDiscrepancia()" title="Cerrar auditoría">
                        <i class="bi bi-x-lg"></i>
                    </button>
                </div>
            </div>

            {{-- Banner de Estado / Diagnóstico --}}
            <div id="cmpAuditBanner" class="cmp-audit-banner banner-warn">
                <div class="spinner-border spinner-border-sm text-warning mr-2" role="status"></div>
                <span>Cargando análisis de discrepancias...</span>
            </div>

            {{-- Tabs de navegación --}}
            <div class="cmp-audit-tabs-bar">
                <div class="cmp-audit-tabs-left">
                    <button type="button" class="cmp-audit-tab active" id="cmpTabBtnDisc" onclick="cambiarTabDetalleDiscrepancia('disc')">
                        <i class="bi bi-exclamation-triangle-fill text-warning mr-1"></i>
                        Causas de Discrepancia & Errores
                        <span class="badge badge-warning ml-1" id="cmpBadgeCountDisc">0</span>
                    </button>
                    <button type="button" class="cmp-audit-tab" id="cmpTabBtnPac" onclick="cambiarTabDetalleDiscrepancia('pac')">
                        <i class="bi bi-people-fill text-info mr-1"></i>
                        Todos los Pacientes y Registros
                        <span class="badge badge-secondary ml-1" id="cmpBadgeCountPac">0</span>
                    </button>
                </div>
                <div class="cmp-audit-search-box" id="cmpSearchBoxWrap" style="display: none;">
                    <i class="bi bi-search cmp-search-icon"></i>
                    <input type="text" id="cmpSearchInput" class="form-control form-control-sm cmp-search-input" 
                           placeholder="Filtrar por paciente, expediente, médico..." oninput="filtrarPacientesDiscrepancia(this.value)">
                </div>
            </div>

            {{-- Contenido con Scroll --}}
            <div class="cmp-audit-body custom-scrollbar">
                
                {{-- Spinner de carga --}}
                <div id="cmpAuditLoading" class="d-flex flex-column align-items-center justify-content-center py-5">
                    <div class="spinner-border text-primary mb-2" role="status" style="width: 2.2rem; height: 2.2rem;"></div>
                    <span class="text-muted font-weight-bold" style="font-size: 0.85rem;">Analizando atenciones, casillas y causas de discrepancia...</span>
                </div>

                {{-- Vista 1: Tarjetas de Discrepancia --}}
                <div id="cmpViewDiscrepancias" style="display: none;"></div>

                {{-- Vista 2: Tabla completa de Pacientes --}}
                <div id="cmpViewPacientes" style="display: none;"></div>

            </div>

            {{-- Footer del Drawer --}}
            <div class="cmp-audit-footer">
                <span class="cmp-audit-footer-note">
                    <i class="bi bi-shield-check text-success"></i>
                    <span>Haz clic en <strong>"Corregir Registro ↗"</strong> para abrir la consulta del médico en esa fecha y corregir casillas, condición N/S o diagnósticos duplicados.</span>
                </span>
                <button type="button" class="btn btn-sm btn-subtle" onclick="cerrarDetalleDiscrepancia()">
                    <i class="bi bi-check2 mr-1"></i> Entendido
                </button>
            </div>

        </div>
    </div>

</div>

<style>
/* ══════════════════════════════════════════════════════════════
   ESTILOS DE LA COMPARACIÓN CRUZADA Y DRAWER DE AUDITORÍA
   ══════════════════════════════════════════════════════════════ */

.cmp-filters-bar {
    display: flex;
    flex-direction: row;
    flex-wrap: nowrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 7px 10px;
    margin-bottom: 8px;
    background: var(--bg-subtle);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    overflow-x: auto;
}
.cmp-filters-left {
    display: flex;
    flex-direction: row;
    flex-wrap: nowrap;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
}
.cmp-filters-right {
    display: flex;
    flex-direction: row;
    flex-wrap: nowrap;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
}
.cmp-filters-label {
    font-weight: 700;
    font-size: 0.72rem;
    color: var(--text-secondary);
    text-transform: uppercase;
    white-space: nowrap;
}
.cmp-select {
    height: 28px !important;
    font-size: 0.75rem !important;
    padding: 1px 5px !important;
    background: var(--input-bg) !important;
    color: var(--text-primary) !important;
    border-color: var(--border-color) !important;
    flex-shrink: 0;
}
#modal-cmp-ano   { width: 72px; }
#modal-cmp-mes   { width: 108px; }
#modal-cmp-jornada { width: 138px; }
#modal-cmp-condicion-filter { width: 140px; }
#modal-cmp-estado-filter { width: 160px; font-weight: 700; }

.cmp-btn-actualizar {
    height: 28px !important;
    font-size: 0.73rem !important;
    font-weight: 700 !important;
    padding: 0 10px !important;
    white-space: nowrap;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 4px;
}
.cmp-badge-stat {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 0.68rem;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: var(--radius-xs);
    border: 1px solid var(--border-color);
    background: var(--bg-surface);
    color: var(--color-primary);
    white-space: nowrap;
}
.cmp-badge-stat--secondary { color: var(--text-secondary); }

/* ── KPI Strip horizontal ── */
.cmp-kpi-strip {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-around;
    gap: 0;
    padding: 6px 10px;
    margin-bottom: 8px;
    background: var(--bg-surface);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-sm);
}
.cmp-kpi-item {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 6px;
    flex: 1;
    justify-content: center;
    padding: 3px 8px;
    transition: background 0.15s ease;
}
.cmp-kpi-item:hover {
    background: var(--bg-subtle);
}
.cmp-kpi-sep {
    width: 1px;
    height: 28px;
    background: var(--border-color);
    flex-shrink: 0;
}
.cmp-kpi-label {
    font-size: 0.67rem;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--text-secondary);
    white-space: nowrap;
}
.cmp-kpi-value {
    font-size: 1.05rem;
    font-weight: 800;
    line-height: 1;
    white-space: nowrap;
}
.cmp-kpi-sub {
    font-size: 0.62rem;
    color: var(--text-muted, var(--text-secondary));
    white-space: nowrap;
}

/* ── Table ── */
.cmp-table-wrap {
    max-height: calc(100vh - 320px);
    min-height: 140px;
    overflow-y: auto;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
}
.cmp-table {
    font-size: 0.76rem !important;
    background: var(--bg-surface) !important;
    border-collapse: separate !important;
    border-spacing: 0 !important;
    width: 100% !important;
}
.cmp-table thead {
    background: var(--bg-subtle) !important;
    position: sticky;
    top: 0;
    z-index: 10;
    border-bottom: 2px solid var(--border-color);
}
.cmp-table thead th {
    padding: 5px 6px !important;
    font-size: 0.68rem !important;
    font-weight: 700 !important;
    color: var(--text-primary) !important;
    text-transform: uppercase;
    white-space: nowrap;
}
.cmp-th-cond  { width: 32%; text-align: left; padding-left: 10px !important; }
.cmp-th-num   { width: 9%; }
.cmp-th-estado{ width: 14%; }

/* Category rows */
.cmp-cat-row { background: rgba(77, 124, 254, 0.07) !important; }
.cmp-cat-cell {
    text-align: left;
    font-weight: 700;
    font-size: 0.68rem !important;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-primary);
    padding: 4px 10px !important;
    border-top: 1px solid var(--border-color);
    border-bottom: 1px solid var(--border-color);
}

/* Data rows */
.cmp-row { 
    border-bottom: 1px solid var(--border-color) !important; 
    cursor: pointer;
    transition: background-color 0.12s ease;
}
.cmp-row:hover { background: rgba(77, 124, 254, 0.06) !important; }
.cmp-row--has-disc { background: rgba(245, 158, 11, 0.03) !important; }
.cmp-row--has-disc:hover { background: rgba(245, 158, 11, 0.09) !important; }

.cmp-td-label {
    padding: 3px 6px 3px 10px !important;
    vertical-align: middle;
}
.cmp-label-top {
    display: flex;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    gap: 3px;
}
.cmp-label-name {
    font-weight: 700;
    color: var(--text-primary);
    font-size: 0.76rem;
    white-space: nowrap;
}
.cmp-label-desc {
    font-size: 0.63rem;
    color: var(--text-secondary);
    line-height: 1.2;
    margin-top: 1px;
}

/* Pills de condición */
.cmp-pill {
    display: inline-flex;
    align-items: center;
    font-size: 0.6rem;
    font-weight: 800;
    padding: 1px 5px;
    border-radius: 20px;
    line-height: 1;
}
.cmp-pill--primary   { background: rgba(77,124,254,0.15); color: var(--color-primary); }
.cmp-pill--secondary { background: var(--bg-subtle); color: var(--text-secondary); border: 1px solid var(--border-color); }
.cmp-pill--info      { background: rgba(6,182,212,0.15); color: #06b6d4; }

/* CIE code */
.cmp-cie {
    font-size: 0.6rem;
    color: var(--text-secondary);
    background: var(--bg-subtle);
    border: 1px solid var(--border-color);
    border-radius: 3px;
    padding: 1px 4px;
    font-family: monospace;
    white-space: nowrap;
}

/* Numeric cells */
.cmp-td-num { padding: 3px 4px !important; vertical-align: middle; }
.cmp-num-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    height: 22px;
    border-radius: var(--radius-xs, 4px);
    font-size: 0.8rem;
    font-weight: 700;
    padding: 0 6px;
}
.cmp-num--primary  { background: rgba(77,124,254,0.18); color: var(--color-primary); }
.cmp-num--info     { background: rgba(6,182,212,0.18); color: #06b6d4; }
.cmp-num--warning  { background: rgba(245,158,11,0.18); color: #d97706; }
.cmp-num--its      { background: rgba(168,85,247,0.18); color: #9333ea; }
.cmp-num--glob     { background: var(--bg-subtle); color: var(--text-primary); border: 1px solid var(--border-color); }
.cmp-num--zero     { background: transparent; color: var(--text-secondary); border: 1px solid var(--border-color); }
.cmp-na    { color: var(--text-secondary); font-size: 0.7rem; }
.cmp-only-new {
    font-size: 0.62rem;
    color: var(--text-secondary);
    font-style: italic;
    font-weight: 600;
    cursor: help;
}

/* Status badges */
.cmp-td-estado { padding: 3px 6px !important; vertical-align: middle; }
.cmp-status {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 0.68rem;
    font-weight: 700;
    padding: 3px 7px;
    border-radius: var(--radius-sm, 4px);
    white-space: nowrap;
}
.cmp-status--ok   { background: rgba(16,185,129,0.15); color: #059669; }
.cmp-status--warn { background: rgba(245,158,11,0.18); color: #d97706; border: 1px solid rgba(245,158,11,0.35); }
.cmp-status--info { background: var(--bg-subtle); color: var(--text-secondary); border: 1px solid var(--border-color); }

.cmp-btn-inspect {
    width: 22px;
    height: 22px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.65rem;
    border-radius: 4px;
    background: var(--bg-subtle);
    border: 1px solid var(--border-color);
    color: var(--text-secondary);
    transition: all 0.15s ease;
}
.cmp-btn-inspect:hover {
    background: var(--color-primary);
    color: #fff;
    border-color: var(--color-primary);
}

/* ── Footer ── */
.cmp-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 8px;
    flex-wrap: wrap;
}
.cmp-footer-note {
    font-size: 0.67rem;
    color: var(--text-secondary);
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
}

/* ══════════════════════════════════════════════════════════════
   DRAWER / SUB-MODAL DE AUDITORÍA CLÍNICA Y RESOLUCIÓN
   ══════════════════════════════════════════════════════════════ */
.cmp-audit-drawer {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(15, 23, 42, 0.65);
    backdrop-filter: blur(4px);
    z-index: 1050;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8px;
    animation: cmpFadeIn 0.2s ease;
}
.cmp-audit-drawer.hidden {
    display: none !important;
}
@keyframes cmpFadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
}

.cmp-audit-drawer-container {
    background: var(--bg-surface);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg, 12px);
    box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.5);
    width: 100%;
    max-width: 980px;
    height: 94%;
    max-height: 94%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: cmpScaleIn 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
@keyframes cmpScaleIn {
    from { opacity: 0; transform: scale(0.96) translateY(8px); }
    to   { opacity: 1; transform: scale(1) translateY(0); }
}

.cmp-audit-header {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
    color: #f1f5f9;
    padding: 10px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(255,255,255,0.08);
    flex-shrink: 0;
}
[data-theme="light"] .cmp-audit-header {
    background: linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 100%);
    border-bottom: 1px solid rgba(255,255,255,0.15);
}

.btn-audit-close {
    background: rgba(255,255,255,0.1);
    border: 1px solid rgba(255,255,255,0.15);
    color: #cbd5e1;
    border-radius: 6px;
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 0.85rem;
    transition: all 0.15s ease;
    flex-shrink: 0;
}
.btn-audit-close:hover {
    background: rgba(239, 68, 68, 0.25);
    border-color: rgba(239, 68, 68, 0.5);
    color: #fca5a5;
}

.cmp-audit-banner {
    padding: 6px 14px;
    font-size: 0.78rem;
    font-weight: 600;
    border-bottom: 1px solid var(--border-color);
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
}
.cmp-audit-banner.banner-ok {
    background: rgba(16, 185, 129, 0.09);
    color: #10b981;
    border-bottom-color: rgba(16, 185, 129, 0.25);
}
.cmp-audit-banner.banner-warn {
    background: rgba(245, 158, 11, 0.09);
    color: #d97706;
    border-bottom-color: rgba(245, 158, 11, 0.25);
}

.cmp-audit-tabs-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 12px;
    background: var(--bg-subtle);
    border-bottom: 1px solid var(--border-color);
    flex-shrink: 0;
}
.cmp-audit-tabs-left {
    display: flex;
    align-items: center;
    gap: 4px;
}
.cmp-audit-tab {
    background: transparent;
    border: none;
    padding: 5px 12px;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-secondary);
    border-radius: var(--radius-sm, 6px);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    transition: all 0.15s ease;
}
.cmp-audit-tab:hover {
    background: rgba(77, 124, 254, 0.08);
    color: var(--text-primary);
}
.cmp-audit-tab.active {
    background: var(--bg-surface);
    color: var(--color-primary);
    box-shadow: var(--shadow-sm);
    border: 1px solid var(--border-color);
}

.cmp-audit-search-box {
    position: relative;
    width: 260px;
}
.cmp-search-icon {
    position: absolute;
    left: 8px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 0.75rem;
    color: var(--text-secondary);
    pointer-events: none;
}
.cmp-search-input {
    height: 26px !important;
    padding-left: 24px !important;
    font-size: 0.72rem !important;
    background: var(--input-bg) !important;
    color: var(--text-primary) !important;
    border-color: var(--border-color) !important;
    border-radius: 4px !important;
}

.cmp-audit-body {
    flex: 1 1 auto;
    overflow-y: auto;
    padding: 10px 14px;
    min-height: 120px;
}

.cmp-audit-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 14px;
    background: var(--bg-subtle);
    border-top: 1px solid var(--border-color);
    flex-shrink: 0;
}
.cmp-audit-footer-note {
    font-size: 0.68rem;
    color: var(--text-secondary);
    display: flex;
    align-items: center;
    gap: 4px;
}

/* Tarjetas de Discrepancia */
.cmp-disc-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm, 6px);
    padding: 9px 12px;
    margin-bottom: 8px;
    transition: transform 0.1s ease, box-shadow 0.1s ease;
}
.cmp-disc-card:hover {
    box-shadow: var(--shadow-sm);
}
.cmp-disc-card--dup {
    border-left: 4px solid #f59e0b;
}
.cmp-disc-card--prof {
    border-left: 4px solid #3b82f6;
}
.cmp-disc-card--cond {
    border-left: 4px solid #ef4444;
}

.cmp-diag-tag {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 0.66rem;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--bg-subtle);
    border: 1px solid var(--border-color);
    color: var(--text-primary);
    font-weight: 600;
}

.cmp-btn-corregir {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.7rem;
    font-weight: 700;
    padding: 3px 9px;
    border-radius: 4px;
    background: var(--color-primary);
    color: #fff !important;
    text-decoration: none !important;
    border: none;
    transition: opacity 0.15s ease, transform 0.1s ease;
    white-space: nowrap;
}
.cmp-btn-corregir:hover {
    opacity: 0.9;
    transform: translateY(-1px);
    color: #fff !important;
}

/* Empty states */
.cmp-empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 35px 20px;
    text-align: center;
    color: var(--text-secondary);
    gap: 6px;
}
.cmp-empty-state i {
    font-size: 2.2rem;
}
</style>

<script>
// Estado local de la auditoría detallada
let cmpDetalleActual = null;
let cmpPacientesFiltrados = [];

function onModalAnoChange(nuevoAno) {
    const jornada = $('#modal-cmp-jornada').val() || 'TODAS';
    cargarDatosComparacionCruzada(nuevoAno, '', jornada);
}

function aplicarFiltrosTablaCruzada() {
    const condVal = document.getElementById('modal-cmp-condicion-filter').value;
    const estVal = document.getElementById('modal-cmp-estado-filter').value;

    const rows = document.querySelectorAll('.cmp-row');
    const catRows = document.querySelectorAll('.cmp-cat-row');

    rows.forEach(r => {
        const cond = r.getAttribute('data-cond') || 'ALL';
        const estado = r.getAttribute('data-estado') || '';

        const matchCond = (condVal === 'ALL' || cond === condVal || (condVal === 'TOTAL' && cond === 'TOTAL'));
        const matchEst = (estVal === 'ALL' || estado === estVal);

        if (matchCond && matchEst) {
            r.style.display = '';
        } else {
            r.style.display = 'none';
        }
    });

    // Ocultar categorías si no tienen filas visibles
    catRows.forEach(catRow => {
        let hasVisibleSibling = false;
        let next = catRow.nextElementSibling;
        while (next && !next.classList.contains('cmp-cat-row')) {
            if (next.classList.contains('cmp-row') && next.style.display !== 'none') {
                hasVisibleSibling = true;
                break;
            }
            next = next.nextElementSibling;
        }
        catRow.style.display = hasVisibleSibling ? '' : 'none';
    });
}

function filtrarRapidoEstado(est) {
    document.getElementById('modal-cmp-estado-filter').value = est;
    aplicarFiltrosTablaCruzada();
}

function abrirDetalleDiscrepancia(itemId) {
    const ano = $('#modal-cmp-ano').val();
    const mes = $('#modal-cmp-mes').val();
    const jornada = $('#modal-cmp-jornada').val() || 'TODAS';

    const drawer = document.getElementById('modalCmpDetalleAudit');
    const loading = document.getElementById('cmpAuditLoading');
    const viewDisc = document.getElementById('cmpViewDiscrepancias');
    const viewPac = document.getElementById('cmpViewPacientes');

    drawer.classList.remove('hidden');
    loading.style.display = 'flex';
    viewDisc.style.display = 'none';
    viewPac.style.display = 'none';

    document.getElementById('cmpAuditTitle').innerText = 'Cargando información...';
    document.getElementById('cmpAuditSubtitle').innerText = 'Analizando discrepancias en la base de datos...';
    document.getElementById('cmpAuditBadgeCie').innerText = '...';
    document.getElementById('cmpAuditHeaderBadges').innerHTML = '';

    $.ajax({
        url: "{{ route('informes.comparacion-cruzada.detalles') }}",
        type: "GET",
        data: { id: itemId, ano: ano, mes: mes, jornada: jornada },
        success: function(data) {
            loading.style.display = 'none';
            cmpDetalleActual = data;
            renderDetalleDiscrepancia(data);
        },
        error: function(xhr) {
            console.error('Error al obtener detalles de discrepancia:', xhr);
            loading.style.display = 'none';
            viewDisc.style.display = 'block';
            viewDisc.innerHTML = `
                <div class="alert alert-danger m-2" role="alert">
                    <i class="bi bi-exclamation-triangle-fill mr-1"></i>
                    <strong>Error al auditar la condición:</strong> No se pudo obtener el desglose detallado.
                </div>
            `;
        }
    });
}

function cerrarDetalleDiscrepancia() {
    document.getElementById('modalCmpDetalleAudit').classList.add('hidden');
    cmpDetalleActual = null;
}

function cambiarTabDetalleDiscrepancia(tab) {
    const btnDisc = document.getElementById('cmpTabBtnDisc');
    const btnPac = document.getElementById('cmpTabBtnPac');
    const viewDisc = document.getElementById('cmpViewDiscrepancias');
    const viewPac = document.getElementById('cmpViewPacientes');
    const searchWrap = document.getElementById('cmpSearchBoxWrap');

    if (tab === 'disc') {
        btnDisc.classList.add('active');
        btnPac.classList.remove('active');
        viewDisc.style.display = 'block';
        viewPac.style.display = 'none';
        searchWrap.style.display = 'none';
    } else {
        btnPac.classList.add('active');
        btnDisc.classList.remove('active');
        viewPac.style.display = 'block';
        viewDisc.style.display = 'none';
        searchWrap.style.display = 'block';
    }
}

function renderDetalleDiscrepancia(data) {
    const item = data.item || {};
    const resumen = data.resumen || {};
    const discrepancias = data.discrepancias || [];
    const pacientes = data.pacientes || [];

    // Header info
    document.getElementById('cmpAuditTitle').innerText = item.label || 'Auditoría Clínica';
    document.getElementById('cmpAuditSubtitle').innerText = item.descripcion || '';
    document.getElementById('cmpAuditBadgeCie').innerText = item.codigo_cie || 'CIE';

    // Header badges de fuentes
    let badgesHtml = '';
    if (item.at2rn !== null && item.at2rn !== undefined) {
        badgesHtml += `<span class="cmp-pill cmp-pill--primary" title="Casos en AT2-r N">AT2-R: ${item.at2rn}</span>`;
    }
    if (item.morbilidad !== null && item.morbilidad !== undefined) {
        badgesHtml += `<span class="cmp-pill cmp-pill--info" title="Líneas en Morbilidad">Morb: ${item.morbilidad}</span>`;
    }
    if (item.trans2 !== null && item.trans2 !== undefined) {
        badgesHtml += `<span class="cmp-pill cmp-pill--warning" title="Casos en TRANS-2 (N)">T-2: ${item.trans2}</span>`;
    }
    if (item.its !== null && item.its !== undefined) {
        badgesHtml += `<span class="cmp-pill cmp-pill--its" title="Casos en ITS">ITS: ${item.its}</span>`;
    }
    if (item.globales !== null && item.globales !== undefined) {
        badgesHtml += `<span class="cmp-pill cmp-pill--secondary" title="Atenciones en Registros Globales">RG: ${item.globales}</span>`;
    }
    document.getElementById('cmpAuditHeaderBadges').innerHTML = badgesHtml;

    // Banner de Estado
    const banner = document.getElementById('cmpAuditBanner');
    if (item.estado === 'match') {
        banner.className = 'cmp-audit-banner banner-ok';
        banner.innerHTML = `
            <i class="bi bi-check-circle-fill"></i>
            <span><strong>Coincidencia Perfecta (100%):</strong> Los valores reportados en los informes coinciden exactamente sin duplicados ni discrepancias.</span>
        `;
    } else {
        banner.className = 'cmp-audit-banner banner-warn';
        banner.innerHTML = `
            <i class="bi bi-exclamation-triangle-fill"></i>
            <span><strong>Discrepancia Detectada (Diferencia: ±${item.diferencia_max || 0}):</strong> Se identificaron ${discrepancias.length} inconsistencias que alteran el cuadre entre los informes.</span>
        `;
    }

    // Contadores en tabs
    document.getElementById('cmpBadgeCountDisc').innerText = discrepancias.length;
    document.getElementById('cmpBadgeCountPac').innerText = pacientes.length;

    // 1. Render Discrepancias Tab
    renderTabDiscrepanciasHtml(discrepancias, data);

    // 2. Render Pacientes Tab
    cmpPacientesFiltrados = pacientes;
    renderTabPacientesHtml(pacientes);

    // Activar tab de discrepancias si hay discrepancias, si no la de pacientes
    if (discrepancias.length > 0) {
        cambiarTabDetalleDiscrepancia('disc');
    } else {
        cambiarTabDetalleDiscrepancia('pac');
    }
}

function renderTabDiscrepanciasHtml(discrepancias, data) {
    const viewDisc = document.getElementById('cmpViewDiscrepancias');

    if (discrepancias.length === 0) {
        viewDisc.innerHTML = `
            <div class="cmp-empty-state">
                <i class="bi bi-check-circle-fill text-success"></i>
                <strong class="text-success">¡No se detectaron discrepancias clínicas!</strong>
                <span>Todos los registros para esta condición están correctamente clasificados y cuadran con los informes mensuales.</span>
            </div>
        `;
        return;
    }

    let html = ``;

    // 1. Duplicados en misma consulta
    const dups = discrepancias.filter(d => d.tipo === 'duplicado');
    if (dups.length > 0) {
        html += `
            <div style="margin-bottom: 12px;">
                <div class="d-flex align-items-center mb-1 text-warning font-weight-bold" style="font-size: 0.78rem;">
                    <i class="bi bi-arrow-repeat mr-1"></i> Diagnósticos Registrados Varias Veces en la Misma Consulta (${dups.length})
                </div>
        `;
        dups.forEach(d => {
            const diagsTags = (d.diagnosticos || []).map(x => `<span class="cmp-diag-tag"><i class="bi bi-tag-fill text-muted"></i> Casilla ${x.pos}: ${x.diag} (${x.cond})</span>`).join(' ');
            html += `
                <div class="cmp-disc-card cmp-disc-card--dup">
                    <div class="d-flex justify-content-between align-items-start" style="gap: 8px;">
                        <div>
                            <div class="font-weight-bold" style="font-size: 0.8rem; color: var(--text-primary);">
                                <i class="bi bi-person-circle text-primary mr-1"></i> ${d.paciente} 
                                <span class="text-muted font-weight-normal" style="font-size: 0.72rem;">(Exp/Identidad: <strong>${d.exp}</strong> | ${d.edad} | ${d.sexo})</span>
                            </div>
                            <div class="text-muted mt-1" style="font-size: 0.71rem;">
                                <i class="bi bi-calendar-event mr-1"></i>${d.fecha} &nbsp;|&nbsp; 
                                <i class="bi bi-person-badge mr-1"></i>${d.medico} <strong>(${d.prof})</strong>
                            </div>
                        </div>
                        <a href="${d.url_corregir}" target="_blank" class="cmp-btn-corregir" title="Abrir registros del médico en esta fecha para corregir la consulta">
                            <i class="bi bi-pencil-square"></i> Corregir Registro ↗
                        </a>
                    </div>
                    <div class="d-flex flex-wrap my-1" style="gap: 4px;">${diagsTags}</div>
                    <div style="font-size: 0.71rem; color: var(--text-secondary); background: rgba(245,158,11,0.06); padding: 4px 8px; border-radius: 4px;">
                        <i class="bi bi-info-circle-fill text-warning mr-1"></i> <strong>Explicación:</strong> ${d.motivo}
                    </div>
                </div>
            `;
        });
        html += `</div>`;
    }

    // 2. Condición N/S Inválida o Faltante
    const condInval = discrepancias.filter(d => d.tipo === 'condicion_invalida');
    if (condInval.length > 0) {
        html += `
            <div style="margin-bottom: 12px;">
                <div class="d-flex align-items-center mb-1 text-danger font-weight-bold" style="font-size: 0.78rem;">
                    <i class="bi bi-exclamation-octagon-fill mr-1"></i> Condición N (Nuevo) o S (Subsiguiente) Faltante o Inválida (${condInval.length})
                </div>
        `;
        condInval.forEach(d => {
            const diagsTags = (d.diagnosticos || []).map(x => `<span class="cmp-diag-tag"><i class="bi bi-tag-fill text-muted"></i> Casilla ${x.pos}: ${x.diag} (Cond: <strong>${x.cond}</strong>)</span>`).join(' ');
            html += `
                <div class="cmp-disc-card cmp-disc-card--cond">
                    <div class="d-flex justify-content-between align-items-start" style="gap: 8px;">
                        <div>
                            <div class="font-weight-bold" style="font-size: 0.8rem; color: var(--text-primary);">
                                <i class="bi bi-person-circle text-danger mr-1"></i> ${d.paciente} 
                                <span class="text-muted font-weight-normal" style="font-size: 0.72rem;">(Exp: <strong>${d.exp}</strong> | ${d.edad})</span>
                            </div>
                            <div class="text-muted mt-1" style="font-size: 0.71rem;">
                                <i class="bi bi-calendar-event mr-1"></i>${d.fecha} &nbsp;|&nbsp; 
                                <i class="bi bi-person-badge mr-1"></i>${d.medico} (${d.prof})
                            </div>
                        </div>
                        <a href="${d.url_corregir}" target="_blank" class="cmp-btn-corregir" style="background:#ef4444;" title="Abrir registros del médico para asignarle condición N o S">
                            <i class="bi bi-pencil-square"></i> Asignar Condición ↗
                        </a>
                    </div>
                    <div class="d-flex flex-wrap my-1" style="gap: 4px;">${diagsTags}</div>
                    <div style="font-size: 0.71rem; color: var(--text-secondary); background: rgba(239,68,68,0.06); padding: 4px 8px; border-radius: 4px;">
                        <i class="bi bi-info-circle-fill text-danger mr-1"></i> <strong>Causa:</strong> ${d.motivo}
                    </div>
                </div>
            `;
        });
        html += `</div>`;
    }

    // 3. Profesión excluida de AT2-r N
    const profExcl = discrepancias.filter(d => d.tipo === 'profesion_excluida');
    if (profExcl.length > 0) {
        html += `
            <div style="margin-bottom: 12px;">
                <div class="d-flex align-items-center mb-1 text-primary font-weight-bold" style="font-size: 0.78rem;">
                    <i class="bi bi-person-x-fill mr-1"></i> Atenciones Realizadas por Profesiones Fuera de las 4 Columnas del AT2-r N (${profExcl.length})
                </div>
        `;
        profExcl.forEach(d => {
            html += `
                <div class="cmp-disc-card cmp-disc-card--prof">
                    <div class="d-flex justify-content-between align-items-start" style="gap: 8px;">
                        <div>
                            <div class="font-weight-bold" style="font-size: 0.8rem; color: var(--text-primary);">
                                <i class="bi bi-person-circle text-primary mr-1"></i> ${d.paciente} 
                                <span class="text-muted font-weight-normal" style="font-size: 0.72rem;">(Exp: <strong>${d.exp}</strong> | ${d.edad})</span>
                            </div>
                            <div class="text-muted mt-1" style="font-size: 0.71rem;">
                                <i class="bi bi-calendar-event mr-1"></i>${d.fecha} &nbsp;|&nbsp; 
                                <i class="bi bi-person-badge mr-1"></i>${d.medico} — Profesión: <span class="badge badge-primary">${d.prof}</span>
                            </div>
                        </div>
                        <a href="${d.url_corregir}" target="_blank" class="cmp-btn-corregir" title="Ver registro">
                            <i class="bi bi-pencil-square"></i> Ver Registro ↗
                        </a>
                    </div>
                    <div style="font-size: 0.71rem; color: var(--text-secondary); background: rgba(59,130,246,0.06); padding: 4px 8px; border-radius: 4px; margin-top: 5px;">
                        <i class="bi bi-info-circle-fill text-primary mr-1"></i> <strong>Explicación:</strong> ${d.motivo}
                    </div>
                </div>
            `;
        });
        html += `</div>`;
    }

    viewDisc.innerHTML = html;
}

function renderTabPacientesHtml(pacientes) {
    const viewPac = document.getElementById('cmpViewPacientes');

    if (pacientes.length === 0) {
        viewPac.innerHTML = `
            <div class="cmp-empty-state">
                <i class="bi bi-inbox text-muted"></i>
                <strong>No hay pacientes registrados para esta condición en el período.</strong>
            </div>
        `;
        return;
    }

    let rowsHtml = '';
    pacientes.forEach(p => {
        const diagsList = (p.diagnosticos || []).map(x => `<span class="cmp-diag-tag">Casilla ${x.pos}: ${x.diag} (${x.cond})</span>`).join(' ');
        const at2rBadge = p.en_at2rn 
            ? `<span class="badge badge-success" style="font-size:0.65rem;">Sí (${p.col})</span>` 
            : `<span class="badge badge-secondary" style="font-size:0.65rem;">No (${p.prof})</span>`;

        rowsHtml += `
            <tr>
                <td style="font-size:0.71rem; white-space:nowrap;">${p.fecha}</td>
                <td class="text-left">
                    <div class="font-weight-bold" style="font-size:0.75rem; color:var(--text-primary);">${p.paciente}</div>
                    <div class="text-muted" style="font-size:0.65rem;">Exp/ID: ${p.exp} | ${p.edad} | ${p.sexo}</div>
                </td>
                <td class="text-left">
                    <div style="font-size:0.72rem; color:var(--text-primary);">${p.medico}</div>
                    <div class="text-muted" style="font-size:0.64rem;">${p.prof}</div>
                </td>
                <td class="text-left" style="max-width:240px;">
                    <div class="d-flex flex-wrap" style="gap:2px;">${diagsList}</div>
                </td>
                <td class="text-center">${at2rBadge}</td>
                <td class="text-center">
                    <a href="${p.url_corregir}" target="_blank" class="btn btn-xs btn-primary font-weight-bold" style="font-size:0.65rem; padding: 2px 6px;" title="Editar consulta del médico">
                        <i class="bi bi-pencil-square"></i> Corregir
                    </a>
                </td>
            </tr>
        `;
    });

    viewPac.innerHTML = `
        <div class="table-responsive custom-scrollbar" style="max-height: 480px; border: 1px solid var(--border-color); border-radius: var(--radius-sm);">
            <table class="table table-sm table-hover mb-0" style="font-size: 0.74rem;">
                <thead style="background: var(--bg-subtle); position: sticky; top: 0; z-index: 5;">
                    <tr style="text-transform: uppercase; font-size: 0.67rem;">
                        <th style="width: 75px;">Fecha</th>
                        <th>Paciente / Expediente</th>
                        <th>Médico / Profesión</th>
                        <th>Diagnósticos Registrados</th>
                        <th style="width: 90px; text-align: center;">En AT2-r N</th>
                        <th style="width: 75px; text-align: center;">Acción</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                </tbody>
            </table>
        </div>
    `;
}

function filtrarPacientesDiscrepancia(query) {
    if (!cmpDetalleActual || !cmpDetalleActual.pacientes) return;
    const q = query.toLowerCase().trim();
    if (!q) {
        renderTabPacientesHtml(cmpDetalleActual.pacientes);
        return;
    }
    const filtered = cmpDetalleActual.pacientes.filter(p => {
        const nom = (p.paciente || '').toLowerCase();
        const exp = (p.exp || '').toLowerCase();
        const med = (p.medico || '').toLowerCase();
        const prof = (p.prof || '').toLowerCase();
        const diags = (p.diagnosticos || []).map(x => (x.diag || '').toLowerCase()).join(' ');
        return nom.includes(q) || exp.includes(q) || med.includes(q) || prof.includes(q) || diags.includes(q);
    });
    renderTabPacientesHtml(filtered);
}

// Aplicar filtros iniciales
$(document).ready(function() {
    aplicarFiltrosTablaCruzada();
});
</script>
