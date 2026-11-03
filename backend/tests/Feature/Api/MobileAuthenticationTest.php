<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class MobileAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();
    }

    public function test_register_creates_a_user_with_a_hashed_password_and_a_device_token(): void
    {
        $response = $this->postJson('/api/mobile/register', array_merge([
            'name' => 'Mobile User',
            'email' => 'mobile@example.test',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
            'device_name' => 'My iPhone',
        ], $this->validProfileFields()));

        $response->assertCreated()
            ->assertJsonStructure([
                'data' => [
                    'user' => ['id', 'name', 'email'],
                    'token',
                ],
            ])
            ->assertJsonPath('data.user.name', 'Mobile User')
            ->assertJsonPath('data.user.email', 'mobile@example.test')
            ->assertJsonMissingPath('data.user.password')
            ->assertJsonMissingPath('data.user.remember_token');

        $this->assertNotEmpty($response->json('data.token'));

        $user = User::query()->where('email', 'mobile@example.test')->firstOrFail();

        $this->assertTrue(Hash::check('SecurePass123', $user->password));
        $this->assertDatabaseCount('personal_access_tokens', 1);

        $token = PersonalAccessToken::query()->firstOrFail();

        $this->assertSame('My iPhone', $token->name);
        $this->assertEqualsWithDelta(
            now()->addDays(30)->timestamp,
            Carbon::parse($token->expires_at)->timestamp,
            2,
        );
    }

    public function test_register_validates_device_name_password_strength_and_unique_email(): void
    {
        $this->postJson('/api/mobile/register', array_merge([
            'name' => 'Mobile User',
            'email' => 'mobile@example.test',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
        ], $this->validProfileFields()))->assertUnprocessable()
            ->assertJsonValidationErrors(['device_name']);

        $this->postJson('/api/mobile/register', array_merge([
            'name' => 'Mobile User',
            'email' => 'mobile@example.test',
            'password' => 'weak',
            'password_confirmation' => 'weak',
            'device_name' => 'My iPhone',
        ], $this->validProfileFields()))->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);

        User::factory()->create(['email' => 'existing@example.test']);

        $this->postJson('/api/mobile/register', array_merge([
            'name' => 'Duplicate User',
            'email' => 'existing@example.test',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
            'device_name' => 'My iPhone',
        ], $this->validProfileFields()))->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_login_returns_a_token_for_valid_credentials(): void
    {
        $user = User::factory()->create([
            'name' => 'Mobile User',
            'email' => 'mobile@example.test',
            'password' => 'SecurePass123',
        ]);

        $response = $this->postJson('/api/mobile/login', [
            'email' => 'mobile@example.test',
            'password' => 'SecurePass123',
            'device_name' => 'My iPhone',
        ]);

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'user' => ['id', 'name', 'email'],
                    'token',
                ],
            ])
            ->assertJsonPath('data.user.id', $user->id)
            ->assertJsonPath('data.user.email', 'mobile@example.test');

        $this->assertNotEmpty($response->json('data.token'));
    }

    public function test_login_returns_generic_unauthorized_response_for_invalid_credentials(): void
    {
        User::factory()->create([
            'email' => 'mobile@example.test',
            'password' => 'SecurePass123',
        ]);

        $this->postJson('/api/mobile/login', [
            'email' => 'mobile@example.test',
            'password' => 'IncorrectPass123',
            'device_name' => 'My iPhone',
        ])->assertUnauthorized()
            ->assertExactJson([
                'message' => 'Invalid credentials.',
            ])
            ->assertJsonMissingPath('data.token');
    }

    public function test_login_requires_a_device_name(): void
    {
        $this->postJson('/api/mobile/login', [
            'email' => 'mobile@example.test',
            'password' => 'SecurePass123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['device_name']);
    }

    public function test_bearer_token_authenticates_the_existing_user_endpoint(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();

        $user = User::factory()->create();
        $token = $user->createToken('My iPhone')->plainTextToken;

        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data.id', $user->id)
            ->assertJsonPath('data.name', $user->name)
            ->assertJsonPath('data.email', $user->email);
    }

    public function test_logout_deletes_the_current_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('My iPhone');

        $this->withToken($token->plainTextToken)
            ->postJson('/api/mobile/logout')
            ->assertOk()
            ->assertExactJson([
                'message' => 'Logged out.',
            ]);

        $this->assertDatabaseMissing('personal_access_tokens', [
            'id' => $token->accessToken->id,
        ]);

        $this->app['auth']->forgetGuards();

        $this->withToken($token->plainTextToken)
            ->getJson('/api/user')
            ->assertUnauthorized();
    }

    public function test_a_mobile_user_cannot_access_another_users_health_record(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();
        $record = $userA->healthRecords()->create([
            'record_type' => 'Appointment',
            'record_date' => '2026-10-18',
            'notes' => 'Original notes',
        ]);
        $token = $userB->createToken('My iPhone')->plainTextToken;

        $this->withToken($token)
            ->getJson("/api/health-records/{$record->id}")
            ->assertNotFound();

        $this->patchJson("/api/health-records/{$record->id}", [
            'record_type' => 'Changed appointment',
            'notes' => 'Changed notes',
        ])->assertNotFound();

        $this->deleteJson("/api/health-records/{$record->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('health_records', [
            'id' => $record->id,
            'user_id' => $userA->id,
            'record_type' => 'Appointment',
            'notes' => 'Original notes',
        ]);
    }

    public function test_mobile_login_is_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/mobile/login', [
                'email' => 'mobile@example.test',
                'password' => 'IncorrectPass123',
                'device_name' => 'My iPhone',
            ])->assertUnauthorized();
        }

        $this->postJson('/api/mobile/login', [
            'email' => 'mobile@example.test',
            'password' => 'IncorrectPass123',
            'device_name' => 'My iPhone',
        ])->assertTooManyRequests();
    }

    public function test_mobile_register_is_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->postJson('/api/mobile/register', array_merge([
                'name' => 'Mobile User',
                'email' => "mobile{$attempt}@example.test",
                'password' => 'SecurePass123',
                'password_confirmation' => 'SecurePass123',
                'device_name' => 'My iPhone',
            ], $this->validProfileFields()))->assertCreated();
        }

        $this->postJson('/api/mobile/register', array_merge([
            'name' => 'Mobile User',
            'email' => 'mobile-fourth@example.test',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
            'device_name' => 'My iPhone',
        ], $this->validProfileFields()))->assertTooManyRequests();
    }

    /**
     * @return array<string, mixed>
     */
    private function validProfileFields(): array
    {
        return [
            'birth_date' => today()->subYears(30)->toDateString(),
            'height_cm' => 170.5,
            'weight_kg' => 65.2,
            'profile_consent' => true,
        ];
    }
}
