export type FinishableRecorderState =
  | 'idle'
  | 'requesting'
  | 'recording'
  | 'paused'
  | 'finished'
  | 'saving'
  | 'saved';

export function canFinishActivity(state: FinishableRecorderState): boolean {
  return state === 'recording' || state === 'paused';
}

export function canSaveActivity(state: FinishableRecorderState): boolean {
  return state === 'finished';
}

export function stopLocationSubscription(
  subscriptionRef: { current: { remove(): void } | null },
): void {
  subscriptionRef.current?.remove();
  subscriptionRef.current = null;
}

export async function runExclusive<T>(
  lock: { current: boolean },
  operation: () => Promise<T>,
): Promise<T | undefined> {
  if (lock.current) {
    return undefined;
  }

  lock.current = true;

  try {
    return await operation();
  } finally {
    lock.current = false;
  }
}
