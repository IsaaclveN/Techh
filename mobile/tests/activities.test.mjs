import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addGpsSample,
  createGpsTracker,
  getGpsSignal,
  resetGpsAnchor,
} from '../src/activities/locationMetrics.ts';
import {
  formatAveragePace,
  formatDistance,
  formatDuration,
} from '../src/activities/format.ts';
import { getActivitySaveErrorMessage } from '../src/activities/activityErrors.ts';
import { formatActivityDate, formatMinutes } from '../src/activities/dateLabels.ts';
import {
  getProgressFraction,
  getWeeklyReferenceMinutes,
  summarizeActivities,
} from '../src/activities/stats.ts';
import { requestForegroundLocationAccess } from '../src/activities/locationAccess.ts';
import {
  canFinishActivity,
  canSaveActivity,
  runExclusive,
  stopLocationSubscription,
} from '../src/activities/recordingControls.ts';
import {
  getElapsedSeconds,
  pauseRecordingClock,
  resumeRecordingClock,
  startRecordingClock,
} from '../src/activities/recordingClock.ts';

function sample(overrides = {}) {
  return {
    latitude: 0,
    longitude: 0,
    accuracyMeters: 5,
    timestampMilliseconds: 1_000,
    ...overrides,
  };
}

test('recording clock excludes paused time and resumes accumulated active time', () => {
  const started = startRecordingClock(1_000);
  const paused = pauseRecordingClock(started, 61_000);

  assert.equal(getElapsedSeconds(paused, 121_000), 60);

  const resumed = resumeRecordingClock(paused, 121_000);

  assert.equal(getElapsedSeconds(resumed, 151_000), 90);
  assert.equal(getElapsedSeconds(resumed, 120_000), 60);
});

test('GPS tracker initializes from a real fix and calculates a valid segment', () => {
  const first = addGpsSample(createGpsTracker(), sample());
  const next = addGpsSample(
    first.tracker,
    sample({ latitude: 0.001, timestampMilliseconds: 61_000 }),
  );

  assert.equal(first.tracker.distanceMeters, 0);
  assert.ok(next.distanceAddedMeters > 100);
  assert.ok(next.distanceAddedMeters < 120);
  assert.equal(next.tracker.distanceMeters, next.distanceAddedMeters);
  assert.equal(getGpsSignal(next.tracker, 61_000), 'good');
});

test('GPS tracker rejects invalid coordinates and inaccurate fixes', () => {
  const tracker = createGpsTracker();
  const invalid = addGpsSample(tracker, sample({ latitude: 91 }));
  const inaccurate = addGpsSample(
    tracker,
    sample({ accuracyMeters: 36 }),
  );

  assert.equal(invalid.rejectionReason, 'invalid');
  assert.equal(inaccurate.rejectionReason, 'poor_accuracy');
  assert.equal(inaccurate.tracker.distanceMeters, 0);
  assert.equal(getGpsSignal(inaccurate.tracker, 1_000), 'poor');
});

test('GPS tracker ignores duplicate timestamps, stationary drift, and implausible jumps', () => {
  const anchored = addGpsSample(createGpsTracker(), sample()).tracker;
  const duplicate = addGpsSample(anchored, sample({ latitude: 0.001 }));
  const drift = addGpsSample(
    anchored,
    sample({ latitude: 0.000005, timestampMilliseconds: 2_000 }),
  );
  const outlier = addGpsSample(
    anchored,
    sample({ latitude: 0.01, timestampMilliseconds: 2_000 }),
  );

  assert.equal(duplicate.rejectionReason, 'duplicate');
  assert.equal(drift.rejectionReason, 'drift');
  assert.equal(outlier.rejectionReason, 'outlier');
  assert.equal(outlier.tracker.distanceMeters, 0);
});

test('GPS tracker requires movement beyond reported accuracy before adding distance', () => {
  const anchored = addGpsSample(
    createGpsTracker(),
    sample({ accuracyMeters: 12 }),
  ).tracker;
  const drift = addGpsSample(
    anchored,
    sample({
      accuracyMeters: 12,
      latitude: 0.00004,
      timestampMilliseconds: 4_000,
    }),
  );
  const movement = addGpsSample(
    drift.tracker,
    sample({
      accuracyMeters: 12,
      latitude: 0.00012,
      timestampMilliseconds: 8_000,
    }),
  );

  assert.equal(drift.rejectionReason, 'drift');
  assert.ok(movement.distanceAddedMeters > 10);
});

test('resetting the GPS anchor prevents paused movement from being counted', () => {
  const first = addGpsSample(createGpsTracker(), sample());
  const reset = resetGpsAnchor(first.tracker);
  const afterPause = addGpsSample(
    reset,
    sample({ latitude: 0.01, timestampMilliseconds: 60_000 }),
  );

  assert.equal(afterPause.tracker.distanceMeters, 0);
  assert.equal(afterPause.tracker.anchor?.latitude, 0.01);
});

test('GPS signal becomes unavailable when the last fix is stale', () => {
  const tracker = addGpsSample(createGpsTracker(), sample()).tracker;

  assert.equal(getGpsSignal(tracker, 1_000 + 15_001), 'unavailable');
});

test('activity metrics format safely and pace waits for enough distance', () => {
  assert.equal(formatDuration(-1), '00:00:00');
  assert.equal(formatDistance(999), '999 m');
  assert.equal(formatDistance(1500), '1.50 km');
  assert.equal(formatAveragePace(10, 5), null);
  assert.equal(formatAveragePace(50, 60), '20:00 / km');
  assert.equal(formatAveragePace(1000, 300), '5:00 / km');
});

test('foreground permission is requested only when needed and handles denial and disabled services', async () => {
  let permissionRequests = 0;
  const granted = await requestForegroundLocationAccess({
    getPermissions: async () => ({ granted: true, canAskAgain: true }),
    requestPermissions: async () => {
      permissionRequests += 1;
      return { granted: true, canAskAgain: true };
    },
    hasServicesEnabled: async () => true,
  });

  assert.deepEqual(granted, { granted: true });
  assert.equal(permissionRequests, 0);

  const denied = await requestForegroundLocationAccess({
    getPermissions: async () => ({ granted: false, canAskAgain: false }),
    requestPermissions: async () => {
      permissionRequests += 1;
      return { granted: false, canAskAgain: false };
    },
    hasServicesEnabled: async () => true,
  });

  assert.deepEqual(denied, { granted: false, reason: 'blocked' });
  assert.equal(permissionRequests, 0);

  const servicesDisabled = await requestForegroundLocationAccess({
    getPermissions: async () => ({ granted: true, canAskAgain: true }),
    requestPermissions: async () => ({ granted: true, canAskAgain: true }),
    hasServicesEnabled: async () => false,
  });

  assert.deepEqual(servicesDisabled, {
    granted: false,
    reason: 'services_disabled',
  });

  const unavailable = await requestForegroundLocationAccess({
    getPermissions: async () => {
      throw new Error('Permission service unavailable');
    },
    requestPermissions: async () => ({ granted: false, canAskAgain: true }),
    hasServicesEnabled: async () => true,
  });

  assert.deepEqual(unavailable, { granted: false, reason: 'unavailable' });
});

test('foreground permission requests once when permission is askable', async () => {
  let permissionRequests = 0;
  const result = await requestForegroundLocationAccess({
    getPermissions: async () => ({ granted: false, canAskAgain: true }),
    requestPermissions: async () => {
      permissionRequests += 1;
      return { granted: true, canAskAgain: true };
    },
    hasServicesEnabled: async () => true,
  });

  assert.deepEqual(result, { granted: true });
  assert.equal(permissionRequests, 1);

  const rejected = await requestForegroundLocationAccess({
    getPermissions: async () => ({ granted: false, canAskAgain: true }),
    requestPermissions: async () => ({ granted: false, canAskAgain: true }),
    hasServicesEnabled: async () => true,
  });

  assert.deepEqual(rejected, { granted: false, reason: 'denied' });
});

test('finish and submit guards prevent duplicate completion and API calls', async () => {
  let state = 'recording';
  const canFinish = canFinishActivity(state);
  state = 'finished';

  assert.equal(canFinish, true);
  assert.equal(canFinishActivity(state), false);
  assert.equal(canSaveActivity(state), true);

  const lock = { current: false };
  let submissions = 0;
  const operation = async () => {
    submissions += 1;
    await new Promise((resolve) => setTimeout(resolve, 5));
    return 'saved';
  };

  const first = runExclusive(lock, operation);
  const second = runExclusive(lock, operation);

  assert.equal(await second, undefined);
  assert.equal(await first, 'saved');
  assert.equal(submissions, 1);
  assert.equal(lock.current, false);
});

test('location subscription cleanup is safe to call repeatedly', () => {
  let removeCalls = 0;
  const subscriptionRef = {
    current: {
      remove() {
        removeCalls += 1;
      },
    },
  };

  stopLocationSubscription(subscriptionRef);
  stopLocationSubscription(subscriptionRef);

  assert.equal(removeCalls, 1);
  assert.equal(subscriptionRef.current, null);
});

test('activity save errors distinguish authentication, validation, network, and server failures', () => {
  const axiosError = (status, data) => ({
    isAxiosError: true,
    response: { status, data },
  });

  assert.match(
    getActivitySaveErrorMessage(axiosError(401, {})),
    /session expired/i,
  );
  assert.equal(
    getActivitySaveErrorMessage(axiosError(422, {
      errors: { distance_m: ['Distance is invalid.'] },
    })),
    'Distance is invalid.',
  );
  assert.match(
    getActivitySaveErrorMessage({ isAxiosError: true }),
    /unable to reach/i,
  );
  assert.equal(
    getActivitySaveErrorMessage(axiosError(500, { message: 'Server error.' })),
    'Server error.',
  );
});

test('activity summary buckets saved activities into the last seven local days only', () => {
  const now = new Date(2026, 9, 27, 15, 0, 0);
  const activity = (id, daysAgo, durationSeconds, distanceMeters) => ({
    id,
    activity_type: 'walking',
    source: 'gps',
    started_at: new Date(2026, 9, 27 - daysAgo, 9, 0, 0).toISOString(),
    ended_at: new Date(2026, 9, 27 - daysAgo, 10, 0, 0).toISOString(),
    duration_seconds: durationSeconds,
    distance_m: distanceMeters,
    visibility: 'private',
    metrics_verified: false,
    created_at: '',
    updated_at: '',
  });

  const summary = summarizeActivities(
    [
      activity(1, 0, 600, 1000),
      activity(2, 0, 300, 500),
      activity(3, 6, 1200, 2000),
      activity(4, 7, 9999, 9999),
    ],
    now,
  );

  assert.equal(summary.days.length, 7);
  assert.equal(summary.days[6].isToday, true);
  assert.equal(summary.today.count, 2);
  assert.equal(summary.today.durationSeconds, 900);
  assert.equal(summary.today.distanceMeters, 1500);
  assert.equal(summary.lastSevenDays.count, 3);
  assert.equal(summary.lastSevenDays.durationSeconds, 2100);
  assert.equal(summary.days[0].count, 1);
});

test('activity summary of no activities is all zeros and never fabricates data', () => {
  const summary = summarizeActivities([], new Date(2026, 9, 27, 12));

  assert.equal(summary.today.count, 0);
  assert.equal(summary.lastSevenDays.durationSeconds, 0);
  assert.ok(summary.days.every((day) => day.count === 0));
});

test('progress fraction is bounded and weekly reference depends on age group', () => {
  assert.equal(getProgressFraction(75, 150), 0.5);
  assert.equal(getProgressFraction(500, 150), 1);
  assert.equal(getProgressFraction(-5, 150), 0);
  assert.equal(getProgressFraction(10, 0), 0);
  assert.equal(getWeeklyReferenceMinutes(false), 150);
  assert.equal(getWeeklyReferenceMinutes(true), 420);
});

test('activity labels format minutes and reject invalid timestamps', () => {
  assert.equal(formatMinutes(0), '0 min');
  assert.equal(formatMinutes(2700), '45 min');
  assert.equal(formatMinutes(3600), '1 h');
  assert.equal(formatMinutes(5400), '1 h 30 min');
  assert.equal(formatActivityDate('not-a-date'), 'Date unavailable');
});
