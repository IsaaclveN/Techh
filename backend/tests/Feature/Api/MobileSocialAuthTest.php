<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\AbstractProvider;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Tests\TestCase;

class MobileSocialAuthTest extends TestCase
{
    use RefreshDatabase;

    private function fakeProvider(SocialiteUser $socialUser): void
    {
        $provider = Mockery::mock(AbstractProvider::class);
        $provider->shouldReceive('stateless')->andReturnSelf();
        $provider->shouldReceive('user')->andReturn($socialUser);
        Socialite::shouldReceive('driver')->with('google')->once()->andReturn($provider);
    }

    public function test_google_callback_creates_and_signs_in_a_new_user(): void
    {
        $this->fakeProvider((new SocialiteUser)->map([
            'id' => 'google-123',
            'name' => 'Juan Cruz',
            'nickname' => 'juan',
            'email' => 'juan@gmail.com',
            'avatar' => null,
        ]));

        $response = $this->get('/api/mobile/auth/google/callback');

        $response->assertRedirect();
        $redirect = $response->headers->get('Location');
        $this->assertStringStartsWith('healthsync://oauth-complete?', $redirect);
        $this->assertStringContainsString('provider=google', $redirect);
        $this->assertStringContainsString('token=', $redirect);

        $user = User::query()->where('email', 'juan@gmail.com')->sole();
        $this->assertSame('google', $user->provider);
        $this->assertSame('google-123', $user->provider_id);
        $this->assertNotNull($user->email_verified_at);

        parse_str((string) parse_url($redirect, PHP_URL_QUERY), $params);
        $this->withToken($params['token'])
            ->getJson('/api/mobile/profile')
            ->assertOk()
            ->assertJsonPath('data.email', 'juan@gmail.com');
    }

    public function test_google_callback_links_an_existing_email_account(): void
    {
        $existing = User::factory()->create(['email' => 'maria@gmail.com']);

        $this->fakeProvider((new SocialiteUser)->map([
            'id' => 'google-999',
            'name' => 'Maria',
            'nickname' => null,
            'email' => 'maria@gmail.com',
            'avatar' => null,
        ]));

        $this->get('/api/mobile/auth/google/callback')->assertRedirect();

        $existing->refresh();
        $this->assertSame('google', $existing->provider);
        $this->assertSame('google-999', $existing->provider_id);
        $this->assertSame(1, User::query()->where('email', 'maria@gmail.com')->count());
    }

    public function test_callback_returns_error_when_provider_has_no_email(): void
    {
        $this->fakeProvider((new SocialiteUser)->map([
            'id' => 'google-456',
            'name' => 'No Email',
            'nickname' => null,
            'email' => null,
            'avatar' => null,
        ]));

        $response = $this->get('/api/mobile/auth/google/callback');

        $response->assertRedirect();
        $this->assertStringContainsString('error=', $response->headers->get('Location'));
        $this->assertSame(0, User::query()->count());
    }

    public function test_unknown_provider_is_rejected(): void
    {
        $this->get('/api/mobile/auth/twitter/callback')->assertNotFound();
        $this->get('/api/mobile/auth/twitter/redirect')->assertNotFound();
    }
}
