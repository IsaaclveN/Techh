import type { HealthRecordEntry } from '@/api/types';

export const WATER_RECORD_TYPE = 'Water intake';
export const DIET_RECORD_TYPE = 'Diet check-in';
export const DAILY_WATER_TARGET_ML = 2000;

export function isWaterRecord(record: HealthRecordEntry): boolean {
  return record.record_type.trim().toLowerCase() === WATER_RECORD_TYPE.toLowerCase();
}

export function parseWaterMl(record: HealthRecordEntry): number {
  const match = /(\d+(?:\.\d+)?)\s*ml/i.exec(record.notes ?? '');

  return match ? Number(match[1]) : 0;
}

export function totalWaterTodayMl(records: HealthRecordEntry[], now: Date = new Date()): number {
  const day = [now.getFullYear(), now.getMonth(), now.getDate()].join('-');

  return records
    .filter((record) => {
      if (!isWaterRecord(record)) {
        return false;
      }
      const date = new Date(`${record.record_date}T12:00:00`);

      if (Number.isNaN(date.getTime())) {
        return false;
      }

      return [date.getFullYear(), date.getMonth(), date.getDate()].join('-') === day;
    })
    .reduce((total, record) => total + parseWaterMl(record), 0);
}

export function buildWaterPayload(ml: number, recordDate: string) {
  return {
    record_type: WATER_RECORD_TYPE,
    record_date: recordDate,
    notes: `${Math.max(1, Math.round(ml))} ml`,
  };
}
