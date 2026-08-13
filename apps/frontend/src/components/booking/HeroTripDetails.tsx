"use client";

import type { ReactNode } from "react";
import { format, startOfDay } from "date-fns";
import { Accessibility, Minus, Plus } from "lucide-react";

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
  MIN_ADULTS,
  clampPassengers,
  formatPassengerSummary,
} from "@/lib/booking/booking-draft";
import type { RideMode, ServiceType } from "@/lib/booking/service-types";
import { FlibcoCalendarIcon, FlibcoTravellerIcon } from "./flibcoIcons";

type HeroTripDetailsProps = {
  draft: BookingDraft;
  onChange: (draft: BookingDraft) => void;
  maxPassengers?: number;
  serviceType?: ServiceType;
  rideMode?: RideMode;
};

const fieldClass =
  "relative flex w-full items-center gap-3 min-h-[3rem] rounded-lg flibco-field px-3 py-2 text-left transition-colors";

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
            !disabled && "cursor-pointer hover:bg-[#e8e8e8]",
          )}
        >
          <FlibcoCalendarIcon />
          <span
            className={cn(
              "text-[15px] flex-1 text-left",
              disabled ? "text-[#c5c5c5]" : "text-[#9e9e9e]",
            )}
          >
            {label}
          </span>
          {!disabled && (
            <span className="text-[15px] text-[#9e9e9e] tabular-nums shrink-0">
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

export function HeroTripDetails({
  draft,
  onChange,
  maxPassengers = 80,
  serviceType = "SHUTTLE_BUS",
  rideMode = "PRIVATE",
}: HeroTripDetailsProps) {
  const clampOpts = { serviceType, rideMode };
  const clamped = clampPassengers(draft, clampOpts);
  const totalPassengers = clamped.adults + clamped.children;
  const isReturn = draft.tripType === "ROUND_TRIP";

  const update = (patch: Partial<BookingDraft>) => {
    onChange(clampPassengers({ ...draft, ...patch }, clampOpts));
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
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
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
                "flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 transition-colors",
                draft.tripType === value
                  ? "border-[hsl(89_43%_55%)]"
                  : "border-[hsl(89_43%_55%)]/50",
              )}
            >
              {draft.tripType === value && (
                <span className="h-2.5 w-2.5 rounded-full bg-[hsl(89_43%_55%)]" />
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
            <span className="text-[15px] font-normal text-[#666]">{label}</span>
          </label>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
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
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              fieldClass,
              "cursor-pointer items-start py-2 hover:bg-[#e8e8e8]",
            )}
          >
            <FlibcoTravellerIcon className="mt-0.5" />
            <div className="min-w-0 flex-1 pr-1 text-left">
              <span className="block text-[15px] text-[#9e9e9e] leading-tight">
                Travellers
              </span>
              <span className="block text-[17px] font-bold text-[#333] leading-snug mt-0.5 line-clamp-2">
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
              max={maxPassengers - clamped.children}
              onDecrement={() => update({ adults: clamped.adults - 1 })}
              onIncrement={() => update({ adults: clamped.adults + 1 })}
            />
            <CounterRow
              label="Child"
              value={clamped.children}
              min={0}
              max={maxPassengers - clamped.adults}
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
