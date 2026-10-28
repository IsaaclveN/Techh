import type { ActivityRecord, GoalRecord } from '@/api/types';

export type GoalProgress = {
  achievedSeconds: number;
  targetSeconds: number;
  fraction: number;
  isComplete: boolean;
  periodLabel: string;
};

export function minutesToSeconds(minutes: number): number | null {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return null;
  }

  const seconds = Math.round(minutes * 60);

  return Number.isSafeInteger(seconds) ? seconds : null;
}

function isSameLocalDay(first: Date, second: Date): boolean {
  return first.getFullYear() === second.getFullYear()
    && first.getMonth() === second.getMonth()
    && first.getDate() === second.getDate();
}

function matchesGoalType(goal: GoalRecord, activity: ActivityRecord): boolean {
  return goal.activity_type === null || activity.activity_type === goal.activity_type;
}

function isWithinPeriod(
  goal: GoalRecord,
  activity: ActivityRecord,
  now: Date,
): boolean {
  const startedAt = new Date(activity.started_at);

  if (Number.isNaN(startedAt.getTime()) || startedAt > now) {
    return false;
  }

  if (goal.period === 'daily') {
    return isSameLocalDay(startedAt, now);
  }

  const windowStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 6,
  );

  return startedAt >= windowStart;
}

export function computeGoalProgress(
  goal: GoalRecord,
  activities: ActivityRecord[],
  now: Date = new Date(),
): GoalProgress {
  const targetSeconds = Math.max(0, Math.floor(goal.target_value));
  let achievedSeconds = 0;

  for (const activity of activities) {
    if (
      !matchesGoalType(goal, activity)
      || !isWithinPeriod(goal, activity, now)
      || !Number.isFinite(activity.duration_seconds)
    ) {
      continue;
    }

    achievedSeconds += Math.max(0, Math.floor(activity.duration_seconds));
  }

  const fraction = targetSeconds > 0
    ? Math.min(1, Math.max(0, achievedSeconds / targetSeconds))
    : 0;

  return {
    achievedSeconds,
    targetSeconds,
    fraction,
    isComplete: targetSeconds > 0 && achievedSeconds >= targetSeconds,
    periodLabel: goal.period === 'daily' ? 'today' : 'last 7 days',
  };
}

export function describeGoalType(goal: GoalRecord): string {
  if (goal.activity_type === null) {
    return 'Walking & jogging';
  }

  return goal.activity_type === 'walking' ? 'Walking' : 'Jogging';
}

export function goalDisplayTitle(goal: GoalRecord): string {
  const title = goal.title?.trim();

  return title && title.length > 0 ? title : describeGoalType(goal);
}
