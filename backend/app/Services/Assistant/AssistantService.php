<?php

namespace App\Services\Assistant;

use App\Models\Activity;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Rule-based conversational assistant for HealthSync.
 *
 * Detects a small set of intents from Tagalog-English keyword matching
 * and answers using the user's own data and the system's configured
 * features. Deterministic by design: no external model calls, no
 * medical advice, and every action is scoped to the authenticated user.
 */
class AssistantService
{
    /** @var array<string, array<int, string>> */
    private const INTENTS = [
        'create_goal' => ['goal', 'target', 'gawan mo', 'gawa mo', 'set ng goal', 'mag goal', 'goals'],
        'food' => ['kain', 'pagkain', 'food', 'ulam', 'meal', 'after workout', 'pagkatapos mag workout', 'snack'],
        'workout' => ['workout', 'exercise', 'ehersisyo', 'jog', 'walk', 'lakad', 'takbo', 'rutina', 'routine'],
        'stats' => ['streak', 'level', 'progress', 'stats', 'kumusta', 'ilang', 'record ko', 'achievement'],
        'hydration' => ['tubig', 'water', 'hydrate', 'hydration', 'inumin'],
        'recommend' => ['recommend', 'suggest', 'ano gagawin', 'ano dapat', 'tips', 'advice', 'payo'],
    ];

    /** @var array<int, string> */
    private const LEVEL_TITLES = [
        'Starter', 'Walker', 'Mover', 'Strider', 'Pacer', 'Trailblazer', 'Champion',
    ];

    /**
     * @return array{reply: string, action: array<string, mixed>|null}
     */
    public function handle(User $user, string $message): array
    {
        $normalized = Str::lower(trim($message));

        foreach (self::INTENTS as $intent => $keywords) {
            foreach ($keywords as $keyword) {
                if (str_contains($normalized, $keyword)) {
                    return $this->{$intent}($user, $normalized);
                }
            }
        }

        return [
            'reply' => 'I can help with a few things: ask me for food tips after a workout, '
                .'a workout idea, your streak and level, hydration advice, or say '
                .'"gawan mo ako ng goal na 30 min daily" and I will set it up.',
            'action' => null,
        ];
    }

    /**
     * @return array{reply: string, action: array<string, mixed>|null}
     */
    private function create_goal(User $user, string $message): array
    {
        $minutes = $this->extractMinutes($message);
        $period = str_contains($message, 'weekly') || str_contains($message, 'linggo')
            ? 'weekly'
            : 'daily';

        if ($minutes === null) {
            return [
                'reply' => 'Sure — how many minutes? Try "gawan mo ako ng goal na 30 min daily" '
                    .'or "45 min weekly".',
                'action' => null,
            ];
        }

        $seconds = max(60, $minutes * 60);
        $max = $period === 'weekly'
            ? (int) config('healthsync.goal.max_weekly_target_seconds')
            : (int) config('healthsync.goal.max_daily_target_seconds');

        if ($seconds > $max) {
            return [
                'reply' => sprintf('That target is too large for a %s goal. Try something under %d minutes.', $period, intdiv($max, 60)),
                'action' => null,
            ];
        }

        $goal = $user->goals()->create([
            'title' => sprintf('%s active minutes', ucfirst($period)),
            'metric' => 'duration',
            'activity_type' => null,
            'period' => $period,
            'target_value' => $seconds,
            'is_active' => true,
        ]);

        return [
            'reply' => sprintf(
                'Done — your %s goal is set: %d active minutes. You can edit or pause it anytime in Progress.',
                $period,
                $minutes,
            ),
            'action' => [
                'type' => 'goal_created',
                'goal_id' => $goal->id,
                'period' => $period,
                'target_minutes' => $minutes,
            ],
        ];
    }

    /**
     * @return array{reply: string, action: array<string, mixed>|null}
     */
    private function food(User $user, string $message): array
    {
        $reply = 'After a workout, aim for protein plus carbs and water: '
            .'itlog o manok na inihaw, isda, o tokwa with kanin o saging, then tubig. '
            .'Kung nag-jog ka, dagdagan ng prutas tulad ng saging o mansanas. '
            .'Log it in the meal tab and I will tag it for you.';

        if (str_contains($message, 'merienda') || str_contains($message, 'snack')) {
            $reply = 'For a merienda, pick something light: saging, mansanas, o yogurt. '
                .'Kung kaya, iwasan ang chips at softdrinks — water o unsweetened tea ang mas okay.';
        }

        return ['reply' => $reply, 'action' => null];
    }

    /**
     * @return array{reply: string, action: array<string, mixed>|null}
     */
    private function workout(User $user, string $message): array
    {
        $reply = 'Try one of the guided routines in the Workout screen: jumping jacks, '
            .'high knees, squats, heel taps, and wall push-ups — may automatic timers at rest periods. '
            .'For outdoors, a 20-30 minute walk o jog is a good start; the record tab tracks your route.';

        if (str_contains($message, 'jog') || str_contains($message, 'takbo')) {
            $reply = 'For jogging, start with 10-15 minutes at an easy pace, then add a few minutes '
                .'each week. Warm up with 3 minutes of walking first, and keep the app on screen while recording.';
        }

        if (str_contains($message, 'walk') || str_contains($message, 'lakad')) {
            $reply = 'For walking, aim for 20-30 minutes at a brisk but comfortable pace — '
                .'you should still be able to talk. Consistency beats intensity: try the same time each day.';
        }

        return ['reply' => $reply, 'action' => null];
    }

    /**
     * @return array{reply: string, action: array<string, mixed>|null}
     */
    private function stats(User $user, string $message): array
    {
        $activities = $user->activities()->get();
        $totalMinutes = (int) round($activities->sum('duration_seconds') / 60);
        $level = $this->levelFor($totalMinutes);
        $streak = $this->currentStreak($activities);

        $reply = sprintf(
            'You have %d saved %s, %d active minutes total, a %d-day streak, and you are Level %d (%s).',
            $activities->count(),
            $activities->count() === 1 ? 'activity' : 'activities',
            $totalMinutes,
            $streak,
            $level,
            self::LEVEL_TITLES[min($level - 1, count(self::LEVEL_TITLES) - 1)],
        );

        if ($streak === 0) {
            $reply .= ' No activity yet today — a short walk counts and keeps the streak alive.';
        }

        return ['reply' => $reply, 'action' => null];
    }

    /**
     * @return array{reply: string, action: array<string, mixed>|null}
     */
    private function hydration(User $user, string $message): array
    {
        return [
            'reply' => 'Aim for about 8 cups (2 liters) spread through the day, and roughly 500 ml '
                .'after every 30 minutes of exercise. Log cups in the Home hydration card so it counts toward your daily task.',
            'action' => null,
        ];
    }

    /**
     * @return array{reply: string, action: array<string, mixed>|null}
     */
    private function recommend(User $user, string $message): array
    {
        $activities = $user->activities()->get();
        $count = $activities->count();

        if ($count < 5) {
            return [
                'reply' => sprintf(
                    'Record at least 5 activities to unlock personalized tips (you have %d). For now: '
                    .'regular easy sessions beat occasional intense ones, and try to walk at the same time each day.',
                    $count,
                ),
                'action' => null,
            ];
        }

        $avgMinutes = (int) round($activities->avg('duration_seconds') / 60);
        $joggingShare = $activities->where('activity_type', 'jogging')->count() / max(1, $count);

        return [
            'reply' => sprintf(
                'Your usual session is about %d minutes and mostly %s. A goal near %d minutes a day '
                .'would fit your routine — say "gawan mo ako ng goal na %d min daily" and I will set it up.',
                $avgMinutes,
                $joggingShare >= 0.5 ? 'jogging' : 'walking',
                $avgMinutes,
                $avgMinutes,
            ),
            'action' => null,
        ];
    }

    private function extractMinutes(string $message): ?int
    {
        if (preg_match('/(\d{1,3})\s*(?:min|mins|minute|minutes)/', $message, $matches) === 1) {
            return (int) $matches[1];
        }

        if (preg_match('/(\d{1,3})\s*(?:hours?|oras)/', $message, $matches) === 1) {
            return (int) $matches[1] * 60;
        }

        return null;
    }

    private function levelFor(int $totalMinutes): int
    {
        $xp = $totalMinutes * 10;
        $level = 1;

        while ($xp >= 50 * $level * ($level + 1) && $level < 50) {
            $level++;
        }

        return $level;
    }

    /**
     * @param  Collection<int, Activity>  $activities
     */
    private function currentStreak(Collection $activities): int
    {
        $days = $activities
            ->map(fn (Activity $activity): string => Carbon::parse($activity->started_at)->toDateString())
            ->unique()
            ->sortDesc()
            ->values();

        if ($days->isEmpty()) {
            return 0;
        }

        $today = Carbon::today()->toDateString();
        $yesterday = Carbon::yesterday()->toDateString();

        if ($days[0] !== $today && $days[0] !== $yesterday) {
            return 0;
        }

        $streak = 1;
        $cursor = Carbon::parse($days[0]);

        for ($i = 1; $i < $days->count(); $i++) {
            $previous = $cursor->copy()->subDay()->toDateString();

            if ($days[$i] !== $previous) {
                break;
            }

            $streak++;
            $cursor = Carbon::parse($days[$i]);
        }

        return $streak;
    }
}
