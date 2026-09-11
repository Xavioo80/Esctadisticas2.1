@if(isset($dataByJornada) && ($jornada === 'TOTAL JORNADAS' || $jornada === 'TOTAL MD Y SS' || $jornada === 'TODAS LAS JORNADAS'))
    @php
        $grandTotals = [
            'acuerdo' => 0,
            'contrato' => 0,
            'm_general' => 0,
            'm_especialista' => 0,
            'hrs_tadas' => 0,
            'dia_cont' => 0,
            'dia_cump' => 0,
            'hr_cont' => 0,
            'hr_cump' => 0,
            'prog' => 0,
            'repr' => 0,
            'atend' => 0,
            'hsc_comp' => 0,
            'hsc_esfam' => 0,
            'hsc_prom' => 0,
            'hsc_cong' => 0,
            'hsc_campo' => 0,
            'hsc_asam' => 0,
            'hsc_citas' => 0,
            'hsc_ord' => 0,
            'hsc_profil' => 0,
            'hsc_pers' => 0
        ];
    @endphp
    <tbody>
        @foreach($dataByJornada as $jorName => $jorData)
            @php
                $jTotals = [
                    'acuerdo' => 0,
                    'contrato' => 0,
                    'm_general' => 0,
                    'm_especialista' => 0,
                    'hrs_tadas' => 0,
                    'dia_cont' => 0,
                    'dia_cump' => 0,
                    'hr_cont' => 0,
                    'hr_cump' => 0,
                    'prog' => 0,
                    'repr' => 0,
                    'atend' => 0,
                    'hsc_comp' => 0,
                    'hsc_esfam' => 0,
                    'hsc_prom' => 0,
                    'hsc_cong' => 0,
                    'hsc_campo' => 0,
                    'hsc_asam' => 0,
                    'hsc_citas' => 0,
                    'hsc_ord' => 0,
                    'hsc_profil' => 0,
                    'hsc_pers' => 0
                ];
                foreach ($jorData as $row) {
                    $medicoRecord = $row['medico'];
                    $nomina = strtoupper($medicoRecord->NOMINA ?? '');
                    $modalidad = strtoupper($medicoRecord->MODALIDAD ?? '');
                    $especialidad = trim(strtoupper($medicoRecord->ESPECIALIDAD ?? ''));
                    $nombre = strtoupper($medicoRecord->NOM_MED ?? '');
                    $obs = strtoupper($medicoRecord->observaciones ?? '');

                    $isONG = (!empty($row['is_ong']) || !empty($medicoRecord->es_ong) || str_contains($modalidad, 'ONG') || str_contains($nomina, 'ONG') || str_contains($modalidad, 'TEMPORAL') || str_contains($nomina, 'TEMPORAL') || str_contains($nombre, 'MEDICOS SIN FRONTERAS') || str_contains($nombre, 'UNITEC') || str_contains($nombre, 'TEMPORAL') || str_contains($nombre, 'ONG') || str_contains($obs, 'MEDICOS SIN FRONTERAS') || str_contains($obs, 'UNITEC') || str_contains($obs, 'TEMPORAL'));

                    $isSS = (str_contains($nomina, 'SOCIAL') || str_contains($modalidad, 'SOCIAL') || str_contains($especialidad, 'SOCIAL'));
                    $isAcuerdo = (!$isONG && !$isSS && (str_contains($nomina, 'ACUERDO') || str_contains($nomina, 'PERMANENTE') || str_contains($modalidad, 'ACUERDO') || str_contains($modalidad, 'PERMANENTE')));
                    $isContrato = (!$isONG && ($isSS || str_contains($nomina, 'CONTRATO') || str_contains($nomina, 'INTERINATO') || str_contains($modalidad, 'CONTRATO') || str_contains($modalidad, 'INTERINATO') || (!$isAcuerdo && ($nomina != '' || $modalidad != ''))));

                    $isEspecialista = (!$isONG && $especialidad !== '' && $especialidad !== 'MEDICO GENERAL' && $especialidad !== 'MÉDICO GENERAL' && !$isSS);
                    $isGeneral = (!$isONG && !$isEspecialista);

                    if ($isAcuerdo)
                        $jTotals['acuerdo']++;
                    if ($isContrato)
                        $jTotals['contrato']++;
                    if ($isGeneral)
                        $jTotals['m_general']++;
                    if ($isEspecialista)
                        $jTotals['m_especialista']++;

                    $jTotals['hrs_tadas'] += $row['horasPorDia'];
                    $jTotals['dia_cont'] += $row['diasContratados'];
                    $jTotals['dia_cump'] += $row['diasCumplidos'];
                    $jTotals['hr_cont'] += $row['horasContratadasMes'];
                    $jTotals['hr_cump'] += $row['horasCumplidas'];
                    $jTotals['prog'] += $row['prog'];
                    $jTotals['repr'] += $row['repr'];
                    $jTotals['atend'] += $row['atenciones'];

                    if (!$isONG) {
                        $h = $row['hsc'] ?? null;
                        $jTotals['hsc_comp'] += $h ? round((float) ($h->compensatorio ?? 0)) : 0;
                        $jTotals['hsc_esfam'] += $h ? round((float) ($h->esfam ?? 0)) : 0;
                        $jTotals['hsc_prom'] += $h ? round((float) ($h->promocion ?? 0)) : 0;
                        $jTotals['hsc_cong'] += $h ? round((float) ($h->congresos_medicos ?? 0)) : 0;
                        $jTotals['hsc_campo'] += $h ? round((float) ($h->trabajo_campo ?? 0)) : 0;
                        $jTotals['hsc_asam'] += $h ? round((float) ($h->convocatoria_general ?? 0)) : 0;
                        $jTotals['hsc_citas'] += $h ? round((float) ($h->incapacidad ?? 0) + (float) ($h->cita_ihss ?? 0)) : 0;
                        $jTotals['hsc_ord'] += $h ? round((float) ($h->vacaciones_ordinarias ?? 0)) : 0;
                        $jTotals['hsc_profil'] += $h ? round((float) ($h->descanso_profilactico ?? 0)) : 0;
                        $jTotals['hsc_pers'] += $h ? round((float) ($h->permiso_personal ?? 0)) : 0;
                    }
                }

                foreach ($jTotals as $k => $v)
                    $grandTotals[$k] += $v;
            @endphp
            <tr>
                <td class="border-black sticky-col-1">
                    {{ $loop->iteration }}
                </td>
                <td class="border-black text-left font-weight-bold sticky-col-2" style="padding-left: 10px;">
                    {{ (str_starts_with($jorName, 'TOTAL') || str_starts_with($jorName, 'JORNADA')) ? 'TOTAL ' . $jorName : 'TOTAL JORNADA ' . $jorName }}
                </td>
                <td class="border-black">{{ round($jTotals['acuerdo']) }}</td>
                <td class="border-black">{{ round($jTotals['contrato']) }}</td>
                <td class="border-black">{{ round($jTotals['m_general']) }}</td>
                <td class="border-black">{{ round($jTotals['m_especialista']) }}</td>
                <td class="border-black">{{ round($jTotals['hrs_tadas']) }}</td>
                <td class="border-black">{{ round($jTotals['dia_cont']) }}</td>
                <td class="border-black font-weight-bold">{{ round($jTotals['dia_cump']) }}</td>
                <td class="border-black">{{ round($jTotals['hr_cont']) }}</td>
                <td class="border-black font-weight-bold">{{ round($jTotals['hr_cump']) }}</td>
                <td class="border-black">{{ round($jTotals['prog']) }}</td>
                <td class="border-black font-weight-bold">{{ round($jTotals['repr']) }}</td>
                <td class="border-black font-weight-bold">{{ round($jTotals['atend']) }}</td>
                <td class="border-black font-weight-bold">
                    @php $p = $jTotals['repr'] > 0 ? ($jTotals['atend'] / $jTotals['repr'] * 100) : 0; @endphp
                    {{ number_format($p, 0) }}%
                </td>
                <td class="border-black middle">{{ round($jTotals['hsc_comp']) > 0 ? round($jTotals['hsc_comp']) : '0' }}</td>
                <td class="border-black middle">{{ round($jTotals['hsc_esfam']) > 0 ? round($jTotals['hsc_esfam']) : '0' }}</td>
                <td class="border-black middle">{{ round($jTotals['hsc_prom']) > 0 ? round($jTotals['hsc_prom']) : '0' }}</td>
                <td class="border-black middle">{{ round($jTotals['hsc_cong']) > 0 ? round($jTotals['hsc_cong']) : '0' }}</td>
                <td class="border-black middle">{{ round($jTotals['hsc_campo']) > 0 ? round($jTotals['hsc_campo']) : '0' }}</td>
                <td class="border-black middle">{{ round($jTotals['hsc_asam']) > 0 ? round($jTotals['hsc_asam']) : '0' }}</td>
                <td class="border-black middle">{{ round($jTotals['hsc_citas']) > 0 ? round($jTotals['hsc_citas']) : '0' }}</td>
                <td class="border-black middle">{{ round($jTotals['hsc_ord']) > 0 ? round($jTotals['hsc_ord']) : '0' }}</td>
                <td class="border-black middle">{{ round($jTotals['hsc_profil']) > 0 ? round($jTotals['hsc_profil']) : '0' }}
                </td>
                <td class="border-black middle">{{ round($jTotals['hsc_pers']) > 0 ? round($jTotals['hsc_pers']) : '0' }}</td>
                <td class="border-black no-print"></td>
            </tr>
        @endforeach
    </tbody>
    <tfoot class="font-weight-bold tfoot-dark">
        <tr>
            <td colspan="2" class="border-black text-left sticky-col-footer" style="text-align: left !important; padding-left: 10px !important;">
                {{ $jornada === 'TOTAL MD Y SS' ? 'TOTAL GENERAL (MD + SS)' : 'TOTAL REGIONAL (TODAS LAS JORNADAS)' }}
            </td>
            <td class="border-black">{{ round($grandTotals['acuerdo']) }}</td>
            <td class="border-black">{{ round($grandTotals['contrato']) }}</td>
            <td class="border-black">{{ round($grandTotals['m_general']) }}</td>
            <td class="border-black">{{ round($grandTotals['m_especialista']) }}</td>
            <td class="border-black">{{ round($grandTotals['hrs_tadas']) }}</td>
            <td class="border-black">{{ round($grandTotals['dia_cont']) }}</td>
            <td class="border-black text-success">{{ round($grandTotals['dia_cump']) }}</td>
            <td class="border-black">{{ round($grandTotals['hr_cont']) }}</td>
            <td class="border-black text-success">{{ round($grandTotals['hr_cump']) }}</td>
            <td class="border-black">{{ round($grandTotals['prog']) }}</td>
            <td class="border-black font-weight-bold">{{ round($grandTotals['repr']) }}</td>
            <td class="border-black font-weight-bold">{{ round($grandTotals['atend']) }}</td>
            <td class="border-black">
                @php $gp = $grandTotals['repr'] > 0 ? ($grandTotals['atend'] / $grandTotals['repr'] * 100) : 0; @endphp
                {{ number_format($gp, 0) }}%
            </td>
            <td class="border-black font-weight-bold">
                {{ round($grandTotals['hsc_comp']) > 0 ? round($grandTotals['hsc_comp']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($grandTotals['hsc_esfam']) > 0 ? round($grandTotals['hsc_esfam']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($grandTotals['hsc_prom']) > 0 ? round($grandTotals['hsc_prom']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($grandTotals['hsc_cong']) > 0 ? round($grandTotals['hsc_cong']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($grandTotals['hsc_campo']) > 0 ? round($grandTotals['hsc_campo']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($grandTotals['hsc_asam']) > 0 ? round($grandTotals['hsc_asam']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($grandTotals['hsc_citas']) > 0 ? round($grandTotals['hsc_citas']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($grandTotals['hsc_ord']) > 0 ? round($grandTotals['hsc_ord']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($grandTotals['hsc_profil']) > 0 ? round($grandTotals['hsc_profil']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($grandTotals['hsc_pers']) > 0 ? round($grandTotals['hsc_pers']) : '0' }}</td>
            <td class="border-black no-print"></td>
        </tr>
    </tfoot>
@else
    <tbody>
        @php
            $totals = [
                'acuerdo' => 0,
                'contrato' => 0,
                'm_general' => 0,
                'm_especialista' => 0,
                'hrs_tadas' => 0,
                'dia_cont' => 0,
                'dia_cump' => 0,
                'hr_cont' => 0,
                'hr_cump' => 0,
                'prog' => 0,
                'repr' => 0,
                'atend' => 0,
                'hsc_comp' => 0,
                'hsc_esfam' => 0,
                'hsc_prom' => 0,
                'hsc_cong' => 0,
                'hsc_campo' => 0,
                'hsc_asam' => 0,
                'hsc_citas' => 0,
                'hsc_ord' => 0,
                'hsc_profil' => 0,
                'hsc_pers' => 0
            ];
        @endphp
        @php
            $rowsCount = count($data);
            $remainingRows = $rowsCount == 0 ? 10 : 0;
        @endphp

        @foreach($data as $index => $row)
            @php
                $medicoRecord = $row['medico'];
                $nomina = strtoupper($medicoRecord->NOMINA ?? '');
                $modalidad = strtoupper($medicoRecord->MODALIDAD ?? '');
                $especialidad = trim(strtoupper($medicoRecord->ESPECIALIDAD ?? ''));
                $nombre = strtoupper($medicoRecord->NOM_MED ?? '');
                $obs = strtoupper($medicoRecord->observaciones ?? '');

                $isONG = (!empty($row['is_ong']) || !empty($medicoRecord->es_ong) || str_contains($modalidad, 'ONG') || str_contains($nomina, 'ONG') || str_contains($modalidad, 'TEMPORAL') || str_contains($nomina, 'TEMPORAL') || str_contains($nombre, 'MEDICOS SIN FRONTERAS') || str_contains($nombre, 'UNITEC') || str_contains($nombre, 'TEMPORAL') || str_contains($nombre, 'ONG') || str_contains($obs, 'MEDICOS SIN FRONTERAS') || str_contains($obs, 'UNITEC') || str_contains($obs, 'TEMPORAL'));

                $isSS = (str_contains($nomina, 'SOCIAL') || str_contains($modalidad, 'SOCIAL') || str_contains($especialidad, 'SOCIAL'));
                $isAcuerdo = (!$isONG && !$isSS && (str_contains($nomina, 'ACUERDO') || str_contains($nomina, 'PERMANENTE') || str_contains($modalidad, 'ACUERDO') || str_contains($modalidad, 'PERMANENTE')));
                $isContrato = (!$isONG && ($isSS || str_contains($nomina, 'CONTRATO') || str_contains($nomina, 'INTERINATO') || str_contains($modalidad, 'CONTRATO') || str_contains($modalidad, 'INTERINATO') || (!$isAcuerdo && ($nomina != '' || $modalidad != ''))));

                $isEspecialista = (!$isONG && $especialidad !== '' && $especialidad !== 'MEDICO GENERAL' && $especialidad !== 'MÉDICO GENERAL' && !$isSS);
                $isGeneral = (!$isONG && !$isEspecialista);

                if ($isAcuerdo)
                    $totals['acuerdo']++;
                if ($isContrato)
                    $totals['contrato']++;
                if ($isGeneral)
                    $totals['m_general']++;
                if ($isEspecialista)
                    $totals['m_especialista']++;

                $totals['hrs_tadas'] += $row['horasPorDia'];
                $totals['dia_cont'] += $row['diasContratados'];
                $totals['dia_cump'] += $row['diasCumplidos'];
                $totals['hr_cont'] += $row['horasContratadasMes'];
                $totals['hr_cump'] += $row['horasCumplidas'];
                $totals['prog'] += $row['prog'];
                $totals['repr'] += $row['repr'];
                $totals['atend'] += $row['atenciones'];

                $h = $row['hsc'] ?? null;
                $hsc_comp = $h ? round((float) ($h->compensatorio ?? 0)) : 0;
                $hsc_esfam = $h ? round((float) ($h->esfam ?? 0)) : 0;
                $hsc_prom = $h ? round((float) ($h->promocion ?? 0)) : 0;
                $hsc_cong = $h ? round((float) ($h->congresos_medicos ?? 0)) : 0;
                $hsc_campo = $h ? round((float) ($h->trabajo_campo ?? 0)) : 0;
                $hsc_asam = $h ? round((float) ($h->convocatoria_general ?? 0)) : 0;
                $hsc_citas = $h ? round((float) ($h->incapacidad ?? 0) + (float) ($h->cita_ihss ?? 0)) : 0;
                $hsc_ord = $h ? round((float) ($h->vacaciones_ordinarias ?? 0)) : 0;
                $hsc_profil = $h ? round((float) ($h->descanso_profilactico ?? 0)) : 0;
                $hsc_pers = $h ? round((float) ($h->permiso_personal ?? 0)) : 0;

                if (!$isONG) {
                    $totals['hsc_comp'] += $hsc_comp;
                    $totals['hsc_esfam'] += $hsc_esfam;
                    $totals['hsc_prom'] += $hsc_prom;
                    $totals['hsc_cong'] += $hsc_cong;
                    $totals['hsc_campo'] += $hsc_campo;
                    $totals['hsc_asam'] += $hsc_asam;
                    $totals['hsc_citas'] += $hsc_citas;
                    $totals['hsc_ord'] += $hsc_ord;
                    $totals['hsc_profil'] += $hsc_profil;
                    $totals['hsc_pers'] += $hsc_pers;
                }
            @endphp
            <tr style="height: auto;" class="medico-row {{ $isONG ? 'ong-row' : '' }}" data-medico-id="{{ $medicoRecord->id }}">
                <td class="border-black sticky-col-1">{{ $index + 1 }}</td>
                <td class="border-black text-left sticky-col-2" style="padding-left: 10px; padding-right: 5px;">
                    @php
                        $nombreLimpio = trim($medicoRecord->NOM_MED);
                        $prefijos = ['DR. ', 'DRA. ', 'DR ', 'DRA ', 'G.O. ', 'G.O ', 'GO. ', 'GO '];

                        $cambio = true;
                        while ($cambio) {
                            $cambio = false;
                            foreach ($prefijos as $prefijo) {
                                if (str_starts_with(strtoupper($nombreLimpio), $prefijo)) {
                                    $nombreLimpio = trim(substr($nombreLimpio, strlen($prefijo)));
                                    $cambio = true;
                                    break;
                                }
                            }
                        }
                    @endphp
                    {{ trim($nombreLimpio) }}
                </td>
                <td class="border-black middle {{ $isSS ? 'td-hatched' : '' }}">{{ $isONG || $isSS ? '-' : ($isAcuerdo ? 'X' : '-') }}
                </td>
                <td class="border-black middle">{{ $isONG ? '-' : ($isContrato ? 'X' : '-') }}</td>
                <td class="border-black middle">{{ $isONG ? '-' : ($isGeneral ? 'X' : '-') }}</td>
                <td class="border-black middle {{ $isSS ? 'td-hatched' : '' }}">
                    {{ $isONG || $isSS ? '-' : ($isEspecialista ? 'X' : '-') }}</td>
                <td class="border-black middle">
                    {{ $isONG ? '-' : ($row['horasPorDia'] > 0 ? round((float)$row['horasPorDia']) : '0') }}
                </td>
                <td class="border-black middle">
                    {{ $isONG ? '-' : ($row['diasContratados'] > 0 ? round((float)$row['diasContratados']) : '0') }}</td>
                <td class="border-black middle">
                    {{ $isONG ? '-' : ($row['diasCumplidos'] > 0 ? round((float)$row['diasCumplidos']) : '0') }}</td>
                <td class="border-black middle">
                    {{ $isONG ? '-' : ($row['horasContratadasMes'] > 0 ? round((float)$row['horasContratadasMes']) : '0') }}</td>
                <td class="border-black middle">
                    {{ $isONG ? '-' : ($row['horasCumplidas'] > 0 ? round((float)$row['horasCumplidas']) : '0') }}</td>
                <td class="border-black middle">{{ $isONG ? '-' : ($row['prog'] > 0 ? round((float)$row['prog']) : '0') }}</td>
                <td class="border-black middle font-weight-bold">
                    {{ $isONG ? '-' : ($row['repr'] > 0 ? round((float)$row['repr']) : '0') }}</td>
                <td class="border-black middle font-weight-bold text-primary">{{ round((float)$row['atenciones']) }}</td>
                <td class="border-black middle">
                    {{ $isONG ? '-' : ($row['rendimiento'] > 0 ? round($row['rendimiento']) . '%' : '0%') }}</td>
                <td class="border-black middle">{{ $isONG ? '-' : ($hsc_comp > 0 ? $hsc_comp : '0') }}</td>
                <td class="border-black middle">{{ $isONG ? '-' : ($hsc_esfam > 0 ? $hsc_esfam : '0') }}</td>
                <td class="border-black middle">{{ $isONG ? '-' : ($hsc_prom > 0 ? $hsc_prom : '0') }}</td>
                <td class="border-black middle">{{ $isONG ? '-' : ($hsc_cong > 0 ? $hsc_cong : '0') }}</td>
                <td class="border-black middle">{{ $isONG ? '-' : ($hsc_campo > 0 ? $hsc_campo : '0') }}</td>
                <td class="border-black middle">{{ $isONG ? '-' : ($hsc_asam > 0 ? $hsc_asam : '0') }}</td>
                <td class="border-black middle">{{ $isONG ? '-' : ($hsc_citas > 0 ? $hsc_citas : '0') }}</td>
                <td class="border-black middle {{ $isSS ? 'td-hatched' : '' }}">
                    {{ $isONG || $isSS ? '-' : ($hsc_ord > 0 ? $hsc_ord : '0') }}</td>
                <td class="border-black middle {{ $isSS ? 'td-hatched' : '' }}">
                    {{ $isONG || $isSS ? '-' : ($hsc_profil > 0 ? $hsc_profil : '0') }}</td>
                <td class="border-black middle">{{ $isONG ? '-' : ($hsc_pers > 0 ? $hsc_pers : '0') }}</td>
                <td class="border-black no-print middle">
                    @php
                        $atenciones = $row['atenciones'] ?? 0;
                        $prog = $row['prog'] ?? 0;
                        $pxh = $row['pacientesPorHour'] ?? 0;
                        $tdias = $totalDias ?? 0;
                        $dcont = $row['diasContratados'] ?? 0;
                        $hpd = $row['horasPorDia'] ?? 0;
                        $hcont = $row['horasContratadasMes'] ?? 0;
                        $nomMed = $medicoRecord->NOM_MED ?? '';
                        $medId = $medicoRecord->id ?? 0;
                    @endphp
                    <button type="button" class="btn-hsc-modal" data-medico-id="{{ $medId }}" data-medico-nombre="{{ $nomMed }}"
                        data-atendidos="{{ $atenciones }}" data-programados="{{ $prog }}" data-pxh="{{ $pxh }}"
                        data-total-dias="{{ $tdias }}" data-dias-cont="{{ $dcont }}" data-horas-dia="{{ $hpd }}"
                        data-horas-cont="{{ $hcont }}" data-is-ss="{{ $isSS ? 1 : 0 }}" onclick="openHscModal(this)"
                        title="Calcular y Registrar Horas Sin Consulta">
                        <i class="bi bi-calculator"></i>
                    </button>
                </td>
            </tr>
        @endforeach

        @php
            $minRows = max(24, $rowsCount);
        @endphp
        @for($i = $rowsCount + 1; $i <= $minRows; $i++)
            <tr class="empty-row">
                <td class="border-black sticky-col-1 text-center font-bold"
                    style="color: var(--text-muted); opacity: 0.6; font-size: 0.82rem;">{{ $i }}</td>
                <td class="border-black sticky-col-2">&nbsp;</td>
                <td
                    class="border-black middle {{ request()->routeIs('informes.hora-medico.servicio-social') ? 'td-hatched' : '' }}">
                    &nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td
                    class="border-black middle {{ request()->routeIs('informes.hora-medico.servicio-social') ? 'td-hatched' : '' }}">
                    &nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td
                    class="border-black middle {{ request()->routeIs('informes.hora-medico.servicio-social') ? 'td-hatched' : '' }}">
                    &nbsp;</td>
                <td
                    class="border-black middle {{ request()->routeIs('informes.hora-medico.servicio-social') ? 'td-hatched' : '' }}">
                    &nbsp;</td>
                <td class="border-black middle">&nbsp;</td>
                <td class="border-black no-print middle">&nbsp;</td>
            </tr>
        @endfor
    </tbody>
    <tfoot class="font-weight-bold tfoot-light">
        <tr>
            <td colspan="2" class="border-black text-left sticky-col-footer" style="text-align: left !important; padding-left: 10px !important;">TOTAL JORNADA {{ $jornada }}</td>
            <td class="border-black {{ request()->routeIs('informes.hora-medico.servicio-social') ? 'td-hatched' : '' }}">
                {{ request()->routeIs('informes.hora-medico.servicio-social') ? '-' : round($totals['acuerdo']) }}</td>
            <td class="border-black">{{ round($totals['contrato']) }}</td>
            <td class="border-black">{{ round($totals['m_general']) }}</td>
            <td class="border-black {{ request()->routeIs('informes.hora-medico.servicio-social') ? 'td-hatched' : '' }}">
                {{ request()->routeIs('informes.hora-medico.servicio-social') ? '-' : round($totals['m_especialista']) }}
            </td>
            <td class="border-black">{{ round($totals['hrs_tadas']) }}</td>
            <td class="border-black">{{ number_format($totals['dia_cont'], 0) }}</td>
            <td class="border-black">{{ round($totals['dia_cump']) }}</td>
            <td class="border-black">{{ number_format($totals['hr_cont'], 0) }}</td>
            <td class="border-black">{{ round($totals['hr_cump']) }}</td>
            <td class="border-black">{{ round($totals['prog']) }}</td>
            <td class="border-black font-weight-bold">{{ round($totals['repr']) }}</td>
            <td class="border-black font-weight-bold">{{ round($totals['atend']) }}</td>
            <td class="border-black">
                @php
                    $global_percent = $totals['repr'] > 0 ? ($totals['atend'] / $totals['repr'] * 100) : 0;
                @endphp
                {{ number_format($global_percent, 0) }}%
            </td>
            <td class="border-black font-weight-bold">
                {{ round($totals['hsc_comp']) > 0 ? round($totals['hsc_comp']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($totals['hsc_esfam']) > 0 ? round($totals['hsc_esfam']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($totals['hsc_prom']) > 0 ? round($totals['hsc_prom']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($totals['hsc_cong']) > 0 ? round($totals['hsc_cong']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($totals['hsc_campo']) > 0 ? round($totals['hsc_campo']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($totals['hsc_asam']) > 0 ? round($totals['hsc_asam']) : '0' }}</td>
            <td class="border-black font-weight-bold">
                {{ round($totals['hsc_citas']) > 0 ? round($totals['hsc_citas']) : '0' }}</td>
            <td
                class="border-black font-weight-bold {{ request()->routeIs('informes.hora-medico.servicio-social') ? 'td-hatched' : '' }}">
                {{ request()->routeIs('informes.hora-medico.servicio-social') ? '-' : (round($totals['hsc_ord']) > 0 ? round($totals['hsc_ord']) : '0') }}
            </td>
            <td
                class="border-black font-weight-bold {{ request()->routeIs('informes.hora-medico.servicio-social') ? 'td-hatched' : '' }}">
                {{ request()->routeIs('informes.hora-medico.servicio-social') ? '-' : (round($totals['hsc_profil']) > 0 ? round($totals['hsc_profil']) : '0') }}
            </td>
            <td class="border-black font-weight-bold">
                {{ round($totals['hsc_pers']) > 0 ? round($totals['hsc_pers']) : '0' }}</td>
            <td class="border-black no-print"></td>
        </tr>
    </tfoot>
@endif