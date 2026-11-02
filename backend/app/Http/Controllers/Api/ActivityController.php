<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Activities\StoreActivityRequest;
use App\Http\Resources\ActivityResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ActivityController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $activities = $request->user()
            ->activities()
            ->orderByDesc('started_at')
            ->orderByDesc('id')
            ->get();

        return ActivityResource::collection($activities);
    }

    public function store(StoreActivityRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $startedAt = Carbon::parse($validated['started_at'])->utc();
        $endedAt = Carbon::parse($validated['ended_at'])->utc();

        $activity = $request->user()->activities()->create([
            'activity_type' => $validated['activity_type'],
            'source' => $validated['source'],
            'started_at' => $startedAt,
            'ended_at' => $endedAt,
            'duration_seconds' => $validated['duration_seconds'] ?? (int) $startedAt->diffInSeconds($endedAt),
            'distance_m' => $validated['distance_m'],
            'route' => $validated['route'] ?? null,
        ]);

        return ActivityResource::make($activity->refresh())
            ->response()
            ->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    public function export(Request $request): StreamedResponse
    {
        $activities = $request->user()
            ->activities()
            ->orderBy('started_at')
            ->get();

        return response()->streamDownload(function () use ($activities): void {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, [
                'id', 'activity_type', 'source', 'started_at', 'ended_at',
                'duration_seconds', 'distance_m', 'visibility',
            ]);

            foreach ($activities as $activity) {
                fputcsv($handle, [
                    $activity->id,
                    $activity->activity_type,
                    $activity->source,
                    $activity->started_at?->toIso8601String(),
                    $activity->ended_at?->toIso8601String(),
                    $activity->duration_seconds,
                    $activity->distance_m,
                    $activity->visibility,
                ]);
            }

            fclose($handle);
        }, 'healthsync-activities-'.now()->toDateString().'.csv', [
            'Content-Type' => 'text/csv',
        ]);
    }
}
