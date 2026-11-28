import {
  dateToBrusselsIso,
  isWeekdayIso,
  isWeekendIso,
} from '@/lib/booking/brussels-pricing-time';
import { quoteSelectedGreenbusConfiguration } from '@/lib/booking/greenbus-configurations';

export type GreenbusRuleType =
  | 'WEEKDAY_TIME_WINDOW'
  | 'WEEKEND_DURATION_TIER'
  | 'WEEKEND_OVERTIME';

export interface GreenbusLaunchRule {
  id: string;
  sortOrder: number;
  label: string;
  ruleType: GreenbusRuleType;
  priceEur: number;
  timeStart: string | null;
  timeEnd: string | null;
  maxDurationHours: number | null;
  weekendTierHours: number | null;
  isActive: boolean;
}

export interface GreenbusQuoteInput {
  /** YYYY-MM-DD — Brussels service day (preferred). */
  departureDateIso?: string;
  departureDate: Date;
  departureTime: string;
  returnDateIso?: string;
  returnDate?: Date;
  returnTime?: string;
  tripType: 'ONE_WAY' | 'ROUND_TRIP';
  /** Hours the customer books (launch pricing — not derived from distance). */
  bookedHours?: number;
  /** User-selected admin tariff row (booking page). */
  selectedRuleId?: string;
  /** @deprecated Use bookedHours; ignored for new bookings. */
  estimatedDurationMinutes?: number;
}

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Hours between From and To (same day, or overnight if end ≤ start). */
export function hoursInWeekdayWindow(
  timeStart: string,
  timeEnd: string,
): number | null {
  if (!timeStart?.trim() || !timeEnd?.trim()) return null;
  const start = parseTimeToMinutes(timeStart.slice(0, 5));
  const end = parseTimeToMinutes(timeEnd.slice(0, 5));
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  let diffMin = end - start;
  if (diffMin <= 0) diffMin += 24 * 60;
  return Math.round((diffMin / 60) * 100) / 100;
}

function resolveDepartureIso(params: GreenbusQuoteInput): string {
  if (params.departureDateIso) return params.departureDateIso;
  return dateToBrusselsIso(params.departureDate);
}

function resolveReturnIso(params: GreenbusQuoteInput): string | undefined {
  if (params.returnDateIso) return params.returnDateIso;
  if (params.returnDate) return dateToBrusselsIso(params.returnDate);
  return undefined;
}

function durationHoursFromParams(params: GreenbusQuoteInput): number {
  if (params.bookedHours != null && params.bookedHours > 0) {
    return params.bookedHours;
  }
  return 0;
}

export function quoteGreenbusLaunch(
  rules: GreenbusLaunchRule[],
  params: GreenbusQuoteInput,
): { price: number; matchedLabel: string | null } | null {
  const active = rules
    .filter((r) => r.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  if (active.length === 0) return null;

  const durationHours = durationHoursFromParams(params);
  const departureDateIso = resolveDepartureIso(params);
  if (durationHours <= 0) return null;

  if (params.selectedRuleId) {
    return quoteSelectedGreenbusConfiguration(
      active,
      params.selectedRuleId,
      durationHours,
    );
  }

  if (isWeekendIso(departureDateIso)) {
    const tiers = active.filter((r) => r.ruleType === 'WEEKEND_DURATION_TIER');

    const sortedTiers = [...tiers].sort(
      (a, b) => (a.weekendTierHours ?? 0) - (b.weekendTierHours ?? 0),
    );

    const matched = sortedTiers.find(
      (t) => durationHours <= (t.weekendTierHours ?? 999),
    );

    if (!matched && sortedTiers.length > 0) {
      return null;
    }

    if (matched) {
      return { price: matched.priceEur, matchedLabel: matched.label };
    }
    return null;
  }

  if (isWeekdayIso(departureDateIso)) {
    const depMin = parseTimeToMinutes(params.departureTime);
    const windows = active.filter((r) => r.ruleType === 'WEEKDAY_TIME_WINDOW');

    for (const rule of windows) {
      if (!rule.timeStart || !rule.timeEnd) continue;
      const start = parseTimeToMinutes(rule.timeStart);
      const end = parseTimeToMinutes(rule.timeEnd);
      const maxH = rule.maxDurationHours ?? 24;
      if (depMin >= start && depMin < end && durationHours <= maxH) {
        return { price: rule.priceEur, matchedLabel: rule.label };
      }
    }
  }

  return null;
}

export const GREENBUS_RULE_TYPE_LABELS: Record<GreenbusRuleType, string> = {
  WEEKDAY_TIME_WINDOW: 'Weekday (Mon–Fri, fixed hours)',
  WEEKEND_DURATION_TIER: 'Weekend (by trip length)',
  WEEKEND_OVERTIME: 'Weekend extra hours',
};

/** Launch defaults (EUR excl. VAT) — Sat/Sun by service duration. */
export const GREENBUS_WEEKEND_LAUNCH_PRESETS: Omit<
  GreenbusLaunchRule,
  'id' | 'sortOrder'
>[] = [
  {
    label: 'Weekend short service',
    ruleType: 'WEEKEND_DURATION_TIER',
    priceEur: 250,
    timeStart: null,
    timeEnd: null,
    maxDurationHours: null,
    weekendTierHours: 2,
    isActive: true,
  },
  {
    label: 'Weekend half-day',
    ruleType: 'WEEKEND_DURATION_TIER',
    priceEur: 400,
    timeStart: null,
    timeEnd: null,
    maxDurationHours: null,
    weekendTierHours: 4,
    isActive: true,
  },
  {
    label: 'Weekend full day',
    ruleType: 'WEEKEND_DURATION_TIER',
    priceEur: 700,
    timeStart: null,
    timeEnd: null,
    maxDurationHours: null,
    weekendTierHours: 8,
    isActive: true,
  },
  {
    label: 'Weekend overtime (per started hour)',
    ruleType: 'WEEKEND_OVERTIME',
    priceEur: 100,
    timeStart: null,
    timeEnd: null,
    maxDurationHours: null,
    weekendTierHours: null,
    isActive: true,
  },
];
