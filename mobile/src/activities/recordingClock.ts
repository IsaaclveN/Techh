export type RecordingClock = {
  status: 'recording' | 'paused';
  accumulatedMilliseconds: number;
  resumedAtMilliseconds: number | null;
};

export function startRecordingClock(nowMilliseconds: number): RecordingClock {
  return {
    status: 'recording',
    accumulatedMilliseconds: 0,
    resumedAtMilliseconds: nowMilliseconds,
  };
}

export function pauseRecordingClock(
  clock: RecordingClock,
  nowMilliseconds: number,
): RecordingClock {
  if (clock.status !== 'recording' || clock.resumedAtMilliseconds === null) {
    return clock;
  }

  return {
    status: 'paused',
    accumulatedMilliseconds:
      clock.accumulatedMilliseconds +
      Math.max(0, nowMilliseconds - clock.resumedAtMilliseconds),
    resumedAtMilliseconds: null,
  };
}

export function resumeRecordingClock(
  clock: RecordingClock,
  nowMilliseconds: number,
): RecordingClock {
  if (clock.status !== 'paused') {
    return clock;
  }

  return {
    ...clock,
    status: 'recording',
    resumedAtMilliseconds: nowMilliseconds,
  };
}

export function getElapsedMilliseconds(
  clock: RecordingClock,
  nowMilliseconds: number,
): number {
  const activeMilliseconds =
    clock.status === 'recording' && clock.resumedAtMilliseconds !== null
      ? Math.max(0, nowMilliseconds - clock.resumedAtMilliseconds)
      : 0;

  return Math.max(0, Math.floor(clock.accumulatedMilliseconds + activeMilliseconds));
}

export function getElapsedSeconds(
  clock: RecordingClock,
  nowMilliseconds: number,
): number {
  return Math.floor(getElapsedMilliseconds(clock, nowMilliseconds) / 1000);
}
