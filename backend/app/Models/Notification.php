<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    /** @use HasFactory<\Database\Factories\NotificationFactory> */
    use HasFactory;

    protected $fillable = ['user_id', 'title', 'message', 'type', 'read_at', 'related_type', 'related_id'];
    protected function casts(): array
    {
        return ['read_at' => 'datetime'];
    }
}
