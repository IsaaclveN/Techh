import type { ActivityRecord } from '@/api/types';

export type Achievement = {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  current: number;
  target: number;
};

export type ActivityMilestones = {
  currentStreakDays: number;
  longestStreakDays: number;
  totalActivities: number;
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  achievements: Achievement[];
};

function toLocalDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function activeDayKeys(activities: ActivityRecord[]): Set<string> {
  const keys = new Set<string>();

  for (const activity of activities) {
    const startedAt = new Date(activity.started_at);

    if (!Number.isNaN(startedAt.getTime()) && startedAt <= new Date()) {
      keys.add(toLocalDayKey(startedAt));
    }
  }

  return keys;
}

export function computeStreaks(
  activities: ActivityRecord[],
  now: Date = new Date(),
): { currentStreakDays: number; longestStreakDays: number } {
  const days = activeDayKeys(activities);
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let currentStreakDays = 0;
  let longestStreakDays = 0;
  let run = 0;

  // A streak stays alive if today has no activity yet but yesterday did.
  const check = new Date(cursor);

  for (let offset = 0; offset < 366; offset += 1) {
    if (days.has(toLocalDayKey(check))) {
      run += 1;
      longestStreakDays = Math.max(longestStreakDays, run);
    } else {
      if (offset === 0) {
        // Today not done yet — don't break the streak.
      } else {
        run = 0;
      }
    }

    check.setDate(check.getDate() - 1);
  }

  // Current streak = run ending today or yesterday.
  run = 0;
  const probe = new Date(cursor);

  for (let offset = 0; offset < 366; offset += 1) {
    if (days.has(toLocalDayKey(probe))) {
      run += 1;
    } else if (offset > 0) {
      break;
    }

    probe.setDate(probe.getDate() - 1);
  }

  currentStreakDays = run;

  return { currentStreakDays, longestStreakDays };
}

export function computeMilestones(
  activities: ActivityRecord[],
  now: Date = new Date(),
): ActivityMilestones {
  const valid = activities.filter((activity) => {
    const startedAt = new Date(activity.started_at);

    return !Number.isNaN(startedAt.getTime()) && startedAt <= now;
  });
  const { currentStreakDays, longestStreakDays } = computeStreaks(valid, now);
  const totalDistanceMeters = valid.reduce(
    (sum, activity) => sum + Math.max(0, activity.distance_m),
    0,
  );
  const totalDurationSeconds = valid.reduce(
    (sum, activity) => sum + Math.max(0, activity.duration_seconds),
    0,
  );
  const totalKm = totalDistanceMeters / 1000;
  const totalHours = totalDurationSeconds / 3600;
  const count = valid.length;

  const daysPerWeek = new Map<number, Set<number>>();
  for (const activity of valid) {
    const startedAt = new Date(activity.started_at);
    const day = new Date(
      startedAt.getFullYear(),
      startedAt.getMonth(),
      startedAt.getDate(),
    ).getTime();
    const weekStart = day - (new Date(day).getDay() || 7) * 86_400_000;

    weekCountsInit(weekStart);
    daysPerWeek.get(weekStart)?.add(day);
  }
  const maxActiveDaysInAnyWeek = Math.max(
    0,
    ...[...daysPerWeek.values()].map((days) => days.size),
  );

  function weekCountsInit(weekStart: number): void {
    if (!daysPerWeek.has(weekStart)) {
      daysPerWeek.set(weekStart, new Set());
    }
  }

  const achievements: Achievement[] = [
    {
      id: 'first-activity',
      title: 'First steps',
      description: 'Save your first walk or jog',
      unlocked: count >= 1,
      current: Math.min(count, 1),
      target: 1,
    },
    {
      id: 'activities-5',
      title: 'Getting going',
      description: 'Save 5 activities',
      unlocked: count >= 5,
      current: count,
      target: 5,
    },
    {
      id: 'activities-25',
      title: 'Habit builder',
      description: 'Save 25 activities',
      unlocked: count >= 25,
      current: count,
      target: 25,
    },
    {
      id: 'streak-3',
      title: 'On a roll',
      description: 'Record activity 3 days in a row',
      unlocked: longestStreakDays >= 3,
      current: longestStreakDays,
      target: 3,
    },
    {
      id: 'streak-7',
      title: 'Full week',
      description: 'Record activity 7 days in a row',
      unlocked: longestStreakDays >= 7,
      current: longestStreakDays,
      target: 7,
    },
    {
      id: 'distance-10k',
      title: 'Ten kilometers',
      description: 'Cover 10 km in total',
      unlocked: totalKm >= 10,
      current: Math.round(totalKm * 10) / 10,
      target: 10,
    },
    {
      id: 'distance-marathon',
      title: 'Marathon distance',
      description: 'Cover 42.2 km in total',
      unlocked: totalKm >= 42.2,
      current: Math.round(totalKm * 10) / 10,
      target: 42.2,
    },
    {
      id: 'time-5h',
      title: 'Five hours moving',
      description: 'Accumulate 5 hours of activity',
      unlocked: totalHours >= 5,
      current: Math.round(totalHours * 10) / 10,
      target: 5,
    },
    {
      id: 'first-jog',
      title: 'First jog',
      description: 'Record a jogging activity',
      unlocked: valid.some((activity) => activity.activity_type === 'jogging'),
      current: valid.filter((activity) => activity.activity_type === 'jogging').length > 0 ? 1 : 0,
      target: 1,
    },
    {
      id: 'long-walk-30',
      title: 'Thirty-minute session',
      description: 'Finish one activity lasting 30 minutes',
      unlocked: valid.some((activity) => activity.duration_seconds >= 30 * 60),
      current: Math.round(Math.max(0, ...valid.map((activity) => activity.duration_seconds)) / 60 * 10) / 10,
      target: 30,
    },
    {
      id: 'single-5k',
      title: 'Five-kilometer day',
      description: 'Cover 5 km in a single activity',
      unlocked: valid.some((activity) => activity.distance_m >= 5000),
      current: Math.round(Math.max(0, ...valid.map((activity) => activity.distance_m)) / 100) / 10,
      target: 5,
    },
    {
      id: 'early-bird',
      title: 'Early bird',
      description: 'Record an activity before 7 AM',
      unlocked: valid.some((activity) => {
        const startedAt = new Date(activity.started_at);
        return startedAt.getHours() < 7;
      }),
      current: valid.some((activity) => {
        const startedAt = new Date(activity.started_at);
        return startedAt.getHours() < 7;
      }) ? 1 : 0,
      target: 1,
    },
    {
      id: 'active-week',
      title: 'Active week',
      description: 'Log activities on 5 different days in one week',
      unlocked: maxActiveDaysInAnyWeek >= 5,
      current: maxActiveDaysInAnyWeek,
      target: 5,
    },
  ];

  return {
    currentStreakDays,
    longestStreakDays,
    totalActivities: count,
    totalDistanceMeters,
    totalDurationSeconds,
    achievements,
  };
}

export type PersonalRecords = {
  longestDistance: ActivityRecord | null;
  longestDuration: ActivityRecord | null;
  fastestPace: ActivityRecord | null;
  longestStreakDays: number;
};

const MIN_PACE_DISTANCE_M = 500;

export function computePersonalRecords(
  activities: ActivityRecord[],
  now: Date = new Date(),
): PersonalRecords {
  const valid = activities.filter((activity) => {
    const startedAt = new Date(activity.started_at);

    return !Number.isNaN(startedAt.getTime()) && startedAt <= now;
  });

  let longestDistance: ActivityRecord | null = null;
  let longestDuration: ActivityRecord | null = null;
  let fastestPace: ActivityRecord | null = null;
  let fastestPaceSeconds = Number.POSITIVE_INFINITY;

  for (const activity of valid) {
    if (!longestDistance || activity.distance_m > longestDistance.distance_m) {
      longestDistance = activity;
    }

    if (!longestDuration || activity.duration_seconds > longestDuration.duration_seconds) {
      longestDuration = activity;
    }

    if (
      activity.distance_m >= MIN_PACE_DISTANCE_M
      && activity.duration_seconds > 0
    ) {
      const paceSeconds = activity.duration_seconds / (activity.distance_m / 1000);

      if (paceSeconds < fastestPaceSeconds) {
        fastestPaceSeconds = paceSeconds;
        fastestPace = activity;
      }
    }
  }

  return {
    longestDistance,
    longestDuration,
    fastestPace,
    longestStreakDays: computeStreaks(valid, now).longestStreakDays,
  };
}

const XP_PER_ACTIVE_MINUTE = 10;
const LEVEL_TITLES = [
  'Starter',
  'Walker',
  'Mover',
  'Strider',
  'Pacer',
  'Trailblazer',
  'Champion',
] as const;

export type LevelMilestone = {
  level: number;
  title: string;
  startXp: number;
};

export function levelMilestones(): LevelMilestone[] {
  return LEVEL_TITLES.map((title, index) => ({
    level: index + 1,
    title,
    startXp: 50 * index * (index + 1),
  }));
}

export function nextMilestoneStart(level: number): number {
  return 50 * level * (level + 1);
}

export type LevelProgress = {
  level: number;
  title: string;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  fraction: number;
};

function levelStartXp(level: number): number {
  return 50 * (level - 1) * level;
}

function isCountable(activity: ActivityRecord, now: Date): boolean {
  const startedAt = new Date(activity.started_at);

  return !Number.isNaN(startedAt.getTime())
    && startedAt <= now
    && Number.isFinite(activity.duration_seconds);
}

export function xpForActivity(activity: ActivityRecord): number {
  return Math.floor(Math.max(0, activity.duration_seconds) / 60) * XP_PER_ACTIVE_MINUTE;
}

export function computeLevelProgress(
  activities: ActivityRecord[],
  now: Date = new Date(),
  bonusXp = 0,
): LevelProgress {
  const totalXp = activities
    .filter((activity) => isCountable(activity, now))
    .reduce((sum, activity) => sum + xpForActivity(activity), 0)
    + Math.max(0, bonusXp);
  let level = 1;

  while (levelStartXp(level + 1) <= totalXp) {
    level += 1;
  }

  const xpIntoLevel = totalXp - levelStartXp(level);
  const xpForNextLevel = levelStartXp(level + 1) - levelStartXp(level);

  return {
    level,
    title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    totalXp,
    xpIntoLevel,
    xpForNextLevel,
    fraction: Math.min(1, xpIntoLevel / xpForNextLevel),
  };
}

export type Celebration = {
  xpGained: number;
  level: number;
  levelTitle: string;
  leveledUp: boolean;
  newAchievements: string[];
  personalBests: string[];
  streakDays: number;
  streakIncreased: boolean;
};

export function computeCelebration(
  before: ActivityRecord[],
  saved: ActivityRecord,
  now: Date = new Date(),
): Celebration {
  const after = [...before.filter((activity) => activity.id !== saved.id), saved];
  const levelBefore = computeLevelProgress(before, now);
  const levelAfter = computeLevelProgress(after, now);
  const unlockedBefore = new Set(
    computeMilestones(before, now).achievements
      .filter((achievement) => achievement.unlocked)
      .map((achievement) => achievement.id),
  );
  const milestonesAfter = computeMilestones(after, now);
  const newAchievements = milestonesAfter.achievements
    .filter((achievement) => achievement.unlocked && !unlockedBefore.has(achievement.id))
    .map((achievement) => achievement.title);
  const personalBests: string[] = [];

  if (before.length > 0) {
    const recordsAfter = computePersonalRecords(after, now);

    if (recordsAfter.longestDistance?.id === saved.id) {
      personalBests.push('Longest distance');
    }

    if (recordsAfter.longestDuration?.id === saved.id) {
      personalBests.push('Longest session');
    }

    if (recordsAfter.fastestPace?.id === saved.id) {
      personalBests.push('Fastest pace');
    }
  }

  const streakBefore = computeStreaks(before, now).currentStreakDays;
  const streakAfter = milestonesAfter.currentStreakDays;

  return {
    xpGained: xpForActivity(saved),
    level: levelAfter.level,
    levelTitle: levelAfter.title,
    leveledUp: levelAfter.level > levelBefore.level,
    newAchievements,
    personalBests,
    streakDays: streakAfter,
    streakIncreased: streakAfter > streakBefore,
  };
}

export function getUnlockedAchievementIds(
  activities: ActivityRecord[],
  now: Date = new Date(),
): string[] {
  return computeMilestones(activities, now).achievements
    .filter((achievement) => achievement.unlocked)
    .map((achievement) => achievement.id);
}

export function unseenAchievementIds(
  unlockedIds: string[],
  seenIds: string[],
): string[] {
  return unlockedIds.filter((id) => !seenIds.includes(id));
}
