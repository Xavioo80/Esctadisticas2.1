@extends('layouts.app')

@section('title', 'Atenciones por Médico - Reporte de Productividad')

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
<div class="atenciones-page-wrapper" id="report-wrapper" style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; width: 100%;">
    <!-- Full Width Table Container -->
    <div style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; width: 100%; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: var(--radius-md, 10px);">
        <!-- Dynamic Content Area -->
        <div id="dynamic-content" style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; position: relative; width: 100%;">
            <!-- Loading Overlay -->
            <div id="table-loader" style="display: none; position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: var(--bg-surface); opacity: 0.85; z-index: 1000; align-items: center; justify-content: center; backdrop-filter: blur(4px);">
                <div class="spinner-border text-primary" role="status">
                    <span class="sr-only">Cargando...</span>
                </div>
            </div>

            @include('informes.atenciones_content')
        </div>
    </div>
</div>

<script>
    document.addEventListener('DOMContentLoaded', function () {
        const wrapper = document.getElementById('report-wrapper');

        function refreshReport() {
            const $form = $('#filter-form');
            if (!$form.length) return;
            const url = $form.attr('action');
            const data = $form.serialize();

            // Guardar posición del scroll
            const $scroller = $('.table-responsive');
            const scrollTop = $scroller.scrollTop();
            const scrollLeft = $scroller.scrollLeft();

            $('#table-loader').css('display', 'flex').fadeIn(150);

            $.ajax({
                url: url,
                type: 'GET',
                data: data,
                success: function (response) {
                    $('#dynamic-content').html(response);
                    initTableFeatures();

                    // Restaurar posición del scroll
                    const $newScroller = $('.table-responsive');
                    $newScroller.scrollTop(scrollTop);
                    $newScroller.scrollLeft(scrollLeft);

                    $('#table-loader').fadeOut(150);
                },
                error: function () {
                    alert('Error al actualizar los datos');
                    $('#table-loader').fadeOut(150);
                }
            });
        }

        function initTableFeatures() {
            var table = document.getElementById('atencionesTable');
            if (table) {
                $(table).off('mouseenter mouseleave', 'tbody tr.doctor-row td');
                $(table).on('mouseenter', 'tbody tr.doctor-row td', function () {
                    var $this = $(this);
                    var $parent = $this.parent();
                    if ($this.hasClass('sticky-col-first')) return;

                    var idx = $this.index();
                    $this.addClass('hover-cell');
                    $parent.addClass('hover-row');

                    $(table).find('tbody tr.doctor-row').each(function () {
                        $(this).find('td').eq(idx).addClass('hover-col');
                    });
                }).on('mouseleave', 'tbody tr.doctor-row td', function () {
                    var $this = $(this);
                    var idx = $this.index();
                    $this.removeClass('hover-cell');
                    $this.parent().removeClass('hover-row');
                    $(table).find('tbody tr.doctor-row').each(function () {
                        $(this).find('td').eq(idx).removeClass('hover-col');
                    });
                });
            }
        }

        // TOOLBAR & FILTERS
        $(document).on('click', '#btn-refresh-report', function() {
            refreshReport();
        });

        $(document).on('change', '.ajax-filter', function () {
            refreshReport();
        });

        $(document).on('click', '#toggle-fullscreen', function () {
            if (!document.fullscreenElement) {
                if (wrapper.requestFullscreen) {
                    wrapper.requestFullscreen().catch(err => console.error(err));
                }
                $('#fullScreenIcon').removeClass('bi-arrows-fullscreen').addClass('bi-fullscreen-exit');
            } else {
                document.exitFullscreen();
            }
        });

        document.addEventListener('fullscreenchange', function () {
            if (document.fullscreenElement) {
                $('#fullScreenIcon').removeClass('bi-arrows-fullscreen').addClass('bi-fullscreen-exit');
            } else {
                $('#fullScreenIcon').removeClass('bi-fullscreen-exit').addClass('bi-arrows-fullscreen');
            }
        });

        initTableFeatures();
    });
</script>
@endsection
