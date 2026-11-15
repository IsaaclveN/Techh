<?php

namespace App\Http\Controllers\Api\Mobile;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\MobileLoginRequest;
use App\Http\Requests\Auth\MobileRegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class MobileAuthController extends Controller
{
    private const MAX_LOGIN_ATTEMPTS = 5;

    private const LOGIN_LOCKOUT_SECONDS = 60;

    public function register(MobileRegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'birth_date' => $validated['birth_date'],
            'height_cm' => $validated['height_cm'],
            'weight_kg' => $validated['weight_kg'],
        ]);
        $user->profile_consent_at = now();
        $user->save();
        MobileVerificationController::sendCode($user);

        $token = $user->createToken($validated['device_name'], ['*'], now()->addDays(30));

        return response()->json([
            'data' => [
                'user' => UserResource::make($user)->resolve($request),
                'token' => $token->plainTextToken,
                'requires_verification' => true,
            ],
        ], JsonResponse::HTTP_CREATED);
    }

    public function login(MobileLoginRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $key = 'login-attempts:'.hash('sha256', Str::lower($validated['email']));

        if (RateLimiter::tooManyAttempts($key, self::MAX_LOGIN_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($key);

            return response()->json([
                'message' => "Too many failed attempts. Try again in {$seconds} seconds.",
                'retry_after' => $seconds,
            ], JsonResponse::HTTP_TOO_MANY_REQUESTS);
        }

        $user = User::query()->where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            RateLimiter::hit($key, self::LOGIN_LOCKOUT_SECONDS);

            return response()->json([
                'message' => 'Invalid credentials.',
            ], JsonResponse::HTTP_UNAUTHORIZED);
        }

        RateLimiter::clear($key);

        if (! $user->hasVerifiedEmail() && ! $user->hasPendingVerificationCode()) {
            MobileVerificationController::sendCode($user);
        }

        $token = $user->createToken($validated['device_name'], ['*'], now()->addDays(30));

        return response()->json([
            'data' => [
                'user' => UserResource::make($user)->resolve($request),
                'token' => $token->plainTextToken,
                'requires_verification' => ! $user->hasVerifiedEmail(),
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out.',
        ]);
    }
}
