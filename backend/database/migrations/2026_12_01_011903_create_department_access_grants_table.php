<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('department_access_grants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('granted_by')->constrained('users')->cascadeOnDelete();
            $table->enum('permission', ['view', 'edit', 'delete'])->default('view');
            $table->timestamp('expires_at');
            $table->text('reason')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'department_id', 'expires_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('department_access_grants');
    }
};
