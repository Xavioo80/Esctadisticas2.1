<?php

namespace App\Assistant\Enums;

enum IntentType: string
{
    case CONSULTAR_RENDIMIENTO = 'consultar_rendimiento';
    case CONSULTAR_ATENCIONES = 'consultar_atenciones';
    case CONSULTAR_MORBILIDAD = 'consultar_morbilidad';
    case CONSULTAR_TOP_DIAGNOSTICOS = 'consultar_top_diagnosticos';
    case CONSULTAR_HORA_MEDICO = 'consultar_hora_medico';
    case CONSULTAR_HSC = 'consultar_hsc';
    case CONSULTAR_INFORMES_AT1 = 'consultar_informes_at1';
    case CONSULTAR_PACIENTE = 'consultar_paciente';
    case CONSULTAR_INDICADORES = 'consultar_indicadores';
    case EXPORTAR_EXCEL = 'exportar_excel';
    case AYUDA = 'ayuda';
    case SALUDO = 'saludo';
    case ACLARAR = 'aclarar';
    case APRENDIZAJE_MEMORIA = 'aprendizaje_memoria';
    case ENTRENAR = 'entrenar';
    case DESCONOCIDO = 'desconocido';

    public function label(): string
    {
        return match($this) {
            self::CONSULTAR_RENDIMIENTO => 'Productividad y Rendimiento Médico',
            self::CONSULTAR_ATENCIONES => 'Consultas y Atenciones Médicas',
            self::CONSULTAR_MORBILIDAD => 'Morbilidad y Diagnósticos Clínicos',
            self::CONSULTAR_TOP_DIAGNOSTICOS => 'Top Causas de Morbilidad y Ranking de Diagnósticos',
            self::CONSULTAR_HORA_MEDICO => 'Horas Médico y Cumplimiento',
            self::CONSULTAR_HSC => 'Horas Sin Consulta (HSC)',
            self::CONSULTAR_INFORMES_AT1 => 'Registros Individuales Informes AT-1',
            self::CONSULTAR_PACIENTE => 'Búsqueda e Historial de Pacientes',
            self::CONSULTAR_INDICADORES => 'Indicadores y Metas Estadísticas',
            self::EXPORTAR_EXCEL => 'Exportación Directa a Excel',
            self::AYUDA => 'Ayuda y Orientación',
            self::SALUDO => 'Saludo o Despedida',
            self::ACLARAR => 'Solicitud de Aclaración',
            self::APRENDIZAJE_MEMORIA => 'Memoria de Aprendizaje Autónomo',
            self::ENTRENAR => 'Estudio de Entrenamiento y Mapeo Semántico',
            self::DESCONOCIDO => 'Consulta No Identificada',
        };
    }
}
