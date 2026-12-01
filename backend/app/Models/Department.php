<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Department extends Model
{
    /** @use HasFactory<\Database\Factories\DepartmentFactory> */
    use HasFactory;

    protected $fillable = ['name', 'code', 'description', 'active'];

    public function accessGrants(): HasMany
    {
        return $this->hasMany(DepartmentAccessGrant::class);
    }

    public function documents(): HasMany
    {
        return $this->hasMany(Document::class);
    }
}
