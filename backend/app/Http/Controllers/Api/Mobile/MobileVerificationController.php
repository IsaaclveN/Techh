<?php

namespace App\Http\Controllers\Api\Mobile;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Mail\VerificationCodeMail;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class MobileVerificationController extends Controller
{
    public function verify(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'digits:6'],
        ]);

        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json([
                'data' => ['user' => UserResource::make($user)->resolve($request)],
            ]);
        }

        if (! $user->confirmVerificationCode($validated['code'])) {
            return response()->json([
                'message' => $user->hasPendingVerificationCode()
                    ? 'That code is incorrect. Please try again.'
                    : 'Your code expired or too many attempts were made. Request a new code.',
            ], JsonResponse::HTTP_UNPROCESSABLE_ENTITY);
        }

        return response()->json([
            'data' => ['user' => UserResource::make($user)->resolve($request)],
        ]);
    }

    public function resend(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Email is already verified.',
            ], JsonResponse::HTTP_UNPROCESSABLE_ENTITY);
        }

        if (! $user->canRequestVerificationCode()) {
            $seconds = 60 - (int) $user->verification_code_sent_at->diffInSeconds(now());

            return response()->json([
                'message' => "Please wait {$seconds} seconds before requesting a new code.",
                'retry_after' => max(1, $seconds),
            ], JsonResponse::HTTP_TOO_MANY_REQUESTS);
        }

        self::sendCode($user);

        return response()->json([
            'message' => 'A new verification code was sent to your email.',
        ]);
    }

    public static function sendCode($user): void
    {
        $code = $user->issueVerificationCode();

        try {
            Mail::to($user->email)->send(new VerificationCodeMail($code, $user->name));
        } catch (\Throwable $exception) {
            Log::warning('Failed to send verification code email', [
                'user_id' => $user->id,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
