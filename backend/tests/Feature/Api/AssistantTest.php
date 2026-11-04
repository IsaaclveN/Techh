<?php

namespace Tests\Feature\Api;

use App\Models\Activity;
use App\Models\Goal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AssistantTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_message_the_assistant(): void
    {
        $this->postJson('/api/assistant/message', ['message' => 'hello'])
            ->assertUnauthorized();
    }

    public function test_message_is_required(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/assistant/message', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('message');
    }

    public function test_goal_intent_creates_a_goal_for_the_user(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/assistant/message', [
            'message' => 'bro gawan mo nga ako ng goal na 30 min daily',
        ])
            ->assertOk()
            ->assertJsonPath('data.action.type', 'goal_created')
            ->assertJsonPath('data.action.target_minutes', 30);

        $goal = Goal::query()->where('user_id', $user->id)->first();

        $this->assertNotNull($goal);
        $this->assertSame('daily', $goal->period);
        $this->assertSame(1800, $goal->target_value);
    }

    public function test_goal_intent_without_minutes_asks_for_details(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/assistant/message', ['message' => 'gawan mo ako ng goal'])
            ->assertOk()
            ->assertJsonPath('data.action', null);

        $this->assertDatabaseCount('goals', 0);
    }

    public function test_food_intent_returns_nutrition_tips(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $response = $this->postJson('/api/assistant/message', [
            'message' => 'anong pwedeng kainin after workout?',
        ])->assertOk();

        $this->assertStringContainsString('protein', $response->json('data.reply'));
    }

    public function test_stats_intent_reports_streak_and_level(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        Activity::factory()->for($user)->create([
            'activity_type' => 'walking',
            'started_at' => now()->setTime(7, 0),
            'ended_at' => now()->setTime(7, 30),
            'duration_seconds' => 1800,
            'distance_m' => 2000,
        ]);

        $response = $this->postJson('/api/assistant/message', ['message' => 'kumusta streak ko?'])
            ->assertOk();

        $this->assertStringContainsString('streak', $response->json('data.reply'));
        $this->assertStringContainsString('Level', $response->json('data.reply'));
    }

    public function test_unknown_message_returns_help_text(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $response = $this->postJson('/api/assistant/message', ['message' => 'asdfghjkl'])
            ->assertOk();

        $this->assertStringContainsString('I can help', $response->json('data.reply'));
    }
}
