<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    private const MAX_LOGIN_ATTEMPTS = 5;

    private const LOGIN_LOCKOUT_SECONDS = 300;

    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create($request->validated());
        $user->sendEmailVerificationNotification();

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return UserResource::make($user)
            ->response()
            ->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $key = $this->throttleKey($request->input('email'));

        if (RateLimiter::tooManyAttempts($key, self::MAX_LOGIN_ATTEMPTS)) {
            return $this->lockedOutResponse($key);
        }

        if (! Auth::guard('web')->attempt($request->validated())) {
            RateLimiter::hit($key, self::LOGIN_LOCKOUT_SECONDS);

            return response()->json([
                'message' => 'Invalid credentials.',
            ], JsonResponse::HTTP_UNAUTHORIZED);
        }

        RateLimiter::clear($key);

        $request->session()->regenerate();

        return UserResource::make($request->user())->response();
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Logged out.',
        ]);
    }

    public function user(Request $request): JsonResponse
    {
        return UserResource::make($request->user())->response();
    }

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validated();
        $emailChanged = $user->email !== $validated['email'];

        $user->fill($validated);
        if ($emailChanged) {
            $user->email_verified_at = null;
        }
        $user->save();

        if ($emailChanged) {
            $user->sendEmailVerificationNotification();
        }

        return UserResource::make($user)->response();
    }

    private function throttleKey(string $email): string
    {
        return 'login-attempts:'.hash('sha256', Str::lower($email));
    }

    private function lockedOutResponse(string $key): JsonResponse
    {
        $seconds = RateLimiter::availableIn($key);

        return response()->json([
            'message' => "Too many failed attempts. Try again in {$seconds} seconds.",
            'retry_after' => $seconds,
        ], JsonResponse::HTTP_TOO_MANY_REQUESTS);
    }
}
