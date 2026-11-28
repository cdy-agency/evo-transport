'use client';

import { Check, Clock } from 'lucide-react';
import { cn } from '@/utils/utils';
import type { GreenbusBookableConfiguration } from '@/lib/booking/greenbus-configurations';
import { fixedHoursForConfiguration } from '@/lib/booking/greenbus-configurations';
import {
  endTimeOptionsForWeekdayPackage,
  hoursBetweenTimes,
  timeSlotsInWindow,
} from '@/lib/booking/greenbus-service-times';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';

const DAY_START_SLOTS = Array.from(
  { length: 24 },
  (_, i) => `${String(i).padStart(2, '0')}:00`,
);

function configMeta(config: GreenbusBookableConfiguration): string {
  if (config.dayKind === 'weekend' && config.packageHours) {
    return `${config.packageHours}h included · Sat–Sun`;
  }
  if (config.timeStart && config.timeEnd) {
    return `${config.timeStart.slice(0, 5)}–${config.timeEnd.slice(0, 5)} · up to ${config.maxBookableHours}h`;
  }
  return config.dayKind === 'weekend' ? 'Weekend' : 'Weekday';
}

type GreenbusConfigurationPickerProps = {
  configurations: GreenbusBookableConfiguration[];
  currency: string;
  selectedRuleId: string | null;
  onSelectRuleId: (ruleId: string) => void;
  departureTime: string;
  onDepartureTimeChange: (time: string) => void;
  serviceEndTime: string;
  onServiceEndTimeChange: (time: string) => void;
};

export function GreenbusConfigurationPicker({
  configurations,
  currency,
  selectedRuleId,
  onSelectRuleId,
  departureTime,
  onDepartureTimeChange,
  serviceEndTime,
  onServiceEndTimeChange,
}: GreenbusConfigurationPickerProps) {
  const selected = configurations.find((c) => c.ruleId === selectedRuleId) ?? null;

  if (configurations.length === 0) {
    return (
      <p className="text-sm rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-amber-800 dark:text-amber-200">
        No packages for this date. Pick another day (Brussels calendar) or contact us.
      </p>
    );
  }

  const weekday =
    selected?.dayKind === 'weekday' && selected.timeStart && selected.timeEnd;

  const startOptions = weekday
    ? timeSlotsInWindow(selected.timeStart!, selected.timeEnd!)
    : [];

  const endOptions =
    weekday && departureTime
      ? endTimeOptionsForWeekdayPackage(
          departureTime,
          selected.timeEnd!,
          selected.maxBookableHours,
        )
      : [];

  const weekdayHours =
    weekday && departureTime && serviceEndTime
      ? hoursBetweenTimes(departureTime, serviceEndTime)
      : 0;

  return (
    <div className="space-y-5">
      <div
        className={cn(
          'grid gap-3',
          configurations.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1',
        )}
        role="radiogroup"
        aria-label="Bus packages"
      >
        {configurations.map((config) => {
          const isSelected = selectedRuleId === config.ruleId;
          const hoursBadge =
            config.dayKind === 'weekend'
              ? fixedHoursForConfiguration(config)
              : config.maxBookableHours;

          return (
            <button
              key={config.ruleId}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectRuleId(config.ruleId)}
              className={cn(
                'relative text-left rounded-2xl border-2 p-4 transition-all duration-200',
                'hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                isSelected
                  ? 'border-primary bg-primary/[0.06] shadow-sm ring-1 ring-primary/20'
                  : 'border-border/80 bg-background',
              )}
            >
              {isSelected ? (
                <span className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              ) : null}
              <p className="font-semibold text-foreground pr-8 leading-snug">
                {config.label}
              </p>
              <p className="text-2xl font-bold text-primary tabular-nums mt-2">
                {config.priceEur.toLocaleString()}
                <span className="text-sm font-medium text-muted-foreground ml-1.5">
                  {currency}
                </span>
              </p>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                {configMeta(config)}
              </p>
              {hoursBadge > 0 ? (
                <span className="inline-block mt-2 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium">
                  {config.dayKind === 'weekend'
                    ? `${hoursBadge}h fixed`
                    : `Max ${hoursBadge}h`}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {selected?.dayKind === 'weekend' ? (
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4 rounded-xl bg-muted/40 p-4">
          <div className="flex-1 min-w-0">
            <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Bus start time
            </Label>
            <Select value={departureTime} onValueChange={onDepartureTimeChange}>
              <SelectTrigger className="h-11 bg-background">
                <Clock className="h-4 w-4 text-primary mr-2 shrink-0" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-52">
                {DAY_START_SLOTS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selected.packageHours ? (
            <p className="text-xs text-muted-foreground sm:pb-2.5 sm:max-w-[200px]">
              <strong>{selected.packageHours}h</strong> included with this package.
            </p>
          ) : null}
        </div>
      ) : null}

      {weekday ? (
        <div className="rounded-xl bg-muted/40 p-4 space-y-3">
          <p className="text-xs text-muted-foreground">
            Choose your window — cannot exceed{' '}
            <strong>{selected.maxBookableHours}h</strong>.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                From
              </Label>
              <Select value={departureTime} onValueChange={onDepartureTimeChange}>
                <SelectTrigger className="h-11 bg-background">
                  <Clock className="h-4 w-4 text-primary mr-2 shrink-0" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-52">
                  {startOptions.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                To
              </Label>
              <Select value={serviceEndTime} onValueChange={onServiceEndTimeChange}>
                <SelectTrigger className="h-11 bg-background">
                  <Clock className="h-4 w-4 text-primary mr-2 shrink-0" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-52">
                  {endOptions.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {weekdayHours > 0 ? (
            <p className="text-xs text-foreground/80">
              Length: <strong>{weekdayHours}h</strong>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
