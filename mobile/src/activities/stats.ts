import type { ActivityRecord } from '@/api/types';

export const ADULT_WEEKLY_REFERENCE_MINUTES = 150;
export const MINOR_WEEKLY_REFERENCE_MINUTES = 420;

export type ActivityTotals = {
  count: number;
  distanceMeters: number;
  durationSeconds: number;
};

export type DailyActivityTotals = ActivityTotals & {
  dayKey: string;
  weekdayLabel: string;
  isToday: boolean;
};

export type ActivitySummary = {
  today: ActivityTotals;
  lastSevenDays: ActivityTotals;
  days: DailyActivityTotals[];
};

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

function emptyTotals(): ActivityTotals {
  return { count: 0, distanceMeters: 0, durationSeconds: 0 };
}

function addToTotals(totals: ActivityTotals, activity: ActivityRecord): void {
  totals.count += 1;
  totals.distanceMeters += Math.max(0, activity.distance_m);
  totals.durationSeconds += Math.max(0, activity.duration_seconds);
}

export function getLocalDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function summarizeActivities(
  activities: ActivityRecord[],
  now: Date = new Date(),
): ActivitySummary {
  const days: DailyActivityTotals[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset, 12);

    days.push({
      ...emptyTotals(),
      dayKey: getLocalDayKey(day),
      weekdayLabel: WEEKDAY_LABELS[day.getDay()],
      isToday: offset === 0,
    });
  }

  const daysByKey = new Map(days.map((day) => [day.dayKey, day]));
  const today = emptyTotals();
  const lastSevenDays = emptyTotals();
  const todayKey = getLocalDayKey(now);

  for (const activity of activities) {
    const startedAt = new Date(activity.started_at);

    if (Number.isNaN(startedAt.getTime())) {
      continue;
    }

    const day = daysByKey.get(getLocalDayKey(startedAt));

    if (!day) {
      continue;
    }

    addToTotals(day, activity);
    addToTotals(lastSevenDays, activity);

    if (day.dayKey === todayKey) {
      addToTotals(today, activity);
    }
  }

  return { today, lastSevenDays, days };
}

export function getWeeklyReferenceMinutes(isMinor: boolean): number {
  return isMinor ? MINOR_WEEKLY_REFERENCE_MINUTES : ADULT_WEEKLY_REFERENCE_MINUTES;
}

export function getProgressFraction(value: number, target: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(target) || target <= 0) {
    return 0;
  }

  return Math.min(1, Math.max(0, value / target));
}
