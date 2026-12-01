<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Notification;
use App\Models\Document;
use App\Models\DocumentRequest;
use App\Models\AccessGrant;

class RequestController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function access(Request $request)
    {
        $validated = $request->validate([
            'document_id' => ['required', 'integer', 'exists:documents,id'],
            'reason' => ['required', 'string', 'min:3'],
            'desired_duration_days' => ['required', 'integer', 'min:1', 'max:365'],
        ]);
        $document = Document::findOrFail($validated['document_id']);
        abort_unless($document->department_id !== $request->user()->department_id, 422, 'Une demande d’accès inter-département est nécessaire uniquement pour un autre département.');
        $record = DocumentRequest::create([
            ...$validated,
            'user_id' => $request->user()->id,
            'type' => 'access',
        ]);
        $this->notifyDepartmentAdmins($request, 'Demande d’accès', 'Une demande d’accès temporaire a été créée.');
        return response()->json(['data' => $record, 'message' => 'Demande d’accès envoyée.'], 201);
    }

    public function deletion(Request $request)
    {
        $validated = $request->validate([
            'document_id' => ['required', 'integer', 'exists:documents,id'],
            'reason' => ['required', 'string', 'min:3'],
        ]);
        $document = Document::findOrFail($validated['document_id']);
        abort_unless($document->owner_id === $request->user()->id, 403);
        $record = DocumentRequest::create([
            ...$validated,
            'user_id' => $request->user()->id,
            'type' => 'deletion',
        ]);
        $this->notifyDepartmentAdmins($request, 'Demande de suppression', 'Une demande de suppression a été créée.');
        return response()->json(['data' => $record, 'message' => 'Demande de suppression envoyée.'], 201);
    }

    public function deletionForDocument(Request $request, Document $document)
    {
        $request->merge(['document_id' => $document->id]);
        return $this->deletion($request);
    }

    public function deletionIndex(Request $request)
    {
        $requests = DocumentRequest::with(['document:id,title', 'user:id,name,email'])
            ->where('type', 'deletion')
            ->where('user_id', $request->user()->id)
            ->latest()
            ->get()
            ->map(fn (DocumentRequest $item) => [
                ...$item->toArray(),
                'document_title' => $item->document?->title,
                'requester_name' => $item->user?->name,
            ]);
        return response()->json(['data' => $requests]);
    }

    public function extension(Request $request, AccessGrant $accessGrant)
    {
        $validated = $request->validate([
            'days' => ['required', 'integer', 'min:1', 'max:365'],
            'reason' => ['required', 'string', 'min:3'],
        ]);
        abort_unless($accessGrant->user_id === $request->user()->id, 403);
        $record = DocumentRequest::create([
            'user_id' => $request->user()->id,
            'document_id' => $accessGrant->document_id,
            'access_grant_id' => $accessGrant->id,
            'type' => 'extension',
            'reason' => $validated['reason'],
            'desired_duration_days' => $validated['days'],
        ]);
        $adminQuery = \App\Models\User::where('role', 'admin_dept')
            ->where('department_id', $request->user()->department_id);
        foreach ($adminQuery->get() as $admin) {
            Notification::create([
                'user_id' => $admin->id,
                'title' => 'Demande de prolongation',
                'message' => 'Un employé demande la prolongation d’un accès temporaire.',
                'type' => 'request',
            ]);
        }
        return response()->json(['data' => $record, 'message' => 'Demande de prolongation envoyée.'], 201);
    }

    private function notifyDepartmentAdmins(Request $request, string $title, string $message): void
    {
        foreach (\App\Models\User::where('role', 'admin_dept')->where('department_id', $request->user()->department_id)->get() as $admin) {
            Notification::create(['user_id' => $admin->id, 'title' => $title, 'message' => $message, 'type' => 'request']);
        }
    }
}
