<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\Goal;
use App\Models\User;
use App\Services\Ml\KMeansClusterer;
use App\Services\Ml\LinearTrend;
use Illuminate\Support\Collection;

/** Personalized wellness recommendations: k-means session clustering + weekly trend. */
class RecommendationService
{
    public function __construct(
        private readonly KMeansClusterer $clusterer,
        private readonly LinearTrend $trend,
    ) {}

    /**
     * @return array{
     *     status: string,
     *     activity_count: int,
     *     model: array<string, mixed>,
     *     check_in: array{due: bool, last_checkin_at: string|null, days_since: int|null, interval_days: int},
     *     recommendations: array<int, array<string, string>>
     * }
     */
    public function forUser(User $user): array
    {
        $activities = $user->activities()
            ->latest('started_at')
            ->limit(500)
            ->get()
            ->sortBy('started_at')
            ->values();

        $minActivities = (int) config('healthsync.recommendation.min_activities');
        $count = $activities->count();

        if ($count < $minActivities) {
            return [
                'status' => 'insufficient_data',
                'activity_count' => $count,
                'model' => [
                    'method' => 'k-means session clustering and least-squares weekly trend',
                    'minimum_activities' => $minActivities,
                ],
                'check_in' => $user->checkInStatus(),
                'recommendations' => array_values(array_filter([
                    $this->profileRecommendation($user),
                    $this->insufficientDataRecommendation($count, $minActivities),
                ])),
            ];
        }

        $sessionAnalysis = $this->analyzeSessions($activities);
        $weeklyAnalysis = $this->analyzeWeeklyTrend($activities);
        $referenceMinutes = $user->isMinor()
            ? (int) config('healthsync.recommendation.minor_weekly_reference_minutes')
            : (int) config('healthsync.recommendation.adult_weekly_reference_minutes');
        $activeGoals = $user->goals()->where('is_active', true)->get();

        $recommendations = array_values(array_filter([
            $this->profileRecommendation($user),
            $this->patternRecommendation($sessionAnalysis, $activities),
            $this->trendRecommendation($weeklyAnalysis, $referenceMinutes),
            $this->hydrationRecommendation($activities),
            $this->goalRecommendation($sessionAnalysis, $activeGoals),
        ]));

        return [
            'status' => 'ok',
            'activity_count' => $count,
            'model' => [
                'method' => 'k-means session clustering and least-squares weekly trend',
                'clusters' => $sessionAnalysis['cluster_count'],
                'silhouette' => round($sessionAnalysis['silhouette'], 3),
                'weeks_analyzed' => $weeklyAnalysis['weeks'],
                'minimum_activities' => $minActivities,
            ],
            'check_in' => $user->checkInStatus(),
            'recommendations' => $recommendations,
        ];
    }

    /**
     * @param  Collection<int, Activity>  $activities
     * @return array{
     *     cluster_count: int,
     *     silhouette: float,
     *     typical_duration_seconds: float,
     *     typical_distance_m: float,
     *     dominant_share: float,
     *     jogging_share: float
     * }
     */
    private function analyzeSessions(Collection $activities): array
    {
        $points = $activities
            ->map(static fn ($activity): array => [
                (float) $activity->duration_seconds,
                (float) $activity->distance_m,
            ])
            ->all();

        $result = $this->clusterer->cluster(
            $points,
            (int) config('healthsync.recommendation.cluster_count'),
        );

        $dominant = $result['clusters'][0];
        $joggingCount = $activities->where('activity_type', 'jogging')->count();

        return [
            'cluster_count' => count($result['clusters']),
            'silhouette' => $result['silhouette'],
            'typical_duration_seconds' => $dominant['centroid'][0],
            'typical_distance_m' => $dominant['centroid'][1],
            'dominant_share' => $dominant['count'] / max(1, $activities->count()),
            'jogging_share' => $joggingCount / max(1, $activities->count()),
        ];
    }

    /**
     * @param  Collection<int, Activity>  $activities
     * @return array{weeks: int, weekly_minutes: array<int, float>, slope: float|null, average_minutes: float}
     */
    private function analyzeWeeklyTrend(Collection $activities): array
    {
        $weeks = [];

        foreach ($activities as $activity) {
            $weekKey = $activity->started_at->format('o-W');
            $weeks[$weekKey] = ($weeks[$weekKey] ?? 0.0) + $activity->duration_seconds / 60;
        }

        $weeklyMinutes = array_values(array_slice($weeks, -(int) config('healthsync.recommendation.trend_weeks'), null, true));
        $fit = $this->trend->fit($weeklyMinutes);

        return [
            'weeks' => count($weeklyMinutes),
            'weekly_minutes' => $weeklyMinutes,
            'slope' => $fit['slope'] ?? null,
            'average_minutes' => count($weeklyMinutes) === 0 ? 0.0 : array_sum($weeklyMinutes) / count($weeklyMinutes),
        ];
    }

    /**
     * Profile-based guidance from BMI (height + weight) so tips match the user's build.
     *
     * @return array<string, string>
     */
    private function profileRecommendation(User $user): array
    {
        $heightM = $user->height_cm !== null ? (float) $user->height_cm / 100 : null;
        $weightKg = $user->weight_kg !== null ? (float) $user->weight_kg : null;

        if ($heightM === null || $heightM <= 0 || $weightKg === null) {
            return [
                'type' => 'profile',
                'title' => 'Complete your profile',
                'body' => 'Add your height and weight so tips can match your build.',
                'evidence' => 'Personalization needs your profile stats.',
            ];
        }

        $bmi = $weightKg / ($heightM * $heightM);

        if ($user->isMinor()) {
            return [
                'type' => 'profile',
                'title' => 'Tailored to your profile',
                'body' => sprintf(
                    'Your stats: %s kg, BMI %.1f. At %d, BMI is read against growth charts, so no category is shown. Aim for about an hour of activity a day.',
                    number_format($weightKg, 1),
                    $bmi,
                    $user->age(),
                ),
                'evidence' => 'From your age, height and weight — keep them updated at each check-in.',
            ];
        }

        [$category, $guidance] = match (true) {
            $bmi < 18.5 => ['underweight', 'Steady sessions and fueling well matter more than intensity — build up gradually.'],
            $bmi < 25 => ['healthy', 'Your BMI is in the healthy range — keep your routine consistent to maintain it.'],
            $bmi < 30 => ['overweight', 'Low-impact sessions like brisk walking are a good fit — add a few minutes each week instead of pushing intensity.'],
            default => ['obese', 'Short, frequent low-impact walks are gentler on joints — consistency over intensity.'],
        };

        return [
            'type' => 'profile',
            'title' => 'Tailored to your profile',
            'body' => sprintf(
                'Your stats: %s kg, BMI %.1f (%s). %s',
                number_format($weightKg, 1),
                $bmi,
                $category,
                $guidance,
            ),
            'evidence' => 'From your height and weight — keep them updated at each check-in.',
        ];
    }

    /**
     * @param  array<string, mixed>  $session
     * @param  Collection<int, Activity>  $activities
     * @return array<string, string>
     */
    private function patternRecommendation(array $session, Collection $activities): array
    {
        $typicalMinutes = (int) round($session['typical_duration_seconds'] / 60);
        $typicalKm = round($session['typical_distance_m'] / 1000, 1);
        $mode = $session['jogging_share'] >= 0.5 ? 'jogging' : 'walking';

        return [
            'type' => 'session_pattern',
            'title' => 'Your typical session',
            'body' => sprintf(
                'Your sessions are usually ~%d min of %s covering about %s km. A goal near this fits your routine.',
                max(1, $typicalMinutes),
                $mode,
                number_format($typicalKm, 1),
            ),
            'evidence' => sprintf('From your %d saved activities.', $activities->count()),
        ];
    }

    /**
     * @param  array{weeks: int, weekly_minutes: array<int, float>, slope: float|null, average_minutes: float}  $weekly
     * @return array<string, string>|null
     */
    private function trendRecommendation(array $weekly, int $referenceMinutes): ?array
    {
        if ($weekly['weeks'] < 2 || $weekly['slope'] === null) {
            return null;
        }

        $average = (int) round($weekly['average_minutes']);
        $slope = $weekly['slope'];

        if ($slope > 1) {
            $body = sprintf('You\'re moving more lately — about %d min a week. Nice, keep it going.', $average);
        } elseif ($slope < -1) {
            $body = sprintf('Activity dipped to ~%d min a week. Shorter, regular sessions might stick better.', $average);
        } else {
            $body = sprintf('Steady at ~%d min a week. A daily goal helps keep it that way.', $average);
        }

        if ($average < $referenceMinutes) {
            $body .= sprintf(' Adults are advised ~%d min of moderate activity a week.', $referenceMinutes);
        }

        return [
            'type' => 'weekly_trend',
            'title' => 'Weekly activity trend',
            'body' => $body,
            'evidence' => sprintf('Trend over your last %d weeks.', $weekly['weeks']),
        ];
    }

    /**
     * Hydration guidance from the latest session (~500 ml per 30 min).
     *
     * @param  Collection<int, Activity>  $activities
     * @return array<string, string>
     */
    private function hydrationRecommendation(Collection $activities): array
    {
        $latest = $activities->sortByDesc('started_at')->first();
        $sessionMinutes = max(1, (int) round($latest->duration_seconds / 60));
        $suggestedMl = (int) (ceil($sessionMinutes / 30) * 500);

        return [
            'type' => 'hydration',
            'title' => 'Hydrate after your session',
            'body' => sprintf(
                'After your last %d-min %s, aim for ~%d ml of water over the next hour — more if it\'s hot.',
                $sessionMinutes,
                $latest->activity_type,
                $suggestedMl,
            ),
            'evidence' => 'Rough guide: ~500 ml per 30 min of exercise.',
        ];
    }

    /**
     * @param  array<string, mixed>  $session
     * @param  Collection<int, Goal>  $activeGoals
     * @return array<string, string>
     */
    private function goalRecommendation(array $session, Collection $activeGoals): array
    {
        $typicalMinutes = max(1, (int) round($session['typical_duration_seconds'] / 60));

        if ($activeGoals->isEmpty()) {
            return [
                'type' => 'goal_setup',
                'title' => 'Set a first goal',
                'body' => sprintf(
                    'No goals yet. Try a daily target near your usual %d-minute session.',
                    $typicalMinutes,
                ),
                'evidence' => 'Based on your typical session.',
                'meta' => ['suggested_minutes' => $typicalMinutes],
            ];
        }

        $smallestDailyTarget = $activeGoals
            ->where('period', 'daily')
            ->min('target_value');

        if ($smallestDailyTarget !== null && $smallestDailyTarget > $session['typical_duration_seconds'] * 2) {
            return [
                'type' => 'goal_alignment',
                'title' => 'Goal may be ambitious',
                'body' => sprintf(
                    'Your daily goal (~%d min) is way above your usual session (~%d min). Starting smaller sticks better.',
                    (int) round($smallestDailyTarget / 60),
                    $typicalMinutes,
                ),
                'evidence' => 'Comparing your goal to your typical session.',
            ];
        }

        return [
            'type' => 'goal_alignment',
            'title' => 'Goals look aligned',
            'body' => 'Your goals fit your current pace. Keep recording to stay on track.',
            'evidence' => 'Compared against your typical session.',
        ];
    }

    /**
     * @return array<string, string>
     */
    private function insufficientDataRecommendation(int $count, int $minActivities): array
    {
        return [
            'type' => 'onboarding',
            'title' => 'Keep recording',
            'body' => sprintf(
                'Record %d activities to unlock personal tips — you have %d so far. For now, regular easy sessions beat rare intense ones.',
                $minActivities,
                $count,
            ),
            'evidence' => 'General wellness guidance — not personalized yet.',
        ];
    }
}
