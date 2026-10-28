import * as SecureStore from 'expo-secure-store';

const SEEN_KEY = 'healthsync.achievements.seen';

export async function getSeenAchievementIds(): Promise<string[]> {
  try {
    const stored = await SecureStore.getItemAsync(SEEN_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

export async function markAchievementsSeen(ids: string[]): Promise<string[]> {
  try {
    const existing = await getSeenAchievementIds();
    const merged = Array.from(new Set([...existing, ...ids]));

    await SecureStore.setItemAsync(SEEN_KEY, JSON.stringify(merged));

    return merged;
  } catch {
    // Best effort — losing seen state only re-shows the badge.
    return ids;
  }
}
