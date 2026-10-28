<?php

namespace Tests\Feature\Api;

use App\Models\Goal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GoalTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_create_a_goal(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('HealthSync Android')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/goals', [
                'title' => 'Morning walks',
                'metric' => 'duration',
                'activity_type' => 'walking',
                'period' => 'daily',
                'target_value' => 1800,
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.title', 'Morning walks')
            ->assertJsonPath('data.metric', 'duration')
            ->assertJsonPath('data.activity_type', 'walking')
            ->assertJsonPath('data.period', 'daily')
            ->assertJsonPath('data.target_value', 1800)
            ->assertJsonPath('data.is_active', true)
            ->assertJsonMissingPath('data.user_id');

        $goal = Goal::query()->findOrFail($response->json('data.id'));

        $this->assertSame($user->id, $goal->user_id);
        $this->assertTrue($goal->is_active);
    }

    public function test_goal_creation_accepts_null_activity_type_for_all_types(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/goals', $this->goalData(['activity_type' => null]))
            ->assertCreated()
            ->assertJsonPath('data.activity_type', null);
    }

    public function test_goal_creation_rejects_invalid_values_and_client_owned_fields(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $minTarget = (int) config('healthsync.goal.min_target_seconds');
        $maxDaily = (int) config('healthsync.goal.max_daily_target_seconds');
        $maxWeekly = (int) config('healthsync.goal.max_weekly_target_seconds');

        $invalidPayloads = [
            [['metric' => 'distance'], 'metric'],
            [['metric' => 'calories'], 'metric'],
            [['activity_type' => 'cycling'], 'activity_type'],
            [['period' => 'monthly'], 'period'],
            [['target_value' => $minTarget - 1], 'target_value'],
            [['target_value' => $maxWeekly + 1], 'target_value'],
            [['period' => 'daily', 'target_value' => $maxDaily + 1], 'target_value'],
            [['title' => str_repeat('a', 61)], 'title'],
            [['is_active' => 'yes'], 'is_active'],
            [['user_id' => $otherUser->id], 'user_id'],
        ];

        foreach ($invalidPayloads as [$overrides, $errorKey]) {
            $this->actingAs($user)
                ->postJson('/api/goals', $this->goalData($overrides))
                ->assertUnprocessable()
                ->assertJsonValidationErrors([$errorKey]);
        }

        $this->assertDatabaseCount('goals', 0);
    }

    public function test_goal_target_above_daily_limit_is_allowed_for_weekly_period(): void
    {
        $user = User::factory()->create();
        $target = (int) config('healthsync.goal.max_daily_target_seconds') + 3600;

        $this->actingAs($user)
            ->postJson('/api/goals', $this->goalData([
                'period' => 'weekly',
                'target_value' => $target,
            ]))
            ->assertCreated()
            ->assertJsonPath('data.period', 'weekly')
            ->assertJsonPath('data.target_value', $target);
    }

    public function test_goal_endpoints_require_authentication(): void
    {
        $goal = Goal::factory()->create();

        $this->getJson('/api/goals')->assertUnauthorized();
        $this->postJson('/api/goals', [])->assertUnauthorized();
        $this->patchJson("/api/goals/{$goal->id}", [])->assertUnauthorized();
        $this->deleteJson("/api/goals/{$goal->id}")->assertUnauthorized();
    }

    public function test_user_can_list_only_their_own_goals_active_first(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $token = $user->createToken('HealthSync Android')->plainTextToken;
        $inactiveGoal = Goal::factory()->for($user)->create(['is_active' => false]);
        $activeGoal = Goal::factory()->for($user)->create();
        Goal::factory()->for($otherUser)->create();

        $this->withToken($token)
            ->getJson('/api/goals')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $activeGoal->id)
            ->assertJsonPath('data.1.id', $inactiveGoal->id);
    }

    public function test_user_can_update_deactivate_and_reactivate_own_goal(): void
    {
        $user = User::factory()->create();
        $goal = Goal::factory()->for($user)->create(['target_value' => 1800]);

        $this->actingAs($user)
            ->patchJson("/api/goals/{$goal->id}", ['is_active' => false])
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->actingAs($user)
            ->patchJson("/api/goals/{$goal->id}", [
                'title' => 'Evening jogs',
                'activity_type' => 'jogging',
                'period' => 'weekly',
                'target_value' => 90000,
                'is_active' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Evening jogs')
            ->assertJsonPath('data.activity_type', 'jogging')
            ->assertJsonPath('data.period', 'weekly')
            ->assertJsonPath('data.target_value', 90000)
            ->assertJsonPath('data.is_active', true);
    }

    public function test_update_applies_existing_goal_period_to_target_limits(): void
    {
        $user = User::factory()->create();
        $dailyGoal = Goal::factory()->for($user)->create(['period' => 'daily']);
        $overDaily = (int) config('healthsync.goal.max_daily_target_seconds') + 1;

        $this->actingAs($user)
            ->patchJson("/api/goals/{$dailyGoal->id}", ['target_value' => $overDaily])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['target_value']);

        $weeklyGoal = Goal::factory()->for($user)->create(['period' => 'weekly']);

        $this->actingAs($user)
            ->patchJson("/api/goals/{$weeklyGoal->id}", ['target_value' => $overDaily])
            ->assertOk()
            ->assertJsonPath('data.target_value', $overDaily);
    }

    public function test_user_cannot_update_or_delete_another_users_goal(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $otherGoal = Goal::factory()->for($otherUser)->create();

        $this->actingAs($user)
            ->patchJson("/api/goals/{$otherGoal->id}", ['title' => 'Hijacked'])
            ->assertNotFound();

        $this->actingAs($user)
            ->deleteJson("/api/goals/{$otherGoal->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('goals', [
            'id' => $otherGoal->id,
            'user_id' => $otherUser->id,
        ]);
    }

    public function test_user_can_delete_own_goal(): void
    {
        $user = User::factory()->create();
        $goal = Goal::factory()->for($user)->create();

        $this->actingAs($user)
            ->deleteJson("/api/goals/{$goal->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('goals', ['id' => $goal->id]);
    }

    public function test_account_deletion_cascades_to_goals(): void
    {
        $user = User::factory()->create([
            'password' => 'SecurePass123',
        ]);
        $goal = Goal::factory()->for($user)->create();
        $token = $user->createToken('HealthSync Android')->plainTextToken;

        $this->withToken($token)
            ->deleteJson('/api/mobile/account', [
                'password' => 'SecurePass123',
            ])
            ->assertOk();

        $this->assertDatabaseMissing('goals', [
            'id' => $goal->id,
        ]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function goalData(array $overrides = []): array
    {
        return array_merge([
            'metric' => 'duration',
            'activity_type' => 'walking',
            'period' => 'daily',
            'target_value' => 1800,
        ], $overrides);
    }
}
