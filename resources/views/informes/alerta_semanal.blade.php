@extends('layouts.app')

@section('title', 'Alerta Semanal - Estadísticas 1.7')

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
        align-items: center !important;
    }
    .cell-clickable:hover {
        background-color: var(--color-primary-light, rgba(99, 102, 241, 0.15)) !important;
    }
    /* Estilos Modernos para la tabla del Modal de Pacientes */
    .modal-patient-table {
        border-collapse: collapse !important;
    }
    .modal-patient-table th,
    .modal-patient-table td {
        border: none !important;
        border-bottom: 1px solid var(--border-color) !important;
        vertical-align: middle !important;
    }
    .modal-patient-table tbody tr {
        transition: background 0.15s ease-in-out !important;
    }
    .modal-patient-table tbody tr:hover td {
        background-color: var(--color-primary-light, rgba(99, 102, 241, 0.08)) !important;
    }
    .modal-patient-table tbody tr:last-child td {
        border-bottom: none !important;
    }
    @media print {
        .no-print { display: none !important; }
        .informe-table-container { border: none !important; box-shadow: none !important; max-height: none !important; width: 100% !important; max-width: 100% !important; }
        .table-alerta th, .table-alerta td { border: 1px solid #000 !important; color: #000 !important; }
    }
</style>
@endpush

@section('content')
<div class="informe-page-wrapper" style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; width: 100%; max-width: 980px; margin: 0 auto; background: transparent; border: none; box-shadow: none;">
    <!-- Dynamic Content Area -->
    <div id="dynamic-content" style="flex: 1 1 0%; min-height: 0; display: flex; flex-direction: column; overflow: hidden; position: relative; width: 100%;">
        <!-- Loading Overlay -->
        <div id="table-loader" style="display: none; position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: var(--bg-surface); opacity: 0.85; z-index: 1000; align-items: center; justify-content: center; backdrop-filter: blur(4px); border-radius: var(--radius-md, 10px);">
            <div class="spinner-border text-primary" role="status">
                <span class="sr-only">Cargando...</span>
            </div>
        </div>

        @include('informes.alerta_semanal_content')
    </div>
</div>
@endsection

@push('scripts')
<script>
    let coldChainStatus = 'green';
    function toggleColdChain() {
        const states = ['green', 'yellow', 'red'];
        const labels = { 'green': 'VERDE', 'yellow': 'AMARILLO', 'red': 'ROJO' };
        const colors = { 'green': '#22c55e', 'yellow': '#f59e0b', 'red': '#ef4444' };
        const textColors = { 'green': '#fff', 'yellow': '#000', 'red': '#fff' };

        const currentIndex = states.indexOf(coldChainStatus);
        coldChainStatus = states[(currentIndex + 1) % states.length];

        const cell = $('#coldChainCell');
        const lbl = $('#coldChainLabel');
        if (cell.length) {
            cell.css({ 'background-color': colors[coldChainStatus], 'color': textColors[coldChainStatus] });
            lbl.text(labels[coldChainStatus]);
        }
    }

    function fetchDetails(idx, range) {
        const ano = $('select[name="ano"]').val() || '{{ $anoDefault }}';
        const se = $('select[name="se"]').val() || '{{ $seDefault }}';

        const modal = $('#modalAlertaDetalles');
        const loader = $('#modalAlertaLoader');
        const bodyContent = $('#modalAlertaBodyContent');

        loader.show();
        bodyContent.hide();
        modal.modal('show');

        $.ajax({
            url: "{{ route('informes.alerta-semanal.details') }}",
            type: 'GET',
            data: { ano: ano, se: se, idx: idx, range: range },
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
            success: function(res) {
                const titleText = res.title || res.label || 'Detalle de Pacientes';
                const rangeText = res.range_label || range || '';
                const totalCount = res.total !== undefined ? res.total : (res.count !== undefined ? res.count : 0);

                $('#modalAlertaTitle').text(titleText);
                $('#modalAlertaSubtitleBadge').text('Grupo: ' + rangeText);
                $('#modalAlertaTotalBadge').text(totalCount + (totalCount === 1 ? ' Caso' : ' Casos'));
                $('#modalSummaryTotal').text(totalCount);

                let daysHtml = '';
                const daysObj = res.summary_days || res.summaryByDay;
                if (daysObj && Object.keys(daysObj).length > 0) {
                    for (const [day, count] of Object.entries(daysObj)) {
                        daysHtml += `
                            <div class="date-kpi-card" style="display: inline-flex; align-items: center; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 8px; padding: 6px 10px; gap: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); flex-shrink: 0;">
                                <div style="width: 26px; height: 26px; border-radius: 6px; background: var(--color-primary-light, rgba(99, 102, 241, 0.12)); color: var(--color-primary); display: flex; align-items: center; justify-content: center; font-size: 0.75rem; flex-shrink: 0;">
                                    <i class="bi bi-calendar-event"></i>
                                </div>
                                <div style="display: flex; flex-direction: column;">
                                    <span style="font-size: 0.60rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700; line-height: 1;">FECHA</span>
                                    <span style="font-size: 0.78rem; font-weight: 700; color: var(--text-primary); line-height: 1.2;">${day}</span>
                                </div>
                                <span class="badge badge-primary font-weight-bold" style="font-size: 0.75rem; padding: 3px 8px; border-radius: 6px; box-shadow: 0 1px 3px rgba(79, 70, 229, 0.25);">${count}</span>
                            </div>
                        `;
                    }
                }
                $('#modalSummaryDays').html(daysHtml || '<span class="text-muted small">Sin registros por fecha</span>');

                window.alertaPatientsList = res.patients || res.details || [];
                $('#modalAlertaSearch').val('');
                renderAlertaRows(window.alertaPatientsList);

                loader.hide();
                bodyContent.show();
            },
            error: function() {
                loader.hide();
                bodyContent.show();
                $('#modalAlertaTableBody').html('<tr><td colspan="7" class="text-center py-4 text-danger font-weight-bold"><i class="bi bi-exclamation-triangle mr-1"></i> Error al cargar los datos</td></tr>');
            }
        });
    }

    function renderAlertaRows(list) {
        let rows = '';
        if (list && list.length > 0) {
            list.forEach((p, i) => {
                rows += `
                    <tr>
                        <td class="text-center text-muted">${i + 1}</td>
                        <td class="text-center text-nowrap">${p.fecha || '-'}</td>
                        <td class="text-center font-bold" style="font-family: monospace; color: var(--color-primary);">${p.expediente || p.exp || '-'}</td>
                        <td class="text-center">${p.sexo || '-'}</td>
                        <td class="text-center">${p.edad || '-'}</td>
                        <td class="text-left font-weight-bold" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 320px;" title="${p.diagnostico || ''}">${p.diagnostico || '-'}</td>
                        <td class="text-left" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 260px;" title="${p.medico || ''}">${p.medico || '-'}</td>
                    </tr>
                `;
            });
        } else {
            rows = '<tr><td colspan="7" class="text-center py-3 text-muted"><i class="bi bi-info-circle mr-1"></i> No se encontraron registros de pacientes.</td></tr>';
        }
        $('#modalAlertaTableBody').html(rows);
    }

    $(document).on('input', '#modalAlertaSearch', function() {
        const q = $(this).val().toLowerCase().trim();
        if (!window.alertaPatientsList) return;
        const filtered = window.alertaPatientsList.filter(p => 
            (p.diagnostico && p.diagnostico.toLowerCase().includes(q)) ||
            (p.medico && p.medico.toLowerCase().includes(q)) ||
            (p.expediente && String(p.expediente).toLowerCase().includes(q)) ||
            (p.exp && String(p.exp).toLowerCase().includes(q)) ||
            (p.fecha && p.fecha.includes(q))
        );
        renderAlertaRows(filtered);
    });

    function copyToExcel() {
        let table = document.querySelector('.table-alerta');
        if (!table) return;

        let text = "";
        let rows = table.querySelectorAll("tr");
        rows.forEach(row => {
            let cols = row.querySelectorAll("th, td");
            let rowData = [];
            cols.forEach(col => {
                let cellText = col.innerText.trim().replace(/\n/g, " ");
                rowData.push(cellText);
            });
            if (rowData.length > 0) {
                text += rowData.join("\t") + "\n";
            }
        });

        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => {
                Swal.fire({ title: '¡Copiado!', text: 'Datos copiados al portapapeles listos para pegar en Excel.', icon: 'success', timer: 1500, showConfirmButton: false });
            });
        } else {
            const textArea = document.createElement("textarea");
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            Swal.fire({ title: '¡Copiado!', text: 'Datos copiados al portapapeles.', icon: 'success', timer: 1500, showConfirmButton: false });
        }
    }

    document.addEventListener('DOMContentLoaded', function() {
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
                headers: { 'X-Requested-With': 'XMLHttpRequest' },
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
