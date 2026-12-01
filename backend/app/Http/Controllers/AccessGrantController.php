<?php

namespace App\Http\Controllers;

use App\Models\AccessGrant;
use App\Models\DepartmentAccessGrant;
use App\Models\Document;
use Illuminate\Http\Request;

class AccessGrantController extends Controller
{
    public function index(Request $request)
    {
        $query = AccessGrant::query()->with(['document', 'user', 'grantedBy']);
        $user = $request->user();
        if ($user->role === 'admin_dept') {
            $query->whereHas('document', fn ($q) => $q->where('department_id', $user->department_id));
        } elseif ($user->role === 'employe') {
            $query->where('user_id', $user->id);
        }
        $grants = $query->where('expires_at', '>', now())->latest()->get()->map(fn (AccessGrant $grant) => [
            ...$grant->toArray(),
            'scope' => 'document',
            'document_title' => $grant->document?->title,
            'granted_by_name' => $grant->grantedBy?->name,
            'user_name' => $grant->user?->name,
        ]);
        if ($user->role === 'employe') {
            $departmentGrants = DepartmentAccessGrant::query()
                ->with(['department', 'user', 'grantedBy'])
                ->where('user_id', $user->id)
                ->where('expires_at', '>', now())
                ->latest()
                ->get()
                ->map(fn (DepartmentAccessGrant $grant) => [
                    ...$grant->toArray(),
                    'scope' => 'department',
                    'document_id' => null,
                    'document_title' => 'Documents du département '.$grant->department?->name,
                    'department_id' => $grant->department_id,
                    'department_name' => $grant->department?->name,
                    'granted_by_name' => $grant->grantedBy?->name,
                    'user_name' => $grant->user?->name,
                ]);
            $grants = $grants->concat($departmentGrants)->sortByDesc('created_at')->values();
        }
        return response()->json(['data' => $grants]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'document_id' => ['required', 'integer', 'exists:documents,id'],
            'permission' => ['required', 'in:view,edit,delete'],
            'expires_at' => ['required', 'date', 'after:now'],
            'reason' => ['nullable', 'string'],
        ]);
        $document = Document::findOrFail($validated['document_id']);
        $user = $request->user();
        abort_unless($user->role === 'super_admin' || ($user->role === 'admin_dept' && $document->department_id === $user->department_id), 403);
        $recipient = \App\Models\User::findOrFail($validated['user_id']);
        abort_unless($recipient->department_id === $document->department_id, 422, 'Un accès temporaire local doit rester dans le même département.');
        $grant = AccessGrant::create([...$validated, 'granted_by' => $user->id]);
        return response()->json(['data' => $grant, 'message' => 'Accès temporaire accordé.'], 201);
    }

    public function update(Request $request, AccessGrant $accessGrant)
    {
        $validated = $request->validate([
            'expires_at' => ['required', 'date', 'after:now'],
        ]);
        $this->authorizeGrantManagement($request, $accessGrant);
        $accessGrant->update($validated);
        return response()->json(['data' => $accessGrant, 'message' => 'Accès prolongé.']);
    }

    public function extend(Request $request, AccessGrant $accessGrant)
    {
        $validated = $request->validate(['days' => ['required', 'integer', 'min:1', 'max:365']]);
        $this->authorizeGrantManagement($request, $accessGrant);
        $accessGrant->update(['expires_at' => now()->max($accessGrant->expires_at)->addDays($validated['days'])]);
        return response()->json(['data' => $accessGrant, 'message' => 'Accès prolongé.']);
    }

    public function destroy(Request $request, AccessGrant $accessGrant)
    {
        $this->authorizeGrantManagement($request, $accessGrant);
        $accessGrant->delete();
        return response()->json(['data' => ['success' => true], 'message' => 'Accès révoqué.']);
    }

    private function authorizeGrantManagement(Request $request, AccessGrant $accessGrant): void
    {
        $user = $request->user();
        abort_unless(
            $user->role === 'super_admin'
            || ($user->role === 'admin_dept' && $accessGrant->document()->where('department_id', $user->department_id)->exists()),
            403
        );
    }
}
