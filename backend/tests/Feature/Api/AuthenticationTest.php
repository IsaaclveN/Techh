<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();
    }

    public function test_registration_creates_a_user_with_a_hashed_password_and_safe_response(): void
    {
        $response = $this->fromFrontend()->postJson('/api/register', [
            'name' => 'HealthSync User',
            'email' => 'healthsync@example.test',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'HealthSync User')
            ->assertJsonPath('data.email', 'healthsync@example.test')
            ->assertJsonMissingPath('data.password')
            ->assertJsonMissingPath('data.remember_token');

        $user = User::query()->where('email', 'healthsync@example.test')->firstOrFail();

        $this->assertTrue(Hash::check('SecurePass123', $user->password));
    }

    public function test_registration_validates_required_fields_password_strength_and_unique_email(): void
    {
        User::factory()->create(['email' => 'existing@example.test']);

        $this->fromFrontend()->postJson('/api/register', [
            'name' => '',
            'email' => 'not-an-email',
            'password' => 'weak',
            'password_confirmation' => 'different',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'password']);

        $this->fromFrontend()->postJson('/api/register', [
            'name' => 'Duplicate User',
            'email' => 'existing@example.test',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_login_authenticates_and_returns_only_safe_user_fields(): void
    {
        $user = User::factory()->create([
            'name' => 'HealthSync User',
            'email' => 'healthsync@example.test',
            'password' => 'SecurePass123',
        ]);

        $this->fromFrontend()->postJson('/api/login', [
            'email' => 'healthsync@example.test',
            'password' => 'SecurePass123',
        ])->assertOk()
            ->assertExactJson([
                'data' => [
                    'id' => $user->id,
                    'name' => 'HealthSync User',
                    'email' => 'healthsync@example.test',
                ],
            ]);
    }

    public function test_login_regenerates_the_session_id(): void
    {
        User::factory()->create([
            'email' => 'healthsync@example.test',
            'password' => 'SecurePass123',
        ]);

        $session = $this->app['session']->driver();
        $session->start();
        $previousSessionId = $session->getId();

        $this->fromFrontend()->postJson('/api/login', [
            'email' => 'healthsync@example.test',
            'password' => 'SecurePass123',
        ])->assertOk();

        $this->assertNotSame($previousSessionId, $session->getId());
    }

    public function test_invalid_login_credentials_return_a_generic_unauthorized_response(): void
    {
        User::factory()->create([
            'email' => 'healthsync@example.test',
            'password' => 'SecurePass123',
        ]);

        $this->fromFrontend()->postJson('/api/login', [
            'email' => 'healthsync@example.test',
            'password' => 'IncorrectPass123',
        ])->assertUnauthorized()
            ->assertExactJson([
                'message' => 'Invalid credentials.',
            ]);
    }

    public function test_login_validates_the_request(): void
    {
        $this->fromFrontend()->postJson('/api/login', [
            'email' => 'not-an-email',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_authenticated_user_endpoint_returns_safe_fields_and_requires_authentication(): void
    {
        $this->fromFrontend()->getJson('/api/user')->assertUnauthorized();

        $user = User::factory()->create([
            'name' => 'HealthSync User',
            'email' => 'healthsync@example.test',
        ]);

        $this->actingAs($user)
            ->fromFrontend()
            ->getJson('/api/user')
            ->assertOk()
            ->assertExactJson([
                'data' => [
                    'id' => $user->id,
                    'name' => 'HealthSync User',
                    'email' => 'healthsync@example.test',
                ],
            ]);
    }

    public function test_authenticated_user_can_update_their_own_profile(): void
    {
        $user = User::factory()->create([
            'name' => 'Old Name',
            'email' => 'old@example.test',
            'email_verified_at' => now(),
        ]);

        $this->actingAs($user)
            ->fromFrontend()
            ->patchJson('/api/user', [
                'name' => 'Updated Name',
                'email' => 'updated@example.test',
            ])
            ->assertOk()
            ->assertExactJson([
                'data' => [
                    'id' => $user->id,
                    'name' => 'Updated Name',
                    'email' => 'updated@example.test',
                ],
            ]);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'Updated Name',
            'email' => 'updated@example.test',
            'email_verified_at' => null,
        ]);
    }

    public function test_profile_update_rejects_duplicate_email_and_invalid_fields(): void
    {
        $user = User::factory()->create();
        User::factory()->create(['email' => 'existing@example.test']);

        $this->actingAs($user)
            ->fromFrontend()
            ->patchJson('/api/user', [
                'name' => '',
                'email' => 'existing@example.test',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email']);
    }

    public function test_profile_update_requires_authentication_and_rejects_client_user_id(): void
    {
        $this->fromFrontend()
            ->patchJson('/api/user', [
                'name' => 'Updated Name',
                'email' => 'updated@example.test',
            ])
            ->assertUnauthorized();

        $user = User::factory()->create();
        $otherUser = User::factory()->create();

        $this->actingAs($user)
            ->fromFrontend()
            ->patchJson('/api/user', [
                'user_id' => $otherUser->id,
                'name' => 'Updated Name',
                'email' => 'updated@example.test',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['user_id']);

        $this->assertDatabaseHas('users', [
            'id' => $otherUser->id,
            'name' => $otherUser->name,
            'email' => $otherUser->email,
        ]);
    }

    public function test_logout_invalidates_the_authenticated_session(): void
    {
        $user = User::factory()->create();
        $session = $this->app['session']->driver();
        $session->start();
        $previousCsrfToken = $session->token();

        $this->actingAs($user)
            ->fromFrontend()
            ->postJson('/api/logout')
            ->assertOk()
            ->assertExactJson([
                'message' => 'Logged out.',
            ]);

        $this->assertNotSame($previousCsrfToken, $session->token());
        $this->assertTrue(Auth::guard('web')->guest());
        $this->app['auth']->forgetGuards();

        $this->fromFrontend()->getJson('/api/user')->assertUnauthorized();
    }

    public function test_csrf_cookie_endpoint_is_available_for_the_spa(): void
    {
        $this->fromFrontend()
            ->get('/sanctum/csrf-cookie')
            ->assertNoContent()
            ->assertCookie('XSRF-TOKEN');
    }

    public function test_login_is_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->fromFrontend()->postJson('/api/login', [
                'email' => 'healthsync@example.test',
                'password' => 'IncorrectPass123',
            ])->assertUnauthorized();
        }

        $this->fromFrontend()->postJson('/api/login', [
            'email' => 'healthsync@example.test',
            'password' => 'IncorrectPass123',
        ])->assertTooManyRequests();
    }

    public function test_registration_is_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->fromFrontend()->postJson('/api/register', [
                'name' => 'HealthSync User',
                'email' => "healthsync{$attempt}@example.test",
                'password' => 'SecurePass123',
                'password_confirmation' => 'SecurePass123',
            ])->assertCreated();
        }

        $this->fromFrontend()->postJson('/api/register', [
            'name' => 'HealthSync User',
            'email' => 'healthsync-fourth@example.test',
            'password' => 'SecurePass123',
            'password_confirmation' => 'SecurePass123',
        ])->assertTooManyRequests();
    }

    private function fromFrontend(): static
    {
        return $this->withHeader('Origin', 'http://localhost:5173');
    }
}
