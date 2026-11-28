export const BOOKING_PRICING_TIMEZONE = 'Europe/Brussels';

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

function zonedParts(date: Date, timeZone: string): ZonedParts {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const map = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  let hour = parseInt(map.hour ?? '0', 10);
  if (hour === 24) hour = 0;
  return {
    year: parseInt(map.year ?? '0', 10),
    month: parseInt(map.month ?? '0', 10),
    day: parseInt(map.day ?? '0', 10),
    hour,
    minute: parseInt(map.minute ?? '0', 10),
  };
}

export function weekdayFromDateIso(
  dateIso: string,
  timeZone = BOOKING_PRICING_TIMEZONE,
): number {
  const instant = brusselsInstantFromIsoAndTime(dateIso, '12:00', timeZone);
  const wd = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
  }).format(instant);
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

export function isWeekendIso(
  dateIso: string,
  timeZone = BOOKING_PRICING_TIMEZONE,
): boolean {
  const d = weekdayFromDateIso(dateIso, timeZone);
  return d === 0 || d === 6;
}

export function isWeekdayIso(
  dateIso: string,
  timeZone = BOOKING_PRICING_TIMEZONE,
): boolean {
  return !isWeekendIso(dateIso, timeZone);
}

export function brusselsInstantFromIsoAndTime(
  dateIso: string,
  time: string,
  timeZone = BOOKING_PRICING_TIMEZONE,
): Date {
  const [y, mo, d] = dateIso.split('-').map((n) => parseInt(n, 10));
  const [h, mi] = time.split(':').map((n) => parseInt(n, 10) || 0);
  const want: ZonedParts = {
    year: y,
    month: mo,
    day: d,
    hour: h,
    minute: mi,
  };

  let guess = Date.UTC(y, mo - 1, d, h - 1, mi, 0);
  for (let i = 0; i < 64; i++) {
    const got = zonedParts(new Date(guess), timeZone);
    if (
      got.year === want.year &&
      got.month === want.month &&
      got.day === want.day &&
      got.hour === want.hour &&
      got.minute === want.minute
    ) {
      return new Date(guess);
    }
    const gotKey =
      Date.UTC(got.year, got.month - 1, got.day, got.hour, got.minute) / 60000;
    const wantKey =
      Date.UTC(want.year, want.month - 1, want.day, want.hour, want.minute) / 60000;
    guess += (wantKey - gotKey) * 60 * 1000;
  }
  return new Date(guess);
}

/** Format a Date as Brussels calendar YYYY-MM-DD (for pickers stored as local Date). */
/** Calendar picker day as YYYY-MM-DD (what the user selected). */
export function calendarDateToIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dateToBrusselsIso(date: Date): string {
  const p = zonedParts(date, BOOKING_PRICING_TIMEZONE);
  const y = p.year;
  const m = String(p.month).padStart(2, '0');
  const d = String(p.day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
