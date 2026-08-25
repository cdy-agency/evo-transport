"use client";

import type { ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/utils/utils";

type PassengerCounterRowProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  icon?: ReactNode;
  quickValues?: number[];
};

function clampValue(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function PassengerCounterRow({
  label,
  value,
  min,
  max,
  onChange,
  icon,
  quickValues,
}: PassengerCounterRowProps) {
  const apply = (next: number) => onChange(clampValue(next, min, max));

  const handleInputChange = (raw: string) => {
    if (raw === "") return;
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) apply(parsed);
  };

  return (
    <div className="py-2 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {icon}
          <span className="text-flibco-body font-medium text-foreground">
            {label}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => apply(value - 1)}
            disabled={value <= min}
            className="h-7 w-7 rounded-full border border-border flex items-center justify-center
                       hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label={`Decrease ${label}`}
          >
            <Minus className="h-3 w-3" />
          </button>
          <Input
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={value}
            onChange={(e) => handleInputChange(e.target.value)}
            onBlur={(e) => {
              const parsed = parseInt(e.target.value, 10);
              apply(Number.isNaN(parsed) ? min : parsed);
            }}
            className="h-8 w-14 px-1 text-center text-flibco-body font-bold tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            aria-label={`${label} count`}
          />
          <button
            type="button"
            onClick={() => apply(value + 1)}
            disabled={value >= max}
            className="h-7 w-7 rounded-full border border-border flex items-center justify-center
                       hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label={`Increase ${label}`}
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>
      {quickValues && quickValues.length > 0 && max > min && (
        <div className="flex flex-wrap gap-1.5 pl-0.5">
          {quickValues
            .filter((n) => n >= min && n <= max)
            .map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => apply(n)}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-medium border transition-colors",
                  value === n
                    ? "bg-[hsl(89_43%_55%)]/15 border-[hsl(89_43%_55%)] text-[#4a8f2a]"
                    : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                {n}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
