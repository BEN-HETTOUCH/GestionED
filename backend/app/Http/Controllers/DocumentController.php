<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\DocumentVersion;
use App\Models\AuditLog;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Throwable;

class DocumentController extends Controller
{
    public function index(Request $request)
    {
        $query = Document::query()->with(['versions.submitter', 'folder', 'department', 'owner']);
        $user = $request->user();
        if ($user->role === 'admin_dept') {
            $query->where('department_id', $user->department_id);
        } elseif ($user->role === 'employe') {
            $query->where(function ($q) use ($user) {
                $q->where('owner_id', $user->id)
                  ->orWhereHas('accessGrants', fn ($grant) => $grant->where('user_id', $user->id)->where('expires_at', '>', now()))
                  ->orWhereHas('departmentAccessGrants', fn ($grant) => $grant->where('user_id', $user->id)->where('expires_at', '>', now()));
            });
            $query->with([
                'accessGrants' => fn ($grant) => $grant->where('user_id', $user->id)->where('expires_at', '>', now()),
                'departmentAccessGrants' => fn ($grant) => $grant->where('user_id', $user->id)->where('expires_at', '>', now()),
            ]);
        }
        $search = trim((string) $request->input('q', $request->input('search', '')));
        if ($search !== '') {
            $query->where(function ($builder) use ($search) {
                $builder->where('title', 'like', '%'.$search.'%')
                    ->orWhere('description', 'like', '%'.$search.'%');
            });
        }
        if ($request->filled('folder_id')) {
            $query->where('folder_id', $request->integer('folder_id'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('type')) {
            $query->where('type', $request->string('type')->toString());
        }
        if (! $request->filled('status')) {
            $query->where('status', '!=', 'archived');
        }

        $pageSize = min(max($request->integer('per_page', 20), 1), 100);
        $page = $query->latest()->paginate($pageSize);
        $items = $page->getCollection()->map(fn (Document $document) => [
            ...$document->toArray(),
            'folder_name' => $document->folder?->name ?? '',
            'department_name' => $document->department?->name ?? '',
            'owner_name' => $document->owner?->name ?? '',
            'latest_version' => $document->versions->sortByDesc('version_number')->first(),
            'access_expires_at' => $user->role === 'employe'
                ? collect([
                    $document->accessGrants->max('expires_at'),
                    $document->departmentAccessGrants->max('expires_at'),
                ])->filter()->max()
                : null,
        ])->values();

        return response()->json([
            'data' => [
                'items' => $items,
                'total' => $page->total(),
                'page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'total_pages' => $page->lastPage(),
            ],
        ]);
    }

    public function show(Request $request, Document $document)
    {
        $this->authorizeDocument($request, $document);
        $document->load(['versions.submitter', 'accessGrants.user', 'folder', 'department', 'owner']);
        $departmentGrant = $request->user()->role === 'employe'
            ? $document->departmentAccessGrants()
                ->where('user_id', $request->user()->id)
                ->where('expires_at', '>', now())
                ->first()
            : null;
        $latestVersion = $document->versions->sortByDesc('version_number')->first();
        return response()->json(['data' => [
            ...$document->toArray(),
            'access_grants' => $document->accessGrants->when($departmentGrant, fn ($grants) => $grants->push([
                'id' => $departmentGrant->id,
                'user_id' => $departmentGrant->user_id,
                'permission' => $departmentGrant->permission,
                'expires_at' => $departmentGrant->expires_at,
                'department_scope' => true,
            ])),
            'access_expires_at' => $departmentGrant?->expires_at,
            'folder_name' => $document->folder?->name ?? '',
            'department_name' => $document->department?->name ?? '',
            'owner_name' => $document->owner?->name ?? '',
            'size' => $latestVersion ? number_format($latestVersion->size / 1024, 0).' Ko' : '',
        ]]);
    }

    public function history(Request $request, Document $document)
    {
        $this->authorizeDocument($request, $document);
        $history = AuditLog::query()
            ->where('entity_type', Document::class)
            ->where('entity_id', $document->id)
            ->with('user:id,name')
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (AuditLog $entry) => [
                'id' => $entry->id,
                'action' => $entry->action,
                'user_name' => $entry->user?->name ?? 'Utilisateur supprimé',
                'changes' => $entry->metadata['changes'] ?? [],
                'created_at' => $entry->created_at,
            ]);
        return response()->json(['data' => $history]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string'],
            'folder_id' => ['required', 'integer', 'exists:folders,id'],
            'confidentiality' => ['nullable', 'string'],
            'file' => ['required', 'file', 'max:20480'],
        ]);
        $user = $request->user();
        $folder = \App\Models\Folder::findOrFail($validated['folder_id']);
        abort_unless($folder->department_id === $user->department_id || $user->role === 'super_admin', 403, 'Ce dossier appartient à un autre département.');
        $file = $request->file('file');
        $path = $file->store('documents', 'public');
        if (! $path) {
            throw new \RuntimeException('Le fichier n’a pas pu être enregistré sur le stockage.');
        }
        try {
            $document = DB::transaction(function () use ($validated, $user, $folder, $file, $path, $request) {
                $tags = $request->input('tags', []);
                if (is_string($tags)) {
                    $tags = json_decode($tags, true, flags: JSON_THROW_ON_ERROR);
                }
                if (! is_array($tags)) {
                    throw new \InvalidArgumentException('Le format des tags est invalide.');
                }
                $isSuperAdminUpload = $user->role === 'super_admin';
                $document = Document::create([
                    'title' => $validated['title'],
                    'description' => $validated['description'] ?? null,
                    'department_id' => $folder->department_id,
                    'owner_id' => $user->id,
                    'folder_id' => $folder->id,
                    'type' => $request->input('type'),
                    'confidentiality' => $validated['confidentiality'] ?? 'Interne',
                    'tags' => $tags,
                    'status' => $isSuperAdminUpload ? 'validated' : 'pending',
                ]);
                $document->versions()->create([
                    'submitted_by' => $user->id,
                    'file_name' => $file->getClientOriginalName(),
                    'file_path' => $path,
                    'mime_type' => $file->getMimeType(),
                    'size' => $file->getSize(),
                    'version_number' => 1,
                    'status' => $isSuperAdminUpload ? 'official' : 'pending',
                ]);
                if (! $isSuperAdminUpload) {
                    $reviewerRole = $user->role === 'admin_dept' ? 'super_admin' : 'admin_dept';
                    $reviewers = \App\Models\User::where('role', $reviewerRole)
                        ->when($reviewerRole === 'admin_dept', fn ($query) => $query->where('department_id', $folder->department_id))
                        ->get();
                    foreach ($reviewers as $reviewer) {
                        Notification::create([
                            'user_id' => $reviewer->id,
                            'title' => 'Document à valider',
                            'message' => 'Un nouveau document a été soumis pour validation.',
                            'type' => 'validation_request',
                            'related_type' => 'document',
                            'related_id' => $document->id,
                        ]);
                    }
                }
                return $document;
            });
        } catch (Throwable $exception) {
            Storage::disk('public')->delete($path);
            throw $exception;
        }
        return response()->json(['data' => $document, 'message' => 'Document téléversé et soumis à validation.'], 201);
    }

    public function update(Request $request, Document $document)
    {
        $this->authorizeDocument($request, $document, 'edit');
        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:180'],
            'description' => ['nullable', 'string'],
            'tags' => ['nullable', 'array'],
            'confidentiality' => ['nullable', 'string'],
            'folder_id' => ['sometimes', 'required', 'integer', 'exists:folders,id'],
        ]);
        if (isset($validated['folder_id'])) {
            $folder = \App\Models\Folder::findOrFail($validated['folder_id']);
            abort_unless(
                $folder->department_id === $document->department_id || $request->user()->role === 'super_admin',
                403,
                'Le document ne peut être déplacé que vers un dossier autorisé.'
            );
            if ($request->user()->role === 'super_admin') {
                $validated['department_id'] = $folder->department_id;
            }
        }
        $document->update($validated);
        return response()->json(['data' => $document, 'message' => 'Document mis à jour.']);
    }

    public function destroy(Request $request, Document $document)
    {
        $this->authorizeDocument($request, $document, 'delete');
        $document->update([
            'archived_from_status' => $document->status,
            'status' => 'archived',
            'archived_at' => now(),
            'archived_by' => $request->user()->id,
        ]);
        return response()->json(['data' => ['success' => true], 'message' => 'Document déplacé dans la corbeille.']);
    }

    public function trash(Request $request)
    {
        $query = Document::where('status', 'archived')->with(['department', 'owner', 'archiver']);
        $user = $request->user();
        if ($user->role === 'admin_dept') {
            $query->where('department_id', $user->department_id);
        } elseif ($user->role === 'employe') {
            $query->where('owner_id', $user->id);
        }
        $items = $query->latest()->get()->map(fn (Document $document) => [
            ...$document->toArray(),
            'department_name' => $document->department?->name ?? '',
            'deleted_by_name' => $document->archiver?->name ?? '',
            'deleted_by_email' => $document->archiver?->email ?? '',
            'deleted_at' => $document->archived_at,
        ]);
        return response()->json(['data' => $items]);
    }

    public function restore(Request $request, Document $document)
    {
        $this->authorizeDocument($request, $document, 'delete');
        $document->update([
            'status' => $document->archived_from_status ?? 'validated',
            'archived_at' => null,
            'archived_from_status' => null,
            'archived_by' => null,
        ]);
        return response()->json(['data' => $document, 'message' => 'Document restauré.']);
    }

    public function download(Request $request, Document $document)
    {
        $this->authorizeDocument($request, $document);
        $version = $document->versions()->where('status', 'official')->latest('version_number')->first();
        if (! $version && $document->owner_id === $request->user()->id) {
            $version = $document->versions()->latest('version_number')->first();
        }
        abort_unless($version && Storage::disk('public')->exists($version->file_path), 404, 'Le fichier du document est introuvable.');
        return Storage::disk('public')->download($version->file_path, $version->file_name);
    }

    public function permanentDelete(Request $request, Document $document)
    {
        abort_unless($request->user()->role === 'super_admin', 403);
        abort_unless($document->status === 'archived', 409, 'Le document doit être dans la corbeille avant sa purge.');
        DB::transaction(function () use ($document) {
            foreach ($document->versions as $version) {
                Storage::disk('public')->delete($version->file_path);
            }
            $document->delete();
        });
        return response()->json(['data' => ['success' => true], 'message' => 'Document supprimé définitivement.']);
    }

    public function addVersion(Request $request, Document $document)
    {
        $this->authorizeDocument($request, $document, 'edit');
        $request->validate([
            'file' => ['required', 'file', 'max:20480'],
            'version_notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $file = $request->file('file');
        $path = $file->store('documents', 'public');
        if (! $path) {
            throw new \RuntimeException('Le fichier de la nouvelle version n’a pas pu être enregistré.');
        }
        $number = ((int) $document->versions()->max('version_number')) + 1;
        try {
            $version = DB::transaction(function () use ($document, $request, $file, $path, $number) {
                $version = $document->versions()->create([
                    'submitted_by' => $request->user()->id,
                    'file_name' => $file->getClientOriginalName(),
                    'file_path' => $path,
                    'mime_type' => $file->getMimeType(),
                    'size' => $file->getSize(),
                    'version_number' => $number,
                    'status' => 'pending',
                    'notes' => $request->input('version_notes'),
                ]);
                $document->update(['status' => 'pending']);
                if ($request->user()->role !== 'super_admin') {
                    $reviewerRole = $request->user()->role === 'admin_dept' ? 'super_admin' : 'admin_dept';
                    $reviewers = \App\Models\User::where('role', $reviewerRole)
                        ->when($reviewerRole === 'admin_dept', fn ($query) => $query->where('department_id', $document->department_id))
                        ->get();
                    foreach ($reviewers as $reviewer) {
                        Notification::create([
                            'user_id' => $reviewer->id,
                            'title' => 'Nouvelle version à valider',
                            'message' => 'Une nouvelle version du document « '.$document->title.' » attend votre validation.',
                            'type' => 'validation_request',
                            'related_type' => 'document',
                            'related_id' => $document->id,
                        ]);
                    }
                }
                return $version;
            });
        } catch (Throwable $exception) {
            Storage::disk('public')->delete($path);
            throw $exception;
        }
        return response()->json(['data' => $version, 'message' => 'Nouvelle version soumise à validation.'], 201);
    }

    private function authorizeDocument(Request $request, Document $document, string $permission = 'view'): void
    {
        $user = $request->user();
        if ($user->role === 'super_admin') return;
        if ($user->role === 'admin_dept' && $document->department_id === $user->department_id) return;
        if ($permission === 'view' && $document->owner_id === $user->id) return;
        $allowedPermissions = match ($permission) {
            'delete' => ['delete'],
            'edit' => ['edit', 'delete'],
            default => ['view', 'edit', 'delete'],
        };
        $grant = $document->accessGrants()
            ->where('user_id', $user->id)
            ->where('expires_at', '>', now())
            ->whereIn('permission', $allowedPermissions)
            ->exists();
        $departmentGrant = $document->departmentAccessGrants()
            ->where('user_id', $user->id)
            ->where('expires_at', '>', now())
            ->whereIn('permission', $allowedPermissions)
            ->exists();
        abort_unless($grant || $departmentGrant, 403, "Vous n'avez pas l'autorisation requise pour ce document.");
    }
    //
}
