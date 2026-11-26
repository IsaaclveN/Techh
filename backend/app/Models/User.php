<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password', 'birth_date', 'height_cm', 'weight_kg', 'last_checkin_at'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public function healthRecords(): HasMany
    {
        return $this->hasMany(HealthRecord::class);
    }

    public function activities(): HasMany
    {
        return $this->hasMany(Activity::class);
    }

    public function goals(): HasMany
    {
        return $this->hasMany(Goal::class);
    }

    public function age(): ?int
    {
        return $this->birth_date?->age;
    }

    public function isMinor(): bool
    {
        $age = $this->age();

        return $age !== null && $age < 18;
    }

    /**
     * Bi-weekly status check-in, counted from the last check-in or from registration.
     *
     * @return array{due: bool, last_checkin_at: string|null, days_since: int|null, interval_days: int}
     */
    public function checkInStatus(): array
    {
        $intervalDays = (int) config('healthsync.checkin.interval_days');
        $since = $this->last_checkin_at ?? $this->created_at;
        $daysSince = $since === null ? null : (int) $since->diffInDays(now());

        return [
            'due' => $daysSince === null || $daysSince >= $intervalDays,
            'last_checkin_at' => $this->last_checkin_at?->toIso8601String(),
            'days_since' => $daysSince,
            'interval_days' => $intervalDays,
        ];
    }

    public function issueVerificationCode(): string
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $this->verification_code_hash = hash('sha256', $code);
        $this->verification_code_expires_at = now()->addMinutes(10);
        $this->verification_code_attempts = 0;
        $this->verification_code_sent_at = now();
        $this->save();

        return $code;
    }

    public function canRequestVerificationCode(int $cooldownSeconds = 60): bool
    {
        return $this->verification_code_sent_at === null
            || $this->verification_code_sent_at->lte(now()->subSeconds($cooldownSeconds));
    }

    public function hasPendingVerificationCode(): bool
    {
        return $this->verification_code_hash !== null
            && $this->verification_code_expires_at !== null
            && $this->verification_code_expires_at->isFuture();
    }

    /**
     * Returns true when the code matches and verification is recorded.
     * Returns false when the code is wrong, expired, or attempts ran out.
     */
    public function confirmVerificationCode(string $code): bool
    {
        if (! $this->hasPendingVerificationCode() || $this->verification_code_attempts >= 5) {
            return false;
        }

        if (! hash_equals((string) $this->verification_code_hash, hash('sha256', $code))) {
            $this->verification_code_attempts++;
            if ($this->verification_code_attempts >= 5) {
                $this->verification_code_hash = null;
                $this->verification_code_expires_at = null;
            }
            $this->save();

            return false;
        }

        $this->verification_code_hash = null;
        $this->verification_code_expires_at = null;
        $this->verification_code_attempts = 0;
        $this->verification_code_sent_at = null;
        $this->markEmailAsVerified();

        return true;
    }

    public function issuePasswordResetCode(): string
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $this->password_reset_code_hash = hash('sha256', $code);
        $this->password_reset_code_expires_at = now()->addMinutes(10);
        $this->password_reset_code_attempts = 0;
        $this->password_reset_code_sent_at = now();
        $this->save();

        return $code;
    }

    public function canRequestPasswordResetCode(int $cooldownSeconds = 60): bool
    {
        return $this->password_reset_code_sent_at === null
            || $this->password_reset_code_sent_at->lte(now()->subSeconds($cooldownSeconds));
    }

    public function hasPendingPasswordResetCode(): bool
    {
        return $this->password_reset_code_hash !== null
            && $this->password_reset_code_expires_at !== null
            && $this->password_reset_code_expires_at->isFuture();
    }

    /**
     * Returns true when the code matches. Failed attempts are tracked and the
     * code is cleared after 5 wrong tries so a new one must be requested.
     */
    public function confirmPasswordResetCode(string $code): bool
    {
        if (! $this->hasPendingPasswordResetCode() || $this->password_reset_code_attempts >= 5) {
            return false;
        }

        if (! hash_equals((string) $this->password_reset_code_hash, hash('sha256', $code))) {
            $this->password_reset_code_attempts++;
            if ($this->password_reset_code_attempts >= 5) {
                $this->password_reset_code_hash = null;
                $this->password_reset_code_expires_at = null;
            }
            $this->save();

            return false;
        }

        $this->password_reset_code_hash = null;
        $this->password_reset_code_expires_at = null;
        $this->password_reset_code_attempts = 0;
        $this->password_reset_code_sent_at = null;
        $this->save();

        return true;
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'birth_date' => 'date',
            'height_cm' => 'decimal:1',
            'weight_kg' => 'decimal:1',
            'last_checkin_at' => 'datetime',
            'profile_consent_at' => 'datetime',
            'verification_code_expires_at' => 'datetime',
            'verification_code_sent_at' => 'datetime',
            'password_reset_code_expires_at' => 'datetime',
            'password_reset_code_sent_at' => 'datetime',
        ];
    }
}
