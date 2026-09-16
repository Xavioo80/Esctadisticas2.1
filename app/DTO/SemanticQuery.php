<?php

namespace App\DTO;

/**
 * Contenedor de Intenciones Clínicas y Estadísticas Normalizadas (Semantic Query DTO)
 *
 * Representa la consulta del usuario traducida semánticamente a un formato estructurado
 * y estandarizado, libre de errores ortográficos, lenguaje coloquial o ambigüedades.
 */
class SemanticQuery
{
    /** @var string Tipo de intención/consulta (ej: 'patologia_por_mes', 'dengue_desglose', 'hora_medico', etc.) */
    public string $intencion = 'desconocido';

    /** @var string|null Patología estandarizada oficial (ej: 'RESFRIADO COMUN', 'DENGUE', 'DIARREA') */
    public ?string $patologia = null;

    /** @var array<string> Lista de patologías para multiconsultas */
    public array $patologias = [];

    /** @var string|null Código CIE-10 o código interno (ej: '52', '330', '331', '332') */
    public ?string $codigo_cie10 = null;

    /** @var array<string> Lista de códigos CIE-10 para multiconsultas */
    public array $codigos_cie10 = [];

    /** @var int|null Año numérico consultado (ej: 2026) */
    public ?int $ano = null;

    /** @var array<int> Lista de años para multiconsultas */
    public array $anos = [];

    /** @var string|null Nombre de mes estandarizado en mayúsculas (ej: 'JUNIO', 'MAYO') */
    public ?string $mes = null;

    /** @var array<string> Lista de meses para multiconsultas */
    public array $meses = [];

    /** @var int|null Número de mes del 1 al 12 */
    public ?int $mes_numero = null;

    /** @var int|null Semana epidemiológica (1-53) */
    public ?int $semana = null;

    /** @var array<int> Lista de semanas para multiconsultas */
    public array $semanas = [];

    /** @var string|null Nombre del médico o profesional filtrado */
    public ?string $medico = null;

    /** @var array<string> Lista de médicos para multiconsultas */
    public array $medicos = [];

    /** @var string|null Colonia, barrio o comunidad consultada */
    public ?string $colonia = null;

    /** @var array<string> Lista de colonias para multiconsultas */
    public array $colonias = [];

    /** @var int Límite de resultados para rankings/top consultas */
    public int $limite = 10;

    /** @var string|null Tipo de regla condicional estilo Excel ('mayor_que', 'menor_que', 'entre', 'igual_a', 'top_n', 'bottom_n', 'top_porcentaje', 'bottom_porcentaje', 'por_encima_promedio', 'por_debajo_promedio', 'texto_contiene') */
    public ?string $regla_tipo = null;

    /** @var float|null Primer valor para la regla condicional */
    public ?float $regla_valor_1 = null;

    /** @var float|null Segundo valor para reglas de rango ('entre') */
    public ?float $regla_valor_2 = null;

    /** @var string Campo evaluado en la condición ('total', 'nuevos', 'subsiguientes', 'mujeres', 'hombres') */
    public string $regla_campo = 'total';

    /** @var string|null Texto para reglas de coincidencia textual */
    public ?string $regla_texto = null;

    /** @var string Dirección de ordenación ('desc' o 'asc') */
    public string $orden = 'desc';

    /** @var string|null Jornada laboral ('MATUTINA', 'VESPERTINA', 'FIN DE SEMANA') */
    public ?string $jornada = null;

    /** @var string|null Sexo ('M' o 'H') */
    public ?string $sexo = null;

    /** @var string|null Condición general o diagnóstico ('N' = Nuevo, 'S' = Subsiguiente) */
    public ?string $condicion = null;

    /** @var string|null Grupo de edad o población ('menores_de_5', 'menores_de_1', 'adulto_mayor', 'embarazadas') */
    public ?string $grupo_edad = null;

    /** @var bool Solicita desglose por rangos de edad en las tablas */
    public bool $desglose_por_edad = false;

    /** @var int|null Edad mínima en años */
    public ?int $edad_min = null;

    /** @var int|null Edad máxima en años */
    public ?int $edad_max = null;

    /** @var string|null Búsqueda de paciente (DNI, Expediente o Nombre) */
    public ?string $busqueda_paciente = null;

    /** @var string Alcance de la consulta ('INDIVIDUAL' para un solo médico/entidad, 'GLOBAL' para todos) */
    public string $scope = 'GLOBAL';

    /** @var string Formato requerido ('tabla', 'resumen', 'excel') */
    public string $formato = 'tabla';

    /** @var bool Indica si el usuario solicitó expresamente gráficos */
    public bool $solicita_grafico = false;

    /** @var bool Indica si el usuario solicitó expresamente exportación o descarga de Excel */
    public bool $solicita_excel = false;

    /** @var bool Indica si la consulta hereda el contexto de la pregunta anterior */
    public bool $es_continuacion_hilo = false;

    /** @var string Explicación humana de lo que el motor entendió */
    public string $explicacion = '';

    /** @var float Nivel de confianza semántica (0.0 a 1.0) */
    public float $confianza = 1.0;

    /**
     * Crear DTO desde un arreglo asociativo
     */
    public static function fromArray(array $data): self
    {
        $dto = new self();
        foreach ($data as $key => $value) {
            if (property_exists($dto, $key)) {
                $dto->{$key} = $value;
            }
        }
        return $dto;
    }

    /**
     * Convertir DTO a arreglo asociativo
     */
    public function toArray(): array
    {
        return get_object_vars($this);
    }
}
