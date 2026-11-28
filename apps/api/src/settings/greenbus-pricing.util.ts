import { GreenbusPricingRule, GreenbusPricingRuleType } from '@prisma/client';
import {
  dateToBrusselsIso,
  isWeekdayIso,
  isWeekendIso,
} from './brussels-booking-time';

export interface GreenbusQuoteParams {
  departureDateIso?: string;
  departureDate: Date;
  departureTime: string;
  returnDateIso?: string;
  returnDate?: Date;
  returnTime?: string;
  tripType: 'ONE_WAY' | 'ROUND_TRIP';
  bookedHours?: number;
  selectedRuleId?: string;
  estimatedDurationMinutes?: number;
}

function resolveDepartureIso(params: GreenbusQuoteParams): string {
  if (params.departureDateIso) return params.departureDateIso;
  return dateToBrusselsIso(params.departureDate);
}

function resolveReturnIso(params: GreenbusQuoteParams): string | undefined {
  if (params.returnDateIso) return params.returnDateIso;
  if (params.returnDate) return dateToBrusselsIso(params.returnDate);
  return undefined;
}

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function durationHoursFromParams(params: GreenbusQuoteParams): number {
  if (params.bookedHours != null && params.bookedHours > 0) {
    return params.bookedHours;
  }
  return 0;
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
  const departureDateIso = resolveDepartureIso(params);
  if (durationHours <= 0) return null;

  if (params.selectedRuleId) {
    const rule = active.find((r) => r.id === params.selectedRuleId);
    if (!rule) return null;
    if (rule.ruleType === GreenbusPricingRuleType.WEEKEND_DURATION_TIER) {
      const max = Number(rule.weekendTierHours ?? 0);
      if (max <= 0 || durationHours > max) return null;
      return {
        price: Number(rule.priceEur),
        matchedLabel: rule.label,
      };
    }
    if (rule.ruleType === GreenbusPricingRuleType.WEEKDAY_TIME_WINDOW) {
      const max = Number(rule.maxDurationHours ?? 24);
      if (durationHours > max) return null;
      return {
        price: Number(rule.priceEur),
        matchedLabel: rule.label,
      };
    }
    return null;
  }

  if (isWeekendIso(departureDateIso)) {
    const tiers = active.filter(
      (r) => r.ruleType === GreenbusPricingRuleType.WEEKEND_DURATION_TIER,
    );

    const sortedTiers = [...tiers].sort(
      (a, b) =>
        Number(a.weekendTierHours ?? 0) - Number(b.weekendTierHours ?? 0),
    );

    const matched = sortedTiers.find(
      (t) => durationHours <= Number(t.weekendTierHours ?? 999),
    );

    if (!matched && sortedTiers.length > 0) {
      return null;
    }

    if (matched) {
      return {
        price: Number(matched.priceEur),
        matchedLabel: matched.label,
      };
    }
    return null;
  }

  if (isWeekdayIso(departureDateIso)) {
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
