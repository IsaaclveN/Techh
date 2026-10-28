<?php

namespace App\Http\Requests\Auth;

class MobileRegisterRequest extends RegisterRequest
{
    public function rules(): array
    {
        $minBirthDate = today()
            ->subYears((int) config('healthsync.profile.min_age'))
            ->toDateString();
        $maxBirthDate = today()
            ->subYears((int) config('healthsync.profile.max_age'))
            ->toDateString();
        $heightLimits = config('healthsync.profile.height_cm');
        $weightLimits = config('healthsync.profile.weight_kg');

        return array_merge(parent::rules(), [
            'device_name' => ['required', 'string', 'max:255'],
            'birth_date' => [
                'required',
                'date',
                'before_or_equal:'.$minBirthDate,
                'after_or_equal:'.$maxBirthDate,
            ],
            'height_cm' => [
                'required',
                'numeric',
                'between:'.$heightLimits['min'].','.$heightLimits['max'],
            ],
            'weight_kg' => [
                'required',
                'numeric',
                'between:'.$weightLimits['min'].','.$weightLimits['max'],
            ],
            'profile_consent' => ['accepted'],
        ]);
    }
}
