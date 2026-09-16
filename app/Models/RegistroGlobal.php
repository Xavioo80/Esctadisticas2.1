<?php

namespace App\Models;

use App\Enums\Sexo;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RegistroGlobal extends Model
{
    protected $table = 'registros_globales';
    public $timestamps = false;

    protected $fillable = [
        'ano',
        'mes',
        'numero',
        'cm',
        'medico',
        'user_id',
        'prof',
        'fecha',
        'se',
        'exp',
        'identidad',
        'nombre_paciente',
        'telefono',
        'fecha_nacimiento',
        'etnia',
        'sexo',
        'edad',
        'tipo',
        'rango',
        'rango_2',
        'rango_3',
        'rango_4',
        'rango_5',
        'cond',
        'cod_col',
        'colonia',
        'cod_1',
        'diagnostico_1',
        'cond_1',
        'sg',
        'cod_2',
        'diagnostico_2',
        'cond_2',
        'cod_3',
        'diagnostico_3',
        'cond_3',
        'cod_4',
        'diagnostico_4',
        'cond_4',
        'cod_5',
        'diagnostico_5',
        'cond_5',
        'cod_6',
        'diagnostico_6',
        'cond_6',
        'cod_7',
        'diagnostico_7',
        'cond_7',
        'cod_8', 'diagnostico_8', 'cond_8',
        'cod_9', 'diagnostico_9', 'cond_9',
        'cod_10', 'diagnostico_10', 'cond_10',
        'cod_11', 'diagnostico_11', 'cond_11',
        'cod_12', 'diagnostico_12', 'cond_12',
        'cod_13', 'diagnostico_13', 'cond_13',
        'cod_14', 'diagnostico_14', 'cond_14',
        'cod_15', 'diagnostico_15', 'cond_15',
        'cod_16', 'diagnostico_16', 'cond_16',
        'cod_17', 'diagnostico_17', 'cond_17',
        'cod_18', 'diagnostico_18', 'cond_18',
        'cod_19', 'diagnostico_19', 'cond_19',
        'cod_20', 'diagnostico_20', 'cond_20',
        'referido_a',
        'referido_de',
        'pg_emb',
        'jornada',
        'sm',
        'sg2'
    ];

    protected $casts = [
        'ano' => 'integer',
        'edad' => 'integer',
        'se' => 'integer',
    ];

    /**
     * Serializar fecha a formato d-m-Y para JSON
     */
    protected function serializeDate(\DateTimeInterface $date)
    {
        return $date->format('d-m-Y');
    }

    public function setFechaAttribute($value)
    {
        if (empty($value)) {
            $this->attributes['fecha'] = null;
            return;
        }
        try {
            if (is_string($value) && str_contains($value, '/')) {
                $p = explode('/', $value);
                if (count($p) === 3) {
                    $this->attributes['fecha'] = sprintf('%04d-%02d-%02d', (int)$p[2], (int)$p[1], (int)$p[0]);
                    return;
                }
            }
            $this->attributes['fecha'] = \Carbon\Carbon::parse($value)->format('Y-m-d');
        } catch (\Throwable $e) {
            $this->attributes['fecha'] = null;
        }
    }

    public function setFechaNacimientoAttribute($value)
    {
        if (empty($value)) {
            $this->attributes['fecha_nacimiento'] = null;
            return;
        }
        try {
            if (is_string($value) && str_contains($value, '/')) {
                $p = explode('/', $value);
                if (count($p) === 3) {
                    $this->attributes['fecha_nacimiento'] = sprintf('%04d-%02d-%02d', (int)$p[2], (int)$p[1], (int)$p[0]);
                    return;
                }
            }
            $this->attributes['fecha_nacimiento'] = \Carbon\Carbon::parse($value)->format('Y-m-d');
        } catch (\Throwable $e) {
            $this->attributes['fecha_nacimiento'] = null;
        }
    }

    public function setAttribute($key, $value)
    {
        $excludedFields = ['fecha', 'fecha_nacimiento', 'created_at', 'updated_at', 'id', 'ano', 'edad', 'numero', 'se'];

        if (is_string($value) && !in_array($key, $excludedFields) && $value !== null) {
            $value = mb_strtoupper($value, 'UTF-8');
        }

        return parent::setAttribute($key, $value);
    }

    /**
     * Get the user that created this record.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopePorPeriodo($query, int $ano, ?string $mes = null)
    {
        $query->where('ano', $ano);
        if ($mes)
            $query->where('mes', $mes);
        return $query;
    }

    public function scopeConDiagnosticos($query)
    {
        return $query->where(function ($q) {
            for ($i = 1; $i <= 20; $i++) {
                $q->orWhereNotNull("cod_{$i}")
                    ->orWhereNotNull("diagnostico_{$i}");
            }
        });
    }

    public function scopeRecientes($query, int $limit = 100)
    {
        return $query->orderBy('fecha', 'desc')->limit($limit);
    }
}
