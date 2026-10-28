import type { ActivityRecord } from '@/api/types';

function csvCell(value: string | number): string {
  const text = String(value);

  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function activitiesToCsv(activities: ActivityRecord[]): string {
  const rows = [
    'id,activity_type,source,started_at,ended_at,duration_seconds,distance_m,visibility',
  ];

  for (const activity of activities) {
    rows.push([
      activity.id,
      activity.activity_type,
      activity.source,
      activity.started_at,
      activity.ended_at,
      activity.duration_seconds,
      activity.distance_m,
      activity.visibility,
    ].map(csvCell).join(','));
  }

  return rows.join('\n');
}
