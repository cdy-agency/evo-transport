'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/utils/utils';
import type { GreenbusLaunchRule } from '@/lib/booking/greenbus-launch-pricing';
import {
  clampBookedHoursToOptions,
  getGreenbusBookableHourOptions,
  getGreenbusMaxBookableHours,
  resolveDepartureIsoForHours,
} from '@/lib/booking/greenbus-booking-hours';

function formatHoursLabel(h: number): string {
  if (Number.isInteger(h)) return `${h} hour${h === 1 ? '' : 's'}`;
  return `${h} hours`;
}

type BusServiceHoursSelectProps = {
  rules: GreenbusLaunchRule[] | undefined;
  departureDateIso: string;
  departureDate: Date;
  departureTime: string;
  bookedHours: number;
  onBookedHoursChange: (hours: number) => void;
  className?: string;
  triggerClassName?: string;
  compact?: boolean;
};

export function BusServiceHoursSelect({
  rules,
  departureDateIso,
  departureDate,
  departureTime,
  bookedHours,
  onBookedHoursChange,
  className,
  triggerClassName,
  compact,
}: BusServiceHoursSelectProps) {
  if (!rules?.length) return null;

  const iso = resolveDepartureIsoForHours(departureDateIso, departureDate);
  const options = getGreenbusBookableHourOptions(rules, iso, departureTime);
  const maxHours = getGreenbusMaxBookableHours(rules, iso, departureTime);

  if (options.length === 0) {
    return (
      <p
        className={cn(
          'text-[12px] text-amber-700 dark:text-amber-400 leading-snug',
          className,
        )}
      >
        No bus tariff for this departure time (Brussels). Change time or date.
      </p>
    );
  }

  const value = clampBookedHoursToOptions(bookedHours, options);
  const valueStr = String(value);

  return (
    <div className={cn('space-y-1', className)}>
      {!compact && <span className="text-[15px] text-[#9e9e9e]">Service duration</span>}
      <Select
        value={valueStr}
        onValueChange={(v) => onBookedHoursChange(parseFloat(v))}
      >
        <SelectTrigger
          className={cn(
            compact ? 'h-12 w-full text-[15px]' : 'h-14 w-full text-flibco-body',
            triggerClassName,
          )}
        >
          <SelectValue placeholder="Hours" />
        </SelectTrigger>
        <SelectContent>
          {options.map((h) => (
            <SelectItem key={h} value={String(h)}>
              {formatHoursLabel(h)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {maxHours != null && (
        <p className="text-[11px] text-muted-foreground">
          Max {maxHours}h for this date and departure (admin limit).
        </p>
      )}
    </div>
  );
}
