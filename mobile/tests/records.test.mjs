import assert from 'node:assert/strict';
import test from 'node:test';

import { computePersonalRecords } from '../src/activities/achievements.ts';
import {
  buildAchievementShareText,
  buildActivityShareText,
  buildStreakShareText,
} from '../src/activities/share.ts';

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

test('personal records pick longest distance, duration, and fastest qualifying pace', () => {
  const now = new Date(2026, 9, 27, 12, 0, 0);
  const activities = [
    activity({ id: 1, distance_m: 2000, duration_seconds: 1200 }),
    activity({ id: 2, distance_m: 5000, duration_seconds: 2400 }),
    activity({ id: 3, distance_m: 600, duration_seconds: 200 }),
    // too short to qualify for fastest pace
    activity({ id: 4, distance_m: 100, duration_seconds: 5 }),
  ];

  const records = computePersonalRecords(activities, now);

  assert.equal(records.longestDistance.id, 2);
  assert.equal(records.longestDuration.id, 2);
  assert.equal(records.fastestPace.id, 3);
});

test('empty and invalid activity lists produce null records', () => {
  const records = computePersonalRecords([], new Date());

  assert.equal(records.longestDistance, null);
  assert.equal(records.longestDuration, null);
  assert.equal(records.fastestPace, null);
  assert.equal(records.longestStreakDays, 0);
});

test('share text includes real distance, duration, and pace only when valid', () => {
  const text = buildActivityShareText(
    activity({ activity_type: 'jogging', distance_m: 3200, duration_seconds: 1500 }),
  );

  assert.match(text, /3\.20 km jog/);
  assert.match(text, /25 min/);
  assert.match(text, /Pace:/);

  const shortWalk = buildActivityShareText(
    activity({ distance_m: 80, duration_seconds: 60 }),
  );

  assert.doesNotMatch(shortWalk, /Pace:/);
  assert.match(shortWalk, /80 m walk/);
});

test('achievement and streak share texts mention real values', () => {
  assert.match(buildAchievementShareText('Full week'), /"Full week"/);
  assert.match(buildStreakShareText(7), /7-day/);
});
