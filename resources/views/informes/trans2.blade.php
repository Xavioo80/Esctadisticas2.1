@extends('layouts.app')

@section('title', 'Informe TRANS-2 - Estadísticas 1.7')

@push('styles')
<style>
    .app-footer {
        display: none !important;
    }
    .app-content {
        padding: 0.6rem 0.85rem !important;
        height: calc(100vh - var(--navbar-height, 56px)) !important;
        max-height: calc(100vh - var(--navbar-height, 56px)) !important;
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
    }
    .informe-page-wrapper {
        flex: 1 1 0% !important;
        min-height: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
        width: 100% !important;
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
    }

    .cell-clickable:hover {
        background-color: var(--color-primary-light) !important;
    }
    
    /* Encabezados y columnas fijas (Sticky) para TRANS-2 con tipografía 13px */
    table.table-trans2,
    table.table-trans2 th,
    table.table-trans2 td,
    table.table-trans2 thead th,
    table.table-trans2 tbody td,
    .table-trans2 tbody td:not(.sticky-col-first),
    :is(.informe-page-wrapper, .informe-container-centered) table.table-trans2 tbody td,
    :is(.informe-page-wrapper, .informe-container-centered) table.table-trans2 th {
        font-size: 13px !important;
        line-height: 1.25 !important;
        padding: 3px 4px !important;
        box-sizing: border-box !important;
    }

    .table-trans2 {
        border-collapse: separate !important;
        border-spacing: 0 !important;
    }
    
    /* Cuadrícula interna fina */
    .table-trans2 th,
    .table-trans2 td {
        border: 1px solid var(--trans2-border-internal) !important;
        background-clip: padding-box !important;
        box-sizing: border-box;
    }
    
    .trans2-side-banner {
        position: sticky;
        top: 0;
        z-index: 60;
        height: 32px;
        min-height: 32px;
        background: var(--bg-subtle);
        border-bottom: 2px solid var(--trans2-semana-border);
        box-sizing: border-box;
        padding: 4px 12px !important;
        font-size: 13px !important;
    }
    
    .table-trans2 thead {
        position: relative;
    }
    
    /* Fila 1: Semanas y Títulos de columna */
    .table-trans2 thead tr.tr-semanas th {
        position: sticky;
        top: 32px;
        z-index: 50;
        height: 30px;
        line-height: 1.2;
        padding: 3px 4px !important;
        background: var(--bg-subtle);
        box-sizing: border-box;
        font-size: 13px !important;
    }
    
    /* Marco perimetral superior del conjunto de semana (IGUAL A ITS - 1PX) */
    table.table-trans2 thead tr.tr-semanas th.th-semana {
        border-top: 1px solid var(--trans2-semana-border) !important;
        border-right: 1px solid var(--trans2-semana-border) !important;
        border-bottom: 1px solid var(--trans2-semana-border) !important;
        border-left: none !important;
        box-shadow: none !important;
        background-color: var(--trans2-semana-hdr-bg) !important;
        color: var(--trans2-semana-border) !important;
        font-weight: 800 !important;
        font-size: 13px !important;
        letter-spacing: 0.3px;
    }

    .semana-pill {
        display: inline-block;
        padding: 2px 10px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.3px;
        background: var(--trans2-semana-hdr-bg);
        color: var(--trans2-semana-border);
        border: 1px solid var(--trans2-semana-border);
        box-shadow: 0 1px 2px rgba(0,0,0,0.08);
    }
    
    table.table-trans2 thead tr.tr-semanas th.th-sticky-codigo {
        position: sticky;
        top: 32px;
        left: 0;
        z-index: 55;
        height: 56px;
        width: 78px;
        min-width: 78px;
        max-width: 78px;
        background: var(--bg-subtle);
        box-shadow: 2px 0 4px rgba(0,0,0,0.06);
        font-size: 12.5px !important;
        padding: 4px 4px !important;
        text-align: center !important;
    }
    
    table.table-trans2 thead tr.tr-semanas th.th-sticky-enfermedad {
        position: sticky;
        top: 32px;
        left: 78px;
        z-index: 55;
        height: 56px;
        width: 250px;
        min-width: 250px;
        max-width: 250px;
        background: var(--bg-subtle);
        border-right: 1px solid var(--trans2-semana-border) !important;
        font-size: 13px !important;
        padding: 4px 8px !important;
        text-align: left !important;
    }
    
    /* Fila 2: Rangos de Edad (<1, 1-4, 5-14, 15+) */
    table.table-trans2 thead tr.tr-rangos th {
        position: sticky;
        top: 62px;
        z-index: 49;
        height: 26px;
        line-height: 1.2;
        padding: 3px 2px !important;
        background: var(--bg-surface);
        border-top: none !important;
        border-bottom: 1px solid var(--trans2-semana-border) !important;
        box-shadow: none !important;
        box-sizing: border-box;
        font-size: 12px !important;
        width: 35px !important;
        min-width: 35px !important;
        white-space: nowrap !important;
    }

    table.table-trans2 thead tr.tr-rangos th.th-semana-start,
    table.table-trans2 tbody tr td.td-semana-start {
        border-left: none !important;
    }

    table.table-trans2 thead tr.tr-rangos th.th-semana-end,
    table.table-trans2 tbody tr td.td-semana-end {
        border-right: 1px solid var(--trans2-semana-border) !important;
    }

    /* Coloreado de Recuadros de Semana (Impar vs Par) */
    .table-trans2 th.col-semana-even,
    .table-trans2 td.col-semana-even {
        background-color: var(--trans2-semana-even-bg) !important;
    }
    .table-trans2 tr:hover td.col-semana-even {
        background-color: var(--trans2-semana-even-hover) !important;
    }

    .table-trans2 th.col-semana-odd,
    .table-trans2 td.col-semana-odd {
        background-color: var(--trans2-semana-odd-bg) !important;
    }
    .table-trans2 tr:hover td.col-semana-odd {
        background-color: var(--trans2-semana-odd-hover) !important;
    }
    
    /* Columnas fijas en el cuerpo */
    .table-trans2 tbody td.td-sticky-codigo {
        position: sticky;
        left: 0;
        width: 78px !important;
        min-width: 78px !important;
        max-width: 78px !important;
        z-index: 30;
        background: var(--bg-surface);
        box-shadow: 2px 0 4px rgba(0,0,0,0.06);
        font-size: 12.5px !important;
        padding: 3px 4px !important;
        text-align: center !important;
    }
    
    .table-trans2 tbody td.td-sticky-enfermedad {
        position: sticky;
        left: 78px;
        width: 250px !important;
        min-width: 250px !important;
        max-width: 250px !important;
        z-index: 30;
        background: var(--bg-surface);
        border-right: 3.5px solid var(--trans2-semana-border) !important;
        box-shadow: 3px 0 6px rgba(0,0,0,0.15);
        font-size: 13px !important;
        padding: 3px 8px !important;
        text-align: left !important;
        white-space: normal !important;
        line-height: 1.2 !important;
    }
    
    .table-trans2 tbody td.td-semana-cell {
        font-size: 13px !important;
        font-weight: 600 !important;
        width: 35px !important;
        min-width: 35px !important;
        padding: 2px 1px !important;
        height: 24px !important;
        line-height: 22px !important;
        text-align: center !important;
    }
    
    .table-trans2 tbody tr.tr-section-header td {
        font-size: 12.5px !important;
        font-weight: 800 !important;
        padding: 4px 10px !important;
        letter-spacing: 0.5px !important;
    }
    
    .table-trans2 tbody tr:hover td.td-sticky-codigo,
    .table-trans2 tbody tr:hover td.td-sticky-enfermedad {
        background-color: var(--bg-surface-hover, rgba(255,255,255,0.04)) !important;
    }
    
    .table-trans2 tbody tr:hover td.td-sticky-codigo,
    .table-trans2 tbody tr:hover td.td-sticky-enfermedad {
        background-color: var(--bg-surface-hover, rgba(255,255,255,0.04)) !important;
    }

    @media print {
        .no-print { display: none !important; }
        .informe-table-container { border: none !important; box-shadow: none !important; max-height: none !important; overflow: visible !important; }
        .trans2-side-container { display: block !important; }
        .table-trans2 th, .table-trans2 td { border: 1px solid #000 !important; color: #000 !important; }
        .table-trans2 thead tr th, .table-trans2 tbody td { position: static !important; }
        .trans2-side-banner { position: static !important; }
    }
</style>
@endpush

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

        @include('informes.trans2_content')
    </div>
</div>

@include('informes.partials.modal_comparacion_cruzada')
@endsection

@push('scripts')
<script>
    function fetchTrans2Details(rowId, range, se) {
        const ano = $('select[name="ano"]').val() || '{{ $anoDefault }}';
        const mes = $('select[name="mes"]').val() || '{{ $mesDefault }}';

        $('#modalTrans2Title').text('Cargando detalles...');
        $('#modalTrans2SemanaBadge').text(`Semana ${se}`);
        $('#modalTrans2CountBadge').text('Cargando...');
        $('#modalTrans2TableBody').html('<tr><td colspan="7" class="text-center py-3 text-muted font-weight-bold"><div class="spinner-border spinner-border-sm text-primary mr-1"></div> Cargando registros de pacientes...</td></tr>');
        $('#modalTrans2Detalles').modal('show');

        const url = `{{ route('informes.trans2.details') }}?ano=${ano}&mes=${mes}&se=${se}&row_id=${rowId}&range=${range}&_t=${new Date().getTime()}`;

        $.getJSON(url, function(data) {
            $('#modalTrans2Title').text(data.label || 'Detalles');
            window.trans2DetailsList = data.details || [];
            $('#modalTrans2CountBadge').text(`${window.trans2DetailsList.length} Pacientes`);
            $('#modalTrans2Search').val('');
            renderTrans2Rows(window.trans2DetailsList);
        }).fail(function(xhr) {
            console.error('Error fetching TRANS-2 details:', xhr);
            $('#modalTrans2TableBody').html('<tr><td colspan="7" class="text-center text-danger py-3 font-weight-bold"><i class="bi bi-exclamation-octagon-fill mr-1"></i> Error al cargar los datos. Intente de nuevo.</td></tr>');
        });
    }

    function renderTrans2Rows(list) {
        let rowsHtml = '';
        if (list && list.length > 0) {
            list.forEach(function(item, i) {
                rowsHtml += `
                    <tr>
                        <td class="text-center text-muted">${i + 1}</td>
                        <td class="text-center text-nowrap">${item.fecha || '-'}</td>
                        <td class="text-center font-bold" style="font-family: monospace; color: var(--color-primary);">${item.exp || '-'}</td>
                        <td class="text-center">${item.sexo || '-'}</td>
                        <td class="text-center">${item.edad || '-'}</td>
                        <td class="text-left font-weight-bold" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 320px;" title="${item.diagnostico || ''}">${item.diagnostico || '-'}</td>
                        <td class="text-left" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 260px;" title="${item.medico || ''}">${item.medico || '-'}</td>
                    </tr>
                `;
            });
        } else {
            rowsHtml = '<tr><td colspan="7" class="text-center py-3 text-muted">No se encontraron pacientes para este criterio.</td></tr>';
        }
        $('#modalTrans2TableBody').html(rowsHtml);
    }

    $(document).on('input', '#modalTrans2Search', function() {
        const q = $(this).val().toLowerCase().trim();
        if (!window.trans2DetailsList) return;
        const filtered = window.trans2DetailsList.filter(item =>
            (item.diagnostico && item.diagnostico.toLowerCase().includes(q)) ||
            (item.medico && item.medico.toLowerCase().includes(q)) ||
            (item.exp && String(item.exp).toLowerCase().includes(q)) ||
            (item.fecha && item.fecha.includes(q))
        );
        renderTrans2Rows(filtered);
    });

    function copyToExcel() {
        const activeContainer = $('.trans2-side-container:not(.d-none)');
        const table = activeContainer.find('.table-trans2')[0];
        if (!table) return;

        let text = "";
        const rows = table.querySelectorAll('tbody tr');
        rows.forEach(row => {
            const cols = row.querySelectorAll('td');
            if (cols.length === 1) return; // Saltear headers de sección
            let rowData = [];
            for (let i = 1; i < cols.length; i++) {
                rowData.push(cols[i].innerText.trim().replace(/\s+/g, " "));
            }
            if (rowData.length > 0) text += rowData.join("\t") + "\n";
        });

        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => {
                Swal.fire({ title: '¡Copiado!', text: 'Datos de la tabla actual copiados al portapapeles.', icon: 'success', confirmButtonColor: '#4d7cfe' });
            });
        } else {
            const textArea = document.createElement("textarea");
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            Swal.fire({ title: '¡Copiado!', text: 'Datos de la tabla actual copiados al portapapeles.', icon: 'success', confirmButtonColor: '#4d7cfe' });
        }
    }

    document.addEventListener('DOMContentLoaded', function() {
        // Alternador Anverso / Reverso
        $(document).on('click', '.btn-toggle-side', function() {
            const side = $(this).data('side');
            $('.btn-toggle-side').removeClass('btn-primary').addClass('btn-subtle');
            $(this).removeClass('btn-subtle').addClass('btn-primary');

            if (side === 'obverso') {
                $('#side-obverso').removeClass('d-none');
                $('#side-reverso').addClass('d-none');
            } else {
                $('#side-reverso').removeClass('d-none');
                $('#side-obverso').addClass('d-none');
            }
        });

        function refreshReport() {
            const $form = $('#filter-form');
            if (!$form.length) return;
            
            const url = $form.attr('action');
            const data = $form.serialize();

            $('#table-loader').css('display', 'flex').fadeIn(200);

            $.ajax({
                url: url,
                type: 'GET',
                data: data,
                success: function(response) {
                    $('#dynamic-content').html(response);
                    $('#table-loader').fadeOut(200);
                },
                error: function() {
                    Swal.fire('Error', 'Error al actualizar los datos', 'error');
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
    });
</script>
@endpush
