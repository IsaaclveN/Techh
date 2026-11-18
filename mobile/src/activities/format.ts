export function formatDuration(durationSeconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationSeconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((value) => value.toString().padStart(2, '0'))
    .join(':');
}

export function formatDistance(distanceMeters: number): string {
  const distance = Math.max(0, distanceMeters);

  return distance < 1000
    ? `${Math.round(distance)} m`
    : `${(distance / 1000).toFixed(2)} km`;
}

export function formatAveragePace(
  distanceMeters: number,
  durationSeconds: number,
): string | null {
  if (distanceMeters < 30 || durationSeconds < 10) {
    return null;
  }

  const secondsPerKilometer = durationSeconds / (distanceMeters / 1000);
  const minutes = Math.floor(secondsPerKilometer / 60);
  const seconds = Math.floor(secondsPerKilometer % 60);

  return `${minutes}:${seconds.toString().padStart(2, '0')} / km`;
}

export function formatAverageSpeed(distanceMeters: number, durationSeconds: number): string | null {
  if (distanceMeters < 30 || durationSeconds < 10) {
    return null;
  }

  return `${((distanceMeters / 1000) / (durationSeconds / 3600)).toFixed(1)} km/h`;
}

export function describePace(distanceMeters: number, durationSeconds: number): string | null {
  if (distanceMeters < 30 || durationSeconds < 10) {
    return null;
  }

  const kmh = (distanceMeters / 1000) / (durationSeconds / 3600);

  if (kmh < 4) return 'Slow stroll';
  if (kmh < 6) return 'Easy walk';
  if (kmh < 7.5) return 'Brisk walk';
  if (kmh < 9) return 'Easy jog';

  return 'Fast run';
}
