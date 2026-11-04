import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';

const REMINDER_KEY = 'healthsync.reminders.enabled';
const REMINDER_IDENTIFIER = 'healthsync.workout-reminder';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function isReminderEnabled(): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(REMINDER_KEY).catch(() => null);

  return stored === 'true';
}

export async function setReminderEnabled(enabled: boolean): Promise<boolean> {
  if (enabled) {
    const permission = await Notifications.requestPermissionsAsync().catch(() => null);

    if (!permission?.granted) {
      return false;
    }
  }

  await SecureStore.setItemAsync(REMINDER_KEY, enabled ? 'true' : 'false');
  await cancelWorkoutReminders();

  return true;
}

export async function cancelWorkoutReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}

/**
 * Keeps a single daily reminder at 6:00 PM only when the user has no
 * recorded activity today and reminders are enabled.
 */
export async function syncWorkoutReminder(hasActivityToday: boolean): Promise<void> {
  const enabled = await isReminderEnabled();

  if (!enabled || hasActivityToday) {
    await cancelWorkoutReminders();

    return;
  }

  const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);

  if (scheduled.some((item) => item.identifier === REMINDER_IDENTIFIER)) {
    return;
  }

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_IDENTIFIER,
    content: {
      body: 'Wala ka pang workout today. Ten minutes lang — simulan na natin?',
      title: 'Time to move',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 18,
      minute: 0,
    },
  }).catch(() => undefined);
}
