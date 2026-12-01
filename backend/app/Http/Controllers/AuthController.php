<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use App\Models\User;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);
        $user = User::where('email', $credentials['email'])->first();
        if (! $user || ! $user->active || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => ['Identifiants incorrects.']]);
        }
        $token = $user->createToken('ged-api')->plainTextToken;
        return response()->json([
            'data' => ['token' => $token, 'user' => $this->serializeUser($user)],
            'message' => 'Connexion réussie.',
        ]);
    }

    public function me(Request $request)
    {
        return response()->json([
            'data' => $this->serializeUser($request->user()->load('department')),
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();
        return response()->json(['data' => ['success' => true], 'message' => 'Déconnexion réussie.']);
    }

    private function serializeUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'department_id' => $user->department_id,
            'department_name' => $user->department?->name,
            'active' => (bool) $user->active,
        ];
    }
}
