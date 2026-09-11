@extends('layouts.app')

@section('title', 'Informe de Morbilidad - Estadísticas 1.7')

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

        @include('informes.morbilidad_content')
    </div>
</div>

@include('informes.partials.modal_comparacion_cruzada')

    <script>
        // ── Función global para abrir el Modal de Detalles de Pacientes ──
        window.fetchMorbilidadDetails = function(rowId, col) {
            const ano = $('select[name="ano"]').val() || '{{ $ano }}';
            const mes = $('select[name="mes"]').val() || '{{ $mes }}';
            const jornada = $('select[name="jornada"]').val() || '{{ $jornada }}';

            $('#modalMorbilidadTitle').text('Cargando datos...');
            $('#modalMorbilidadFiltroBadge').text('Consultando...');
            $('#modalMorbilidadCountBadge').text('');
            $('#modalMorbilidadSearch').val('');
            $('#modalMorbilidadTableBody').html('<tr><td colspan="10" class="text-center py-4 text-muted font-weight-bold"><div class="spinner-border spinner-border-sm text-primary mr-2"></div> Cargando registros de pacientes...</td></tr>');
            $('#modalMorbilidadDetalles').modal('show');

            const url = `{{ route('informes.morbilidad.details') }}?ano=${ano}&mes=${mes}&jornada=${jornada}&row_id=${rowId}&col=${col}&_t=${new Date().getTime()}`;

            $.getJSON(url, function(data) {
                $('#modalMorbilidadTitle').text(data.label || 'Detalles');
                $('#modalMorbilidadFiltroBadge').text(data.filtro || '');
                $('#modalMorbilidadCountBadge').text(`${data.total || 0} pacientes`);

                let rowsHtml = '';
                if (data.details && data.details.length > 0) {
                    $.each(data.details, function(i, item) {
                        const condBadge = item.cond === 'N' 
                            ? '<span class="badge badge-subtle-primary font-weight-bold">N</span>' 
                            : '<span class="badge badge-subtle-secondary font-weight-bold">S</span>';
                        
                        rowsHtml += `
                            <tr class="morbilidad-patient-row">
                                <td class="text-center font-weight-bold text-nowrap" style="font-family: monospace; color: var(--color-primary, #38bdf8);">#${item.numero || item.id || '-'}</td>
                                <td class="text-center font-weight-600 text-nowrap" style="color: var(--text-primary);">${item.fecha}</td>
                                <td class="text-center text-nowrap" style="font-family: monospace; color: var(--color-primary); font-weight: 700;">${item.exp || '-'}</td>
                                <td class="text-center text-nowrap" style="font-family: monospace; color: var(--text-muted);">${item.identidad || '-'}</td>
                                <td class="font-weight-bold text-nowrap" style="color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; max-width: 200px;" title="${item.paciente || '-'}">${item.paciente || '-'}</td>
                                <td class="text-center font-weight-bold text-nowrap">${item.sexo || '-'}</td>
                                <td class="text-center text-nowrap"><span class="badge badge-subtle-info">${item.edad || '-'}</span></td>
                                <td class="text-center text-nowrap">${condBadge}</td>
                                <td class="text-nowrap" style="color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; max-width: 190px;" title="${item.diagnostico || '-'}">${item.diagnostico || '-'}</td>
                                <td class="text-nowrap" style="color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; max-width: 250px;" title="${item.medico || '-'}">${item.medico || '-'}</td>
                                <td class="text-center text-nowrap" style="color: var(--text-muted);">${item.jornada || '-'}</td>
                            </tr>
                        `;
                    });
                } else {
                    rowsHtml = '<tr><td colspan="11" class="text-center py-4 text-muted font-weight-bold">No se encontraron pacientes para este criterio en este periodo.</td></tr>';
                }
                $('#modalMorbilidadTableBody').html(rowsHtml);
            }).fail(function(xhr) {
                console.error('Error fetching Morbilidad details:', xhr);
                $('#modalMorbilidadTableBody').html('<tr><td colspan="11" class="text-center text-danger py-4 font-weight-bold"><i class="bi bi-exclamation-octagon-fill mr-1"></i> Error al cargar los datos. Intente de nuevo.</td></tr>');
            });
        };

        // Filtro de búsqueda en tiempo real dentro del modal
        $(document).on('keyup', '#modalMorbilidadSearch', function() {
            const term = $(this).val().toLowerCase().trim();
            $('#modalMorbilidadTableBody tr.morbilidad-patient-row').each(function() {
                const text = $(this).text().toLowerCase();
                if (text.indexOf(term) > -1) {
                    $(this).show();
                } else {
                    $(this).hide();
                }
            });
        });

        document.addEventListener('DOMContentLoaded', function() {
            
            function refreshReport() {
                const $form = $('#filter-form');
                if (!$form.length) return;
                
                const url = $form.attr('action');
                const data = $form.serialize();

                // Guardar posición del scroll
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

                        // Restaurar posición del scroll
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
                var table = document.getElementById('morbilidadTable');
                if (!table) return;

                // ─── Asignar data-col a cada celda física del tbody/tfoot ───
                // Las celdas de datos van de col 0 (diagnóstico) a col 33 (suma)
                $(table).find('tbody tr, tfoot tr').each(function() {
                    $(this).find('td').each(function(i) {
                        $(this).attr('data-col', i);
                    });
                });

                // ─── Asignar data-col a los th de la fila N/S (fila 3 del thead) ───
                // Esta fila es 1:1 con las columnas de datos (sin colspan)
                $(table).find('thead tr:nth-child(3) th').each(function(i) {
                    $(this).attr('data-col', i + 1); // +1 porque col 0 es DIAGNOSTICO
                });

                // ─── Asignar data-col a los th de HOMBRE/MUJER (fila 2, colspan=2) ───
                var col2 = 1;
                $(table).find('thead tr:nth-child(2) th').each(function() {
                    var span = parseInt($(this).attr('colspan') || 1);
                    $(this).attr('data-col-start', col2).attr('data-col-end', col2 + span - 1);
                    col2 += span;
                });

                // ─── Asignar data-col a los th de rangos de edad (fila 1, colspan=4) ───
                var col1 = 1;
                $(table).find('thead tr:nth-child(1) th[colspan]').each(function() {
                    var span = parseInt($(this).attr('colspan') || 1);
                    $(this).attr('data-col-start', col1).attr('data-col-end', col1 + span - 1);
                    col1 += span;
                });

                // ─── Eventos hover ───
                $(table).off('mouseenter mouseleave', 'td');

                $(table).on('mouseenter', 'td', function() {
                    var $td   = $(this);
                    var col   = parseInt($td.attr('data-col'));
                    var $row  = $td.closest('tr');

                    // 1) Resaltar toda la fila (incluye td diagnóstico sticky)
                    $row.addClass('hover-row');

                    // 2) Marcar la celda exacta como celda activa
                    $td.addClass('hover-cell');

                    if (isNaN(col) || col === 0) return; // columna diagnóstico: solo fila

                    // 3) Resaltar columna entera en tbody + tfoot
                    $(table).find('tbody td[data-col="' + col + '"], tfoot td[data-col="' + col + '"]')
                            .addClass('hover-col');

                    // 4) Resaltar th de fila 3 (N/S) que coincide 1:1
                    $(table).find('thead tr:nth-child(3) th[data-col="' + col + '"]')
                            .addClass('hover-col');

                    // 5) Resaltar th de fila 2 (HOMBRE/MUJER) si el col cae en su rango
                    $(table).find('thead tr:nth-child(2) th').each(function() {
                        var s = parseInt($(this).attr('data-col-start'));
                        var e = parseInt($(this).attr('data-col-end'));
                        if (col >= s && col <= e) $(this).addClass('hover-col');
                    });

                    // 6) Resaltar th de fila 1 (rangos de edad) si el col cae en su rango
                    $(table).find('thead tr:nth-child(1) th[data-col-start]').each(function() {
                        var s = parseInt($(this).attr('data-col-start'));
                        var e = parseInt($(this).attr('data-col-end'));
                        if (col >= s && col <= e) $(this).addClass('hover-col');
                    });

                }).on('mouseleave', 'td', function() {
                    $(table).find('.hover-row').removeClass('hover-row');
                    $(table).find('.hover-cell').removeClass('hover-cell');
                    $(table).find('.hover-col').removeClass('hover-col');
                });
            }

            // ── Función global de pantalla completa ──
            window.toggleFullScreen = function() {
                var wrapper = document.querySelector('.informe-page-wrapper') || document.getElementById('dynamic-content');
                if (!document.fullscreenElement) {
                    if (wrapper.requestFullscreen) {
                        wrapper.requestFullscreen().catch(function(err) {
                            console.error('Error al entrar en pantalla completa:', err);
                        });
                    }
                } else {
                    document.exitFullscreen();
                }
            };

            document.addEventListener('fullscreenchange', function() {
                var icon = document.getElementById('fullScreenIcon');
                if (document.fullscreenElement) {
                    if (icon) { icon.classList.remove('bi-arrows-fullscreen'); icon.classList.add('bi-fullscreen-exit'); }
                } else {
                    if (icon) { icon.classList.remove('bi-fullscreen-exit'); icon.classList.add('bi-arrows-fullscreen'); }
                }
            });

            initTableFeatures();
        });
    </script>


@endsection
