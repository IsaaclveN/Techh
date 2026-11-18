import type { ActivityRecord } from '@/api/types';

function shareDistance(distanceMeters: number): string {
  const distance = Math.max(0, distanceMeters);

  return distance < 1000
    ? `${Math.round(distance)} m`
    : `${(distance / 1000).toFixed(2)} km`;
}

function shareMinutes(durationSeconds: number): string {
  const minutes = Math.round(Math.max(0, durationSeconds) / 60);

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;

  return remainder === 0 ? `${hours} h` : `${hours} h ${remainder} min`;
}

function sharePace(distanceMeters: number, durationSeconds: number): string | null {
  if (distanceMeters < 100 || durationSeconds < 1) {
    return null;
  }

  const secondsPerKilometer = durationSeconds / (distanceMeters / 1000);
  const minutes = Math.floor(secondsPerKilometer / 60);
  const seconds = Math.floor(secondsPerKilometer % 60);

  return `${minutes}:${seconds.toString().padStart(2, '0')} min/km`;
}

export function buildActivityShareText(activity: ActivityRecord): string {
  const kind = activity.activity_type === 'walking' ? 'walk' : 'jog';
  const pace = sharePace(activity.distance_m, activity.duration_seconds);
  const summary = `${shareDistance(activity.distance_m)} ${kind} in ${shareMinutes(activity.duration_seconds)}`;

  return pace
    ? `Just finished a ${summary}. Average pace ${pace}. Tracked with HealthSync.`
    : `Just finished a ${summary}. Tracked with HealthSync.`;
}

export function buildStreakShareText(streakDays: number): string {
  return `I'm on a ${streakDays}-day activity streak with HealthSync!`;
}

export function buildAchievementShareText(title: string): string {
  return `I unlocked the "${title}" achievement on HealthSync!`;
}
