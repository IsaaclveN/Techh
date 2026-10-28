<?php

namespace Database\Factories;

use App\Models\Activity;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Activity>
 */
class ActivityFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'activity_type' => 'walking',
            'source' => 'manual',
            'started_at' => now()->subMinutes(31)->startOfMinute(),
            'ended_at' => now()->subMinute()->startOfMinute(),
            'duration_seconds' => 1800,
            'distance_m' => 2500,
        ];
    }
}
