"use client";

import { useRef, useCallback } from "react";
import { X, MapPin, Loader2 } from "lucide-react";
import { cn } from "@/utils/utils";
import type { MapLocation } from "@/hooks/useMapBooking";
import {
  useLocationSearchField,
  type LocationSearchFieldState,
} from "@/hooks/useLocationSearchField";
import { LocationSearchResultsPanel } from "./LocationSearchResultsPanel";

export type LocationFieldVariant = "departure" | "destination";

interface LocationSearchInputProps {
  value: MapLocation | null;
  onChange: (loc: MapLocation | null) => void;
  placeholder: string;
  label: string;
  variant: LocationFieldVariant;
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shared search state from parent (for side panel layout) */
  searchField?: LocationSearchFieldState;
  /** Dropdown below input — used on mobile when parent renders side panel on desktop */
  showDropdown?: boolean;
}

export function LocationSearchInput({
  value,
  onChange,
  placeholder,
  label,
  variant,
  disabled = false,
  open = false,
  onOpenChange,
  searchField: externalField,
  showDropdown = true,
}: LocationSearchInputProps) {
  const internalField = useLocationSearchField(onChange);
  const field = externalField ?? internalField;

  const inputRef = useRef<HTMLInputElement>(null);

  const setOpen = useCallback(
    (next: boolean) => {
      onOpenChange?.(next);
      if (!next) field.resetPanel();
      else field.ensureSuggestions();
    },
    [field, onOpenChange],
  );

  const handleClear = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onChange(null);
      field.resetPanel();
      setTimeout(() => inputRef.current?.focus(), 50);
    },
    [onChange, field],
  );

  const accent =
    variant === "departure"
      ? {
          icon: "text-button",
          ring: "ring-button/45",
          borderOpen: "border-button/50",
        }
      : {
          icon: "text-primary",
          ring: "ring-primary/40",
          borderOpen: "border-primary/45",
        };

  const panelProps = {
    variant,
    label,
    query: field.query,
    searching: field.searching,
    results: field.results,
    grouped: field.grouped,
    showManualPanel: field.showManualPanel,
    manualAddress: field.manualAddress,
    manualLoading: field.manualLoading,
    manualResults: field.manualResults,
    manualError: field.manualError,
    groupedManual: field.groupedManual,
    onSelect: field.handleSelect,
    onClose: () => setOpen(false),
    onOpenManual: field.openManualPanel,
    onManualAddressChange: field.setManualAddress,
    onManualLookup: () => void field.runManualLookup(),
    onManualBack: field.closeManualPanel,
    onUseManualAsEntered: field.useManualAsEntered,
    disabled,
  };

  return (
    <div className="relative w-full">
      <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
        {label}
      </label>

      <div
        role="combobox"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) {
            setOpen(true);
            inputRef.current?.focus();
          }
        }}
        className={cn(
          "relative flex items-center gap-2.5 min-h-[2.875rem] w-full rounded-xl border bg-background px-3.5 py-2.5",
          "cursor-text transition-all duration-150",
          open
            ? cn("ring-2 ring-offset-0", accent.ring, accent.borderOpen)
            : "border-input",
          disabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <MapPin className={cn("h-4 w-4 shrink-0", accent.icon)} />

        {open || !value ? (
          <input
            ref={inputRef}
            className="flex-1 bg-transparent text-sm leading-normal outline-none placeholder:text-muted-foreground min-w-0"
            placeholder={open ? "Airport, station, or city…" : placeholder}
            value={field.query}
            disabled={disabled}
            onChange={(e) => {
              field.setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
              if (e.key === "Enter" && field.results.length > 0)
                field.handleSelect(field.results[0]);
            }}
          />
        ) : (
          <span className="flex-1 text-sm truncate">
            {value.listTitle ?? `${value.city}, ${value.country}`}
          </span>
        )}

        {field.searching && (
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-muted-foreground" />
        )}
        {value && !open && (
          <button
            type="button"
            onClick={handleClear}
            className="rounded-full p-1 hover:bg-muted transition-colors text-muted-foreground shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showDropdown && open && (
        <div
          role="listbox"
          className={cn(
            "absolute left-0 right-0 z-[200] mt-2 rounded-xl border border-border bg-popover",
            "shadow-2xl ring-1 ring-black/5 dark:ring-white/10 overflow-hidden",
            "animate-in fade-in-0 zoom-in-95 duration-150",
          )}
        >
          <LocationSearchResultsPanel {...panelProps} layout="dropdown" />
        </div>
      )}
    </div>
  );
}
