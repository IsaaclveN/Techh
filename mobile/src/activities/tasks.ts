import type { ActivityRecord, HealthRecordEntry } from '@/api/types';
import { DIET_RECORD_TYPE, isWaterRecord, parseWaterMl } from '@/health/hydration';

export type Task = {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
  complete: boolean;
  xpReward: number;
};

export function taskTier(level: number): number {
  if (level >= 5) {
    return 2;
  }

  return level >= 3 ? 1 : 0;
}

function isSameDay(date: Date, now: Date): boolean {
  return (
    date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate()
  );
}

function weekStart(now: Date): number {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  return day - (new Date(day).getDay() || 7) * 86_400_000;
}

function validActivities(activities: ActivityRecord[], now: Date): ActivityRecord[] {
  return activities.filter((activity) => {
    const startedAt = new Date(activity.started_at);

    return !Number.isNaN(startedAt.getTime()) && startedAt <= now;
  });
}

function task(
  id: string,
  title: string,
  current: number,
  target: number,
  unit: string,
  xpReward: number,
): Task {
  const capped = Math.min(target, Math.max(0, current));

  return {
    id,
    title,
    current: Math.round(capped * 10) / 10,
    target,
    unit,
    complete: capped >= target,
    xpReward,
  };
}

export function computeDailyTasks(
  activities: ActivityRecord[],
  records: HealthRecordEntry[],
  now: Date = new Date(),
  level = 1,
): Task[] {
  const tier = taskTier(level);
  const today = validActivities(activities, now).filter((activity) =>
    isSameDay(new Date(activity.started_at), now),
  );
  const activeMinutes = today.reduce((sum, a) => sum + a.duration_seconds, 0) / 60;
  const distanceKm = today.reduce((sum, a) => sum + a.distance_m, 0) / 1000;
  const waterMl = records
    .filter((r) => isWaterRecord(r) && isSameDay(new Date(`${r.record_date}T12:00:00`), now))
    .reduce((sum, r) => sum + parseWaterMl(r), 0);
  const mealsLogged = records.filter(
    (r) =>
      r.record_type.trim().toLowerCase() === DIET_RECORD_TYPE.toLowerCase()
      && isSameDay(new Date(`${r.record_date}T12:00:00`), now),
  ).length;

  return [
    task('daily-move-10', `Move for ${[10, 15, 20][tier]} minutes`, activeMinutes, [10, 15, 20][tier], 'min', [20, 25, 30][tier] as number),
    task('daily-1km', `Cover ${[1, 1.5, 2][tier]} km`, distanceKm, [1, 1.5, 2][tier], 'km', [20, 25, 30][tier] as number),
    task('daily-water-6', `Drink ${[6, 8, 10][tier]} cups of water`, waterMl / 250, [6, 8, 10][tier], 'cups', [10, 15, 20][tier] as number),
    task('daily-meal-1', 'Log a meal', mealsLogged, 1, 'meal', [10, 15, 20][tier] as number),
  ];
}

export function computeWeeklyTasks(
  activities: ActivityRecord[],
  now: Date = new Date(),
  level = 1,
): Task[] {
  const tier = taskTier(level);
  const start = weekStart(now);
  const thisWeek = validActivities(activities, now).filter((activity) => {
    const startedAt = new Date(activity.started_at);

    return startedAt.getTime() >= start;
  });
  const activeMinutes = thisWeek.reduce((sum, a) => sum + a.duration_seconds, 0) / 60;
  const distanceKm = thisWeek.reduce((sum, a) => sum + a.distance_m, 0) / 1000;
  const activeDays = new Set(
    thisWeek.map((a) => {
      const d = new Date(a.started_at);

      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    }),
  ).size;

  return [
    task('weekly-3-activities', `Save ${[3, 4, 5][tier]} activities this week`, thisWeek.length, [3, 4, 5][tier], 'activities', [50, 65, 80][tier] as number),
    task('weekly-90min', `${[90, 120, 150][tier]} active minutes this week`, activeMinutes, [90, 120, 150][tier], 'min', [60, 75, 90][tier] as number),
    task('weekly-5km', `Cover ${[5, 7.5, 10][tier]} km this week`, distanceKm, [5, 7.5, 10][tier], 'km', [60, 75, 90][tier] as number),
    task('weekly-4-days', `Be active ${[4, 5, 5][tier]} different days`, activeDays, [4, 5, 5][tier], 'days', [50, 65, 80][tier] as number),
  ];
}

export function taskBonusXp(tasks: Task[]): number {
  return tasks
    .filter((candidate) => candidate.complete)
    .reduce((sum, candidate) => sum + candidate.xpReward, 0);
}
