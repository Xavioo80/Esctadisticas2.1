@extends('layouts.app')

@section('title', 'Consulta y Registro SNVS - Estadísticas 1.7')

@push('styles')
<style>
  .app-content {
    padding: 0.35rem 0.65rem 0.2rem !important;
    height: calc(100vh - var(--navbar-height) - var(--footer-height)) !important;
    max-height: calc(100vh - var(--navbar-height) - var(--footer-height)) !important;
    display: flex !important;
    flex-direction: column !important;
    overflow: hidden !important;
  }

  /* Filtros en 1 sola línea horizontal */
  .svs-filter-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-color);
    border-radius: 2px;
    padding: 0.2rem 0.4rem;
    margin-bottom: 0.25rem;
    flex-shrink: 0;
  }

  .svs-filter-form {
    display: flex !important;
    flex-direction: row !important;
    align-items: center !important;
    gap: 0.35rem !important;
    width: 100% !important;
    flex-wrap: nowrap !important;
    margin-bottom: 0 !important;
    height: 26px !important;
  }

  .svs-filter-input,
  .svs-filter-select {
    width: 100%;
    height: 26px !important;
    min-height: 26px !important;
    max-height: 26px !important;
    padding: 0 0.45rem;
    font-size: 0.74rem;
    font-weight: 600;
    line-height: 24px;
    border-radius: 2px;
    background-color: var(--bg-body, #0f172a);
    color: var(--text-primary, #f8fafc);
    border: 1px solid var(--border-color, #1e293b);
    outline: none;
    box-sizing: border-box;
    display: block;
    margin: 0 !important;
  }

  .svs-filter-select {
    padding: 0 1.2rem 0 0.45rem;
    appearance: none;
    -webkit-appearance: none;
    background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%2394a3b8' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M2 5l6 6 6-6'/%3e%3c/svg%3e");
    background-repeat: no-repeat;
    background-position: right 0.35rem center;
    background-size: 8px 6px;
    cursor: pointer;
  }

  .svs-filter-input:focus,
  .svs-filter-select:focus {
    border-color: #10b981;
  }

  /* Métricas Resumen */
  .svs-stat-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(100px, 1fr));
    gap: 0.25rem;
    margin-bottom: 0.25rem;
    flex-shrink: 0;
  }

  .svs-stat-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-color);
    border-radius: 2px;
    padding: 0.15rem 0.45rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .svs-stat-icon {
    width: 20px;
    height: 20px;
    border-radius: 2px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.7rem;
    color: #ffffff;
    flex-shrink: 0;
  }

  .icon-grad-blue    { background: #2563eb; }
  .icon-grad-emerald { background: #10b981; }
  .icon-grad-amber   { background: #d97706; }
  .icon-grad-rose    { background: #e11d48; }
  .icon-grad-purple  { background: #7c3aed; }

  /* Tabla Contenedora: Estructura Pura de Rejilla Sin Diseño Artificial */
  .svs-table-container {
    background: var(--bg-surface, #0f172a);
    border: 1px solid var(--border-color, #1e293b);
    border-radius: 0;
    flex: 1 1 auto;
    min-height: 250px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .svs-table-scroll {
    flex: 1 1 auto;
    overflow-x: auto !important;
    overflow-y: auto !important;
    min-height: 0;
    width: 100%;
    scrollbar-color: #334155 var(--bg-body, #0a101d);
    scrollbar-width: thin;
  }

  .svs-table-scroll::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }

  .svs-table-scroll::-webkit-scrollbar-track {
    background: var(--bg-body, #0a101d);
  }

  .svs-table-scroll::-webkit-scrollbar-thumb {
    background: #334155;
  }

  /* Tabla Raw / Sin Diseño / Cuadrícula Limpia */
  .svs-table {
    width: 100%;
    min-width: 1600px;
    margin-bottom: 0;
    border-collapse: collapse;
    font-size: 0.74rem;
  }

  .svs-table thead th {
    position: sticky;
    top: 0;
    z-index: 10;
    background: #0f1a2e;
    color: #94a3b8;
    font-weight: 700;
    text-transform: uppercase;
    font-size: 0.68rem;
    letter-spacing: 0.4px;
    padding: 5px 8px;
    border: 1px solid var(--border-color, #1e293b);
    white-space: nowrap;
    text-align: left;
    user-select: none;
  }

  [data-theme="light"] .svs-table thead th {
    background: #f1f5f9;
    color: #475569;
    border-color: #cbd5e1;
  }

  .svs-table tbody tr {
    background: transparent;
    transition: background 0.05s ease;
  }

  .svs-table tbody tr:hover {
    background: rgba(255, 255, 255, 0.04);
  }

  [data-theme="light"] .svs-table tbody tr:hover {
    background: rgba(0, 0, 0, 0.03);
  }

  .svs-table tbody td {
    padding: 4px 8px;
    vertical-align: middle;
    border: 1px solid var(--border-color, #1e293b);
    color: var(--text-primary, #f1f5f9);
    white-space: nowrap;
    font-weight: 400;
    font-size: 0.74rem;
    line-height: 1.25;
  }

  [data-theme="light"] .svs-table tbody td {
    border-color: #cbd5e1;
  }

  /* Inputs y selects planos dentro de la tabla (apariencia de texto puro) */
  .table-input-plain {
    height: 20px;
    padding: 0 4px;
    font-size: 0.73rem;
    border: 1px solid transparent;
    background: transparent;
    color: inherit;
    outline: none;
    box-sizing: border-box;
    border-radius: 2px;
  }

  .table-input-plain:hover,
  .table-input-plain:focus {
    border-color: var(--border-color, #334155);
    background: var(--bg-body, #0a101d);
  }

  .table-select-plain {
    height: 20px;
    padding: 0 14px 0 4px;
    font-size: 0.72rem;
    border: 1px solid transparent;
    background-color: transparent;
    color: inherit;
    outline: none;
    appearance: none;
    -webkit-appearance: none;
    background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%2394a3b8' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M2 5l6 6 6-6'/%3e%3c/svg%3e");
    background-repeat: no-repeat;
    background-position: right 3px center;
    background-size: 7px 5px;
    cursor: pointer;
    box-sizing: border-box;
    border-radius: 2px;
  }

  .table-select-plain:hover,
  .table-select-plain:focus {
    border-color: var(--border-color, #334155);
    background-color: var(--bg-body, #0a101d);
  }

  /* BOTÓN ENVIAR: VERDE EN MODO OSCURO */
  .btn-notificar-toggle {
    height: 20px;
    padding: 0 6px;
    font-size: 0.68rem;
    font-weight: 700;
    border-radius: 2px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
    cursor: pointer;
    white-space: nowrap;
    text-decoration: none;
    background: #10b981 !important;
    color: #ffffff !important;
    border: 1px solid #059669 !important;
    transition: all 0.1s ease;
  }

  .btn-notificar-toggle:hover {
    background: #059669 !important;
    border-color: #047857 !important;
  }

  .btn-notificar-toggle.is-notificado {
    background: #047857 !important;
    color: #ffffff !important;
    border-color: #065f46 !important;
  }

  /* Pie Informativo */
  .svs-pagination-wrapper {
    padding: 3px 8px;
    background: #0f1a2e;
    border-top: 1px solid var(--border-color, #1e293b);
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.70rem;
    color: #94a3b8;
    flex-shrink: 0;
  }

  [data-theme="light"] .svs-pagination-wrapper {
    background: #f1f5f9;
    border-color: #cbd5e1;
    color: #64748b;
  }

  @media print {
    .no-print, .svs-header-card, .svs-stat-grid, .svs-filter-card, .svs-pagination-wrapper {
      display: none !important;
    }
    .svs-table-container {
      border: none !important;
    }
    .svs-table-scroll {
      overflow: visible !important;
    }
  }
</style>
@endpush

@section('content')
<div id="notificacion-svs-container" style="height: 100%; display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; overflow: hidden;">
    @include('informes.notificacion_svs_content')
</div>
@endsection

@push('scripts')
<script>
    $(document).ready(function () {
        // 1. Manejador AJAX para Filtros
        $(document).on('change', '.ajax-filter-svs', function () {
            ejecutarFiltroAjax();
        });

        $(document).on('click', '#btn-refresh-report', function () {
            ejecutarFiltroAjax();
        });

        var searchTimer = null;
        $(document).on('input', 'input[name="search"]', function () {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(function () {
                ejecutarFiltroAjax();
            }, 350);
        });

        function ejecutarFiltroAjax() {
            let formData = $('#filter-form-svs').serialize();
            let url = "{{ route('informes.notificacion_svs') }}?" + formData;

            $('#notificacion-svs-container').css('opacity', '0.5');

            $.ajax({
                url: url,
                type: 'GET',
                headers: { 'X-Requested-With': 'XMLHttpRequest' },
                success: function (html) {
                    $('#notificacion-svs-container').html(html).css('opacity', '1');
                },
                error: function () {
                    $('#notificacion-svs-container').css('opacity', '1');
                    Swal.fire({
                        icon: 'error',
                        title: 'Error de Carga',
                        text: 'No se pudo actualizar la tabla de notificaciones SNVS.'
                    });
                }
            });
        }

        // 2. Cambio de enfermedad SVS
        $(document).on('change', '.svs-disease-select', function () {
            let select = $(this);
            $.post("{{ route('informes.notificacion_svs.update_disease') }}", {
                _token: "{{ csrf_token() }}",
                informe_id: select.data('informe-id'),
                enfermedad_svs: select.val()
            });
        });

        // 3. Toggle Notificado / Enviar
        window.toggleEstadoNotificacion = function (btnEl, informeId) {
            let btn = $(btnEl);
            let currentStatus = btn.hasClass('is-notificado');
            let newStatus = !currentStatus;

            // Feedback visual instantáneo
            if (newStatus) {
                btn.removeClass('is-pendiente').addClass('is-notificado').html('<i class="bi bi-check-circle-fill"></i> Enviado');
            } else {
                btn.removeClass('is-notificado').addClass('is-pendiente').html('<i class="bi bi-send"></i> Enviar');
            }

            $.post("{{ route('informes.notificacion_svs.toggle_notificado') }}", {
                _token: "{{ csrf_token() }}",
                informe_id: informeId,
                notificado: newStatus
            }).fail(function () {
                // Revertir si hay error
                if (currentStatus) {
                    btn.removeClass('is-pendiente').addClass('is-notificado').html('<i class="bi bi-check-circle-fill"></i> Enviado');
                } else {
                    btn.removeClass('is-notificado').addClass('is-pendiente').html('<i class="bi bi-send"></i> Enviar');
                }
            });
        };

        // 4. Edición inline de teléfono
        $(document).on('click', '.inline-edit-tel-wrap .inline-edit-tel-disp', function (e) {
            e.stopPropagation();
            let wrap = $(this).closest('.inline-edit-tel-wrap');
            let disp = wrap.find('.inline-edit-tel-disp');
            let input = wrap.find('.inline-edit-tel-input');

            disp.addClass('d-none');
            input.removeClass('d-none').focus().select();
        });

        $(document).on('blur', '.inline-edit-tel-input', function () {
            guardarTelefonoInline($(this));
        });

        $(document).on('keydown', '.inline-edit-tel-input', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                $(this).blur();
            }
            if (e.key === 'Escape') {
                let wrap = $(this).closest('.inline-edit-tel-wrap');
                $(this).val(wrap.data('value')).addClass('d-none');
                wrap.find('.inline-edit-tel-disp').removeClass('d-none');
            }
        });

        function guardarTelefonoInline(inputEl) {
            let wrap = inputEl.closest('.inline-edit-tel-wrap');
            let disp = wrap.find('.inline-edit-tel-disp');
            let informeId = wrap.data('informe-id');
            let nuevoTel = inputEl.val().trim();

            if (nuevoTel === wrap.data('value')) {
                inputEl.addClass('d-none');
                disp.removeClass('d-none');
                return;
            }

            $.post("{{ route('informes.notificacion_svs.update_telefono') }}", {
                _token: "{{ csrf_token() }}",
                informe_id: informeId,
                telefono: nuevoTel
            }).done(function (res) {
                wrap.data('value', nuevoTel);
                disp.text(nuevoTel || '-').removeClass('d-none');
                inputEl.addClass('d-none');
            }).fail(function () {
                inputEl.val(wrap.data('value')).addClass('d-none');
                disp.removeClass('d-none');
            });
        }
    });

    // Formato de DNI en tiempo real
    function formatearDniFila(inputEl) {
        let value = inputEl.value.replace(/\D/g, '');
        let formatted = '';

        if (value.length > 0) formatted = value.substring(0, 4);
        if (value.length >= 5) formatted += '-' + value.substring(4, 8);
        if (value.length >= 9) formatted += '-' + value.substring(8, 13);

        inputEl.value = formatted;

        if (value.length === 13 && inputEl.dataset.lastSearched !== formatted) {
            inputEl.dataset.lastSearched = formatted;
            buscarPacienteEnFila(inputEl, $(inputEl).data('informe-id'));
        }
    }

    // Búsqueda AJAX ultra-rápida y guardado
    function buscarPacienteEnFila(inputOrBtn, informeId) {
        let row = $(inputOrBtn).closest('tr');
        let inputDni = row.find('.input-dni-row');
        let formatted = inputDni.val().trim();

        if (!formatted) return;

        let statusIcon = row.find('.btn-guardar-row i');
        statusIcon.removeClass('fa-save fa-check fa-exclamation-triangle text-success text-danger').addClass('fa-spinner fa-spin');

        $.ajax({
            url: "{{ route('informes.notificacion_svs.buscar_paciente') }}",
            type: 'POST',
            data: {
                _token: "{{ csrf_token() }}",
                identidad: formatted,
                informe_id: informeId,
                fecha_inicio_sintomas: row.find('.input-fecha-sintomas-row').val(),
                enfermedad_svs: row.find('.svs-disease-select').val()
            },
            success: function (res) {
                statusIcon.removeClass('fa-spinner fa-spin').addClass('fa-check text-success');
                if (res && (res.success || res.data)) {
                    let d = res.data || res;
                    if (d.nombre_completo) row.find('.cell-paciente').text(d.nombre_completo);
                    if (d.fecha_nacimiento) row.find('.cell-fecha-nac').text(d.fecha_nacimiento);
                    if (d.edad !== undefined && d.edad !== null) row.find('.cell-edad').text(d.edad);
                    if (d.sexo) row.find('.cell-sexo').text(d.sexo);
                    if (d.telefono) {
                        row.find('.cell-telefono .inline-edit-tel-disp').text(d.telefono);
                        row.find('.cell-telefono .inline-edit-tel-wrap').data('value', d.telefono);
                        row.find('.cell-telefono .inline-edit-tel-input').val(d.telefono);
                    }
                    if (d.colonia || d.direccion) row.find('.cell-direccion').text(d.colonia || d.direccion);
                }
                setTimeout(() => statusIcon.removeClass('fa-check text-success').addClass('fa-save'), 1500);
            },
            error: function () {
                statusIcon.removeClass('fa-spinner fa-spin').addClass('fa-exclamation-triangle text-danger');
                setTimeout(() => statusIcon.removeClass('fa-exclamation-triangle text-danger').addClass('fa-save'), 2000);
            }
        });
    }

    function guardarRegistroFila(btnEl, informeId) {
        buscarPacienteEnFila(btnEl, informeId);
    }

    function guardarFechaSintomasFila(inputEl, informeId) {
        let val = $(inputEl).val();
        $.post("{{ route('informes.notificacion_svs.update_disease') }}", {
            _token: "{{ csrf_token() }}",
            informe_id: informeId,
            fecha_inicio_sintomas: val
        });
    }
</script>
@endpush
