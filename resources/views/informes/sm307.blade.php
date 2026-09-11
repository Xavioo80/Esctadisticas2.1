@extends('layouts.app')

@section('title', 'Informe SM3-07: Salud Mental - Estadísticas 1.7')

@push('styles')
<style>
    .app-footer {
        display: none !important;
    }
    .app-content {
        padding: 0.6rem 0.85rem !important;
        height: calc(100vh - var(--navbar-height)) !important;
        max-height: calc(100vh - var(--navbar-height)) !important;
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
    }
</style>
@endpush

@section('content')
<div class="informe-page-wrapper" id="report-wrapper" style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; width: 100%;">
    <!-- Dynamic Content Area -->
    <div id="dynamic-content" style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; position: relative; width: 100%;">
        <!-- Loading Overlay -->
        <div id="table-loader" style="display: none; position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: var(--bg-surface); opacity: 0.85; z-index: 1000; align-items: center; justify-content: center; backdrop-filter: blur(4px);">
            <div class="spinner-border text-primary" role="status">
                <span class="sr-only">Cargando...</span>
            </div>
        </div>

        @include('informes.sm307_content')
    </div>
</div>
@endsection

@push('scripts')
<script>
    window.updateReport = function() {
        const form = $('#filter-form');
        if (!form.length) return;
        const url = form.attr('action');
        const data = form.serialize();

        $('#table-loader').css('display', 'flex').fadeIn(100);
        $('#dynamic-content').css('opacity', '0.5');

        $.ajax({
            url: url,
            data: data,
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
            success: function(html) {
                $('#dynamic-content').html(html).css('opacity', '1');
                $('#table-loader').fadeOut(200);
            },
            error: function() {
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: 'Ocurrió un error al actualizar el informe.'
                });
                $('#table-loader').fadeOut(200);
                $('#dynamic-content').css('opacity', '1');
            }
        });
    };

    window.toggleFullScreen = function() {
        const elem = document.getElementById('report-wrapper') || document.getElementById('sm307-wrapper');
        const icon = document.getElementById('fullScreenIcon');

        if (!document.fullscreenElement) {
            elem.requestFullscreen().then(() => {
                if (icon) {
                    icon.classList.remove('bi-arrows-fullscreen');
                    icon.classList.add('bi-fullscreen-exit');
                }
            }).catch(err => {
                console.error(err);
            });
        } else {
            document.exitFullscreen();
        }
    };

    window.showSm307CellDetails = function(diagId, col) {
        const form = document.getElementById('filter-form');
        const ano = form ? (form.querySelector('[name="ano"]')?.value || '') : '';
        const mes = form ? (form.querySelector('[name="mes"]')?.value || '') : '';
        const jornada = form ? (form.querySelector('[name="jornada"]')?.value || 'TODAS') : 'TODAS';
        const lado = form ? (form.querySelector('[name="lado"]')?.value || 'obverso') : 'obverso';

        $('#modal-diag-label').text('Consultando...');
        $('#modal-col-label').text('Columna ' + col);
        $('#modal-total-count').text('...');
        $('#sm307ModalTableBody').html('<tr><td colspan="8" class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm text-primary mr-2" role="status"></div> Consultando registros y médicos...</td></tr>');
        
        $('#sm307CellModal').modal('show');

        $.ajax({
            url: "{{ route('informes.sm307.cell-details') }}",
            method: 'GET',
            data: {
                ano: ano,
                mes: mes,
                jornada: jornada,
                lado: lado,
                diag_id: diagId,
                col: col
            },
            success: function(res) {
                $('#modal-diag-label').text(res.concepto || 'Diagnóstico');
                $('#modal-col-label').text(res.columna_nombre || ('Columna ' + col));
                $('#modal-total-count').text(res.total_registros || 0);

                let rowsHtml = '';
                let index = 1;

                if (res.medicos && res.medicos.length > 0) {
                    res.medicos.forEach(function(m) {
                        if (m.atenciones && m.atenciones.length > 0) {
                            m.atenciones.forEach(function(at) {
                                rowsHtml += `
                                    <tr>
                                        <td>${index++}</td>
                                        <td><span class="badge badge-subtle font-weight-bold">${at.fecha || '-'}</span></td>
                                        <td class="font-weight-bold text-primary">${at.expediente || '-'}</td>
                                        <td class="text-left font-weight-500">${at.diagnostico || '-'}</td>
                                        <td>${at.edad || '-'}</td>
                                        <td><span class="badge ${at.sexo === 'H' ? 'badge-primary' : 'badge-danger'}">${at.sexo || '-'}</span></td>
                                        <td class="text-left font-weight-600">${at.medico || '-'}</td>
                                        <td><span class="badge badge-info">${at.condicion || '-'}</span></td>
                                    </tr>
                                `;
                            });
                        }
                    });
                }

                if (!rowsHtml) {
                    rowsHtml = '<tr><td colspan="8" class="text-center py-4 text-muted">No se encontraron atenciones detalladas para esta casilla.</td></tr>';
                }

                $('#sm307ModalTableBody').html(rowsHtml);
            },
            error: function(xhr) {
                console.error(xhr);
                $('#modal-diag-label').text('Error');
                $('#sm307ModalTableBody').html('<tr><td colspan="8" class="text-center py-4 text-danger font-weight-bold">Ocurrió un error al consultar el detalle de la casilla.</td></tr>');
            }
        });
    };

    $(document).ready(function() {
        $(document).on('change', '.ajax-filter', function() {
            updateReport();
        });

        $(document).on('click', '#btn-refresh-report', function() {
            updateReport();
        });

        document.addEventListener('fullscreenchange', () => {
            const icon = document.getElementById('fullScreenIcon');
            if (!document.fullscreenElement) {
                if (icon) {
                    icon.classList.remove('bi-fullscreen-exit');
                    icon.classList.add('bi-arrows-fullscreen');
                }
            } else {
                if (icon) {
                    icon.classList.remove('bi-arrows-fullscreen');
                    icon.classList.add('bi-fullscreen-exit');
                }
            }
        });
    });
</script>
@endpush
