"use client";

import { Search, X, MapPin, PenLine } from "lucide-react";
import { cn } from "@/utils/utils";
import type { MapLocation } from "@/hooks/useMapBooking";
import type { LocationFieldVariant } from "./Locationsearchinput";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type SearchGroup = { country: string; items: MapLocation[] };

type LocationSearchResultsPanelProps = {
  variant: LocationFieldVariant;
  label: string;
  query: string;
  searching: boolean;
  results: MapLocation[];
  grouped: SearchGroup[];
  showManualPanel: boolean;
  manualAddress: string;
  manualLoading: boolean;
  manualResults: MapLocation[];
  manualError: string | null;
  groupedManual: SearchGroup[];
  onSelect: (loc: MapLocation) => void;
  onClose: () => void;
  onOpenManual: () => void;
  onManualAddressChange: (value: string) => void;
  onManualLookup: () => void;
  onManualBack: () => void;
  onUseManualAsEntered: () => void;
  layout?: "dropdown" | "side";
  disabled?: boolean;
};

function accentFor(variant: LocationFieldVariant) {
  return variant === "departure"
    ? { icon: "text-button", label: "text-button" }
    : { icon: "text-primary", label: "text-primary" };
}

export function LocationSearchResultsPanel({
  variant,
  label,
  query,
  searching,
  results,
  grouped,
  showManualPanel,
  manualAddress,
  manualLoading,
  manualResults,
  manualError,
  groupedManual,
  onSelect,
  onClose,
  onOpenManual,
  onManualAddressChange,
  onManualLookup,
  onManualBack,
  onUseManualAsEntered,
  layout = "dropdown",
  disabled = false,
}: LocationSearchResultsPanelProps) {
  const accent = accentFor(variant);
  const isSide = layout === "side";

  const renderResultItem = (loc: MapLocation, keyPrefix = "") => {
    const primary =
      loc.listTitle ?? `${loc.city}${loc.country ? `, ${loc.country}` : ""}`;
    const secondary = loc.listSubtitle ?? loc.name;
    return (
      <li
        key={`${keyPrefix}${loc.latitude}-${loc.longitude}-${primary}`}
        role="option"
        onClick={() => onSelect(loc)}
        className={cn(
          "flex items-start gap-3 px-4 cursor-pointer transition-colors border-b border-border/40 last:border-b-0",
          isSide ? "py-3 hover:bg-muted/60" : "py-3.5 hover:bg-muted/70",
        )}
      >
        <MapPin className={cn("h-4 w-4 shrink-0 mt-0.5", accent.icon)} />
        <div className="min-w-0 flex-1">
          <p className="text-flibco-body font-semibold text-foreground leading-snug">
            {primary}
          </p>
          {secondary && secondary !== primary && (
            <p className="text-flibco-sm text-muted-foreground mt-0.5 leading-snug line-clamp-2">
              {secondary}
            </p>
          )}
        </div>
      </li>
    );
  };

  return (
    <div
      className={cn(
        "flex flex-col min-h-0 bg-background",
        isSide ? "h-full" : "max-h-[min(26rem,calc(100vh-10rem))]",
      )}
    >
      {isSide && (
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 shrink-0">
          <span className={cn("text-flibco-bold-sm", accent.label)}>{label}</span>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              "rounded-full p-1.5 transition-colors hover:bg-muted",
              accent.label,
            )}
            aria-label="Close location list"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-pb-2">
        {showManualPanel ? (
          <div
            className="px-4 py-4 space-y-3"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <Textarea
              value={manualAddress}
              onChange={(e) => onManualAddressChange(e.target.value)}
              placeholder="e.g. Rue de la Loi 42, 1040 Brussels, Belgium"
              className="min-h-[5.5rem] resize-y text-sm"
              disabled={disabled || manualLoading}
              aria-label="Full address for manual lookup"
            />
            {manualError && (
              <p className="text-xs text-destructive leading-snug">{manualError}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="gap-1.5"
                disabled={disabled || manualLoading}
                onClick={onManualLookup}
              >
                Use this address & continue
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={manualLoading}
                onClick={onManualBack}
              >
                Back to search
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={disabled || manualLoading}
                onClick={onUseManualAsEntered}
              >
                Use exactly as entered
              </Button>
            </div>
            {manualResults.length > 0 && (
              <div className="pt-2 border-t border-border/50 max-h-48 overflow-y-auto">
                <p className="text-[11px] font-semibold text-muted-foreground mb-2">
                  Pick the best match
                </p>
                <ul className="space-y-0">
                  {groupedManual.flatMap((group) =>
                    group.items.map((loc) => renderResultItem(loc, "m-")),
                  )}
                </ul>
              </div>
            )}
          </div>
        ) : searching ? (
          <div className="py-10 text-center text-flibco-sm text-muted-foreground">
            Searching…
          </div>
        ) : results.length === 0 && query.length > 1 ? (
          <div
            className={cn(
              "flex flex-col items-center justify-center py-10 px-4 text-center gap-2 min-h-[120px]",
              isSide
                ? "text-button font-bold text-flibco-sm"
                : "text-muted-foreground text-flibco-sm",
            )}
          >
            {isSide ? (
              <span>No matching bus stop</span>
            ) : (
              <>
                <Search className="h-5 w-5 opacity-40" />
                <span>
                  No exact results for &quot;{query}&quot;. Enter a full address
                  manually below.
                </span>
              </>
            )}
          </div>
        ) : results.length === 0 ? (
          <div className="py-8 text-center text-flibco-sm text-muted-foreground">
            Start typing an airport, station, or city…
          </div>
        ) : (
          <div className="pb-2">
            {grouped.map((group) => (
              <div key={group.country}>
                {grouped.length > 1 && (
                  <div className="sticky top-0 z-[1] px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/90 backdrop-blur-sm border-b border-border/60">
                    {group.country}
                  </div>
                )}
                <ul>{group.items.map((loc) => renderResultItem(loc))}</ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {!showManualPanel && (
        <div
          className="shrink-0 border-t border-border/60 px-4 py-3 bg-muted/20"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onOpenManual}
            className={cn(
              "flex items-center gap-2 text-flibco-sm font-semibold transition-colors hover:opacity-80",
              accent.label,
            )}
          >
            <PenLine className="h-3.5 w-3.5" />
            Enter address manually
          </button>
          {!process.env.NEXT_PUBLIC_MAPBOX_TOKEN && (
            <p className="mt-2 text-[11px] text-muted-foreground leading-snug">
              Or click the map to drop a pin for this stop.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
