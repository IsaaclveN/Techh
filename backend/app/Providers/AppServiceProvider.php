<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('auth-login', function (Request $request): array {
            $ip = (string) $request->ip();
            $email = Str::lower((string) $request->input('email'));

            return [
                Limit::perMinute(15)->by('auth-login-ip:'.$ip),
                Limit::perMinute(5)->by(
                    'auth-login-account:'.$ip.':'.hash('sha256', $email),
                ),
                Limit::perMinute(10)->by('auth-login-email:'.hash('sha256', $email)),
                Limit::perHour(50)->by('auth-login-email-hour:'.hash('sha256', $email)),
            ];
        });

        RateLimiter::for('auth-register', function (Request $request): Limit {
            return Limit::perMinute(10)->by('auth-register-ip:'.(string) $request->ip());
        });
    }
}
