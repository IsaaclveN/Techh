<?php

namespace Tests\Feature\Api;

use App\Models\Activity;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecommendationTest extends TestCase
{
    use RefreshDatabase;

    public function test_recommendations_require_authentication(): void
    {
        $this->getJson('/api/recommendations')->assertUnauthorized();
    }

    public function test_insufficient_data_state_is_honest_below_the_minimum(): void
    {
        $user = User::factory()->create();
        Activity::factory()->for($user)->count(2)->create();

        $this->actingAs($user)
            ->getJson('/api/recommendations')
            ->assertOk()
            ->assertJsonPath('data.status', 'insufficient_data')
            ->assertJsonPath('data.activity_count', 2)
            ->assertJsonPath('data.recommendations.0.type', 'onboarding')
            ->assertJsonPath(
                'data.model.minimum_activities',
                config('healthsync.recommendation.min_activities'),
            );
    }

    public function test_personalized_recommendations_use_the_users_own_activities(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        for ($week = 0; $week < 4; $week++) {
            Activity::factory()->for($user)->create([
                'activity_type' => 'walking',
                'started_at' => now()->subWeeks(3 - $week)->subMinutes(40),
                'ended_at' => now()->subWeeks(3 - $week)->subMinutes(10),
                'duration_seconds' => 1800,
                'distance_m' => 2400,
            ]);
        }

        Activity::factory()->for($user)->create([
            'activity_type' => 'jogging',
            'duration_seconds' => 1200,
            'distance_m' => 3000,
        ]);

        // Another user's activities must not influence this user's results.
        Activity::factory()->for($otherUser)->count(20)->create([
            'duration_seconds' => 7200,
            'distance_m' => 12000,
        ]);

        $response = $this->actingAs($user)->getJson('/api/recommendations');

        $response->assertOk()
            ->assertJsonPath('data.status', 'ok')
            ->assertJsonPath('data.activity_count', 5)
            ->assertJsonStructure([
                'data' => [
                    'status',
                    'activity_count',
                    'model' => ['method', 'clusters', 'silhouette', 'weeks_analyzed'],
                    'recommendations' => [
                        '*' => ['type', 'title', 'body', 'evidence'],
                    ],
                ],
            ]);

        $bodies = collect($response->json('data.recommendations'))->pluck('body')->implode(' ');

        $this->assertStringContainsString('30 min', $bodies);
        $this->assertStringNotContainsString('120 min', $bodies);
    }

    public function test_recommendations_are_general_wellness_not_medical_advice(): void
    {
        $user = User::factory()->create();
        Activity::factory()->for($user)->count(6)->create();

        $response = $this->actingAs($user)->getJson('/api/recommendations')->assertOk();

        $bodies = collect($response->json('data.recommendations'))
            ->pluck('body')
            ->implode(' ')
            .collect($response->json('data.recommendations'))->pluck('title')->implode(' ');

        foreach (['diagnos', 'medication', 'prescrib', 'treatment'] as $term) {
            $this->assertStringNotContainsStringIgnoringCase($term, $bodies);
        }
    }
}
