"use client";

import type { ReactNode } from "react";
import { format, startOfDay } from "date-fns";
import {
  Calendar as CalendarIcon,
  Users,
  Accessibility,
  Minus,
  Plus,
} from "lucide-react";

import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/utils/utils";
import {
  type BookingDraft,
  type TripType,
  MAX_TOTAL_PASSENGERS,
  MIN_ADULTS,
  clampPassengers,
  formatPassengerSummary,
} from "@/lib/booking/booking-draft";

type HeroTripDetailsProps = {
  draft: BookingDraft;
  onChange: (draft: BookingDraft) => void;
};

const fieldClass =
  "relative flex w-full items-center gap-3 min-h-[3.375rem] rounded-xl border border-input bg-muted/40 px-4 py-2.5 text-left transition-colors hover:border-primary/25";

function DateField({
  label,
  date,
  onSelect,
  disabled = false,
  minDate,
}: {
  label: string;
  date: Date;
  onSelect: (date: Date) => void;
  disabled?: boolean;
  minDate?: Date;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild disabled={disabled}>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            fieldClass,
            disabled && "opacity-45 cursor-not-allowed",
            !disabled && "cursor-pointer",
          )}
        >
          <CalendarIcon className="h-5 w-5 shrink-0 text-muted-foreground" />
          <span
            className={cn(
              "text-flibco-body truncate",
              disabled ? "text-muted-foreground" : "text-foreground/80",
            )}
          >
            {label}
          </span>
          {!disabled && (
            <span className="ml-auto text-flibco-body text-muted-foreground tabular-nums shrink-0">
              {format(date, "dd/MM/yyyy")}
            </span>
          )}
        </button>
      </PopoverTrigger>
      {!disabled && (
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(d) => {
              if (d) onSelect(d);
            }}
            disabled={(d) =>
              minDate ? d < startOfDay(minDate) : d < startOfDay(new Date())
            }
            initialFocus
          />
        </PopoverContent>
      )}
    </Popover>
  );
}

function CounterRow({
  label,
  value,
  onDecrement,
  onIncrement,
  min,
  max,
  icon,
}: {
  label: string;
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  min: number;
  max: number;
  icon?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="flex items-center gap-2 min-w-0">
        {icon}
        <span className="text-flibco-body font-medium text-foreground">
          {label}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onDecrement}
          disabled={value <= min}
          className="h-7 w-7 rounded-full border border-border flex items-center justify-center
                     hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label={`Decrease ${label}`}
        >
          <Minus className="h-3 w-3" />
        </button>
        <span className="w-5 text-center text-flibco-body font-bold tabular-nums">
          {value}
        </span>
        <button
          type="button"
          onClick={onIncrement}
          disabled={value >= max}
          className="h-7 w-7 rounded-full border border-border flex items-center justify-center
                     hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label={`Increase ${label}`}
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

export function HeroTripDetails({ draft, onChange }: HeroTripDetailsProps) {
  const clamped = clampPassengers(draft);
  const totalPassengers = clamped.adults + clamped.children;
  const isReturn = draft.tripType === "ROUND_TRIP";

  const update = (patch: Partial<BookingDraft>) => {
    onChange(clampPassengers({ ...draft, ...patch }));
  };

  const setTripType = (tripType: TripType) => {
    update({
      tripType,
      returnDate:
        tripType === "ROUND_TRIP" && draft.returnDate < draft.departureDate
          ? draft.departureDate
          : draft.returnDate,
    });
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-0.5">
        {(
          [
            { value: "ROUND_TRIP" as const, label: "Return Trip" },
            { value: "ONE_WAY" as const, label: "One Way" },
          ] as const
        ).map(({ value, label }) => (
          <label
            key={value}
            className="flex items-center gap-2.5 cursor-pointer select-none"
          >
            <span
              className={cn(
                "flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors",
                draft.tripType === value
                  ? "border-button"
                  : "border-muted-foreground/35",
              )}
            >
              {draft.tripType === value && (
                <span className="h-2.5 w-2.5 rounded-full bg-button" />
              )}
            </span>
            <input
              type="radio"
              name="hero-trip-type"
              value={value}
              checked={draft.tripType === value}
              onChange={() => setTripType(value)}
              className="sr-only"
            />
            <span className="text-flibco-body font-medium text-foreground">
              {label}
            </span>
          </label>
        ))}
      </div>

      <DateField
        label="Outward journey"
        date={draft.departureDate}
        onSelect={(d) => {
          update({
            departureDate: d,
            returnDate: draft.returnDate < d ? d : draft.returnDate,
          });
        }}
      />

      <DateField
        label="Return journey"
        date={draft.returnDate}
        disabled={!isReturn}
        minDate={draft.departureDate}
        onSelect={(d) => update({ returnDate: d })}
      />

      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className={cn(fieldClass, "cursor-pointer items-start py-2.5")}>
            <Users className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" />
            <div className="min-w-0 flex-1 pr-1">
              <span className="block text-flibco-sm text-muted-foreground leading-tight">
                Travellers
              </span>
              <span className="block text-flibco-body font-bold text-foreground leading-snug mt-0.5 line-clamp-2">
                {formatPassengerSummary(clamped)}
              </span>
            </div>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[min(100vw-2rem,300px)] p-3" align="start">
          <p className="text-flibco-bold-sm text-foreground mb-1.5">
            Select passengers
          </p>
          <div className="divide-y divide-border">
            <CounterRow
              label="Adult"
              value={clamped.adults}
              min={MIN_ADULTS}
              max={MAX_TOTAL_PASSENGERS - clamped.children}
              onDecrement={() => update({ adults: clamped.adults - 1 })}
              onIncrement={() => update({ adults: clamped.adults + 1 })}
            />
            <CounterRow
              label="Child"
              value={clamped.children}
              min={0}
              max={MAX_TOTAL_PASSENGERS - clamped.adults}
              onDecrement={() => update({ children: clamped.children - 1 })}
              onIncrement={() => update({ children: clamped.children + 1 })}
            />
            <CounterRow
              label="Wheelchair"
              value={clamped.wheelchairCount}
              min={0}
              max={totalPassengers}
              icon={
                <Accessibility className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              }
              onDecrement={() =>
                update({ wheelchairCount: clamped.wheelchairCount - 1 })
              }
              onIncrement={() =>
                update({ wheelchairCount: clamped.wheelchairCount + 1 })
              }
            />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
