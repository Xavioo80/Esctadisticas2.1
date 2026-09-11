@extends('layouts.app')

@section('title', 'Informe de Implantes - Estadísticas 1.7')

@section('content')
<div class="informe-page-wrapper">
    <!-- Dynamic Content Area -->
    <div id="dynamic-content" style="flex: 1 1 0%; display: flex; flex-direction: column; overflow: hidden; position: relative;">
        <!-- Loading Overlay -->
        <div id="table-loader" style="display: none; position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: var(--bg-surface); opacity: 0.8; z-index: 1000; align-items: center; justify-content: center;">
            <div class="spinner-border text-primary" role="status">
                <span class="sr-only">Cargando...</span>
            </div>
        </div>

        @include('informes.implantes_content')
    </div>
</div>

<script>
        document.addEventListener('DOMContentLoaded', function() {
            function refreshReport() {
                const $form = $('#filter-form');
                const url = $form.attr('action');
                const data = $form.serialize();

                $('#table-loader').css('display', 'flex').fadeIn(200);

                $.ajax({
                    url: url,
                    type: 'GET',
                    data: data,
                    success: function(response) {
                        $('#dynamic-content').html(response);
                        initTableFeatures();
                        $('#table-loader').fadeOut(200);
                    },
                    error: function() {
                        alert('Error al actualizar los datos');
                        $('#table-loader').fadeOut(200);
                    }
                });
            }

            $(document).on('change', '.ajax-filter', function() {
                updateExportUrl();
                refreshReport();
            });

            $(document).on('click', '#btn-refresh-report', function() {
                refreshReport();
            });

            function updateExportUrl() {
                const $form = $('#filter-form');
                const params = $form.serialize();
                const baseUrl = "{{ route('informes.implantes.export') }}";
                $('#btn-export-implantes').attr('href', `${baseUrl}?${params}`);
            }


            $(document).on('submit', '#filter-form', function(e) {
                e.preventDefault();
                refreshReport();
            });

            function initTableFeatures() {
                var table = document.getElementById('implantesTable');
                if(table) {
                    $('[data-toggle="tooltip"]').tooltip();
                    $(table).off('mouseenter mouseleave', 'td');
                    $(table).on('mouseenter', 'td', function() {
                        var $this = $(this);
                        var $parent = $this.parent();
                        if($this.hasClass('sticky-col-first') || $parent.hasClass('total-row')) return;

                        var idx = $this.index();
                        $this.addClass('hover-cell');
                        $parent.addClass('hover-row');
                        
                        if($this.hasClass('border-thick-vertical')) return;

                        $(table).find('tbody tr').not('.total-row').each(function() {
                            $(this).find('td').eq(idx).addClass('hover-col');
                        });
                    }).on('mouseleave', 'td', function() {
                        var $this = $(this);
                        var idx = $this.index();
                        $this.removeClass('hover-cell');
                        $this.parent().removeClass('hover-row');
                        $(table).find('tbody tr').not('.total-row').each(function() {
                            $(this).find('td').eq(idx).removeClass('hover-col');
                        });
                    });
                }

                if (document.fullscreenElement) {
                    $('.table-responsive').css('height', 'calc(100vh - 80px)');
                    $('.report-title').hide();
                } else {
                    $('.table-responsive').css('height', 'calc(100vh - 155px)');
                }

                if (typeof updateTableStyles === 'function') updateTableStyles();
            }

            var wrapper = document.getElementById('report-wrapper');
            
            $(document).on('click', '#toggle-fullscreen', function() {
                if (!document.fullscreenElement) {
                    enterFS();
                } else {
                    exitFS();
                }
            });

            function enterFS() {
                wrapper.requestFullscreen().catch(err => console.error(err));
                $(wrapper).addClass('p-3 fullscreen-mode');
                $('#toggle-fullscreen').html('<i class="fas fa-compress"></i>');
                $('.table-responsive').css('height', 'calc(100vh - 80px)');
                localStorage.setItem('report_implantes_fullscreen', 'true');
            }

            function exitFS() {
                if (document.fullscreenElement) document.exitFullscreen();
                $(wrapper).removeClass('p-3 fullscreen-mode');
                $('#toggle-fullscreen').html('<i class="fas fa-expand"></i>');
                $('.table-responsive').css('height', 'calc(100vh - 155px)');
                localStorage.removeItem('report_implantes_fullscreen');
            }

            document.addEventListener('fullscreenchange', function() {
                if (!document.fullscreenElement) {
                    $(wrapper).removeClass('p-3 fullscreen-mode');
                    $('#toggle-fullscreen').html('<i class="fas fa-expand"></i>');
                    $('.table-responsive').css('height', 'calc(100vh - 155px)');
                    $('.report-title').show();
                    localStorage.removeItem('report_implantes_fullscreen');
                } else {
                    $('.report-title').hide();
                }
            });

            if(localStorage.getItem('report_implantes_fullscreen') === 'true') {
                setTimeout(enterFS, 500);
            }

            initTableFeatures();
        });

    </script>


@endsection
