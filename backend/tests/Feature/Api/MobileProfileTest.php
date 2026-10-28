<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class MobileProfileTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();
    }

    public function test_mobile_register_stores_profile_fields_and_consent_timestamp(): void
    {
        $response = $this->postJson('/api/mobile/register', $this->registrationData());

        $response->assertCreated();

        $user = User::query()->where('email', 'mobile@example.test')->firstOrFail();

        $this->assertSame(today()->subYears(30)->toDateString(), $user->birth_date->toDateString());
        $this->assertSame('170.5', $user->height_cm);
        $this->assertSame('65.2', $user->weight_kg);
        $this->assertNotNull($user->profile_consent_at);
        $this->assertEqualsWithDelta(now()->timestamp, $user->profile_consent_at->timestamp, 2);
    }

    public function test_mobile_register_requires_birth_date_and_height(): void
    {
        $missingBirthDate = $this->registrationData();
        unset($missingBirthDate['birth_date']);

        $this->postJson('/api/mobile/register', $missingBirthDate)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['birth_date']);

        $missingHeight = $this->registrationData();
        unset($missingHeight['height_cm']);

        $this->postJson('/api/mobile/register', $missingHeight)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['height_cm']);
    }

    public function test_mobile_register_requires_weight_and_profile_consent(): void
    {
        $missingWeight = $this->registrationData();
        unset($missingWeight['weight_kg']);

        $this->postJson('/api/mobile/register', $missingWeight)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['weight_kg']);

        $missingConsent = $this->registrationData();
        unset($missingConsent['profile_consent']);

        $this->postJson('/api/mobile/register', $missingConsent)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['profile_consent']);
    }

    public function test_mobile_register_rejects_false_consent_and_invalid_birth_dates(): void
    {
        $this->postJson('/api/mobile/register', $this->registrationData([
            'profile_consent' => false,
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors(['profile_consent']);

        $this->postJson('/api/mobile/register', $this->registrationData([
            'birth_date' => today()->addDay()->toDateString(),
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors(['birth_date']);

        $tooYoungBirthDate = today()
            ->subYears((int) config('healthsync.profile.min_age'))
            ->addDay()
            ->toDateString();

        $this->postJson('/api/mobile/register', $this->registrationData([
            'birth_date' => $tooYoungBirthDate,
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors(['birth_date']);
    }

    public function test_mobile_register_rejects_height_and_weight_outside_configured_limits(): void
    {
        $heightBelowMin = (float) config('healthsync.profile.height_cm.min') - 0.1;
        $weightAboveMax = (float) config('healthsync.profile.weight_kg.max') + 0.1;

        $this->postJson('/api/mobile/register', $this->registrationData([
            'height_cm' => $heightBelowMin,
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors(['height_cm']);

        $this->postJson('/api/mobile/register', $this->registrationData([
            'weight_kg' => $weightAboveMax,
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors(['weight_kg']);
    }

    public function test_web_registration_does_not_require_mobile_profile_fields(): void
    {
        $this->withHeader('Origin', 'http://localhost:5173')->postJson('/api/register', [
            'name' => 'Web User',
            'email' => 'web@example.test',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
        ])->assertCreated();

        $this->assertDatabaseHas('users', [
            'email' => 'web@example.test',
            'birth_date' => null,
            'height_cm' => null,
            'weight_kg' => null,
            'profile_consent_at' => null,
        ]);
    }

    public function test_profile_returns_private_fields_and_correct_age_for_adults_and_minors(): void
    {
        $this->getJson('/api/mobile/profile')->assertUnauthorized();

        $adult = User::factory()->create([
            'birth_date' => today()->subYears(35)->toDateString(),
            'height_cm' => 180.5,
            'weight_kg' => 80.2,
            'profile_consent_at' => now(),
        ]);
        $adultToken = $adult->createToken('HealthSync Android')->plainTextToken;

        $this->app['auth']->forgetGuards();

        $this->withToken($adultToken)
            ->getJson('/api/mobile/profile')
            ->assertOk()
            ->assertJsonPath('data.id', $adult->id)
            ->assertJsonPath('data.birth_date', $adult->birth_date->toDateString())
            ->assertJsonPath('data.age', 35)
            ->assertJsonPath('data.is_minor', false)
            ->assertJsonPath('data.height_cm', 180.5)
            ->assertJsonPath('data.weight_kg', 80.2)
            ->assertJsonPath('data.profile_consent_at', $adult->profile_consent_at->toISOString());

        $minor = User::factory()->create([
            'birth_date' => today()->subYears(10)->toDateString(),
            'height_cm' => 140.5,
            'weight_kg' => 40.2,
        ]);
        $minorToken = $minor->createToken('HealthSync Android')->plainTextToken;

        $this->app['auth']->forgetGuards();

        $this->withToken($minorToken)
            ->getJson('/api/mobile/profile')
            ->assertOk()
            ->assertJsonPath('data.age', 10)
            ->assertJsonPath('data.is_minor', true);
    }

    public function test_public_user_resources_do_not_expose_private_profile_fields(): void
    {
        $user = User::factory()->create([
            'birth_date' => today()->subYears(30)->toDateString(),
            'height_cm' => 175.5,
            'weight_kg' => 70.5,
            'password' => 'SecurePass123',
        ]);
        $token = $user->createToken('HealthSync Android')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonMissingPath('data.birth_date')
            ->assertJsonMissingPath('data.height_cm')
            ->assertJsonMissingPath('data.weight_kg')
            ->assertJsonMissingPath('data.age');

        $this->app['auth']->forgetGuards();

        $this->postJson('/api/mobile/login', [
            'email' => $user->email,
            'password' => 'SecurePass123',
            'device_name' => 'HealthSync Android',
        ])->assertOk()
            ->assertJsonMissingPath('data.user.birth_date')
            ->assertJsonMissingPath('data.user.height_cm')
            ->assertJsonMissingPath('data.user.weight_kg')
            ->assertJsonMissingPath('data.user.age');
    }

    public function test_profile_patch_updates_only_the_authenticated_users_profile(): void
    {
        $userA = User::factory()->create([
            'name' => 'User A',
            'email' => 'user-a@example.test',
        ]);
        $userB = User::factory()->create([
            'name' => 'User B',
            'email' => 'user-b@example.test',
            'email_verified_at' => now(),
        ]);
        $token = $userB->createToken('HealthSync Android')->plainTextToken;

        $this->withToken($token)
            ->patchJson('/api/mobile/profile', [
                'name' => 'Updated User B',
                'email' => 'updated-b@example.test',
                'birth_date' => today()->subYears(32)->toDateString(),
                'height_cm' => 172.5,
                'weight_kg' => 68.5,
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated User B')
            ->assertJsonPath('data.email', 'updated-b@example.test')
            ->assertJsonPath('data.age', 32)
            ->assertJsonPath('data.height_cm', 172.5)
            ->assertJsonPath('data.weight_kg', 68.5);

        $this->assertDatabaseHas('users', [
            'id' => $userB->id,
            'name' => 'Updated User B',
            'email' => 'updated-b@example.test',
            'email_verified_at' => null,
        ]);
        $this->assertDatabaseHas('users', [
            'id' => $userA->id,
            'name' => 'User A',
            'email' => 'user-a@example.test',
        ]);
    }

    public function test_profile_patch_rejects_invalid_values_duplicate_email_and_user_id(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create(['email' => 'existing@example.test']);
        $token = $user->createToken('HealthSync Android')->plainTextToken;

        $this->withToken($token)
            ->patchJson('/api/mobile/profile', [
                'height_cm' => (float) config('healthsync.profile.height_cm.max') + 0.1,
            ])->assertUnprocessable()
            ->assertJsonValidationErrors(['height_cm']);

        $this->patchJson('/api/mobile/profile', [
            'weight_kg' => (float) config('healthsync.profile.weight_kg.min') - 0.1,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['weight_kg']);

        $this->patchJson('/api/mobile/profile', [
            'email' => $otherUser->email,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->patchJson('/api/mobile/profile', [
            'user_id' => $otherUser->id,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['user_id']);

        $this->assertDatabaseHas('users', [
            'id' => $otherUser->id,
            'email' => 'existing@example.test',
        ]);
    }

    public function test_account_deletion_rejects_an_incorrect_password(): void
    {
        $user = User::factory()->create(['password' => 'SecurePass123']);
        $token = $user->createToken('HealthSync Android')->plainTextToken;

        $this->withToken($token)
            ->deleteJson('/api/mobile/account', [
                'password' => 'IncorrectPass123',
            ])->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        $this->assertDatabaseHas('users', ['id' => $user->id]);
    }

    public function test_account_deletion_removes_the_user_tokens_and_health_records(): void
    {
        $user = User::factory()->create(['password' => 'SecurePass123']);
        $token = $user->createToken('HealthSync Android')->plainTextToken;
        $user->createToken('Second device');
        $record = $user->healthRecords()->create([
            'record_type' => 'Appointment',
            'record_date' => today()->toDateString(),
            'notes' => 'Private health record',
        ]);

        $this->withToken($token)
            ->deleteJson('/api/mobile/account', [
                'password' => 'SecurePass123',
            ])->assertOk()
            ->assertExactJson([
                'message' => 'Account deleted.',
            ]);

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $user->id]);
        $this->assertDatabaseMissing('health_records', ['id' => $record->id]);

        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/user')
            ->assertUnauthorized();
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function registrationData(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Mobile User',
            'email' => 'mobile@example.test',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
            'device_name' => 'HealthSync Android',
            'birth_date' => today()->subYears(30)->toDateString(),
            'height_cm' => 170.5,
            'weight_kg' => 65.2,
            'profile_consent' => true,
        ], $overrides);
    }
}
