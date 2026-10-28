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
