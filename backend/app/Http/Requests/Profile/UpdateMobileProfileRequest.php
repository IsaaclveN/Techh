<?php

namespace App\Http\Requests\Profile;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMobileProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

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

        return [
            'user_id' => ['prohibited'],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => [
                'sometimes',
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($this->user()?->getKey()),
            ],
            'birth_date' => [
                'sometimes',
                'required',
                'date',
                'before_or_equal:'.$minBirthDate,
                'after_or_equal:'.$maxBirthDate,
            ],
            'height_cm' => [
                'sometimes',
                'required',
                'numeric',
                'between:'.$heightLimits['min'].','.$heightLimits['max'],
            ],
            'weight_kg' => [
                'sometimes',
                'required',
                'numeric',
                'between:'.$weightLimits['min'].','.$weightLimits['max'],
            ],
        ];
    }
}
