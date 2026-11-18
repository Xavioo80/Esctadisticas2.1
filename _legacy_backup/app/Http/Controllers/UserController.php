<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;

class UserController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        if (!Auth::check() || !Auth::user()->isAdmin()) {
            abort(403, 'Acceso denegado. Esta sección está reservada exclusivamente para Administradores.');
        }

        $users = User::orderBy('id', 'asc')->get();

        $availableEntornos = [
            'estadisticas' => [
                'id'    => 'estadisticas',
                'name'  => 'Estadísticas y Epidemiología',
                'port'  => '8000 / 8004',
                'badge' => 'primary',
                'icon'  => 'bi-bar-chart-fill',
                'desc'  => 'Atenciones AT-1, Morbilidad, Informes y Epidemiología.'
            ],
            'clubdm' => [
                'id'    => 'clubdm',
                'name'  => 'Club Diabetes & Crónicos (ClubDM)',
                'port'  => '8001',
                'badge' => 'success',
                'icon'  => 'bi-heart-pulse-fill',
                'desc'  => 'Pacientes Crónicos, Salud Mental, Inventario de Medicamentos.'
            ],
            'uta' => [
                'id'    => 'uta',
                'name'  => 'UTA / Vigilancia Geoespacial (GEOCIS)',
                'port'  => '8002',
                'badge' => 'warning',
                'icon'  => 'bi-geo-alt-fill',
                'desc'  => 'Vigilancia de Arbovirosis, Oviposturas y Mapas.'
            ],
            'esfam' => [
                'id'    => 'esfam',
                'name'  => 'ESFAM (Salud Familiar y Comunitaria)',
                'port'  => '8003',
                'badge' => 'info',
                'icon'  => 'bi-people-fill',
                'desc'  => 'Fichas Familiares, Evaluación de Riesgo y Hogares.'
            ],
        ];

        return view('admin.users.index', compact('users', 'availableEntornos'));
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        if (!Auth::check() || !Auth::user()->isAdmin()) {
            abort(403, 'No autorizado.');
        }

        $request->validate([
            'name'            => ['required', 'string', 'max:255'],
            'email'           => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:' . User::class],
            'password'        => ['required', 'confirmed', Rules\Password::defaults()],
            'role'            => ['required', 'in:administrador,analista'],
            'entornos'        => ['nullable', 'array'],
            'es_superusuario' => ['nullable'],
        ]);

        // Determinar el valor de entorno
        $entornoFinal = 'estadisticas';
        if ($request->filled('es_superusuario') && $request->input('es_superusuario') == '1') {
            $entornoFinal = 'superusuario';
        } elseif ($request->has('entornos') && is_array($request->input('entornos')) && count($request->input('entornos')) > 0) {
            $entornoFinal = implode(',', $request->input('entornos'));
        }

        User::create([
            'name'     => $request->name,
            'email'    => $request->email,
            'password' => Hash::make($request->password),
            'role'     => $request->role,
            'entorno'  => $entornoFinal,
        ]);

        return redirect()->route('admin.users.index')->with('success', "Usuario '{$request->name}' creado exitosamente.");
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $user)
    {
        if (!Auth::check() || !Auth::user()->isAdmin()) {
            abort(403, 'No autorizado.');
        }

        $request->validate([
            'name'            => ['required', 'string', 'max:255'],
            'email'           => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email,' . $user->id],
            'role'            => ['required', 'in:administrador,analista'],
            'entornos'        => ['nullable', 'array'],
            'es_superusuario' => ['nullable'],
        ]);

        // Determinar el valor de entorno
        $entornoFinal = 'estadisticas';
        if ($request->filled('es_superusuario') && $request->input('es_superusuario') == '1') {
            $entornoFinal = 'superusuario';
        } elseif ($request->has('entornos') && is_array($request->input('entornos')) && count($request->input('entornos')) > 0) {
            $entornoFinal = implode(',', $request->input('entornos'));
        }

        $userData = [
            'name'    => $request->name,
            'email'   => $request->email,
            'role'    => $request->role,
            'entorno' => $entornoFinal,
        ];

        if ($request->filled('password')) {
            $request->validate([
                'password' => ['confirmed', Rules\Password::defaults()],
            ]);
            $userData['password'] = Hash::make($request->password);
        }

        $user->update($userData);

        return redirect()->route('admin.users.index')->with('success', "Usuario '{$user->name}' actualizado correctamente.");
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $user)
    {
        if (!Auth::check() || !Auth::user()->isAdmin()) {
            abort(403, 'No autorizado.');
        }

        if ($user->id === auth()->id()) {
            return redirect()->route('admin.users.index')->with('error', 'No puedes eliminar tu propia cuenta mientras estás en sesión activa.');
        }

        $nombre = $user->name;
        $user->delete();

        return redirect()->route('admin.users.index')->with('success', "Usuario '{$nombre}' eliminado correctamente.");
    }
}
