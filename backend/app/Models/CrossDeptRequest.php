<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CrossDeptRequest extends Model
{
    /** @use HasFactory<\Database\Factories\CrossDeptRequestFactory> */
    use HasFactory;

    protected $fillable = ['requester_id', 'source_department_id', 'target_department_id', 'document_id', 'permission', 'duration_days', 'status', 'reason', 'decision_comment'];

    public function document(): BelongsTo { return $this->belongsTo(Document::class); }
    public function requester(): BelongsTo { return $this->belongsTo(User::class, 'requester_id'); }
    public function sourceDepartment(): BelongsTo { return $this->belongsTo(Department::class, 'source_department_id'); }
    public function targetDepartment(): BelongsTo { return $this->belongsTo(Department::class, 'target_department_id'); }
}
