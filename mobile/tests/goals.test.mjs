import assert from 'node:assert/strict';
import test from 'node:test';

import {
  computeGoalProgress,
  describeGoalType,
  goalDisplayTitle,
  minutesToSeconds,
} from '../src/goals/progress.ts';

function goal(overrides = {}) {
  return {
    id: 1,
    title: null,
    metric: 'duration',
    activity_type: null,
    period: 'daily',
    target_value: 1800,
    is_active: true,
    created_at: '2026-10-20T08:00:00.000Z',
    updated_at: '2026-10-20T08:00:00.000Z',
    ...overrides,
  };
}

function activity(overrides = {}) {
  return {
    id: 1,
    activity_type: 'walking',
    source: 'gps',
    started_at: '2026-10-27T08:00:00.000Z',
    ended_at: '2026-10-27T08:30:00.000Z',
    duration_seconds: 900,
    distance_m: 1500,
    visibility: 'private',
    metrics_verified: false,
    created_at: '2026-10-27T08:35:00.000Z',
    updated_at: '2026-10-27T08:35:00.000Z',
    ...overrides,
  };
}

// Local noon on 2026-10-27 in the test runner's timezone.
function localNoon(dayOffset = 0) {
  const now = new Date(2026, 9, 27, 12, 0, 0);
  now.setDate(now.getDate() - dayOffset);
  return now;
}

// An ISO timestamp `minutesAgo` minutes before `now`, always in the past.
function startedBefore(now, minutesAgo = 60) {
  return new Date(now.getTime() - minutesAgo * 60_000).toISOString();
}

test('daily goal sums only activities started on the local calendar day', () => {
  const now = localNoon();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(todayStart.getTime() - 60_000);
  const activities = [
    activity({ id: 1, started_at: todayStart.toISOString(), duration_seconds: 600 }),
    activity({ id: 2, started_at: yesterday.toISOString(), duration_seconds: 900 }),
  ];

  const progress = computeGoalProgress(goal(), activities, now);

  assert.equal(progress.achievedSeconds, 600);
  assert.equal(progress.periodLabel, 'today');
});

test('weekly goal uses a rolling seven day window ending today', () => {
  const now = localNoon();
  const sixDaysAgo = new Date(now.getTime() - 6 * 86_400_000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000);
  const weeklyGoal = goal({ period: 'weekly', target_value: 7200 });
  const activities = [
    activity({ id: 1, started_at: sixDaysAgo.toISOString(), duration_seconds: 1200 }),
    activity({ id: 2, started_at: startedBefore(now, 30), duration_seconds: 900 }),
    activity({ id: 3, started_at: sevenDaysAgo.toISOString(), duration_seconds: 5000 }),
  ];

  const progress = computeGoalProgress(weeklyGoal, activities, now);

  assert.equal(progress.achievedSeconds, 2100);
  assert.equal(progress.periodLabel, 'last 7 days');
});

test('weekly goal excludes activities later than now', () => {
  const now = localNoon();
  const future = new Date(now.getTime() + 86_400_000);
  const activities = [
    activity({ id: 1, started_at: future.toISOString(), duration_seconds: 3600 }),
  ];

  const progress = computeGoalProgress(goal({ period: 'weekly' }), activities, now);

  assert.equal(progress.achievedSeconds, 0);
});

test('goal activity type filter restricts which activities count', () => {
  const now = localNoon();
  const activities = [
    activity({ id: 1, activity_type: 'walking', started_at: startedBefore(now), duration_seconds: 600 }),
    activity({ id: 2, activity_type: 'jogging', started_at: startedBefore(now, 30), duration_seconds: 300 }),
  ];

  const walkingOnly = computeGoalProgress(goal({ activity_type: 'walking' }), activities, now);
  const joggingOnly = computeGoalProgress(goal({ activity_type: 'jogging' }), activities, now);
  const both = computeGoalProgress(goal({ activity_type: null }), activities, now);

  assert.equal(walkingOnly.achievedSeconds, 600);
  assert.equal(joggingOnly.achievedSeconds, 300);
  assert.equal(both.achievedSeconds, 900);
});

test('each saved activity counts once toward progress', () => {
  const now = localNoon();
  const single = activity({ id: 7, started_at: startedBefore(now), duration_seconds: 450 });

  const progress = computeGoalProgress(goal(), [single, single], now);

  assert.equal(progress.achievedSeconds, 900);
});

test('empty activity list yields zero progress without errors', () => {
  const progress = computeGoalProgress(goal(), [], localNoon());

  assert.equal(progress.achievedSeconds, 0);
  assert.equal(progress.fraction, 0);
  assert.equal(progress.isComplete, false);
});

test('invalid or missing data is skipped safely', () => {
  const now = localNoon();
  const activities = [
    activity({ id: 1, started_at: 'not-a-date', duration_seconds: 600 }),
    activity({ id: 2, started_at: startedBefore(now, 90), duration_seconds: -500 }),
    activity({ id: 3, started_at: startedBefore(now, 45), duration_seconds: Number.NaN }),
    activity({ id: 4, started_at: startedBefore(now, 30), duration_seconds: 300 }),
  ];

  const progress = computeGoalProgress(goal(), activities, now);

  assert.equal(progress.achievedSeconds, 300);
});

test('fraction caps at one while raw totals stay accurate past the target', () => {
  const now = localNoon();
  const activities = [
    activity({ id: 1, started_at: startedBefore(now, 90), duration_seconds: 2000 }),
    activity({ id: 2, started_at: startedBefore(now, 30), duration_seconds: 1000 }),
  ];

  const progress = computeGoalProgress(goal({ target_value: 1800 }), activities, now);

  assert.equal(progress.achievedSeconds, 3000);
  assert.equal(progress.targetSeconds, 1800);
  assert.equal(progress.fraction, 1);
  assert.equal(progress.isComplete, true);
});

test('invalid targets never produce negative or runaway fractions', () => {
  const now = localNoon();
  const activities = [activity({ id: 1, started_at: startedBefore(now), duration_seconds: 600 })];

  for (const targetValue of [0, -300, Number.NaN]) {
    const progress = computeGoalProgress(goal({ target_value: targetValue }), activities, now);

    assert.equal(progress.fraction, 0);
    assert.equal(progress.isComplete, false);
  }
});

test('minutesToSeconds converts valid minutes and rejects invalid input', () => {
  assert.equal(minutesToSeconds(30), 1800);
  assert.equal(minutesToSeconds(0.5), 30);
  assert.equal(minutesToSeconds(0), null);
  assert.equal(minutesToSeconds(-10), null);
  assert.equal(minutesToSeconds(Number.NaN), null);
  assert.equal(minutesToSeconds(Number.POSITIVE_INFINITY), null);
});

test('goal display helpers describe type and fall back to a default title', () => {
  assert.equal(describeGoalType(goal({ activity_type: null })), 'Walking & jogging');
  assert.equal(describeGoalType(goal({ activity_type: 'walking' })), 'Walking');
  assert.equal(describeGoalType(goal({ activity_type: 'jogging' })), 'Jogging');
  assert.equal(goalDisplayTitle(goal({ title: '  ' })), 'Walking & jogging');
  assert.equal(goalDisplayTitle(goal({ title: 'Evening walks' })), 'Evening walks');
});
