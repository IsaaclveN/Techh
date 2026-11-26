import Constants, { AppOwnership } from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const REMINDER_KEY = 'healthsync.reminders.enabled';
const REMINDER_TIME_KEY = 'healthsync.reminders.time';
const REMINDER_IDENTIFIER = 'healthsync.workout-reminder';
const REMINDER_CHANNEL = 'workout-reminders';

export type ReminderTime = { hour: number; minute: number };

const DEFAULT_REMINDER_TIME: ReminderTime = { hour: 18, minute: 0 };

type NotificationsModule = typeof import('expo-notifications');

const isExpoGo = Constants.appOwnership === AppOwnership.Expo;

let notificationsModule: NotificationsModule | null | undefined;
let handlerInstalled = false;
let activeDateKey: string | null = null;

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

    if (Platform.OS === 'android') {
      await notificationsModule.setNotificationChannelAsync(REMINDER_CHANNEL, {
        enableVibrate: true,
        importance: notificationsModule.AndroidImportance.HIGH,
        name: 'Workout alarm',
        sound: 'default',
        vibrationPattern: [0, 400, 200, 400],
      }).catch(() => undefined);
    }

    notificationsModule.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: true,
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

  await notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
  await applySchedule(notifications);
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

  if (enabled && notifications) {
    await applySchedule(notifications);
  }

  return true;
}

export async function cancelWorkoutReminders(): Promise<void> {
  const notifications = await loadNotifications();
  await notifications?.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}

const REMINDER_CONTENT = {
  body: 'Wala ka pang workout today. Ten minutes lang — simulan na natin?',
  sound: 'default',
  title: 'Time to move',
};

/**
 * One repeating alarm per weekday, so a single day can be skipped without
 * silencing the rest. Today's alarm is skipped only while it is still ahead
 * and the user already moved; a one-off covers the same weekday next week.
 */
async function applySchedule(notifications: NotificationsModule): Promise<void> {
  if (!(await isReminderEnabled())) {
    await notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);

    return;
  }

  const time = await getReminderTime();
  const now = new Date();
  const todayAlarm = new Date(now);
  todayAlarm.setHours(time.hour, time.minute, 0, 0);
  const skipToday = activeDateKey === now.toDateString() && todayAlarm > now;
  const todayWeekday = now.getDay() + 1;
  const scheduled = await notifications.getAllScheduledNotificationsAsync().catch(() => []);
  const scheduledIds = new Set(scheduled.map((item) => item.identifier));
  const cancel = async (identifier: string) => {
    if (scheduledIds.has(identifier)) {
      await notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined);
    }
  };

  await cancel(REMINDER_IDENTIFIER);

  for (let weekday = 1; weekday <= 7; weekday++) {
    const identifier = `${REMINDER_IDENTIFIER}.${weekday}`;

    if (skipToday && weekday === todayWeekday) {
      await cancel(identifier);
    } else if (!scheduledIds.has(identifier)) {
      await notifications.scheduleNotificationAsync({
        identifier,
        content: REMINDER_CONTENT,
        trigger: {
          type: notifications.SchedulableTriggerInputTypes.WEEKLY,
          channelId: REMINDER_CHANNEL,
          weekday,
          hour: time.hour,
          minute: time.minute,
        },
      }).catch(() => undefined);
    }
  }

  const nextWeekIdentifier = `${REMINDER_IDENTIFIER}.next-week`;

  if (!skipToday) {
    await cancel(nextWeekIdentifier);
  } else if (!scheduledIds.has(nextWeekIdentifier)) {
    const nextWeek = new Date(todayAlarm);
    nextWeek.setDate(nextWeek.getDate() + 7);

    await notifications.scheduleNotificationAsync({
      identifier: nextWeekIdentifier,
      content: REMINDER_CONTENT,
      trigger: {
        type: notifications.SchedulableTriggerInputTypes.DATE,
        channelId: REMINDER_CHANNEL,
        date: nextWeek,
      },
    }).catch(() => undefined);
  }
}

/** Keeps the alarm in sync with the user's setting and today's activity. */
export async function syncWorkoutReminder(hasActivityToday: boolean): Promise<void> {
  activeDateKey = hasActivityToday ? new Date().toDateString() : null;

  const notifications = await loadNotifications();

  if (notifications) {
    await applySchedule(notifications);
  }
}
