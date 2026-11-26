<?php

return [
    'profile' => [
        'min_age' => 5,
        'max_age' => 120,
        'height_cm' => ['min' => 50, 'max' => 250],
        'weight_kg' => ['min' => 10, 'max' => 300],
    ],
    'activity' => [
        'max_duration_seconds' => 86400,
        'distance_m' => ['min' => 1, 'max' => 500000],
    ],
    'goal' => [
        'min_target_seconds' => 60,
        'max_daily_target_seconds' => 86400,
        'max_weekly_target_seconds' => 604800,
    ],
    'checkin' => [
        'interval_days' => 14,
    ],
    'recommendation' => [
        'min_activities' => 5,
        'cluster_count' => 3,
        'trend_weeks' => 8,
        'adult_weekly_reference_minutes' => 150,
        'minor_weekly_reference_minutes' => 420,
    ],
];
