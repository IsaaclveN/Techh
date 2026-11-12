<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoUserSeeder extends Seeder
{
    /**
     * Seed a populated demo account so evaluators see the full system
     * (achievements, streaks, recommendations, history) on first login.
     */
    public function run(): void
    {
        $user = User::query()->updateOrCreate(
            ['email' => 'demo@healthsync.app'],
            [
                'name' => 'Demo User',
                'password' => Hash::make(env('DEMO_USER_PASSWORD', 'Demo1234')),
                'birth_date' => '2003-05-12',
                'height_cm' => 168,
                'weight_kg' => 62,
            ],
        );

        if ($user->activities()->count() > 0) {
            return;
        }

        $route = fn (float $lat, float $lng, int $points): array => collect(range(0, $points - 1))
            ->map(fn (int $i): array => [
                'latitude' => round($lat + $i * 0.0008, 6),
                'longitude' => round($lng + ($i % 5) * 0.0004, 6),
            ])->all();

        // Two weeks of sessions: mixes walk/jog, a 3-day streak, an early
        // session, a 30+ min one, and a 5 km day — unlocks several
        // achievements and feeds the k-means recommendation service.
        $sessions = [
            [-14, 'walking', 1350, 900],
            [-13, 'walking', 1600, 1020],
            [-12, 'jogging', 2400, 1080],
            [-10, 'walking', 1800, 960],
            [-9, 'jogging', 3200, 1320],
            [-7, 'walking', 1450, 840],
            [-5, 'jogging', 5200, 2160],   // 5 km+ single day
            [-4, 'walking', 2200, 1140],
            [-3, 'jogging', 2800, 1260],   // streak day 1
            [-2, 'walking', 1900, 1020],   // streak day 2
            [-1, 'jogging', 2600, 1140],   // streak day 3
        ];

        foreach ($sessions as [$daysAgo, $type, $meters, $seconds]) {
            $start = now()->addDays($daysAgo)->setTime(6, 45);
            $user->activities()->create([
                'activity_type' => $type,
                'source' => 'gps',
                'started_at' => $start,
                'ended_at' => $start->copy()->addSeconds($seconds),
                'duration_seconds' => $seconds,
                'distance_m' => $meters,
                'route' => $route(14.5995, 120.9842, 20),
            ]);
        }

        $user->goals()->create([
            'title' => 'Daily active minutes',
            'metric' => 'minutes',
            'activity_type' => null,
            'period' => 'daily',
            'target_value' => 30,
            'is_active' => true,
        ]);

        foreach ([-2, -1, 0] as $daysAgo) {
            $user->healthRecords()->create([
                'record_type' => 'hydration',
                'record_date' => now()->addDays($daysAgo)->toDateString(),
                'notes' => 'water 1500 ml',
            ]);
        }

        $user->healthRecords()->create([
            'record_type' => 'diet',
            'record_date' => now()->toDateString(),
            'notes' => 'lunch: manok adobo, kanin (protein, carbs)',
        ]);
    }
}
