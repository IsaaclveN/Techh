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

class MobileAuthController extends Controller
{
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

        $token = $user->createToken($validated['device_name'], ['*'], now()->addDays(30));

        return response()->json([
            'data' => [
                'user' => UserResource::make($user)->resolve($request),
                'token' => $token->plainTextToken,
            ],
        ], JsonResponse::HTTP_CREATED);
    }

    public function login(MobileLoginRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = User::query()->where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Invalid credentials.',
            ], JsonResponse::HTTP_UNAUTHORIZED);
        }

        $token = $user->createToken($validated['device_name'], ['*'], now()->addDays(30));

        return response()->json([
            'data' => [
                'user' => UserResource::make($user)->resolve($request),
                'token' => $token->plainTextToken,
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
