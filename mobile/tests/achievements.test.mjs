import assert from 'node:assert/strict';
import test from 'node:test';

import {
  computeMilestones,
  computeStreaks,
} from '../src/activities/achievements.ts';
import { activitiesToCsv } from '../src/activities/csv.ts';

function activity(overrides = {}) {
  return {
    id: 1,
    activity_type: 'walking',
    source: 'gps',
    started_at: '2026-10-20T08:00:00.000Z',
    ended_at: '2026-10-20T08:30:00.000Z',
    duration_seconds: 900,
    distance_m: 1500,
    visibility: 'private',
    metrics_verified: false,
    created_at: '2026-10-20T08:35:00.000Z',
    updated_at: '2026-10-20T08:35:00.000Z',
    ...overrides,
  };
}

function daysAgo(now, days) {
  return new Date(now.getTime() - days * 86_400_000).toISOString();
}

test('current streak counts consecutive days ending today or yesterday', () => {
  const now = new Date(2026, 9, 27, 12, 0, 0);
  const activities = [
    activity({ id: 1, started_at: daysAgo(now, 0) }),
    activity({ id: 2, started_at: daysAgo(now, 1) }),
    activity({ id: 3, started_at: daysAgo(now, 2) }),
    activity({ id: 4, started_at: daysAgo(now, 4) }),
  ];

  const { currentStreakDays, longestStreakDays } = computeStreaks(activities, now);

  assert.equal(currentStreakDays, 3);
  assert.equal(longestStreakDays, 3);
});

test('streak stays alive when today has no activity yet', () => {
  const now = new Date(2026, 9, 27, 9, 0, 0);
  const activities = [
    activity({ id: 1, started_at: daysAgo(now, 1) }),
    activity({ id: 2, started_at: daysAgo(now, 2) }),
  ];

  const { currentStreakDays } = computeStreaks(activities, now);

  assert.equal(currentStreakDays, 2);
});

test('future-dated activities never unlock milestones or streaks', () => {
  const now = new Date(2026, 9, 27, 12, 0, 0);
  const future = new Date(now.getTime() + 86_400_000).toISOString();
  const milestones = computeMilestones([activity({ started_at: future })], now);

  assert.equal(milestones.totalActivities, 0);
  assert.equal(milestones.currentStreakDays, 0);
  assert.equal(
    milestones.achievements.every((achievement) => !achievement.unlocked),
    true,
  );
});

test('milestones unlock at the right totals and keep progress values', () => {
  const now = new Date(2026, 9, 27, 12, 0, 0);
  const activities = Array.from({ length: 6 }, (_, index) =>
    activity({
      id: index + 1,
      started_at: daysAgo(now, index * 2),
      duration_seconds: 3600,
      distance_m: 2000,
    }),
  );

  const milestones = computeMilestones(activities, now);
  const byId = Object.fromEntries(
    milestones.achievements.map((achievement) => [achievement.id, achievement]),
  );

  assert.equal(milestones.totalActivities, 6);
  assert.equal(milestones.totalDistanceMeters, 12000);
  assert.equal(byId['first-activity'].unlocked, true);
  assert.equal(byId['activities-5'].unlocked, true);
  assert.equal(byId['activities-25'].unlocked, false);
  assert.equal(byId['distance-10k'].unlocked, true);
  assert.equal(byId['distance-marathon'].unlocked, false);
  assert.equal(byId['distance-marathon'].current, 12);
});

test('activitiesToCsv emits a header and one row per activity with escaping', () => {
  const csv = activitiesToCsv([
    activity({ id: 1, notes: undefined }),
    activity({ id: 2, record_type: 'a,b' }),
  ]);
  const lines = csv.split('\n');

  assert.equal(lines.length, 3);
  assert.match(lines[0], /^id,activity_type,source/);
  assert.match(lines[1], /^1,walking,gps/);
  assert.match(lines[2], /^2,walking,gps/);
});

import {
  computeCelebration,
  computeLevelProgress,
  xpForActivity,
} from '../src/activities/achievements.ts';

test('xp is 10 per full active minute and ignores future or invalid activities', () => {
  const now = new Date(2026, 9, 27, 12, 0, 0);
  const past = new Date(now.getTime() - 3_600_000).toISOString();
  const future = new Date(now.getTime() + 86_400_000).toISOString();

  assert.equal(xpForActivity(activity({ duration_seconds: 1799 })), 290);

  const progress = computeLevelProgress(
    [
      activity({ id: 1, started_at: past, duration_seconds: 600 }),
      activity({ id: 2, started_at: future, duration_seconds: 6000 }),
      activity({ id: 3, started_at: 'bad', duration_seconds: 6000 }),
    ],
    now,
  );

  assert.equal(progress.totalXp, 100);
});

test('levels step at 100, 300, 600 xp and fraction stays bounded', () => {
  const now = new Date(2026, 9, 27, 12, 0, 0);
  const past = new Date(now.getTime() - 3_600_000).toISOString();
  const withMinutes = (minutes) => [
    activity({ started_at: past, duration_seconds: minutes * 60 }),
  ];

  assert.equal(computeLevelProgress([], now).level, 1);
  assert.equal(computeLevelProgress(withMinutes(9), now).level, 1);
  assert.equal(computeLevelProgress(withMinutes(10), now).level, 2);
  assert.equal(computeLevelProgress(withMinutes(30), now).level, 3);
  assert.equal(computeLevelProgress(withMinutes(60), now).level, 4);

  const mid = computeLevelProgress(withMinutes(20), now);

  assert.equal(mid.level, 2);
  assert.equal(mid.xpIntoLevel, 100);
  assert.equal(mid.xpForNextLevel, 200);
  assert.equal(mid.fraction, 0.5);
});

test('celebration reports xp, level up, new badges, personal bests, and streak', () => {
  const now = new Date(2026, 9, 27, 12, 0, 0);
  const daysAgo = (days) => new Date(now.getTime() - days * 86_400_000).toISOString();
  const before = [
    activity({ id: 1, started_at: daysAgo(1), duration_seconds: 540, distance_m: 800 }),
  ];
  const saved = activity({
    id: 2,
    started_at: daysAgo(0),
    duration_seconds: 1200,
    distance_m: 2500,
  });

  const result = computeCelebration(before, saved, new Date(now.getTime() + 60_000));

  assert.equal(result.xpGained, 200);
  assert.equal(result.leveledUp, true);
  assert.equal(result.level, 2);
  assert.equal(result.streakDays, 2);
  assert.equal(result.streakIncreased, true);
  assert.ok(result.personalBests.includes('Longest distance'));
  assert.ok(result.personalBests.includes('Longest session'));
});

test('first ever activity unlocks First steps without claiming personal bests', () => {
  const now = new Date(2026, 9, 27, 12, 0, 0);
  const saved = activity({
    id: 1,
    started_at: new Date(now.getTime() - 3_600_000).toISOString(),
    duration_seconds: 300,
  });

  const result = computeCelebration([], saved, now);

  assert.deepEqual(result.newAchievements, ['First steps']);
  assert.deepEqual(result.personalBests, []);
});
