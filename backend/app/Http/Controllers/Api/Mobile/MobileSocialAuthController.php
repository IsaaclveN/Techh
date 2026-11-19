<?php

namespace App\Http\Controllers\Api\Mobile;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as SocialiteUser;
use Laravel\Socialite\Facades\Socialite;

class MobileSocialAuthController extends Controller
{
    private const PROVIDERS = ['google', 'facebook'];

    public function redirect(string $provider, Request $request): RedirectResponse
    {
        abort_unless(in_array($provider, self::PROVIDERS, true), 404);

        if (! config("services.{$provider}.client_id")) {
            return $this->finish($request, $provider, error: ucfirst($provider).' sign-in is not set up yet.');
        }

        $state = bin2hex(random_bytes(16));
        Cache::put("oauth_return:{$state}", $this->sanitizeReturnUri($request->query('return_uri')), now()->addMinutes(10));

        return Socialite::driver($provider)
            ->stateless()
            ->with(['state' => $state])
            ->redirect();
    }

    public function callback(string $provider, Request $request): RedirectResponse
    {
        abort_unless(in_array($provider, self::PROVIDERS, true), 404);

        try {
            $socialUser = Socialite::driver($provider)->stateless()->user();
        } catch (\Throwable) {
            return $this->finish($request, $provider, error: 'Sign-in was cancelled or failed. Try again.');
        }

        if (! $socialUser->getEmail()) {
            return $this->finish($request, $provider, error: 'Your '.ucfirst($provider).' account has no email. Sign in with email instead.');
        }

        $user = $this->resolveUser($provider, $socialUser);
        $token = $user->createToken('HealthSync '.ucfirst($provider), ['*'], now()->addDays(30));

        return $this->finish($request, $provider, token: $token->plainTextToken);
    }

    private function resolveUser(string $provider, SocialiteUser $socialUser): User
    {
        $user = User::query()
            ->where('provider', $provider)
            ->where('provider_id', $socialUser->getId())
            ->first() ?? User::query()->where('email', $socialUser->getEmail())->first();

        if ($user) {
            $user->provider = $provider;
            $user->provider_id = $socialUser->getId();
            $user->email_verified_at ??= now();
            $user->save();

            return $user;
        }

        $user = new User;
        $user->forceFill([
            'name' => $socialUser->getName() ?: $socialUser->getNickname() ?: 'HealthSync User',
            'email' => $socialUser->getEmail(),
            'password' => Str::random(40),
            'provider' => $provider,
            'provider_id' => $socialUser->getId(),
            'email_verified_at' => now(),
            'profile_consent_at' => now(),
        ]);
        $user->save();

        return $user;
    }

    private function finish(Request $request, string $provider, ?string $error = null, ?string $token = null): RedirectResponse
    {
        $state = (string) $request->query('state', '');
        $returnUri = Cache::pull("oauth_return:{$state}") ?? $this->sanitizeReturnUri(null);

        $params = array_filter([
            'provider' => $provider,
            'token' => $token,
            'error' => $error,
        ]);

        $separator = str_contains($returnUri, '?') ? '&' : '?';

        return redirect()->away($returnUri.$separator.http_build_query($params));
    }

    private function sanitizeReturnUri(?string $uri): string
    {
        $default = 'healthsync://oauth-complete';

        if ($uri && Str::startsWith($uri, [
            'healthsync://',
            'exp://',
            'https://healthsync.petcareplus.tech',
            'http://localhost',
            'http://127.0.0.1',
        ])) {
            return $uri;
        }

        return $default;
    }
}
