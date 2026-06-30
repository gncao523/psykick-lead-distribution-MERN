/** ISO weekday numbers (1 = Monday … 7 = Sunday) used for the working-days picker. */
export const WEEKDAYS: { value: number; label: string }[] = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 7, label: 'Sun' },
];

/** A short curated list of common IANA timezones for the client form select. */
export const TIMEZONES: string[] = [
  'UTC',
  'Asia/Manila',
  'Asia/Singapore',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Madrid',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
];

export function parseWorkingDays(value: string): number[] {
  return value
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => n >= 1 && n <= 7);
}

export function workingDaysLabel(value: string): string {
  const set = new Set(parseWorkingDays(value));
  return WEEKDAYS.filter((d) => set.has(d.value))
    .map((d) => d.label)
    .join(', ');
}
