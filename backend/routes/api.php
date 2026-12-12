<?php

use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\CitizenReportController;
use App\Http\Controllers\Api\MaintenanceTaskController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes - V1 (PRD Section 21)
|--------------------------------------------------------------------------
*/

// Public Authentication Endpoints (PRD 4.1 - 4.3)
Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
});

// Public Citizen Reporting Endpoints (PRD Section 14 & 21)
Route::prefix('reports')->group(function () {
    Route::post('/', [CitizenReportController::class, 'store']);
    Route::get('/{tracking_code}', [CitizenReportController::class, 'show']);
});

// Protected Endpoints
Route::middleware('auth:sanctum')->group(function () {
    // Current Session & Profile
    Route::prefix('auth')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });

    // Role-Guarded Dashboards (PRD Section 5 & 21)
    Route::prefix('dashboard')->group(function () {
        Route::get('/admin', [DashboardController::class, 'admin'])->middleware('role:admin');
        Route::get('/supervisor', [DashboardController::class, 'supervisor'])->middleware('role:supervisor');
        Route::get('/field', [DashboardController::class, 'field'])->middleware('role:field_officer');
        Route::get('/maintenance', [DashboardController::class, 'maintenance'])->middleware('role:maintenance_officer');
        Route::get('/analyst', [DashboardController::class, 'analyst'])->middleware('role:analyst');
    });

    // Authenticated AI preview proxy (keeps the inference service private)
    Route::post('/ai/preview', [AiController::class, 'preview']);

    // Shared analytics (admin, supervisor, analyst) — computed from the DB
    Route::get('/analytics', [DashboardController::class, 'analytics'])
        ->middleware('role:admin,supervisor,analyst');

    // Internal read-only report feed for every operational role (used by the
    // map/dashboard hydration in the SPA). Writing still lives under
    // /supervisor/citizen-reports with its stricter role guard.
    Route::get('/internal/reports', [CitizenReportController::class, 'index'])
        ->middleware('role:admin,supervisor,field_officer,analyst,maintenance_officer');

    // Admin provisioning & health probes
    Route::prefix('admin')->middleware('role:admin')->group(function () {
        Route::get('/users', [DashboardController::class, 'users']);
        Route::get('/health', [DashboardController::class, 'health']);
    });

    // Supervisor Citizen Reports Management (PRD Section 14)
    Route::prefix('supervisor/citizen-reports')->middleware('role:supervisor,admin')->group(function () {
        Route::get('/', [CitizenReportController::class, 'index']);
        Route::patch('/{id}/status', [CitizenReportController::class, 'updateStatus']);
    });

    // Maintenance Work Orders Management (PRD Section 15 & 16)
    Route::prefix('maintenance/work-orders')->group(function () {
        Route::get('/', [MaintenanceTaskController::class, 'index'])->middleware('role:admin,supervisor,maintenance_officer');
        Route::post('/', [MaintenanceTaskController::class, 'store'])->middleware('role:supervisor,admin');
        Route::patch('/{id}/status', [MaintenanceTaskController::class, 'updateStatus'])->middleware('role:maintenance_officer,supervisor,admin');
        Route::post('/{id}/verify', [MaintenanceTaskController::class, 'verify'])->middleware('role:supervisor,admin');
    });
});
