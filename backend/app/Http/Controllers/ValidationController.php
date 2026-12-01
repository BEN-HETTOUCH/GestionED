<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\DocumentVersion;
use App\Models\Notification;
use Illuminate\Http\Request;

class ValidationController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function pending(Request $request)
    {
        $role = $request->user()->role;
        abort_unless(in_array($role, ['admin_dept', 'super_admin'], true), 403);

        $pendingVersions = fn ($versions) => $versions
            ->where('status', 'pending')
            ->when(
                $role === 'admin_dept',
                fn ($query) => $query->whereNull('department_approved_at')
                    ->whereHas('submitter', fn ($submitters) => $submitters->where('role', 'employe')),
                fn ($query) => $query->where(function ($stage) {
                    $stage->whereNotNull('department_approved_at')
                        ->orWhereHas('submitter', fn ($submitters) => $submitters->where('role', 'admin_dept'));
                })
            );
        $query = Document::where('status', 'pending')
            ->with(['versions' => fn ($q) => $pendingVersions($q)->with(['submitter', 'departmentApprover']), 'owner', 'department', 'folder'])
            ->whereHas('versions', $pendingVersions);
        if ($role === 'admin_dept') {
            $query->where('department_id', $request->user()->department_id);
        }
        $items = $query->latest()->get()->flatMap(fn (Document $document) => $document->versions->map(fn (DocumentVersion $version) => [
            'id' => $version->id,
            'type' => 'version',
            'document_id' => $document->id,
            'title' => $document->title,
            'description' => $document->description,
            'status' => $document->status,
            'file_type' => $document->type,
            'owner_id' => $document->owner_id,
            'owner_name' => $document->owner?->name,
            'submitted_by' => $version->submitted_by,
            'submitted_by_name' => $version->submitter?->name,
            'submitted_by_role' => $version->submitter?->role,
            'review_stage' => $version->submitter?->role === 'employe' && ! $version->department_approved_at ? 'department' : 'super_admin',
            'department_approved_at' => $version->department_approved_at,
            'department_approved_by_name' => $version->departmentApprover?->name,
            'department_id' => $document->department_id,
            'department_name' => $document->department?->name,
            'folder_name' => $document->folder?->name,
            'version_number' => $version->version_number,
            'version_status' => $version->status,
            'file_name' => $version->file_name,
            'size' => $version->size,
            'details' => $version->notes,
            'created_at' => $version->created_at,
            'rejection_reason' => $version->rejection_reason,
        ]))->values();
        return response()->json(['data' => $items]);
    }

    public function approve(Request $request, string $id)
    {
        $version = DocumentVersion::findOrFail($id);
        $document = $version->document;
        $this->ensureValidationScope($request, $document);
        abort_unless($version->status === 'pending', 422, 'Cette version n’est plus en attente.');

        if ($request->user()->role === 'admin_dept') {
            abort_unless($version->submitter?->role === 'employe', 403, 'Un administrateur ne peut valider que les documents de son département soumis par un employé.');
            $version->update([
                'department_approved_by' => $request->user()->id,
                'department_approved_at' => now(),
            ]);
            $superAdmins = \App\Models\User::where('role', 'super_admin')->get();
            foreach ($superAdmins as $superAdmin) {
                \App\Models\Notification::create([
                    'user_id' => $superAdmin->id,
                    'title' => 'Document à valider',
                    'message' => 'Un document employé a été approuvé par son administrateur de département et attend votre validation finale.',
                    'type' => 'validation_request',
                    'related_type' => 'document',
                    'related_id' => $document->id,
                ]);
            }
            return response()->json(['data' => $version, 'message' => 'Validation du département enregistrée. Le document est transmis au Super Administrateur.']);
        }

        $submitterRole = $version->submitter?->role;
        abort_unless(
            $submitterRole === 'admin_dept' || ($submitterRole === 'employe' && $version->department_approved_at),
            403,
            'Le document doit d’abord être approuvé par son administrateur de département.'
        );
        DocumentVersion::where('document_id', $document->id)
            ->where('status', 'official')
            ->update(['status' => 'superseded']);
        $version->update(['status' => 'official', 'rejection_reason' => null]);
        $document->update(['status' => 'validated']);
        Notification::create([
            'user_id' => $version->submitted_by,
            'title' => 'Document validé',
            'message' => 'Votre document « '.$document->title.' » a été validé.',
            'type' => 'document_validated',
            'related_type' => 'document',
            'related_id' => $document->id,
        ]);
        return response()->json(['data' => $version, 'message' => 'Version approuvée.']);
    }

    public function reject(Request $request, string $id)
    {
        $validated = $request->validate([
            'reason' => [
                'required',
                'string',
                'min:10',
                'max:200',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (! is_string($value)) {
                        return;
                    }
                    if (mb_strlen(trim($value)) < 10) {
                        $fail('La raison doit comporter au moins 10 caractères utiles.');
                    }
                    if (substr_count(str_replace(["\r\n", "\r"], "\n", $value), "\n") > 1) {
                        $fail('Le motif doit tenir sur une ou deux lignes.');
                    }
                },
            ],
        ]);
        $version = DocumentVersion::findOrFail($id);
        $document = $version->document;
        $this->ensureValidationScope($request, $document);
        abort_unless($version->status === 'pending', 422, 'Cette version n’est plus en attente.');
        if ($request->user()->role === 'admin_dept') {
            abort_unless($version->submitter?->role === 'employe', 403);
        } else {
            $submitterRole = $version->submitter?->role;
            abort_unless(
                $submitterRole === 'admin_dept' || ($submitterRole === 'employe' && $version->department_approved_at),
                403,
                'Le document doit d’abord être approuvé par son administrateur de département.'
            );
        }
        $reason = trim($validated['reason']);
        $version->update(['status' => 'rejected', 'rejection_reason' => $reason]);
        $document->update([
            'status' => $document->versions()->where('status', 'official')->exists() ? 'validated' : 'rejected',
        ]);
        Notification::create([
            'user_id' => $version->submitted_by,
            'title' => 'Document refusé',
            'message' => 'Votre document « '.$document->title.' » a été refusé : '.$reason,
            'type' => 'document_rejected',
            'related_type' => 'document',
            'related_id' => $document->id,
        ]);
        return response()->json(['data' => $version, 'message' => 'Version rejetée.']);
    }

    public function revert(Request $request, string $id)
    {
        $version = DocumentVersion::findOrFail($id);
        $document = $version->document;
        $this->ensureValidationScope($request, $document);
        $version->update(['status' => 'rejected']);
        $previous = DocumentVersion::where('document_id', $document->id)
            ->where('status', 'superseded')
            ->latest('version_number')
            ->first();
        if ($previous) $previous->update(['status' => 'official']);
        $document->update(['status' => 'validated']);
        return response()->json(['data' => $document, 'message' => 'Ancienne version restaurée.']);
    }

    private function ensureValidationScope(Request $request, Document $document): void
    {
        $user = $request->user();
        if ($user->role === 'super_admin') return;
        abort_unless($user->role === 'admin_dept' && $document->department_id === $user->department_id, 403);
    }
}
