<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HealthRecordTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_list_only_their_health_records(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        $record = $user->healthRecords()->create([
            'record_type' => 'Appointment',
            'record_date' => '2026-10-18',
            'notes' => 'Annual checkup',
        ]);
        $otherUser->healthRecords()->create([
            'record_type' => 'Appointment',
            'record_date' => '2026-10-19',
        ]);

        $this->actingAs($user)
            ->getJson('/api/health-records')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $record->id)
            ->assertJsonPath('data.0.record_date', '2026-10-18');
    }

    public function test_user_can_create_a_health_record_owned_by_the_authenticated_user(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/health-records', [
                'user_id' => $otherUser->id,
                'record_type' => 'Lab result',
                'record_date' => '2026-10-18',
                'notes' => 'Review with provider',
            ])
            ->assertCreated()
            ->assertJsonPath('data.record_type', 'Lab result')
            ->assertJsonPath('data.record_date', '2026-10-18')
            ->assertJsonMissingPath('data.user_id');

        $this->assertDatabaseHas('health_records', [
            'user_id' => $user->id,
            'record_type' => 'Lab result',
        ]);
        $this->assertDatabaseMissing('health_records', [
            'user_id' => $otherUser->id,
            'record_type' => 'Lab result',
        ]);
    }

    public function test_user_can_show_update_and_delete_their_health_record(): void
    {
        $user = User::factory()->create();
        $record = $user->healthRecords()->create([
            'record_type' => 'Appointment',
            'record_date' => '2026-10-18',
            'notes' => null,
        ]);

        $this->actingAs($user)
            ->getJson("/api/health-records/{$record->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $record->id)
            ->assertJsonPath('data.record_type', 'Appointment');

        $this->patchJson("/api/health-records/{$record->id}", [
            'record_type' => 'Lab result',
            'notes' => 'Updated notes',
        ])
            ->assertOk()
            ->assertJsonPath('data.record_type', 'Lab result')
            ->assertJsonPath('data.record_date', '2026-10-18')
            ->assertJsonPath('data.notes', 'Updated notes');

        $this->deleteJson("/api/health-records/{$record->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('health_records', ['id' => $record->id]);
    }

    public function test_put_updates_a_health_record(): void
    {
        $user = User::factory()->create();
        $record = $user->healthRecords()->create([
            'record_type' => 'Appointment',
            'record_date' => '2026-10-18',
        ]);

        $this->actingAs($user)
            ->putJson("/api/health-records/{$record->id}", [
                'record_type' => 'Vaccination',
                'record_date' => '2026-10-20',
            ])
            ->assertOk()
            ->assertJsonPath('data.record_type', 'Vaccination')
            ->assertJsonPath('data.record_date', '2026-10-20');
    }

    public function test_store_and_update_validate_health_record_fields(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/health-records', [
                'record_type' => '',
                'record_date' => 'not-a-date',
                'notes' => ['invalid'],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['record_type', 'record_date', 'notes']);

        $record = $user->healthRecords()->create([
            'record_type' => 'Appointment',
            'record_date' => '2026-10-18',
        ]);

        $this->patchJson("/api/health-records/{$record->id}", [
            'record_type' => '',
            'record_date' => 'not-a-date',
            'notes' => ['invalid'],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['record_type', 'record_date', 'notes']);
    }

    public function test_all_health_record_endpoints_require_authentication(): void
    {
        $record = User::factory()->create()->healthRecords()->create([
            'record_type' => 'Appointment',
            'record_date' => '2026-10-18',
        ]);

        $this->getJson('/api/health-records')->assertUnauthorized();
        $this->postJson('/api/health-records', [])->assertUnauthorized();
        $this->getJson("/api/health-records/{$record->id}")->assertUnauthorized();
        $this->putJson("/api/health-records/{$record->id}", [])->assertUnauthorized();
        $this->patchJson("/api/health-records/{$record->id}", [])->assertUnauthorized();
        $this->deleteJson("/api/health-records/{$record->id}")->assertUnauthorized();
    }

    public function test_health_record_export_returns_only_the_users_own_csv_rows(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $record = $user->healthRecords()->create([
            'record_type' => 'Weight',
            'record_date' => now()->subDay()->toDateString(),
            'notes' => 'Morning weigh-in',
        ]);
        $otherUser->healthRecords()->create([
            'record_type' => 'Blood pressure',
            'record_date' => now()->toDateString(),
        ]);

        $response = $this->actingAs($user)->get('/api/health-records/export');

        $response->assertOk();
        $csv = $response->streamedContent();

        $this->assertStringContainsString('record_type', $csv);
        $this->assertStringContainsString((string) $record->id, $csv);
        $this->assertStringContainsString('Weight', $csv);
        $this->assertSame(2, substr_count(trim($csv), "\n") + 1);
    }

    public function test_health_record_export_requires_authentication(): void
    {
        $this->getJson('/api/health-records/export')->assertUnauthorized();
    }

    public function test_user_cannot_show_update_or_delete_another_users_record(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $record = $otherUser->healthRecords()->create([
            'record_type' => 'Appointment',
            'record_date' => '2026-10-18',
        ]);

        $this->actingAs($user)
            ->getJson("/api/health-records/{$record->id}")
            ->assertNotFound();

        $this->putJson("/api/health-records/{$record->id}", [
            'record_type' => 'Updated',
            'record_date' => '2026-10-19',
        ])->assertNotFound();

        $this->patchJson("/api/health-records/{$record->id}", [
            'record_type' => 'Updated',
        ])->assertNotFound();

        $this->deleteJson("/api/health-records/{$record->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('health_records', [
            'id' => $record->id,
            'user_id' => $otherUser->id,
            'record_type' => 'Appointment',
        ]);
    }
}
