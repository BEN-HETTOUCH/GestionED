<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DocumentVersion extends Model
{
    /** @use HasFactory<\Database\Factories\DocumentVersionFactory> */
    use HasFactory;

    protected $fillable = ['document_id', 'submitted_by', 'department_approved_by', 'department_approved_at', 'file_name', 'file_path', 'mime_type', 'size', 'version_number', 'status', 'notes', 'rejection_reason'];

    protected function casts(): array
    {
        return ['department_approved_at' => 'datetime'];
    }

    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class);
    }

    public function submitter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    public function departmentApprover(): BelongsTo
    {
        return $this->belongsTo(User::class, 'department_approved_by');
    }
}
