<?php

namespace Tests\Feature\Api;

use App\Models\Activity;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ActivityTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_create_an_activity(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('HealthSync Android')->plainTextToken;
        $startedAt = now()->subMinutes(31)->startOfMinute();
        $endedAt = $startedAt->copy()->addMinutes(30);

        $response = $this->withToken($token)
            ->postJson('/api/activities', [
                'activity_type' => 'jogging',
                'source' => 'gps',
                'started_at' => $startedAt->toIso8601String(),
                'ended_at' => $endedAt->toIso8601String(),
                'distance_m' => 2300.5,
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.activity_type', 'jogging')
            ->assertJsonPath('data.source', 'gps')
            ->assertJsonPath('data.duration_seconds', 1800)
            ->assertJsonPath('data.distance_m', 2300.5)
            ->assertJsonPath('data.visibility', 'private')
            ->assertJsonPath('data.metrics_verified', false)
            ->assertJsonMissingPath('data.user_id');

        $activity = Activity::query()->findOrFail($response->json('data.id'));

        $this->assertSame($user->id, $activity->user_id);
        $this->assertSame(1800, $activity->duration_seconds);
        $this->assertSame('2300.50', $activity->distance_m);
        $this->assertSame('private', $activity->visibility);
    }

    public function test_manual_activities_are_supported_and_private_by_default(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/activities', $this->activityData())
            ->assertCreated()
            ->assertJsonPath('data.activity_type', 'walking')
            ->assertJsonPath('data.source', 'manual')
            ->assertJsonPath('data.visibility', 'private')
            ->assertJsonPath('data.metrics_verified', false);
    }

    public function test_activity_creation_accepts_pause_adjusted_duration(): void
    {
        $user = User::factory()->create();
        $startedAt = now()->subMinutes(31)->startOfMinute();

        $this->actingAs($user)
            ->postJson('/api/activities', [
                'activity_type' => 'walking',
                'source' => 'gps',
                'started_at' => $startedAt->toIso8601String(),
                'ended_at' => $startedAt->copy()->addMinutes(30)->toIso8601String(),
                'duration_seconds' => 1200,
                'distance_m' => 1800,
            ])
            ->assertCreated()
            ->assertJsonPath('data.duration_seconds', 1200)
            ->assertJsonPath('data.metrics_verified', false);
    }

    public function test_activity_creation_rejects_invalid_values_and_client_owned_fields(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $startedAt = now()->subMinutes(31)->startOfMinute();
        $basePayload = [
            'activity_type' => 'walking',
            'source' => 'manual',
            'started_at' => $startedAt->toIso8601String(),
            'ended_at' => $startedAt->copy()->addMinutes(30)->toIso8601String(),
            'distance_m' => 2500,
        ];

        $invalidPayloads = [
            [['activity_type' => 'cycling'], 'activity_type'],
            [['source' => 'wearable'], 'source'],
            [['started_at' => now()->addMinute()->toIso8601String()], 'started_at'],
            [['ended_at' => $startedAt->copy()->subMinute()->toIso8601String()], 'ended_at'],
            [
                [
                    'started_at' => now()->subDays(2)->toIso8601String(),
                    'ended_at' => now()->subDays(2)->addHours(25)->toIso8601String(),
                ],
                'ended_at',
            ],
            [['distance_m' => 0], 'distance_m'],
            [['distance_m' => 500001], 'distance_m'],
            [['user_id' => $otherUser->id], 'user_id'],
            [['duration_seconds' => 0], 'duration_seconds'],
            [['duration_seconds' => 1801], 'duration_seconds'],
            [['visibility' => 'public'], 'visibility'],
        ];

        foreach ($invalidPayloads as [$overrides, $errorKey]) {
            $this->actingAs($user)
                ->postJson('/api/activities', array_merge($basePayload, $overrides))
                ->assertUnprocessable()
                ->assertJsonValidationErrors([$errorKey]);
        }

        $this->assertDatabaseCount('activities', 0);
    }

    public function test_activity_endpoints_require_authentication(): void
    {
        $this->getJson('/api/activities')->assertUnauthorized();
        $this->postJson('/api/activities', [])->assertUnauthorized();
    }

    public function test_user_can_list_only_their_own_activities(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $token = $user->createToken('HealthSync Android')->plainTextToken;
        $olderActivity = Activity::factory()->for($user)->create([
            'started_at' => now()->subHours(2),
            'ended_at' => now()->subHours(1)->subMinutes(30),
        ]);
        $newerActivity = Activity::factory()->for($user)->create([
            'started_at' => now()->subHour(),
            'ended_at' => now()->subMinutes(30),
        ]);
        Activity::factory()->for($otherUser)->create();

        $this->withToken($token)
            ->getJson('/api/activities')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $newerActivity->id)
            ->assertJsonPath('data.1.id', $olderActivity->id);
    }

    public function test_activity_export_returns_only_the_users_own_csv_rows(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $activity = Activity::factory()->for($user)->create([
            'activity_type' => 'jogging',
            'distance_m' => 3200,
        ]);
        Activity::factory()->for($otherUser)->create();

        $response = $this->actingAs($user)->get('/api/activities/export');

        $response->assertOk();
        $this->assertStringContainsString('text/csv', $response->headers->get('content-type'));

        $csv = $response->streamedContent();

        $this->assertStringContainsString('activity_type', $csv);
        $this->assertStringContainsString((string) $activity->id, $csv);
        $this->assertStringContainsString('jogging', $csv);
        $this->assertSame(2, substr_count(trim($csv), "\n") + 1);
    }

    public function test_activity_export_requires_authentication(): void
    {
        $this->getJson('/api/activities/export')->assertUnauthorized();
    }

    public function test_account_deletion_cascades_to_activities(): void
    {
        $user = User::factory()->create([
            'password' => 'SecurePass123',
        ]);
        $activity = Activity::factory()->for($user)->create();
        $token = $user->createToken('HealthSync Android')->plainTextToken;

        $this->withToken($token)
            ->deleteJson('/api/mobile/account', [
                'password' => 'SecurePass123',
            ])
            ->assertOk();

        $this->assertDatabaseMissing('activities', [
            'id' => $activity->id,
        ]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function activityData(array $overrides = []): array
    {
        $startedAt = now()->subMinutes(31)->startOfMinute();

        return array_merge([
            'activity_type' => 'walking',
            'source' => 'manual',
            'started_at' => $startedAt->toIso8601String(),
            'ended_at' => $startedAt->copy()->addMinutes(30)->toIso8601String(),
            'distance_m' => 2500,
        ], $overrides);
    }
}
