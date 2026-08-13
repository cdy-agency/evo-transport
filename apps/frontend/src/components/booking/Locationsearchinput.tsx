"use client";

import { useRef, useCallback } from "react";
import { X, Loader2 } from "lucide-react";
import { cn } from "@/utils/utils";
import type { MapLocation } from "@/hooks/useMapBooking";
import {
  useLocationSearchField,
  type LocationSearchFieldState,
} from "@/hooks/useLocationSearchField";
import { LocationSearchResultsPanel } from "./LocationSearchResultsPanel";
import { FlibcoDestinationIcon } from "./flibcoIcons";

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
  searchField?: LocationSearchFieldState;
  showDropdown?: boolean;
  compact?: boolean;
  /** Stack inside Flibco location group (shared border, no gap). */
  fieldGroup?: "top" | "bottom";
  className?: string;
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
  compact = false,
  fieldGroup,
  className,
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
          ring: "ring-[hsl(89_43%_55%)]/40",
          borderOpen: "ring-2 ring-[hsl(89_43%_55%)]/35",
        }
      : {
          ring: "ring-[hsl(89_43%_55%)]/40",
          borderOpen: "ring-2 ring-[hsl(89_43%_55%)]/35",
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

  if (compact) {
    return (
      <div className={cn("relative w-full", className)}>
        <div
          role="combobox"
          aria-expanded={open}
          onClick={() => {
            if (!disabled) {
              setOpen(true);
              requestAnimationFrame(() => inputRef.current?.focus());
            }
          }}
          className={cn(
            "relative flex items-center gap-3 min-h-[3rem] w-full flibco-field px-3 py-2 pr-12",
            "cursor-text transition-all duration-150",
            fieldGroup === "top" && "rounded-none border-b border-[#e0e0e0]",
            fieldGroup === "bottom" && "rounded-none",
            !fieldGroup && "rounded-lg",
            open ? cn("z-[1]", accent.borderOpen) : "",
            disabled && "opacity-50 cursor-not-allowed",
          )}
        >
          <FlibcoDestinationIcon />

          <div className="min-w-0 flex-1">
            {open || !value ? (
              <>
                <span className="block text-[15px] leading-tight text-[#9e9e9e]">
                  {label}
                </span>
                {(open || !value) && (
                  <input
                    ref={inputRef}
                    className={cn(
                      "w-full bg-transparent text-[17px] text-[#333] outline-none placeholder:text-[#b0b0b0] min-w-0",
                      open ? "mt-0.5 block" : "sr-only",
                    )}
                    placeholder={placeholder}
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
                )}
              </>
            ) : (
              <>
                <span className="block text-[15px] leading-tight text-[#9e9e9e]">
                  {label}
                </span>
                <span className="block text-[17px] font-semibold text-[#333] leading-snug mt-0.5 line-clamp-2">
                  {value.listTitle ?? `${value.city}, ${value.country}`}
                </span>
              </>
            )}
          </div>

          {field.searching && (
            <Loader2 className="h-5 w-5 shrink-0 animate-spin text-muted-foreground" />
          )}
          {value && !open && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-12 top-1/2 -translate-y-1/2 rounded-full p-1 hover:bg-muted text-muted-foreground shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {showDropdown && open && (
          <div
            role="listbox"
            className={cn(
              "absolute left-0 right-0 z-[200] mt-1 rounded-lg border border-border bg-popover",
              "shadow-xl overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150",
            )}
          >
            <LocationSearchResultsPanel {...panelProps} layout="dropdown" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn("relative w-full", className)}>
      <label className="block text-flibco-label text-muted-foreground mb-2">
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
          "relative flex items-center gap-3 min-h-[3.25rem] w-full rounded-lg flibco-field px-3 py-2.5",
          "cursor-text transition-all duration-150",
          open ? cn("ring-2 ring-offset-0", accent.borderOpen) : "",
          disabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <FlibcoDestinationIcon />

        {open || !value ? (
          <input
            ref={inputRef}
            className="flex-1 bg-transparent text-[17px] text-[#333] outline-none placeholder:text-[#b0b0b0] min-w-0"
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
          <span className="flex-1 text-[17px] text-[#333] truncate">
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
