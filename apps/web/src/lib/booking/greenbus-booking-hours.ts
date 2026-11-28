import { dateToBrusselsIso, isWeekendIso } from '@/lib/booking/brussels-pricing-time';
import type { GreenbusLaunchRule } from '@/lib/booking/greenbus-launch-pricing';

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function getGreenbusMaxBookableHours(
  rules: GreenbusLaunchRule[],
  departureDateIso: string,
  departureTime: string,
): number | null {
  const active = rules.filter((r) => r.isActive);
  if (active.length === 0) return null;

  if (isWeekendIso(departureDateIso)) {
    const tiers = active
      .filter((r) => r.ruleType === 'WEEKEND_DURATION_TIER')
      .map((r) => r.weekendTierHours ?? 0)
      .filter((h) => h > 0);
    if (tiers.length === 0) return null;
    return Math.max(...tiers);
  }

  const depMin = parseTimeToMinutes(departureTime);
  const windows = active.filter((r) => r.ruleType === 'WEEKDAY_TIME_WINDOW');
  for (const rule of windows) {
    if (!rule.timeStart || !rule.timeEnd) continue;
    const start = parseTimeToMinutes(rule.timeStart);
    const end = parseTimeToMinutes(rule.timeEnd);
    if (depMin >= start && depMin < end) {
      return rule.maxDurationHours ?? 24;
    }
  }
  return null;
}

/** Selectable service hours — weekend tiers; weekday steps of 0.5h up to admin max. */
export function getGreenbusBookableHourOptions(
  rules: GreenbusLaunchRule[],
  departureDateIso: string,
  departureTime: string,
): number[] {
  const max = getGreenbusMaxBookableHours(rules, departureDateIso, departureTime);
  if (max == null || max <= 0) return [];

  if (isWeekendIso(departureDateIso)) {
    const tiers = rules
      .filter((r) => r.isActive && r.ruleType === 'WEEKEND_DURATION_TIER')
      .map((r) => r.weekendTierHours ?? 0)
      .filter((h) => h > 0 && h <= max);
    return [...new Set(tiers)].sort((a, b) => a - b);
  }

  const opts: number[] = [];
  for (let h = 1; h <= max + 0.001; h += 0.5) {
    opts.push(Math.round(h * 10) / 10);
  }
  return opts;
}

export function clampBookedHoursToOptions(hours: number, options: number[]): number {
  if (options.length === 0) return hours;
  if (options.includes(hours)) return hours;
  return options.reduce((best, o) =>
    Math.abs(o - hours) < Math.abs(best - hours) ? o : best,
  );
}

export function resolveDepartureIsoForHours(
  departureDateIso: string | undefined,
  departureDate: Date,
): string {
  if (departureDateIso) return departureDateIso;
  return dateToBrusselsIso(departureDate);
}
