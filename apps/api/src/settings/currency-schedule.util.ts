import { Currency } from '@prisma/client';

/** Local hour 0–23 in the given IANA timezone. */
export function localHourInTimezone(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: 'numeric',
    hour12: false,
  }).formatToParts(date);
  const hourPart = parts.find((p) => p.type === 'hour')?.value ?? '0';
  const h = parseInt(hourPart, 10);
  return h === 24 ? 0 : h;
}

/**
 * Returns true if `hour` falls in [hourStart, hourEnd) in local time.
 * If hourEnd <= hourStart, the window spans midnight (e.g. 22 → 06).
 */
export function isHourInWindow(
  hour: number,
  hourStart: number,
  hourEnd: number,
): boolean {
  if (hourEnd === 24 || (hourStart === 0 && hourEnd === 0)) {
    return true;
  }
  if (hourStart === hourEnd) return hour === hourStart;
  if (hourStart < hourEnd) {
    return hour >= hourStart && hour < hourEnd;
  }
  return hour >= hourStart || hour < hourEnd;
}

/** 0 = Sunday … 6 = Saturday in profile timezone. */
export function localWeekdayInTimezone(date: Date, timeZone: string): number {
  const wd = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
  }).format(date);
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return map[wd] ?? 0;
}

function slotMatchesDay(daysOfWeek: number[], weekday: number): boolean {
  if (!daysOfWeek.length) return true;
  return daysOfWeek.includes(weekday);
}

export function resolveCurrencyFromSchedule(
  rules: Array<{
    hourStart: number;
    hourEnd: number;
    currency: Currency;
    isActive: boolean;
    sortOrder: number;
    daysOfWeek?: number[];
  }>,
  date: Date,
  timeZone: string,
  fallback: Currency,
): Currency {
  const hour = localHourInTimezone(date, timeZone);
  const weekday = localWeekdayInTimezone(date, timeZone);
  const active = rules
    .filter((r) => r.isActive && slotMatchesDay(r.daysOfWeek ?? [], weekday))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  for (const rule of active) {
    if (isHourInWindow(hour, rule.hourStart, rule.hourEnd)) {
      return rule.currency;
    }
  }
  return fallback;
}

export function formatHourLabel(h: number): string {
  return `${String(h).padStart(2, '0')}:00`;
}
