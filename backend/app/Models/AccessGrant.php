<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AccessGrant extends Model
{
    /** @use HasFactory<\Database\Factories\AccessGrantFactory> */
    use HasFactory;

    protected $fillable = ['document_id', 'user_id', 'granted_by', 'permission', 'expires_at', 'reason'];

    protected function casts(): array
    {
        return ['expires_at' => 'datetime'];
    }

    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function grantedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'granted_by');
    }
}
