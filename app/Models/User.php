<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'entorno',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === 'administrador' || $this->isSuperUsuario();
    }

    public function isSuperUsuario(): bool
    {
        return $this->entorno === 'superusuario' 
            || $this->email === 'admin@admin.com' 
            || $this->email === 'admin@cissanmiguel.cl';
    }

    public function canAccessEntorno(?string $entorno): bool
    {
        if (empty($entorno)) {
            return true;
        }

        if ($this->isSuperUsuario()) {
            return true;
        }

        $targetEntorno = strtolower(trim($entorno));
        $rawEntornos   = strtolower(trim($this->entorno ?? 'estadisticas'));
        $userEntornos  = array_map('trim', explode(',', $rawEntornos));

        return in_array($targetEntorno, $userEntornos, true) 
            || in_array('*', $userEntornos, true) 
            || in_array('todos', $userEntornos, true)
            || in_array('superusuario', $userEntornos, true);
    }

    public function getEntornoNombre(): string
    {
        if ($this->isSuperUsuario()) {
            return 'Superusuario (Todos los entornos)';
        }

        $rawEntornos  = strtolower(trim($this->entorno ?? 'estadisticas'));
        $entornosList = array_map('trim', explode(',', $rawEntornos));

        $nombres = [
            'superusuario' => 'Superusuario (Todos los entornos)',
            'todos'        => 'Todos los entornos',
            '*'            => 'Todos los entornos',
            'estadisticas' => 'Estadísticas y Epidemiología',
            'uta'          => 'UTA (GEOCIS)',
            'esfam'        => 'ESFAM (Salud Familiar)',
            'clubdm'       => 'Clubdm (Diabetes & Crónicos)',
        ];

        $formateados = array_map(fn($e) => $nombres[$e] ?? ucfirst($e), $entornosList);
        return implode(', ', array_unique($formateados));
    }
}
