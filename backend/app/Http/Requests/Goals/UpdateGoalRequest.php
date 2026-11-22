<?php

namespace App\Http\Requests\Goals;

use App\Models\Goal;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateGoalRequest extends FormRequest
{
    /*
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $minTarget = (int) config('healthsync.goal.min_target_seconds');
        $maxWeekly = (int) config('healthsync.goal.max_weekly_target_seconds');

        return [
            'title' => ['sometimes', 'nullable', 'string', 'max:60'],
            'metric' => ['sometimes', 'required', 'string', Rule::in(['duration'])],
            'activity_type' => ['sometimes', 'nullable', 'string', Rule::in(['walking', 'jogging'])],
            'period' => ['sometimes', 'required', 'string', Rule::in(['daily', 'weekly'])],
            'target_value' => [
                'bail',
                'sometimes',
                'required',
                'integer',
                'between:'.$minTarget.','.$maxWeekly,
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! is_int($value)) {
                        return;
                    }

                    $max = $this->effectivePeriod() === 'weekly'
                        ? (int) config('healthsync.goal.max_weekly_target_seconds')
                        : (int) config('healthsync.goal.max_daily_target_seconds');

                    if ($value > $max) {
                        $fail('The goal target exceeds the configured limit for its period.');
                    }
                },
            ],
            'is_active' => ['sometimes', 'boolean'],
            'user_id' => ['missing'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($this->input('period') !== 'daily' || $this->has('target_value')) {
                return;
            }

            $goal = $this->goalModel();

            if ($goal && $goal->target_value > (int) config('healthsync.goal.max_daily_target_seconds')) {
                $validator->errors()->add(
                    'target_value',
                    'The goal target exceeds the configured limit for its period.',
                );
            }
        });
    }

    private function goalModel(): ?Goal
    {
        $goalId = $this->route('goal');

        return is_string($goalId) || is_int($goalId)
            ? $this->user()?->goals()->find($goalId)
            : null;
    }

    private function effectivePeriod(): ?string
    {
        $period = $this->input('period');

        if (is_string($period)) {
            return $period;
        }

        return $this->goalModel()?->period;
    }
}
