export function formatDateForApi(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function parseApiDate(value: string | null | undefined): Date {
  if (!value) {
    return new Date();
  }

  const [year, month, day] = value.split('-').map(Number);

  return new Date(year, month - 1, day, 12);
}

export function ageFromDate(date: Date, today = new Date()): number {
  let age = today.getFullYear() - date.getFullYear();
  const birthdayNotReached =
    today.getMonth() < date.getMonth() ||
    (today.getMonth() === date.getMonth() && today.getDate() < date.getDate());

  if (birthdayNotReached) {
    age -= 1;
  }

  return age;
}

export function dateYearsAgo(years: number): Date {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  date.setHours(12, 0, 0, 0);

  return date;
}
