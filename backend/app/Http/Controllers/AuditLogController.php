<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request)
    {
        $query = AuditLog::query()->with(['user', 'department']);
        if ($request->user()->role === 'admin_dept') {
            $query->where('department_id', $request->user()->department_id);
        }
        if ($request->filled('department_id')) $query->where('department_id', $request->department_id);
        if ($request->filled('action')) $query->where('action', 'like', '%'.$request->action.'%');
        if ($request->filled('search')) $query->where('action', 'like', '%'.$request->search.'%');
        $entries = $query->latest()->limit(500)->get();
        $documentIds = $entries
            ->where('entity_type', \App\Models\Document::class)
            ->pluck('entity_id')
            ->unique()
            ->all();
        $documentTitles = \App\Models\Document::whereIn('id', $documentIds)->pluck('title', 'id');
        $entries = $entries->map(fn (AuditLog $entry) => [
            ...$entry->toArray(),
            'user_name' => $entry->user?->name ?? 'Utilisateur supprimé',
            'user_email' => $entry->user?->email ?? '',
            'department_name' => $entry->department?->name ?? '',
            'details' => $entry->metadata ? json_encode($entry->metadata, JSON_UNESCAPED_UNICODE) : '',
            'after_state' => $entry->metadata['changes'] ?? null,
            'document_title' => $documentTitles[$entry->entity_id] ?? null,
        ]);
        return response()->json(['data' => $entries]);
    }
}
