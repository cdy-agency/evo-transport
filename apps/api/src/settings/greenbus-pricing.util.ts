import { GreenbusPricingRule, GreenbusPricingRuleType } from '@prisma/client';

export interface GreenbusQuoteParams {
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

function durationHoursFromParams(params: GreenbusQuoteParams): number {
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
  if (
    params.estimatedDurationMinutes != null &&
    params.estimatedDurationMinutes > 0
  ) {
    return params.estimatedDurationMinutes / 60;
  }
  return 2;
}

export function quoteGreenbusLaunch(
  rules: GreenbusPricingRule[],
  params: GreenbusQuoteParams,
): { price: number; matchedLabel: string | null } | null {
  const active = rules
    .filter((r) => r.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (active.length === 0) return null;

  const durationHours = durationHoursFromParams(params);
  const date = params.departureDate;

  if (isWeekend(date)) {
    const tiers = active.filter(
      (r) => r.ruleType === GreenbusPricingRuleType.WEEKEND_DURATION_TIER,
    );
    const overtime = active.find(
      (r) => r.ruleType === GreenbusPricingRuleType.WEEKEND_OVERTIME,
    );

    const sortedTiers = [...tiers].sort(
      (a, b) =>
        Number(a.weekendTierHours ?? 0) - Number(b.weekendTierHours ?? 0),
    );

    const matched = sortedTiers.find(
      (t) => durationHours <= Number(t.weekendTierHours ?? 999),
    );

    if (!matched && sortedTiers.length > 0) {
      const fullDay = sortedTiers[sortedTiers.length - 1];
      const fullDayHours = Number(fullDay.weekendTierHours ?? 8);
      const base = Number(fullDay.priceEur);
      const overtimeRate = overtime ? Number(overtime.priceEur) : 0;
      const extraHours = durationHours - fullDayHours;
      const startedHours = Math.ceil(extraHours);
      const price =
        Math.round((base + startedHours * overtimeRate) * 100) / 100;
      return {
        price,
        matchedLabel: `${fullDay.label} + overtime`,
      };
    }

    if (matched) {
      return {
        price: Number(matched.priceEur),
        matchedLabel: matched.label,
      };
    }
    return null;
  }

  if (isWeekday(date)) {
    const depMin = parseTimeToMinutes(params.departureTime);
    const windows = active.filter(
      (r) => r.ruleType === GreenbusPricingRuleType.WEEKDAY_TIME_WINDOW,
    );

    for (const rule of windows) {
      if (!rule.timeStart || !rule.timeEnd) continue;
      const start = parseTimeToMinutes(rule.timeStart);
      const end = parseTimeToMinutes(rule.timeEnd);
      const maxH = Number(rule.maxDurationHours ?? 24);
      if (depMin >= start && depMin < end && durationHours <= maxH) {
        return {
          price: Number(rule.priceEur),
          matchedLabel: rule.label,
        };
      }
    }
  }

  return null;
}
