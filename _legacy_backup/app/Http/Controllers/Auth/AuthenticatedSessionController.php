<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\View\View;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(Request $request): View|RedirectResponse
    {
        // Si ya está autenticado pero accede a /login sin parámetros, cerramos sesión para permitir elegir entorno limpio
        if (Auth::check() && $request->has('logout')) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }
        return view('auth.login');
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): JsonResponse|RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        $targetEntorno = strtolower(trim($request->input('entorno', 'estadisticas')));
        $host = $request->getHost(); // e.g., "192.168.0.74" or "localhost"

        $redirectUrl = match ($targetEntorno) {
            'uta'    => "http://{$host}:8002",
            'esfam'  => "http://{$host}:8003",
            'clubdm' => "http://{$host}:8001",
            default  => route('dashboard'),
        };

        if ($request->expectsJson() || $request->ajax()) {
            return response()->json([
                'success'   => true,
                'redirect'  => $redirectUrl,
                'entorno'   => $targetEntorno,
                'video_url' => asset('img/Videos/Entrada logo.mp4'),
                'user'      => Auth::user()->name,
            ]);
        }

        return redirect()->away($redirectUrl);
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}
