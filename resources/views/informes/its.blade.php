@extends('layouts.app')

@section('title', 'Informe de ITS - Estadísticas 1.7')

@section('content')
<div class="informe-page-wrapper">
    <!-- Dynamic Content Area -->
    <div id="dynamic-content" style="flex: 1 1 0%; display: flex; flex-direction: column; overflow: hidden; position: relative; min-height: 0;">
        <!-- Loading Overlay -->
        <div id="table-loader" style="display: none; position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: var(--bg-surface); opacity: 0.8; z-index: 1000; align-items: center; justify-content: center;">
            <div class="spinner-border text-primary" role="status">
                <span class="sr-only">Cargando...</span>
            </div>
        </div>

        @include('informes.its_content')
    </div>
</div>

<script>
    document.addEventListener('DOMContentLoaded', function() {
        
        function refreshReport() {
            const $form = $('#filter-form');
            if (!$form.length) return;
            
            const url = $form.attr('action');
            const data = $form.serialize();

            const $scroller = $('.table-responsive');
            const scrollTop = $scroller.scrollTop();
            const scrollLeft = $scroller.scrollLeft();

            $('#table-loader').css('display', 'flex').fadeIn(200);

            $.ajax({
                url: url,
                type: 'GET',
                data: data,
                success: function(response) {
                    $('#dynamic-content').html(response);
                    initTableFeatures();

                    const $newScroller = $('.table-responsive');
                    $newScroller.scrollTop(scrollTop);
                    $newScroller.scrollLeft(scrollLeft);

                    $('#table-loader').fadeOut(200);
                },
                error: function() {
                    alert('Error al actualizar los datos');
                    $('#table-loader').fadeOut(200);
                }
            });
        }

        $(document).on('change', '.ajax-filter', function() {
            refreshReport();
        });

        $(document).on('click', '#btn-refresh-report', function() {
            refreshReport();
        });

        $(document).on('submit', '#filter-form', function(e) {
            e.preventDefault();
            refreshReport();
        });

        function initTableFeatures() {
            var table = document.getElementById('itsTable');
            if (!table) return;

            $(table).off('mouseenter mouseleave', 'td');
            $(table).on('mouseenter', 'td', function() {
                var $this = $(this);
                var idxStr = $this.attr('data-col-idx');
                if (idxStr === undefined) return;
                
                var idx = parseInt(idxStr);
                $this.addClass('hover-cell');
                $this.parent().addClass('hover-row');
                
                if (idx > 0) {
                    $(table).find('tbody tr, thead tr:nth-child(3), tfoot tr').each(function() {
                        $(this).find('th, td').filter('[data-col-idx="' + idx + '"]').addClass('hover-col');
                    });
                }
            }).on('mouseleave', 'td', function() {
                var $this = $(this);
                $this.removeClass('hover-cell');
                $this.parent().removeClass('hover-row');
                $(table).find('.hover-col').removeClass('hover-col');
            });

            $('.table-responsive').css('height', 'calc(100vh - 160px)');
        }

        // Función global de pantalla completa
        window.toggleFullScreen = function() {
            var wrapper = document.getElementById('report-wrapper') || document.querySelector('.informe-page-wrapper');
            if (!document.fullscreenElement) {
                if (wrapper) {
                    wrapper.requestFullscreen().catch(err => console.error(err));
                    $('#fullScreenIcon').removeClass('bi-arrows-fullscreen').addClass('bi-fullscreen-exit');
                    $('.table-responsive').css('height', 'calc(100vh - 80px)');
                }
            } else {
                document.exitFullscreen();
            }
        };

        document.addEventListener('fullscreenchange', function() {
            var icon = document.getElementById('fullScreenIcon');
            if (document.fullscreenElement) {
                if (icon) { icon.classList.remove('bi-arrows-fullscreen'); icon.classList.add('bi-fullscreen-exit'); }
                $('.table-responsive').css('height', 'calc(100vh - 80px)');
            } else {
                if (icon) { icon.classList.remove('bi-fullscreen-exit'); icon.classList.add('bi-arrows-fullscreen'); }
                $('.table-responsive').css('height', 'calc(100vh - 160px)');
            }
        });

        initTableFeatures();

        // Asegurar que el modal esté en el body al cargar la página
        const modalEl = document.getElementById('itsDetailsModal');
        if (modalEl && modalEl.parentElement !== document.body) {
            document.body.appendChild(modalEl);
        }
    });

    window.openItsDetailsModal = function(label, colIdx) {
        const $modal = $('#itsDetailsModal');
        const $loader = $('#itsModalLoader');
        const $body = $('#itsModalBody');

        $('#itsModalLabelTitle').text('Cargando datos...');
        $('#itsModalColTitle').text('Consultando...');
        $('#itsModalBadgeTotal').text('');
        $('#itsModalSearch').val('');
        $('#itsModalTableBody').html('<tr><td colspan="11" class="text-center py-4 text-muted font-weight-bold"><div class="spinner-border spinner-border-sm text-primary mr-2"></div> Cargando registros de pacientes...</td></tr>');

        $modal.modal('show');
        $loader.show();
        $body.hide();

        const ano = $('select[name="ano"]').val() || '{{ $ano }}';
        const mes = $('select[name="mes"]').val() || '{{ $mes }}';
        const jornada = $('select[name="jornada"]').val() || '{{ $jornada }}';

        const params = new URLSearchParams({
            ano: ano,
            mes: mes,
            jornada: jornada,
            label: label,
            col: colIdx,
            _t: new Date().getTime()
        });

        fetch(`{{ route('informes.its.details') }}?${params.toString()}`)
            .then(r => r.json())
            .then(data => {
                if (!data.success) {
                    throw new Error(data.message || 'Error al cargar los datos');
                }

                $('#itsModalLabelTitle').text(data.label);
                $('#itsModalColTitle').text(data.columna);
                $('#itsModalBadgeTotal').text(`${data.total} ${data.total === 1 ? 'paciente' : 'pacientes'}`);

                const tbody = document.getElementById('itsModalTableBody');
                tbody.innerHTML = '';

                if (!data.records || data.records.length === 0) {
                    tbody.innerHTML = `<tr><td colspan="11" class="py-4 text-center text-muted font-weight-bold">No se encontraron registros de pacientes para esta celda.</td></tr>`;
                } else {
                    data.records.forEach((r, idx) => {
                        const condBadge = r.cond === 'N' 
                            ? '<span class="badge badge-subtle-primary font-weight-bold">N</span>' 
                            : '<span class="badge badge-subtle-secondary font-weight-bold">S</span>';

                        const tr = document.createElement('tr');
                        tr.className = 'its-patient-row';
                        tr.innerHTML = `
                            <td class="text-center font-weight-bold text-nowrap" style="font-family: monospace; color: var(--color-primary, #38bdf8);">#${r.numero || r.id || '-'}</td>
                            <td class="text-center font-weight-600 text-nowrap" style="color: var(--text-primary);">${r.fecha}</td>
                            <td class="text-center text-nowrap" style="font-family: monospace; color: var(--color-primary); font-weight: 700;">${r.exp || '-'}</td>
                            <td class="text-center text-nowrap" style="font-family: monospace; color: var(--text-muted);">${r.identidad || '-'}</td>
                            <td class="font-weight-bold text-nowrap" style="color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; max-width: 200px;" title="${r.paciente || '-'}">${r.paciente || '-'}</td>
                            <td class="text-center font-weight-bold text-nowrap">${r.sexo || '-'}</td>
                            <td class="text-center text-nowrap"><span class="badge badge-subtle-info">${r.edad || '-'}</span></td>
                            <td class="text-center text-nowrap">${condBadge}</td>
                            <td class="text-nowrap" style="color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; max-width: 190px;" title="${r.diagnostico || '-'}">${r.diagnostico || '-'}</td>
                            <td class="text-nowrap" style="color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; max-width: 250px;" title="${r.medico || '-'}${r.prof ? ' (' + r.prof + ')' : ''}">${r.medico || '-'}${r.prof ? ' (' + r.prof + ')' : ''}</td>
                            <td class="text-center text-nowrap" style="color: var(--text-muted);">${r.jornada || '-'}</td>
                        `;
                        tbody.appendChild(tr);
                    });
                }

                $loader.hide();
                $body.show();
            })
            .catch(err => {
                console.error('Error:', err);
                $loader.html(`<div class="p-4 text-center text-danger font-weight-bold"><i class="bi bi-exclamation-octagon-fill mr-1"></i> Error al cargar la información: ${err.message}</div>`).show();
                $body.hide();
            });
    };

    // Filtro de búsqueda en tiempo real dentro del modal ITS
    $(document).on('keyup', '#itsModalSearch', function() {
        const term = $(this).val().toLowerCase().trim();
        $('#itsModalTableBody tr.its-patient-row').each(function() {
            const text = $(this).text().toLowerCase();
            if (text.indexOf(term) > -1) {
                $(this).show();
            } else {
                $(this).hide();
            }
        });
    });
</script>

<!-- Modal de Detalles de Pacientes ITS -->
<div class="modal fade" id="itsDetailsModal" tabindex="-1" role="dialog" aria-labelledby="itsModalLabelTitle" aria-hidden="true" style="z-index: 1060;">
    <div class="modal-dialog modal-xl modal-dialog-centered" role="document" style="margin: 1rem auto;">
        <div class="modal-content">
            <!-- Header -->
            <div class="modal-header d-flex align-items-center justify-content-between">
                <div>
                    <div class="d-flex align-items-center gap-2">
                        <i class="bi bi-person-lines-fill text-primary" style="font-size: 1.15rem;"></i>
                        <h5 class="modal-title font-weight-bold mb-0" id="itsModalLabelTitle">Patología</h5>
                    </div>
                    <div class="d-flex align-items-center gap-2 mt-0.5">
                        <span class="badge badge-subtle-primary font-weight-bold" id="itsModalColTitle"></span>
                        <span class="badge badge-subtle-secondary" id="itsModalBadgeTotal">0 pacientes</span>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <div class="input-group input-group-sm">
                        <div class="input-group-prepend">
                            <span class="input-group-text py-0"><i class="bi bi-search"></i></span>
                        </div>
                        <input type="text" id="itsModalSearch" class="form-control form-control-sm py-0" placeholder="Buscar paciente, médico, exp...">
                    </div>
                    <button type="button" class="btn btn-icon btn-sm btn-subtle" data-dismiss="modal" data-bs-dismiss="modal" aria-label="Close">
                        <i class="bi bi-x-lg"></i>
                    </button>
                </div>
            </div>

            <!-- Loader -->
            <div id="itsModalLoader" class="py-5 text-center" style="display: none;">
                <div class="spinner-border text-primary mb-2" role="status" style="width: 2rem; height: 2rem;"></div>
                <p class="mb-0 text-muted font-weight-bold" style="font-size: 0.85rem;">Cargando registros de pacientes...</p>
            </div>

            <!-- Body -->
            <div id="itsModalBody" class="modal-body p-0">
                <div class="table-responsive" style="max-height: calc(85vh - 120px); overflow-y: auto;">
                    <table class="table table-sm table-hover mb-0" id="itsModalTable">
                        <thead>
                            <tr>
                                <th class="text-center text-nowrap" style="width: 60px;">N° Reg.</th>
                                <th class="text-center text-nowrap" style="width: 90px;">Fecha</th>
                                <th class="text-center text-nowrap" style="width: 85px;">Expediente</th>
                                <th class="text-center text-nowrap" style="width: 120px;">Identidad</th>
                                <th class="text-left text-nowrap" style="min-width: 150px; max-width: 200px;">Paciente</th>
                                <th class="text-center text-nowrap" style="width: 50px;">Sexo</th>
                                <th class="text-center text-nowrap" style="width: 55px;">Edad</th>
                                <th class="text-center text-nowrap" style="width: 50px;">Cond.</th>
                                <th class="text-left text-nowrap" style="min-width: 140px; max-width: 190px;">Diagnóstico Registrado</th>
                                <th class="text-left text-nowrap" style="min-width: 180px; max-width: 250px;">Médico / Quien atendió</th>
                                <th class="text-center text-nowrap" style="width: 90px;">Jornada</th>
                            </tr>
                        </thead>
                        <tbody id="itsModalTableBody">
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Footer -->
            <div class="modal-footer d-flex justify-content-between align-items-center">
                <span class="text-muted small">Haga clic en cualquier fila para más contexto.</span>
                <button type="button" class="btn btn-sm btn-secondary font-weight-bold" data-dismiss="modal" data-bs-dismiss="modal">Cerrar</button>
            </div>
        </div>
    </div>
</div>
@endsection
