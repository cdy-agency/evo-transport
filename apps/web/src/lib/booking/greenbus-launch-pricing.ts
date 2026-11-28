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
  departureDate: Date;
  departureTime: string;
  returnDate?: Date;
  returnTime?: string;
  tripType: 'ONE_WAY' | 'ROUND_TRIP';
  estimatedDurationMinutes?: number;
}

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function isWeekend(date: Date): boolean {
  const d = date.getDay();
  return d === 0 || d === 6;
}

function isWeekday(date: Date): boolean {
  const d = date.getDay();
  return d >= 1 && d <= 5;
}

function durationHoursFromParams(params: GreenbusQuoteInput): number {
  if (
    params.tripType === 'ROUND_TRIP' &&
    params.returnTime &&
    params.returnDate &&
    params.departureDate.toDateString() === params.returnDate.toDateString()
  ) {
    const start = parseTimeToMinutes(params.departureTime);
    const end = parseTimeToMinutes(params.returnTime);
    if (end > start) return (end - start) / 60;
  }
  if (params.estimatedDurationMinutes != null && params.estimatedDurationMinutes > 0) {
    return params.estimatedDurationMinutes / 60;
  }
  return 2;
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
  const date = params.departureDate;

  if (isWeekend(date)) {
    const tiers = active.filter((r) => r.ruleType === 'WEEKEND_DURATION_TIER');
    const overtime = active.find((r) => r.ruleType === 'WEEKEND_OVERTIME');

    const sortedTiers = [...tiers].sort(
      (a, b) => (a.weekendTierHours ?? 0) - (b.weekendTierHours ?? 0),
    );

    const matched = sortedTiers.find(
      (t) => durationHours <= (t.weekendTierHours ?? 999),
    );

    if (!matched && sortedTiers.length > 0) {
      const fullDay = sortedTiers[sortedTiers.length - 1];
      const fullDayHours = fullDay.weekendTierHours ?? 8;
      const base = fullDay.priceEur;
      const overtimeRate = overtime?.priceEur ?? 0;
      const startedHours = Math.ceil(durationHours - fullDayHours);
      const price = Math.round((base + startedHours * overtimeRate) * 100) / 100;
      return { price, matchedLabel: `${fullDay.label} + overtime` };
    }

    if (matched) {
      return { price: matched.priceEur, matchedLabel: matched.label };
    }
    return null;
  }

  if (isWeekday(date)) {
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
