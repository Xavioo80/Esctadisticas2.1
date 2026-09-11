    <div class="filter-container no-print" style="padding: 0.45rem 0.85rem; background: var(--bg-surface); border-bottom: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; gap: 0.65rem; flex-wrap: nowrap; flex-shrink: 0;">
        <!-- 1. Título e Ícono Oficial (Sin subtítulo) -->
        <div style="display: flex; align-items: center; gap: 0.45rem; flex-shrink: 0; margin-right: 0.25rem;">
            <i class="bi bi-file-earmark-ruled text-primary" style="font-size: 1.15rem;"></i>
            <span style="font-size: 0.95rem; font-weight: 800; color: var(--text-primary); margin: 0; white-space: nowrap; letter-spacing: -0.01em;">
                Informe AT2-r RSM
            </span>
        </div>

        <div style="height: 20px; width: 1px; background: var(--border-color); flex-shrink: 0; margin: 0 2px;"></div>

        <form id="filter-form" action="{{ route('informes.at2r-rsm') }}" method="GET" class="flex flex-1 items-center gap-2 mb-0" style="margin: 0; flex: 1 1 0%; min-width: 0; flex-wrap: nowrap;">
            <div class="flex items-center gap-1.5">
                <div class="w-16">
                    <select name="ano" class="filter-select w-full ajax-filter">
                        @foreach($anos as $a)
                            <option value="{{ $a }}" {{ $a == $ano ? 'selected' : '' }}>{{ $a }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="w-24">
                    <select name="mes" class="filter-select w-full ajax-filter">
                        @foreach($meses as $m)
                            <option value="{{ $m }}" {{ $m == $mes ? 'selected' : '' }}>{{ $m }}</option>
                        @endforeach
                    </select>
                </div>
            </div>

            <div class="h-6 w-[1px] bg-slate-200 mx-1"></div>

            <div class="flex items-center gap-1.5 flex-1">
                <div class="w-28">
                    <select name="prof" class="filter-select w-full ajax-filter">
                        <option value="TODAS">PROFESIÓN</option>
                        @foreach($profesiones as $p)
                            <option value="{{ $p }}" {{ $p == $profFilter ? 'selected' : '' }}>{{ $p }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="flex-1 max-w-[180px]">
                    <select name="medico" class="filter-select w-full ajax-filter">
                        <option value="TODOS">MÉDICO</option>
                        @foreach($nombresMedicos as $nm)
                            <option value="{{ $nm }}" {{ $nm == $medicoFilter ? 'selected' : '' }}>{{ $nm }}</option>
                        @endforeach
                    </select>
                </div>
                <div class="w-24">
                    <select name="sexo" class="filter-select w-full ajax-filter">
                        <option value="AMBOS">SEXO</option>
                        <option value="M" {{ $sexoFilter == 'M' ? 'selected' : '' }}>MUJER</option>
                        <option value="H" {{ $sexoFilter == 'H' ? 'selected' : '' }}>HOMBRE</option>
                    </select>
                </div>
                <div class="w-24">
                    <select name="jornada" class="filter-select w-full ajax-filter">
                        <option value="TODAS">JORNADA</option>
                        @foreach($jornadas as $j)
                            <option value="{{ $j }}" {{ $j == $jornada ? 'selected' : '' }}>{{ $j }}</option>
                        @endforeach
                    </select>
                </div>
            </div>

            <div class="flex items-center gap-1.5 ml-auto">
                <button type="button" id="btn-refresh-report" class="btn-action-fullscreen" title="Actualizar datos"><i class="bi bi-arrow-clockwise"></i></button>
                <button type="button" onclick="toggleFullScreen()" class="btn-action-fullscreen" title="Pantalla Completa"><i class="bi bi-arrows-fullscreen" id="fullScreenIcon"></i></button>
                <button type="button" onclick="window.print()" class="btn-action-print" title="Imprimir"><i class="bi bi-printer"></i></button>
                <a href="{{ route('informes.at2r-rsm.export', request()->all()) }}" class="btn-action-excel" title="Exportar Excel">
                    <i class="bi bi-file-earmark-excel-fill"></i>
                </a>
            </div>
        </form>
    </div>

    <div class="flex-1 p-0 overflow-hidden relative">
        <div class="table-responsive h-full overflow-auto">
                <table class="table table-bordered table-sm text-center mb-0" id="at2rRsmTable">
                    <thead class="thead-premium sticky-top">
                        <tr class="bg-light">
                            <th rowspan="2" class="sticky-col-first align-middle " style="width: 400px; min-width: 400px;">CONCEPTO</th>
                            <th colspan="2" class="text-primary">ENFERMERA</th>
                            <th colspan="2" class="text-danger">MÉDICO</th>
                            <th rowspan="2" class="align-middle bg-primary-soft" style="width: 100px;">TOTAL</th>
                        </tr>
                        <tr>
                            <th style="width: 120px;">AUXILIARES</th>
                            <th style="width: 120px;">LICENCIADAS</th>
                            <th style="width: 120px;">GENERAL</th>
                            <th style="width: 120px;">ESPECIALISTA</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach($finalData as $row)
                            @if(isset($row['header']) && $row['header'])
                                <tr class="{{ $row['color'] }}">
                                    <td colspan="6" class="font-weight-bold text-center py-2" >{{ $row['label'] }}</td>
                                </tr>
                            @else
                                <tr class="{{ $row['color'] }}">
                                    <td class="sticky-col-first text-left pl-3 {{ $row['color'] ? '' : '' }}">
                                        {{ $row['label'] }}
                                    </td>
                                    <td>{{ $row['cols'][1] ?: '0' }}</td>
                                    <td>{{ $row['cols'][2] ?: '0' }}</td>
                                    <td>{{ $row['cols'][3] ?: '0' }}</td>
                                    <td>{{ $row['cols'][4] ?: '0' }}</td>
                                    <td class="font-weight-bold ">{{ $row['total'] ?: '0' }}</td>
                                </tr>
                            @endif
                        @endforeach
                    </tbody>
                </table>
            </div>
        </div>
    
