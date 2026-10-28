<?php

namespace App\Http\Requests\Activities;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreActivityRequest extends FormRequest
{
    /**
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
        $distanceLimits = config('healthsync.activity.distance_m');
        $maxDurationSeconds = (int) config('healthsync.activity.max_duration_seconds');

        return [
            'activity_type' => ['required', 'string', Rule::in(['walking', 'jogging'])],
            'source' => ['required', 'string', Rule::in(['manual', 'gps'])],
            'started_at' => ['required', 'date', 'before_or_equal:now'],
            'ended_at' => [
                'bail',
                'required',
                'date',
                'after:started_at',
                'before_or_equal:now',
                function (string $attribute, mixed $value, Closure $fail): void {
                    $startedAt = $this->input('started_at');

                    if (! is_string($startedAt) || ! is_string($value)) {
                        return;
                    }

                    $startedTimestamp = strtotime($startedAt);
                    $endedTimestamp = strtotime($value);

                    if (
                        $startedTimestamp !== false
                        && $endedTimestamp !== false
                        && $endedTimestamp - $startedTimestamp > (int) config('healthsync.activity.max_duration_seconds')
                    ) {
                        $fail('The activity duration exceeds the configured limit.');
                    }
                },
            ],
            'distance_m' => [
                'required',
                'numeric',
                'between:'.$distanceLimits['min'].','.$distanceLimits['max'],
            ],
            'route' => ['nullable', 'array', 'max:400'],
            'route.*.latitude' => ['required', 'numeric', 'between:-90,90'],
            'route.*.longitude' => ['required', 'numeric', 'between:-180,180'],
            'user_id' => ['missing'],
            'duration_seconds' => [
                'sometimes',
                'bail',
                'integer',
                'between:1,'.$maxDurationSeconds,
                function (string $attribute, mixed $value, Closure $fail): void {
                    $startedAt = $this->input('started_at');
                    $endedAt = $this->input('ended_at');

                    if (! is_string($startedAt) || ! is_string($endedAt)) {
                        return;
                    }

                    $startedTimestamp = strtotime($startedAt);
                    $endedTimestamp = strtotime($endedAt);

                    if (
                        $startedTimestamp !== false
                        && $endedTimestamp !== false
                        && $value > $endedTimestamp - $startedTimestamp
                    ) {
                        $fail('The activity duration cannot exceed the time between its timestamps.');
                    }
                },
            ],
            'visibility' => ['missing'],
            'metrics_verified' => ['missing'],
        ];
    }
}
