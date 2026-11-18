<?php

namespace App\Http\Controllers;

use App\Models\Colonia;
use Illuminate\Http\Request;

class ColoniaController extends Controller
{
    public function index(Request $request)
    {
        $colonias = Colonia::orderBy('COLONIA')->get();
        
        if ($request->ajax() || $request->wantsJson() || $request->input('format') === 'json') {
            return response()->json([
                'data' => $colonias,
                'colonias' => $colonias
            ]);
        }

        return view('colonias.index', compact('colonias'));
    }

    public function create()
    {
        return view('colonias.create');
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'COD_COL' => 'required|integer|unique:colonias,COD_COL',
                'COLONIA' => 'required|string|max:100'
            ]);

            $validated['COLONIA'] = strtoupper(trim($validated['COLONIA']));
            $colonia = Colonia::create($validated);

            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Colonia registrada exitosamente.',
                    'colonia' => $colonia,
                    'data' => $colonia
                ]);
            }

            return redirect()->route('colonias.index')
                ->with('success', 'Colonia creada exitosamente.');
        } catch (\Illuminate\Validation\ValidationException $e) {
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Error de validación: ' . implode(', ', $e->validator->errors()->all()),
                    'errors' => $e->validator->errors()
                ], 422);
            }
            return redirect()->back()->withErrors($e->validator)->withInput();
        } catch (\Exception $e) {
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Error al guardar la colonia: ' . $e->getMessage()
                ], 500);
            }
            return redirect()->back()->with('error', 'Error al guardar la colonia: ' . $e->getMessage())->withInput();
        }
    }

    public function show(Colonia $colonia)
    {
        if (request()->ajax() || request()->wantsJson()) {
            return response()->json(['success' => true, 'colonia' => $colonia, 'data' => $colonia]);
        }
        return view('colonias.show', compact('colonia'));
    }

    public function edit(Colonia $colonia)
    {
        if (request()->ajax() || request()->wantsJson()) {
            return response()->json(['success' => true, 'colonia' => $colonia, 'data' => $colonia]);
        }
        return view('colonias.edit', compact('colonia'));
    }

    public function update(Request $request, Colonia $colonia)
    {
        try {
            $validated = $request->validate([
                'COD_COL' => 'required|integer|unique:colonias,COD_COL,' . $colonia->id,
                'COLONIA' => 'required|string|max:100'
            ]);

            $validated['COLONIA'] = strtoupper(trim($validated['COLONIA']));
            $colonia->update($validated);

            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Colonia actualizada exitosamente.',
                    'colonia' => $colonia,
                    'data' => $colonia
                ]);
            }

            return redirect()->route('colonias.index')
                ->with('success', 'Colonia actualizada exitosamente.');
        } catch (\Illuminate\Validation\ValidationException $e) {
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Error de validación: ' . implode(', ', $e->validator->errors()->all()),
                    'errors' => $e->validator->errors()
                ], 422);
            }
            return redirect()->back()->withErrors($e->validator)->withInput();
        } catch (\Exception $e) {
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Error al actualizar la colonia: ' . $e->getMessage()
                ], 500);
            }
            return redirect()->back()->with('error', 'Error al actualizar la colonia: ' . $e->getMessage())->withInput();
        }
    }

    public function destroy(Colonia $colonia)
    {
        try {
            $colonia->delete();

            if (request()->ajax() || request()->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Colonia eliminada exitosamente.'
                ]);
            }

            return redirect()->route('colonias.index')
                ->with('success', 'Colonia eliminada exitosamente.');
        } catch (\Exception $e) {
            if (request()->ajax() || request()->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Error al eliminar la colonia: ' . $e->getMessage()
                ], 500);
            }
            return redirect()->back()->with('error', 'Error al eliminar la colonia: ' . $e->getMessage());
        }
    }
}
