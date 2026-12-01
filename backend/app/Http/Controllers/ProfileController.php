<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\PersonalAccessToken;

class ProfileController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function update(Request $request)
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'email' => ['sometimes', 'required', 'email', 'unique:users,email,'.$request->user()->id],
        ]);
        $request->user()->update($validated);
        return response()->json(['data' => $request->user(), 'message' => 'Profil mis à jour.']);
    }

    public function password(Request $request)
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'string', 'min:8'],
        ]);
        abort_unless(Hash::check($validated['current_password'], $request->user()->password), 422);
        $request->user()->update(['password' => Hash::make($validated['new_password'])]);
        return response()->json(['data' => ['success' => true], 'message' => 'Mot de passe modifié.']);
    }

    public function sessions(Request $request)
    {
        $currentTokenId = $request->user()->currentAccessToken()?->getKey();
        $tokens = $request->user()->tokens()->latest('last_used_at')->get(['id', 'name', 'last_used_at', 'created_at'])
            ->map(fn (PersonalAccessToken $token) => [
                'id' => $token->id,
                'device' => $token->name ?: 'Session API',
                'ip_address' => 'Non collectée',
                'is_current' => $token->id === $currentTokenId,
                'last_active' => $token->last_used_at ?? $token->created_at,
                'created_at' => $token->created_at,
            ]);
        return response()->json(['data' => $tokens]);
    }

    public function revokeSession(Request $request, string $id)
    {
        $request->user()->tokens()->whereKey($id)->delete();
        return response()->json(['data' => ['success' => true]]);
    }

    public function revokeAllSessions(Request $request)
    {
        $currentTokenId = $request->user()->currentAccessToken()?->getKey();
        $tokens = $request->user()->tokens();
        if ($currentTokenId) {
            $tokens->where('id', '!=', $currentTokenId);
        }
        $tokens->delete();
        return response()->json(['data' => ['success' => true]]);
    }
}
