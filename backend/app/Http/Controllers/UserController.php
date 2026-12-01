<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = User::query()->with('department');
        $user = $request->user();
        if ($user->role === 'admin_dept') {
            $query->where('department_id', $user->department_id);
        }
        if ($request->filled('role')) $query->where('role', $request->role);
        if ($request->filled('search')) {
            $query->where(function ($q) use ($request) {
                $q->where('name', 'like', '%'.$request->search.'%')
                  ->orWhere('email', 'like', '%'.$request->search.'%');
            });
        }
        return response()->json(['data' => $query->latest()->get()]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'unique:users,email'],
            'role' => ['required', 'in:super_admin,admin_dept,employe'],
            'department_id' => ['nullable', 'integer', 'exists:departments,id'],
            'password' => ['required', 'string', 'min:8'],
        ]);
        $validated['password'] = Hash::make($validated['password']);
        $validated['active'] = true;
        if ($request->user()->role === 'admin_dept') {
            $validated['department_id'] = $request->user()->department_id;
            $validated['role'] = 'employe';
        }
        $user = User::create($validated);
        return response()->json(['data' => $user->load('department'), 'message' => 'Utilisateur créé avec succès.'], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $user)
    {
        if ($request->user()->role === 'admin_dept' && $user->department_id !== $request->user()->department_id) {
            abort(403);
        }
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'email' => ['sometimes', 'required', 'email', 'unique:users,email,'.$user->id],
            'department_id' => ['sometimes', 'nullable', 'integer', 'exists:departments,id'],
            'active' => ['sometimes', 'boolean'],
        ]);
        if ($request->user()->role === 'admin_dept') {
            abort_unless($user->role === 'employe', 403);
            unset($validated['department_id']);
        }
        if (isset($validated['department_id']) && $user->role === 'super_admin') {
            abort(422, 'Le département du Super Administrateur ne peut pas être modifié.');
        }
        $user->update($validated);
        return response()->json(['data' => $user->load('department'), 'message' => 'Utilisateur mis à jour.']);
    }

    public function toggleStatus(Request $request, User $user)
    {
        if ($request->user()->role === 'admin_dept' && $user->department_id !== $request->user()->department_id) {
            abort(403);
        }
        $user->update(['active' => ! $user->active]);
        return response()->json(['data' => $user->load('department'), 'message' => 'Statut utilisateur mis à jour.']);
    }
}
