<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ListingController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\WalletController;
use App\Http\Controllers\Api\AdminController;

Route::prefix('v1')->group(function () {
    // Public Discovery & Health
    Route::get('/health', fn () => response()->json(['service' => 'rentkr-laravel-core', 'status' => 'healthy']));
    Route::get('/listings', [ListingController::class, 'index']);
    Route::get('/listings/{listing}', [ListingController::class, 'show']);

    // Authentication (Sanctum tokens)
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::patch('/auth/profile', [AuthController::class, 'updateProfile']);
        Route::post('/auth/verify-step', [AuthController::class, 'completeVerificationStep']);

        // Vendor & Customer Asset / Booking Flows
        Route::post('/listings', [ListingController::class, 'store'])->middleware('role:vendor,admin,super_admin');
        Route::patch('/listings/{listing}', [ListingController::class, 'update']);
        Route::delete('/listings/{listing}', [ListingController::class, 'destroy']);

        Route::get('/bookings', [BookingController::class, 'index']);
        Route::post('/bookings', [BookingController::class, 'store']);
        Route::patch('/bookings/{booking}/status', [BookingController::class, 'transition']);

        Route::get('/wallet', [WalletController::class, 'summary']);
        Route::post('/wallet/topup', [WalletController::class, 'topup']);

        // Admin Governance Suite
        Route::prefix('admin')->middleware('role:super_admin,admin,moderator')->group(function () {
            Route::get('/overview', [AdminController::class, 'overview']);
            Route::get('/users', [AdminController::class, 'users']);
            Route::patch('/users/{user}', [AdminController::class, 'updateUser'])->middleware('role:super_admin,admin');
            Route::get('/roles', [AdminController::class, 'roles']);
            Route::patch('/roles/{role}', [AdminController::class, 'updateRole'])->middleware('role:super_admin');
            Route::get('/audit-logs', [AdminController::class, 'auditLogs']);
            Route::get('/settings', [AdminController::class, 'settings']);
            Route::patch('/settings', [AdminController::class, 'updateSettings'])->middleware('role:super_admin,admin');
        });
    });
});
