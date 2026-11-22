import * as SecureStore from 'expo-secure-store';

const listeners = new Set<() => void>();

function keyFor(userId: number): string {
  return `healthsync-onboarding-shown-${userId}`;
}

export async function hasSeenOnboarding(userId: number): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(keyFor(userId))) === 'yes';
  } catch {
    return true;
  }
}

export async function markOnboardingSeen(userId: number): Promise<void> {
  try {
    await SecureStore.setItemAsync(keyFor(userId), 'yes');
  } catch {
    // Non-fatal: the tutorial will simply appear again next time.
  }

  listeners.forEach((listener) => listener());
}

export function onOnboardingMarked(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}
