<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\Goal;
use App\Models\User;
use App\Services\Ml\KMeansClusterer;
use App\Services\Ml\LinearTrend;
use Illuminate\Support\Collection;

/**
 * Produces personalized, non-diagnostic wellness recommendations from the
 * authenticated user's own saved activities.
 *
 * ML components:
 *  - k-means clustering over session [duration, distance] feature vectors to
 *    infer the user's typical session pattern (unsupervised, deterministic).
 *  - least-squares regression over weekly active minutes to estimate trend.
 *
 * The ML output selects and fills evidence-based recommendation templates.
 * Recommendations are general wellness guidance, not medical advice, and are
 * only produced once enough personal data exists to support them.
 */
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
     *     recommendations: array<int, array<string, string>>
     * }
     */
    public function forUser(User $user): array
    {
        $activities = $user->activities()
            ->orderBy('started_at')
            ->get();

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
                'recommendations' => [$this->insufficientDataRecommendation($count, $minActivities)],
            ];
        }

        $sessionAnalysis = $this->analyzeSessions($activities);
        $weeklyAnalysis = $this->analyzeWeeklyTrend($activities);
        $referenceMinutes = $user->isMinor()
            ? (int) config('healthsync.recommendation.minor_weekly_reference_minutes')
            : (int) config('healthsync.recommendation.adult_weekly_reference_minutes');
        $activeGoals = $user->goals()->where('is_active', true)->get();

        $recommendations = array_values(array_filter([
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
                'Most of your recorded sessions are %s lasting about %d min and covering roughly %s km. Anchoring a goal near this pattern makes it easier to keep a consistent routine.',
                $mode,
                max(1, $typicalMinutes),
                number_format($typicalKm, 1),
            ),
            'evidence' => sprintf(
                'Derived by clustering your %d saved activities on duration and distance.',
                $activities->count(),
            ),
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
            $body = sprintf(
                'Your active minutes are trending upward, averaging about %d min per week recently. Keep the momentum with a slightly larger weekly target if it still feels comfortable.',
                $average,
            );
        } elseif ($slope < -1) {
            $body = sprintf(
                'Your active minutes have been trending downward, averaging about %d min per week recently. A shorter, more regular session may be easier to sustain than occasional long ones.',
                $average,
            );
        } else {
            $body = sprintf(
                'Your activity is steady at about %d min per week. Consistency is a strong base — a daily goal can help lock it in.',
                $average,
            );
        }

        if ($average < $referenceMinutes) {
            $body .= sprintf(
                ' For general wellness, adults are commonly encouraged to reach about %d min of moderate activity a week.',
                $referenceMinutes,
            );
        }

        return [
            'type' => 'weekly_trend',
            'title' => 'Weekly activity trend',
            'body' => $body,
            'evidence' => sprintf(
                'Estimated by fitting a trend line to your last %d weeks of saved activities.',
                $weekly['weeks'],
            ),
        ];
    }

    /**
     * Hydration guidance derived from the user's most recent saved session.
     * Roughly 500 ml per 30 minutes of activity is a commonly cited general
     * guideline for moderate exercise — wellness guidance, not medical advice.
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
                'After a %s like your last %d-minute one, general guidance is to drink about %d ml of water over the next hour or two, more in hot weather. Sip gradually instead of drinking it all at once.',
                $latest->activity_type,
                $sessionMinutes,
                $suggestedMl,
            ),
            'evidence' => sprintf(
                'Based on the duration of your most recent saved activity (%d min). Common general guidance is roughly 500 ml per 30 min of moderate exercise.',
                $sessionMinutes,
            ),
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
                    'You have no active goals yet. A daily target near your typical %d-minute session would match your current pattern.',
                    $typicalMinutes,
                ),
                'evidence' => 'Based on your session-pattern analysis and your current goals.',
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
                    'Your smallest daily goal is about %d min while your typical session is about %d min. A goal closer to your current routine may be easier to sustain and can always be raised later.',
                    (int) round($smallestDailyTarget / 60),
                    $typicalMinutes,
                ),
                'evidence' => 'Based on your session-pattern analysis and your active goals.',
            ];
        }

        return [
            'type' => 'goal_alignment',
            'title' => 'Goals look aligned',
            'body' => 'Your active goals are within reach of your current session pattern. Keep recording sessions to watch your progress.',
            'evidence' => 'Based on your session-pattern analysis and your active goals.',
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
                'Personalized recommendations need at least %d saved activities; you have %d so far. Record walks or jogs and check back — general guidance for now: aim for regular, comfortable sessions rather than occasional intense ones.',
                $minActivities,
                $count,
            ),
            'evidence' => 'General wellness guidance, not yet personalized to your data.',
        ];
    }
}
