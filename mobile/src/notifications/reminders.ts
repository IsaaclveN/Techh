import Constants, { AppOwnership } from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

const REMINDER_KEY = 'healthsync.reminders.enabled';
const REMINDER_TIME_KEY = 'healthsync.reminders.time';
const REMINDER_IDENTIFIER = 'healthsync.workout-reminder';

export type ReminderTime = { hour: number; minute: number };

const DEFAULT_REMINDER_TIME: ReminderTime = { hour: 18, minute: 0 };

type NotificationsModule = typeof import('expo-notifications');

const isExpoGo = Constants.appOwnership === AppOwnership.Expo;

let notificationsModule: NotificationsModule | null | undefined;
let handlerInstalled = false;

// expo-notifications pulls in native modules missing from Expo Go, so it is
// only imported in development/production builds.
async function loadNotifications(): Promise<NotificationsModule | null> {
  if (isExpoGo) {
    return null;
  }

  if (notificationsModule === undefined) {
    try {
      notificationsModule = await import('expo-notifications');
    } catch {
      notificationsModule = null;
    }
  }

  if (notificationsModule && !handlerInstalled) {
    handlerInstalled = true;
    notificationsModule.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  }

  return notificationsModule;
}

export async function isReminderEnabled(): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(REMINDER_KEY).catch(() => null);

  return stored === 'true';
}

export async function getReminderTime(): Promise<ReminderTime> {
  const stored = await SecureStore.getItemAsync(REMINDER_TIME_KEY).catch(() => null);

  if (stored) {
    const [hour, minute] = stored.split(':').map(Number);

    if (
      Number.isInteger(hour) &&
      hour >= 0 &&
      hour < 24 &&
      Number.isInteger(minute) &&
      minute >= 0 &&
      minute < 60
    ) {
      return { hour, minute };
    }
  }

  return DEFAULT_REMINDER_TIME;
}

export async function setReminderTime(time: ReminderTime): Promise<void> {
  await SecureStore.setItemAsync(
    REMINDER_TIME_KEY,
    `${time.hour}:${String(time.minute).padStart(2, '0')}`,
  );

  const notifications = await loadNotifications();

  if (!notifications) {
    return;
  }

  const scheduled = await notifications
    .getAllScheduledNotificationsAsync()
    .catch(() => []);

  if (!scheduled.some((item) => item.identifier === REMINDER_IDENTIFIER)) {
    return;
  }

  await notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
  await scheduleDailyReminder(notifications, time);
}

export async function requestNotificationPermission(): Promise<void> {
  const notifications = await loadNotifications();
  await notifications?.requestPermissionsAsync().catch(() => null);
}

export async function setReminderEnabled(enabled: boolean): Promise<boolean> {
  const notifications = await loadNotifications();

  if (enabled) {
    const permission = await notifications?.requestPermissionsAsync().catch(() => null);

    if (!permission?.granted) {
      return false;
    }
  }

  await SecureStore.setItemAsync(REMINDER_KEY, enabled ? 'true' : 'false');
  await notifications?.cancelAllScheduledNotificationsAsync().catch(() => undefined);

  return true;
}

export async function cancelWorkoutReminders(): Promise<void> {
  const notifications = await loadNotifications();
  await notifications?.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}

async function scheduleDailyReminder(
  notifications: NotificationsModule,
  time: ReminderTime,
): Promise<void> {
  await notifications.scheduleNotificationAsync({
    identifier: REMINDER_IDENTIFIER,
    content: {
      body: 'Wala ka pang workout today. Ten minutes lang — simulan na natin?',
      title: 'Time to move',
    },
    trigger: {
      type: notifications.SchedulableTriggerInputTypes.DAILY,
      hour: time.hour,
      minute: time.minute,
    },
  }).catch(() => undefined);
}

/**
 * Keeps a single daily reminder at the user's chosen time only when the
 * user has no recorded activity today and reminders are enabled.
 */
export async function syncWorkoutReminder(hasActivityToday: boolean): Promise<void> {
  const enabled = await isReminderEnabled();
  const notifications = await loadNotifications();

  if (!notifications) {
    return;
  }

  if (!enabled || hasActivityToday) {
    await cancelWorkoutReminders();

    return;
  }

  const scheduled = await notifications.getAllScheduledNotificationsAsync().catch(() => []);

  if (scheduled.some((item) => item.identifier === REMINDER_IDENTIFIER)) {
    return;
  }

  await scheduleDailyReminder(notifications, await getReminderTime());
}
