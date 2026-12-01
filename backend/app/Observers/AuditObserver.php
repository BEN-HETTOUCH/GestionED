<?php

namespace App\Observers;

use App\Models\AccessGrant;
use App\Models\AuditLog;
use App\Models\CrossDeptRequest;
use App\Models\Department;
use App\Models\DepartmentAccessGrant;
use App\Models\Document;
use App\Models\DocumentComment;
use App\Models\DocumentRequest;
use App\Models\DocumentVersion;
use App\Models\Folder;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

class AuditObserver
{
    public function created(Model $model): void
    {
        $this->record($model, 'created');
    }

    public function updated(Model $model): void
    {
        $this->record($model, 'updated');
    }

    public function deleted(Model $model): void
    {
        $this->record($model, 'deleted');
    }

    private function record(Model $model, string $event): void
    {
        $userId = Auth::id();
        if (! $userId) return;

        $changes = $event === 'created' ? $model->getAttributes() : $model->getChanges();
        unset($changes['password'], $changes['remember_token'], $changes['file_path'], $changes['updated_at']);
        if ($event === 'updated' && $changes === []) return;

        $action = match (true) {
            $model instanceof Document && $event === 'created' => 'document.upload',
            $model instanceof Document && $event === 'deleted' => 'document.permanent_delete',
            $model instanceof Document && ($changes['status'] ?? null) === 'validated' => 'document.validate',
            $model instanceof Document && ($changes['status'] ?? null) === 'rejected' => 'document.reject',
            $model instanceof Document && ($changes['status'] ?? null) === 'archived' => 'document.delete',
            $model instanceof Document => 'document.update',
            $model instanceof DocumentVersion && $event === 'created' => 'document.version_create',
            $model instanceof DocumentVersion && ($changes['status'] ?? null) === 'official' => 'document.version_approve',
            $model instanceof DocumentVersion && ($changes['status'] ?? null) === 'rejected' => 'document.version_reject',
            $model instanceof DocumentVersion => 'document.version_update',
            $model instanceof DocumentComment => 'document.comment',
            $model instanceof AccessGrant && $event === 'created' => 'access.grant',
            $model instanceof AccessGrant && $event === 'deleted' => 'access.revoke',
            $model instanceof AccessGrant => 'access.extend',
            $model instanceof DepartmentAccessGrant && $event === 'deleted' => 'access.revoke',
            $model instanceof DepartmentAccessGrant && $event === 'created' => 'access.grant',
            $model instanceof DepartmentAccessGrant => 'access.extend',
            $model instanceof CrossDeptRequest && $event === 'created' => 'cross_dept.create',
            $model instanceof CrossDeptRequest && ($changes['status'] ?? null) === 'approved' => 'cross_dept.approve',
            $model instanceof CrossDeptRequest && ($changes['status'] ?? null) === 'rejected' => 'cross_dept.reject',
            $model instanceof CrossDeptRequest => 'cross_dept.update',
            $model instanceof DocumentRequest => ($model->type ?? '') === 'deletion' ? 'document.delete_request' : 'request.create',
            $model instanceof User && $event === 'created' => 'user.create',
            $model instanceof User => 'user.update',
            $model instanceof Department && $event === 'created' => 'department.create',
            $model instanceof Department => 'department.update',
            $model instanceof Folder && $event === 'created' => 'folder.create',
            $model instanceof Folder => 'folder.update',
            default => null,
        };
        if (! $action) return;

        $document = $model instanceof Document
            ? $model
            : ($model instanceof DocumentVersion || $model instanceof DocumentComment ? $model->document : null);
        $departmentId = $model->department_id
            ?? $document?->department_id
            ?? Auth::user()?->department_id;
        $isDocumentChild = $model instanceof DocumentVersion || $model instanceof DocumentComment;
        $entityType = $isDocumentChild ? Document::class : $model::class;
        $entityId = $isDocumentChild ? $model->document_id : $model->getKey();

        AuditLog::create([
            'user_id' => $userId,
            'department_id' => $departmentId,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'metadata' => ['changes' => $changes],
        ]);
    }
}
