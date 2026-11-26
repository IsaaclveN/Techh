<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Bi-weekly status check-in: keeps profile stats fresh so recommendations stay accurate. */
class CheckinController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->status($request->user()),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $heightLimits = config('healthsync.profile.height_cm');
        $weightLimits = config('healthsync.profile.weight_kg');

        $validated = $request->validate([
            'weight_kg' => [
                'required',
                'numeric',
                'between:'.$weightLimits['min'].','.$weightLimits['max'],
            ],
            'height_cm' => [
                'nullable',
                'numeric',
                'between:'.$heightLimits['min'].','.$heightLimits['max'],
            ],
        ]);

        /** @var User $user */
        $user = $request->user();
        $user->weight_kg = $validated['weight_kg'];

        if (array_key_exists('height_cm', $validated) && $validated['height_cm'] !== null) {
            $user->height_cm = $validated['height_cm'];
        }

        $user->last_checkin_at = now();
        $user->save();

        $user->healthRecords()->create([
            'record_type' => 'Weight',
            'record_date' => now()->toDateString(),
            'notes' => sprintf('Check-in: %s kg', $user->weight_kg),
        ]);

        return response()->json([
            'data' => $this->status($user),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function status(User $user): array
    {
        return [
            ...$user->checkInStatus(),
            'weight_kg' => $user->weight_kg === null ? null : (float) $user->weight_kg,
            'height_cm' => $user->height_cm === null ? null : (float) $user->height_cm,
        ];
    }
}
