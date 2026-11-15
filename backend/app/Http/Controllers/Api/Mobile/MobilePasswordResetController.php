<?php

namespace App\Http\Controllers\Api\Mobile;

use App\Http\Controllers\Controller;
use App\Mail\PasswordResetCodeMail;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rules\Password;

class MobilePasswordResetController extends Controller
{
    public function forgot(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
        ]);

        $user = User::query()->where('email', $validated['email'])->first();

        if ($user === null) {
            return response()->json([
                'message' => 'If an account with that email exists, a reset code was sent.',
            ]);
        }

        if (! $user->canRequestPasswordResetCode()) {
            $seconds = 60 - (int) $user->password_reset_code_sent_at->diffInSeconds(now());

            return response()->json([
                'message' => "Please wait {$seconds} seconds before requesting a new code.",
                'retry_after' => max(1, $seconds),
            ], JsonResponse::HTTP_TOO_MANY_REQUESTS);
        }

        $this->sendCode($user);

        return response()->json([
            'message' => 'If an account with that email exists, a reset code was sent.',
        ]);
    }

    public function reset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'code' => ['required', 'string', 'digits:6'],
            'password' => [
                'required',
                'string',
                'confirmed',
                Password::min(8)->letters()->mixedCase()->numbers()->symbols()->uncompromised(),
            ],
        ]);

        $user = User::query()->where('email', $validated['email'])->first();

        if ($user === null || ! $user->confirmPasswordResetCode($validated['code'])) {
            return response()->json([
                'message' => 'The code is incorrect or has expired. Please try again.',
            ], JsonResponse::HTTP_UNPROCESSABLE_ENTITY);
        }

        $user->password = $validated['password'];
        $user->save();

        $user->tokens()->delete();

        return response()->json([
            'message' => 'Password updated. You can now sign in with your new password.',
        ]);
    }

    private function sendCode(User $user): void
    {
        $code = $user->issuePasswordResetCode();

        try {
            Mail::to($user->email)->send(new PasswordResetCodeMail($code, $user->name));
        } catch (\Throwable $exception) {
            Log::warning('Failed to send password reset code email', [
                'user_id' => $user->id,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
