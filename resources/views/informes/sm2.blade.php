@extends('layouts.app')

@section('title', 'Informe SM2: Salud Mental - Estadísticas 1.7')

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

        @include('informes.sm2_content')
    </div>
</div>
@endsection

@push('scripts')
<script>
    window.updateReport = function() {
        const data = {
            ano: $('select[name="ano"]').val(),
            mes: $('select[name="mes"]').val(),
            jornada: $('select[name="jornada"]').val()
        };

        $('#table-loader').css('display', 'flex').fadeIn(100);
        $('#dynamic-content').css('opacity', '0.5');

        $.ajax({
            url: "{{ route('informes.sm2') }}",
            type: 'GET',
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
                    text: 'Ocurrió un error al actualizar el informe SM2.'
                });
                $('#table-loader').fadeOut(200);
                $('#dynamic-content').css('opacity', '1');
            }
        });
    };

    window.toggleFullScreen = function() {
        const elem = document.getElementById('report-wrapper') || document.getElementById('sm2-table-wrapper');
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
