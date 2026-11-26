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
            ->assertJsonPath('data.recommendations.0.type', 'profile')
            ->assertJsonPath('data.recommendations.1.type', 'onboarding')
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

    public function test_profile_card_uses_height_and_weight_for_bmi_guidance(): void
    {
        $user = User::factory()->create([
            'height_cm' => 170,
            'weight_kg' => 95,
        ]);
        Activity::factory()->for($user)->count(6)->create();

        $response = $this->actingAs($user)->getJson('/api/recommendations')->assertOk();

        $profile = collect($response->json('data.recommendations'))
            ->firstWhere('type', 'profile');

        $this->assertNotNull($profile);
        $this->assertStringContainsString('BMI 32.9', $profile['body']);
        $this->assertStringContainsString('95.0 kg', $profile['body']);
    }

    public function test_new_account_is_not_asked_to_check_in_right_after_registering(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->getJson('/api/check-in')
            ->assertOk()
            ->assertJsonPath('data.due', false)
            ->assertJsonPath('data.days_since', 0);
    }

    public function test_minor_profile_card_does_not_apply_adult_bmi_categories(): void
    {
        $user = User::factory()->create([
            'birth_date' => now()->subYears(12)->toDateString(),
            'height_cm' => 150,
            'weight_kg' => 40,
        ]);

        $response = $this->actingAs($user)->getJson('/api/recommendations')->assertOk();
        $body = collect($response->json('data.recommendations'))->firstWhere('type', 'profile')['body'];

        $this->assertStringContainsString('BMI 17.8', $body);
        $this->assertStringNotContainsString('underweight', $body);
    }

    public function test_check_in_is_due_two_weeks_after_registering_until_completed(): void
    {
        $user = User::factory()->create([
            'created_at' => now()->subDays(15),
        ]);

        $this->actingAs($user)
            ->getJson('/api/check-in')
            ->assertOk()
            ->assertJsonPath('data.due', true)
            ->assertJsonPath('data.days_since', 15)
            ->assertJsonPath('data.last_checkin_at', null);

        $this->actingAs($user)
            ->postJson('/api/check-in', ['weight_kg' => 62.5])
            ->assertOk()
            ->assertJsonPath('data.due', false)
            ->assertJsonPath('data.days_since', 0);

        $user->refresh();
        $this->assertNotNull($user->last_checkin_at);
        $this->assertSame('62.5', $user->weight_kg);
        $this->assertDatabaseHas('health_records', [
            'user_id' => $user->id,
            'record_type' => 'Weight',
        ]);
    }

    public function test_check_in_is_due_again_after_the_interval(): void
    {
        $intervalDays = (int) config('healthsync.checkin.interval_days');
        $user = User::factory()->create([
            'last_checkin_at' => now()->subDays($intervalDays + 1),
        ]);

        $this->actingAs($user)
            ->getJson('/api/check-in')
            ->assertOk()
            ->assertJsonPath('data.due', true)
            ->assertJsonPath('data.days_since', $intervalDays + 1);

        $response = $this->actingAs($user)->getJson('/api/recommendations')->assertOk();

        $this->assertTrue($response->json('data.check_in.due'));
    }

    public function test_check_in_validates_weight_within_configured_limits(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/check-in', ['weight_kg' => 999])
            ->assertJsonValidationErrors(['weight_kg']);
    }

    public function test_check_in_requires_authentication(): void
    {
        $this->getJson('/api/check-in')->assertUnauthorized();
        $this->postJson('/api/check-in', ['weight_kg' => 60])->assertUnauthorized();
    }
}
