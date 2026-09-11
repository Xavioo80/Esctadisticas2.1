@extends('layouts.app')

@section('title', 'Informe SM1-07 - Estadísticas 1.7')

@section('content')
<div class="informe-page-wrapper" style="height: calc(100vh - 75px) !important; max-height: calc(100vh - 75px) !important; overflow: hidden !important; display: flex !important; flex-direction: column !important;">
    <!-- Dynamic Content Area -->
    <div id="dynamic-content" style="flex: 1 1 0% !important; min-height: 0 !important; display: flex !important; flex-direction: column !important; overflow: hidden !important; position: relative !important;">
        <!-- Loading Overlay -->
        <div id="table-loader" style="display: none; position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: var(--bg-surface); opacity: 0.8; z-index: 1000; align-items: center; justify-content: center;">
            <div class="spinner-border text-primary" role="status">
                <span class="sr-only">Cargando...</span>
            </div>
        </div>

        @include('informes.sm107_content')
    </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>

<!-- Modal para Detalles de Diagnósticos SM1-07 (Diseño Responsivo) -->
<div class="modal fade" id="detailsModal" tabindex="-1" role="dialog" aria-labelledby="detailsModalLabel" aria-hidden="true" style="z-index: 1060;">
    <div class="modal-dialog modal-xl modal-dialog-centered" role="document" style="margin: 1rem auto;">
        <div class="modal-content">
            <div class="modal-header d-flex align-items-center justify-content-between">
                <div>
                    <div class="d-flex align-items-center gap-2">
                        <i class="bi bi-heart-pulse text-primary" style="font-size: 1.15rem;"></i>
                        <h5 class="modal-title font-weight-bold mb-0" id="detailsModalLabel">
                            Detalles de Registros SM1-07
                        </h5>
                    </div>
                    <div class="d-flex align-items-center gap-2 mt-0.5">
                        <span class="badge badge-subtle-primary font-weight-bold" id="detailsModalBadge">Atenciones</span>
                        <span class="badge badge-subtle-secondary font-weight-bold" id="detailsModalCountBadge">0 Registros</span>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <div class="input-group input-group-sm">
                        <div class="input-group-prepend">
                            <span class="input-group-text py-0"><i class="bi bi-search"></i></span>
                        </div>
                        <input type="text" id="modalSm107Search" class="form-control form-control-sm py-0" placeholder="Buscar paciente, médico, exp...">
                    </div>
                    <button type="button" class="btn btn-icon btn-sm btn-subtle" data-dismiss="modal" data-bs-dismiss="modal" aria-label="Close">
                        <i class="bi bi-x-lg"></i>
                    </button>
                </div>
            </div>
            <div class="modal-body p-0">
                <div id="details-loader" class="text-center py-4" style="display: none;">
                    <div class="spinner-border text-primary spinner-border-sm" role="status"></div>
                    <span class="mb-0 text-muted font-weight-bold ml-2 text-uppercase small">Consultando registros...</span>
                </div>
                <div id="details-content" class="table-responsive" style="max-height: calc(85vh - 120px); overflow-y: auto;">
                    <!-- Aquí se cargará la tabla de detalles -->
                </div>
            </div>
            <div class="modal-footer d-flex justify-content-between align-items-center">
                <span class="text-muted small">Desglose de atenciones de Salud Mental</span>
                <button type="button" class="btn btn-sm btn-secondary font-weight-bold" data-dismiss="modal" data-bs-dismiss="modal">
                    Cerrar
                </button>
            </div>
        </div>
    </div>
</div>

<script>
    document.addEventListener('DOMContentLoaded', function() {
        function refreshReport() {
            const $form = $('#filter-form');
            if (!$form.length) return;
            
            const $scrollContainer = $('.table-responsive');
            const scrollLeft = $scrollContainer.scrollLeft();
            const scrollTop = $scrollContainer.scrollTop();

            const data = $form.serialize();
            $('#table-loader').css('display', 'flex').fadeIn(100);

            $.ajax({
                url: "{{ route('informes.sm107') }}",
                type: 'GET',
                data: data,
                success: function(response) {
                    $('#dynamic-content').html(response);
                    initTableFeatures();
                    
                    const $newScrollContainer = $('.table-responsive');
                    $newScrollContainer.scrollLeft(scrollLeft);
                    $newScrollContainer.scrollTop(scrollTop);

                    $('#table-loader').fadeOut(100);
                },
                error: function() {
                    alert('Error al actualizar los datos');
                    $('#table-loader').fadeOut(100);
                }
            });
        }

        $(document).on('change', '.ajax-filter', refreshReport);
        $(document).on('click', '#btn-refresh-report', refreshReport);
        $(document).on('click', '.btn-toggle-view', function() {
            $('.btn-toggle-view').removeClass('btn-primary').addClass('btn-subtle');
            $(this).removeClass('btn-subtle').addClass('btn-primary');
            $('#view-input').val($(this).data('view'));
            refreshReport();
        });

        window.sm107Records = [];
        window.sm107SearchStrings = [];

        window.showDetails = function(rowId, fecha) {
            const ano = $('select[name="ano"]').val();
            const mes = $('select[name="mes"]').val();
            const jornada = $('select[name="jornada"]').val();
            const view = $('#view-input').val();

            const $modal = $('#detailsModal');
            $modal.appendTo('body');
            $modal.modal('show');
            $('#details-loader').show();
            $('#details-content').hide();
            $('#modalSm107Search').val('');

            $.ajax({
                url: "{{ route('informes.sm107.details') }}",
                type: 'GET',
                data: {
                    ano: ano,
                    mes: mes,
                    jornada: jornada,
                    view: view,
                    rowId: rowId,
                    fecha: fecha,
                    _t: new Date().getTime()
                },
                success: function(response) {
                    window.sm107Records = response.records || [];
                    window.sm107SearchStrings = response.smSearchStrings || [];
                    $('#detailsModalCountBadge').text(`${window.sm107Records.length} Registros`);
                    renderSm107Records(window.sm107Records);
                    $('#details-content').show();
                    $('#details-loader').hide();
                },
                error: function() {
                    $('#details-content').html('<div class="alert alert-danger m-3 text-center"><i class="bi bi-exclamation-octagon-fill mr-1"></i> Error al cargar los detalles.</div>').show();
                    $('#details-loader').hide();
                }
            });
        };

        function renderSm107Records(records) {
            let html = `
                <table class="table table-sm table-hover mb-0 align-middle">
                    <thead>
                        <tr>
                            <th class="text-center text-nowrap" style="width: 90px;">Fecha</th>
                            <th class="text-center text-nowrap" style="width: 60px;">N° Reg</th>
                            <th class="text-center text-nowrap" style="width: 90px;">Expediente</th>
                            <th class="text-center text-nowrap" style="width: 100px;">Edad / Sexo</th>
                            <th class="text-left text-nowrap" style="min-width: 160px;">Médico</th>
                            <th class="text-left text-nowrap" style="min-width: 190px;">Diagnóstico Principal</th>
                            <th class="text-left text-nowrap" style="min-width: 170px;">Otros Diagnósticos</th>
                            <th class="text-center text-nowrap" style="width: 50px;">SM</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            if (!records || records.length === 0) {
                html += '<tr><td colspan="8" class="text-center py-4 text-muted font-weight-bold">No se encontraron registros detallados.</td></tr>';
            } else {
                records.forEach(r => {
                    let formattedDate = '-';
                    if (r.fecha && r.fecha !== '0000-00-00') {
                        try {
                            const [y, m, d] = r.fecha.split('-');
                            formattedDate = `${d}/${m}/${y}`;
                        } catch (e) {
                            formattedDate = r.fecha;
                        }
                    }

                    const isSmDiag1 = window.sm107SearchStrings && window.sm107SearchStrings.includes(r.diagnostico_1 ? r.diagnostico_1.trim() : '');
                    const isSmDiag2 = window.sm107SearchStrings && window.sm107SearchStrings.includes(r.diagnostico_2 ? r.diagnostico_2.trim() : '');
                    const isSmDiag3 = window.sm107SearchStrings && window.sm107SearchStrings.includes(r.diagnostico_3 ? r.diagnostico_3.trim() : '');
                    
                    html += `
                        <tr>
                            <td class="text-center font-weight-bold text-nowrap" style="color: var(--text-primary);">${formattedDate}</td>
                            <td class="text-center text-muted">${r.numero || '-'}</td>
                            <td class="text-center font-monospace font-bold" style="color: var(--color-primary);">${r.exp || '-'}</td>
                            <td class="text-center">
                                <span class="badge badge-subtle-secondary">${r.edad}${r.tipo}</span>
                                <span class="badge badge-subtle-info ml-0.5">${r.sexo}</span>
                            </td>
                            <td class="text-left text-nowrap font-weight-bold" style="color: var(--text-primary); max-width: 200px; overflow: hidden; text-overflow: ellipsis;" title="${r.medico || ''}">${r.medico || '-'}</td>
                            <td class="text-left font-weight-bold text-nowrap" style="color: ${isSmDiag1 ? 'var(--color-primary)' : 'var(--text-primary)'}; max-width: 250px; overflow: hidden; text-overflow: ellipsis;" title="${r.diagnostico_1 || ''}">
                                ${r.cod_1 ? `[${r.cod_1}] ` : ''}${r.diagnostico_1 || '-'}
                            </td>
                            <td class="text-left text-muted text-nowrap" style="max-width: 200px; overflow: hidden; text-overflow: ellipsis;" title="${[r.diagnostico_2, r.diagnostico_3].filter(Boolean).join(' | ')}">
                                ${r.diagnostico_2 ? `<span class="${isSmDiag2 ? 'text-primary font-bold' : ''}">${r.cod_2 ? `[${r.cod_2}] ` : ''}${r.diagnostico_2}</span>` : ''}
                                ${r.diagnostico_3 ? ` | <span class="${isSmDiag3 ? 'text-primary font-bold' : ''}">${r.cod_3 ? `[${r.cod_3}] ` : ''}${r.diagnostico_3}</span>` : ''}
                                ${(!r.diagnostico_2 && !r.diagnostico_3) ? '-' : ''}
                            </td>
                            <td class="text-center">
                                ${(isSmDiag1 || isSmDiag2 || isSmDiag3) ? '<span class="badge badge-subtle-success font-weight-bold">SÍ</span>' : '<span class="badge badge-subtle-secondary">NO</span>'}
                            </td>
                        </tr>
                    `;
                });
            }

            html += '</tbody></table>';
            $('#details-content').html(html);
        }

        $(document).on('input', '#modalSm107Search', function() {
            const q = $(this).val().toLowerCase().trim();
            if (!window.sm107Records) return;
            const filtered = window.sm107Records.filter(r =>
                (r.diagnostico_1 && r.diagnostico_1.toLowerCase().includes(q)) ||
                (r.diagnostico_2 && r.diagnostico_2.toLowerCase().includes(q)) ||
                (r.diagnostico_3 && r.diagnostico_3.toLowerCase().includes(q)) ||
                (r.medico && r.medico.toLowerCase().includes(q)) ||
                (r.exp && String(r.exp).toLowerCase().includes(q)) ||
                (r.numero && String(r.numero).toLowerCase().includes(q)) ||
                (r.fecha && r.fecha.includes(q))
            );
            renderSm107Records(filtered);
        });

        window.toggleFullScreen = function() {
            var wrapper = document.querySelector('.informe-page-wrapper') || document.body;
            if (!document.fullscreenElement) {
                wrapper.requestFullscreen().catch(err => {
                    console.error(`Error al activar pantalla completa: ${err.message}`);
                });
                $('#fullScreenIcon').removeClass('bi-arrows-fullscreen').addClass('bi-fullscreen-exit');
            } else {
                document.exitFullscreen();
                $('#fullScreenIcon').removeClass('bi-fullscreen-exit').addClass('bi-arrows-fullscreen');
            }
        };

        document.addEventListener('fullscreenchange', function() {
            if (!document.fullscreenElement) {
                $('#fullScreenIcon').removeClass('bi-fullscreen-exit').addClass('bi-arrows-fullscreen');
            }
        });

        function initTableFeatures() {
            // Interacciones de hover y estilos limpios
        }

        initTableFeatures();
    });
</script>
@endsection
