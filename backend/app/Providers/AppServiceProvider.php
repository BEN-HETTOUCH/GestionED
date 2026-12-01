<?php

namespace App\Providers;

use App\Models\AccessGrant;
use App\Models\CrossDeptRequest;
use App\Models\Department;
use App\Models\DepartmentAccessGrant;
use App\Models\Document;
use App\Models\DocumentComment;
use App\Models\DocumentRequest;
use App\Models\DocumentVersion;
use App\Models\Folder;
use App\Models\User;
use App\Observers\AuditObserver;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        foreach ([
            Document::class,
            DocumentComment::class,
            DocumentVersion::class,
            AccessGrant::class,
            DepartmentAccessGrant::class,
            CrossDeptRequest::class,
            DocumentRequest::class,
            User::class,
            Department::class,
            Folder::class,
        ] as $model) {
            $model::observe(AuditObserver::class);
        }
    }
}
