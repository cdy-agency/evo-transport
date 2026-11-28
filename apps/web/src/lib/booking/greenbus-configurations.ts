import { isWeekendIso, isWeekdayIso } from '@/lib/booking/brussels-pricing-time';
import type {
  GreenbusLaunchRule,
  GreenbusRuleType,
} from '@/lib/booking/greenbus-launch-pricing';

export type GreenbusDayKind = 'weekend' | 'weekday';

export interface GreenbusBookableConfiguration {
  ruleId: string;
  label: string;
  priceEur: number;
  ruleType: GreenbusRuleType;
  dayKind: GreenbusDayKind;
  /** Included package length (weekend tier cap). */
  packageHours: number | null;
  /** Latest hour the customer may book within this package. */
  maxBookableHours: number;
  timeStart: string | null;
  timeEnd: string | null;
}

/** Packages for the Brussels service day — not filtered by pickup time (user picks times after). */
export function listGreenbusBookableConfigurations(
  rules: GreenbusLaunchRule[],
  departureDateIso: string,
): GreenbusBookableConfiguration[] {
  const active = rules
    .filter((r) => r.isActive && r.ruleType !== 'WEEKEND_OVERTIME')
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (isWeekendIso(departureDateIso)) {
    return active
      .filter((r) => r.ruleType === 'WEEKEND_DURATION_TIER')
      .map((r) => {
        const max = r.weekendTierHours ?? 0;
        return {
          ruleId: r.id,
          label: r.label,
          priceEur: r.priceEur,
          ruleType: r.ruleType,
          dayKind: 'weekend' as const,
          packageHours: max > 0 ? max : null,
          maxBookableHours: max,
          timeStart: null,
          timeEnd: null,
        };
      })
      .filter((c) => c.maxBookableHours > 0);
  }

  if (isWeekdayIso(departureDateIso)) {
    return active
      .filter((r) => r.ruleType === 'WEEKDAY_TIME_WINDOW')
      .filter((r) => r.timeStart && r.timeEnd)
      .map((r) => {
        const max = r.maxDurationHours ?? 24;
        return {
          ruleId: r.id,
          label: r.label,
          priceEur: r.priceEur,
          ruleType: r.ruleType,
          dayKind: 'weekday' as const,
          packageHours: null,
          maxBookableHours: max,
          timeStart: r.timeStart,
          timeEnd: r.timeEnd,
        };
      });
  }

  return [];
}

/** Weekend packages use fixed included hours from the tier. */
export function fixedHoursForConfiguration(
  config: GreenbusBookableConfiguration,
): number {
  if (config.dayKind === 'weekend') {
    return config.packageHours ?? config.maxBookableHours;
  }
  return 0;
}

export function quoteSelectedGreenbusConfiguration(
  rules: GreenbusLaunchRule[],
  ruleId: string,
  bookedHours: number,
): { price: number; matchedLabel: string | null } | null {
  const rule = rules.find((r) => r.id === ruleId && r.isActive);
  if (!rule || bookedHours <= 0) return null;

  if (rule.ruleType === 'WEEKEND_DURATION_TIER') {
    const max = rule.weekendTierHours ?? 0;
    if (max <= 0 || bookedHours > max) return null;
    return { price: rule.priceEur, matchedLabel: rule.label };
  }

  if (rule.ruleType === 'WEEKDAY_TIME_WINDOW') {
    const max = rule.maxDurationHours ?? 24;
    if (bookedHours > max) return null;
    return { price: rule.priceEur, matchedLabel: rule.label };
  }

  return null;
}
