<?php

use App\Http\Controllers\Api\ActivityController;
use App\Http\Controllers\Api\AssistantController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CheckinController;
use App\Http\Controllers\Api\DietController;
use App\Http\Controllers\Api\EmailVerificationController;
use App\Http\Controllers\Api\GoalController;
use App\Http\Controllers\Api\HealthRecordController;
use App\Http\Controllers\Api\Mobile\MobileAuthController;
use App\Http\Controllers\Api\Mobile\MobilePasswordResetController;
use App\Http\Controllers\Api\Mobile\MobileSocialAuthController;
use App\Http\Controllers\Api\Mobile\MobileVerificationController;
use App\Http\Controllers\Api\Mobile\ProfileController;
use App\Http\Controllers\Api\RecommendationController;
use Illuminate\Support\Facades\Route;

Route::get('/healthsync', function () {
    return response()->json([
        'success' => true,
        'message' => 'HealthSync API is connected!',
    ]);
});

Route::post('/register', [AuthController::class, 'register'])
    ->middleware('throttle:auth-register');

Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:auth-login');

Route::get('/email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])
    ->middleware('signed')
    ->name('verification.verify');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    Route::patch('/user', [AuthController::class, 'update']);
    Route::get('/health-records/export', [HealthRecordController::class, 'export']);
    Route::apiResource('health-records', HealthRecordController::class);
    Route::get('/activities', [ActivityController::class, 'index']);
    Route::get('/activities/export', [ActivityController::class, 'export']);
    Route::post('/activities', [ActivityController::class, 'store'])
        ->middleware('throttle:60,1');
    Route::apiResource('goals', GoalController::class)->only(['index', 'store', 'update', 'destroy']);
    Route::get('/recommendations', [RecommendationController::class, 'index'])
        ->middleware('throttle:60,1');
    Route::get('/check-in', [CheckinController::class, 'show']);
    Route::post('/check-in', [CheckinController::class, 'store']);
    Route::post('/diet/parse', [DietController::class, 'parse']);
    Route::post('/email/verification-notification', [EmailVerificationController::class, 'resend'])
        ->middleware('throttle:6,1')
        ->name('verification.send');
    Route::post('/assistant/message', [AssistantController::class, 'message']);
});

Route::prefix('mobile')->group(function () {
    Route::post('/register', [MobileAuthController::class, 'register'])
        ->middleware('throttle:auth-register');

    Route::post('/login', [MobileAuthController::class, 'login'])
        ->middleware('throttle:auth-login');

    Route::post('/password/forgot', [MobilePasswordResetController::class, 'forgot'])
        ->middleware('throttle:auth-login');

    Route::get('/auth/{provider}/redirect', [MobileSocialAuthController::class, 'redirect'])
        ->middleware('throttle:30,1');

    Route::get('/auth/{provider}/callback', [MobileSocialAuthController::class, 'callback'])
        ->middleware('throttle:30,1');

    Route::post('/password/reset', [MobilePasswordResetController::class, 'reset'])
        ->middleware('throttle:auth-login');

    Route::post('/logout', [MobileAuthController::class, 'logout'])
        ->middleware('auth:sanctum');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/email/verify', [MobileVerificationController::class, 'verify'])
            ->middleware('throttle:10,1');
        Route::post('/email/resend', [MobileVerificationController::class, 'resend'])
            ->middleware('throttle:6,1');
        Route::get('/profile', [ProfileController::class, 'show']);
        Route::patch('/profile', [ProfileController::class, 'update']);
        Route::patch('/password', [ProfileController::class, 'changePassword']);
        Route::delete('/account', [ProfileController::class, 'destroy']);
    });
});
