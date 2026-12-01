<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\DocumentComment;
use Illuminate\Http\Request;

class DocumentCommentController extends Controller
{
    public function index(Request $request, Document $document)
    {
        $this->authorizeView($request, $document);
        $comments = $document->comments()->with('user')->oldest()->get()->map(fn (DocumentComment $comment) => [
            'id' => $comment->id,
            'author' => $comment->user->name,
            'role' => match ($comment->user->role) {
                'super_admin' => 'Super Admin',
                'admin_dept' => 'Admin Dép.',
                default => 'Employé',
            },
            'date' => $comment->created_at->format('d/m/Y H:i'),
            'text' => $comment->body,
            'created_at' => $comment->created_at,
        ]);
        return response()->json(['data' => $comments]);
    }

    public function store(Request $request, Document $document)
    {
        $this->authorizeView($request, $document);
        $request->merge(['text' => trim((string) $request->input('text'))]);
        $validated = $request->validate(['text' => ['required', 'string', 'min:1', 'max:5000']]);
        $comment = $document->comments()->create([
            'user_id' => $request->user()->id,
            'body' => trim($validated['text']),
        ]);
        return response()->json([
            'data' => [
                'id' => $comment->id,
                'author' => $request->user()->name,
                'role' => match ($request->user()->role) {
                    'super_admin' => 'Super Admin',
                    'admin_dept' => 'Admin Dép.',
                    default => 'Employé',
                },
                'date' => $comment->created_at->format('d/m/Y H:i'),
                'text' => $comment->body,
                'created_at' => $comment->created_at,
            ],
            'message' => 'Commentaire ajouté.',
        ], 201);
    }

    private function authorizeView(Request $request, Document $document): void
    {
        $user = $request->user();
        if ($user->role === 'super_admin') return;
        if ($user->role === 'admin_dept' && $document->department_id === $user->department_id) return;
        if ($document->owner_id === $user->id) return;
        $hasGrant = $document->accessGrants()
            ->where('user_id', $user->id)
            ->where('expires_at', '>', now())
            ->exists();
        abort_unless($hasGrant, 403, "Vous n'avez pas accès à ce document.");
    }
}
