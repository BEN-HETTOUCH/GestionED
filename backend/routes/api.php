<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DepartmentController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\DocumentCommentController;
use App\Http\Controllers\AccessGrantController;
use App\Http\Controllers\CrossDeptRequestController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ValidationController;
use App\Http\Controllers\FolderController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\RequestController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);

        Route::get('/documents', [DocumentController::class, 'index']);
        Route::post('/documents', [DocumentController::class, 'store']);
        Route::get('/documents/trash', [DocumentController::class, 'trash']);
        Route::get('/documents/{document}', [DocumentController::class, 'show']);
        Route::get('/documents/{document}/history', [DocumentController::class, 'history']);
        Route::get('/documents/{document}/download', [DocumentController::class, 'download']);
        Route::get('/documents/{document}/comments', [DocumentCommentController::class, 'index']);
        Route::post('/documents/{document}/comments', [DocumentCommentController::class, 'store']);
        Route::put('/documents/{document}', [DocumentController::class, 'update']);
        Route::patch('/documents/{document}', [DocumentController::class, 'update']);
        Route::delete('/documents/{document}', [DocumentController::class, 'destroy']);
        Route::post('/documents/{document}/versions', [DocumentController::class, 'addVersion']);
        Route::post('/documents/{document}/restore', [DocumentController::class, 'restore']);
        Route::delete('/documents/{document}/permanent', [DocumentController::class, 'permanentDelete']);

        Route::get('/folders', [FolderController::class, 'index']);
        Route::post('/folders', [FolderController::class, 'store']);

        Route::get('/validations/pending', [ValidationController::class, 'pending']);
        Route::post('/validations/{id}/approve', [ValidationController::class, 'approve']);
        Route::post('/validations/{id}/reject', [ValidationController::class, 'reject']);
        Route::post('/validations/{id}/revert', [ValidationController::class, 'revert']);

        Route::get('/access-grants', [AccessGrantController::class, 'index']);
        Route::post('/access-grants', [AccessGrantController::class, 'store']);
        Route::put('/access-grants/{accessGrant}', [AccessGrantController::class, 'update']);
        Route::put('/access-grants/{accessGrant}/extend', [AccessGrantController::class, 'extend']);
        Route::post('/access-grants/{accessGrant}/extend-request', [RequestController::class, 'extension']);
        Route::delete('/access-grants/{accessGrant}', [AccessGrantController::class, 'destroy']);

        Route::get('/cross-dept-requests', [CrossDeptRequestController::class, 'index']);
        Route::post('/cross-dept-requests', [CrossDeptRequestController::class, 'store']);
        Route::post('/cross-dept-requests/{crossDeptRequest}/approve', [CrossDeptRequestController::class, 'approve']);
        Route::post('/cross-dept-requests/{crossDeptRequest}/reject', [CrossDeptRequestController::class, 'reject']);
        Route::post('/cross-dept-requests/{crossDeptRequest}/decide', [CrossDeptRequestController::class, 'decide']);

        Route::get('/departments', [DepartmentController::class, 'index']);
        Route::post('/departments', [DepartmentController::class, 'store'])->middleware('role:super_admin');
        Route::put('/departments/{department}', [DepartmentController::class, 'update'])->middleware('role:super_admin');

        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store'])->middleware('role:super_admin,admin_dept');
        Route::put('/users/{user}', [UserController::class, 'update'])->middleware('role:super_admin,admin_dept');
        Route::post('/users/{user}/toggle-status', [UserController::class, 'toggleStatus'])->middleware('role:super_admin,admin_dept');

        Route::get('/audit', [AuditLogController::class, 'index'])->middleware('role:super_admin,admin_dept');
        Route::get('/audit-logs', [AuditLogController::class, 'index'])->middleware('role:super_admin,admin_dept');
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::post('/notifications/mark-all-read', [NotificationController::class, 'markAllRead']);
        Route::post('/notifications/read', [NotificationController::class, 'markAllRead']);

        Route::put('/profile', [ProfileController::class, 'update']);
        Route::put('/profile/password', [ProfileController::class, 'password']);
        Route::get('/profile/sessions', [ProfileController::class, 'sessions']);
        Route::delete('/profile/sessions/{id}', [ProfileController::class, 'revokeSession']);
        Route::delete('/profile/sessions', [ProfileController::class, 'revokeAllSessions']);

        Route::post('/requests/access', [RequestController::class, 'access']);
        Route::post('/requests/deletion', [RequestController::class, 'deletion']);
        Route::get('/deletion-requests', [RequestController::class, 'deletionIndex']);
        Route::post('/documents/{document}/delete-request', [RequestController::class, 'deletionForDocument']);
    });
});
