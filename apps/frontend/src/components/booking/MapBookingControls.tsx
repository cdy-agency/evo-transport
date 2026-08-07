"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeftRight,
  RotateCcw,
  ArrowRight,
  AlertTriangle,
  Loader2,
  CheckCircle2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/utils/utils";
import type { MapLocation, RoutePriceResult } from "@/hooks/useMapBooking";
import { useLocationSearchField } from "@/hooks/useLocationSearchField";
import { LocationSearchInput } from "./Locationsearchinput";
import { LocationSearchResultsPanel } from "./LocationSearchResultsPanel";

function Step({
  num,
  label,
  done,
  active,
}: {
  num: number;
  label: string;
  done: boolean;
  active: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          "w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-all duration-300",
          done
            ? "bg-primary text-primary-foreground"
            : active
              ? "bg-primary/15 text-primary ring-2 ring-primary/30"
              : "bg-muted text-muted-foreground",
        )}
      >
        {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : num}
      </div>
      <span
        className={cn(
          "text-xs font-medium transition-colors duration-200",
          active || done ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {label}
      </span>
    </div>
  );
}

export type MapBookingControlsProps = {
  from: MapLocation | null;
  to: MapLocation | null;
  routeInfo: RoutePriceResult | null;
  isLoading: boolean;
  error: string | null;
  pinMode: "from" | "to";
  setPinMode: (mode: "from" | "to") => void;
  setFrom: (loc: MapLocation | null) => void;
  setTo: (loc: MapLocation | null) => void;
  swapLocations: () => void;
  clearRoute: () => void;
  bothSelected: boolean;
  hasManualEntry: boolean;
  canContinueBooking: boolean;
  currentStep: number;
  onBookNow: () => void;
  className?: string;
};

function useIsLg() {
  const [isLg, setIsLg] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsLg(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isLg;
}

export function MapBookingControls({
  from,
  to,
  routeInfo,
  isLoading,
  error,
  pinMode,
  setPinMode,
  setFrom,
  setTo,
  swapLocations,
  clearRoute,
  bothSelected,
  hasManualEntry,
  canContinueBooking,
  currentStep,
  onBookNow,
  className,
}: MapBookingControlsProps) {
  const isLg = useIsLg();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [openField, setOpenField] = useState<"departure" | "destination" | null>(
    null,
  );

  const fromSearch = useLocationSearchField((loc) => {
    setFrom(loc);
    if (loc) setPinMode("to");
    setOpenField(null);
  });

  const toSearch = useLocationSearchField((loc) => {
    setTo(loc);
    setOpenField(null);
  });

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (wrapperRef.current?.contains(e.target as Node)) return;
      setOpenField(null);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const sidePanelOpen = isLg && openField !== null;
  const activeSearch = openField === "departure" ? fromSearch : toSearch;
  const activeVariant =
    openField === "departure" ? ("departure" as const) : ("destination" as const);
  const activeLabel = openField === "departure" ? "Departure" : "Destination";

  return (
    <div ref={wrapperRef} className={cn("relative overflow-visible", className)}>
      <div
        className={cn(
          "flex flex-col bg-background border border-border/80 shadow-2xl overflow-hidden",
          "max-h-[min(88dvh,calc(100dvh-5.5rem))] lg:max-h-[min(520px,calc(100dvh-7rem))]",
          sidePanelOpen ? "rounded-2xl lg:rounded-r-none lg:border-r-0" : "rounded-2xl",
        )}
      >
        <div className="shrink-0 px-5 pt-5 pb-4 border-b border-border/60 bg-muted/20">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary mb-3">
            Shuttle bus
          </p>
          <div className="flex items-center gap-3">
            <Step num={1} label="From" done={!!from} active={currentStep === 1} />
            <div className="flex-1 h-px bg-border" />
            <Step num={2} label="To" done={!!to} active={currentStep === 2} />
            <div className="flex-1 h-px bg-border" />
            <Step num={3} label="Book" done={false} active={currentStep === 3} />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4">
          <div className="flex flex-col gap-3">
            {!bothSelected && (
              <div
                className={cn(
                  "flex items-center gap-2 text-[11px] font-semibold px-3 py-2 rounded-lg border",
                  pinMode === "from"
                    ? "bg-button/15 text-foreground border-button/25"
                    : "bg-primary/10 text-foreground border-primary/25",
                )}
              >
                <div
                  className={cn(
                    "w-1.5 h-1.5 rounded-full animate-pulse shrink-0",
                    pinMode === "from" ? "bg-button" : "bg-primary",
                  )}
                />
                {pinMode === "from"
                  ? "Click map to set departure"
                  : "Click map to set destination"}
              </div>
            )}

            <LocationSearchInput
              label="Departure"
              placeholder="Airport, station, or click map…"
              value={from}
              onChange={setFrom}
              variant="departure"
              searchField={fromSearch}
              showDropdown={!isLg}
              open={openField === "departure"}
              onOpenChange={(next) => setOpenField(next ? "departure" : null)}
            />

            <div className="flex items-center gap-2 -my-0.5">
              <div className="flex-1 h-px border-t border-dashed border-border" />
              <button
                onClick={swapLocations}
                disabled={!from && !to}
                title="Swap locations"
                className="p-1.5 rounded-full border border-border bg-background
                           hover:bg-muted hover:border-primary/30 transition-all
                           disabled:opacity-30 disabled:cursor-not-allowed shadow-sm"
              >
                <ArrowLeftRight className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
              <div className="flex-1 h-px border-t border-dashed border-border" />
            </div>

            <LocationSearchInput
              label="Destination"
              placeholder="Airport, station, or click map…"
              value={to}
              onChange={setTo}
              variant="destination"
              searchField={toSearch}
              showDropdown={!isLg}
              open={openField === "destination"}
              onOpenChange={(next) =>
                setOpenField(next ? "destination" : null)
              }
            />

            <AnimatePresence initial={false}>
              {bothSelected && (
                <motion.div
                  key="route-info"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center gap-2 py-2.5 text-xs text-muted-foreground rounded-lg bg-muted/30 border border-border">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Calculating route…
                    </div>
                  ) : routeInfo ? (
                    <div
                      className={cn(
                        "rounded-lg border px-3 py-2.5",
                        routeInfo.isLongDistance
                          ? "border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20"
                          : "border-primary/20 bg-primary/5",
                      )}
                    >
                      <div className="grid grid-cols-3 gap-2 text-center">
                        {[
                          {
                            value: `${routeInfo.distance} km`,
                            label: "Distance",
                          },
                          {
                            value: routeInfo.estimatedDuration,
                            label: "Est. time",
                          },
                          {
                            value: `${routeInfo.price.toLocaleString()} ${routeInfo.currency}`,
                            label: "From /person",
                            accent: true,
                          },
                        ].map(({ value, label, accent }) => (
                          <div key={label}>
                            <div
                              className={cn(
                                "text-sm font-bold leading-tight",
                                accent ? "text-primary" : "text-foreground",
                              )}
                            >
                              {value}
                            </div>
                            <div className="text-[10px] text-muted-foreground mt-0.5">
                              {label}
                            </div>
                          </div>
                        ))}
                      </div>
                      {routeInfo.isLongDistance && (
                        <p className="mt-2 flex items-center gap-1.5 text-[10px] text-amber-700 dark:text-amber-400">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          Over 400 km — admin approval needed.
                        </p>
                      )}
                    </div>
                  ) : hasManualEntry ? (
                    <p className="text-[11px] text-foreground rounded-lg border border-primary/20 bg-primary/5 px-3 py-2">
                      Manual location — distance and price confirmed after
                      review.
                    </p>
                  ) : error ? (
                    <p className="text-[11px] text-destructive rounded-lg bg-destructive/5 border border-destructive/20 px-3 py-2">
                      {error}
                    </p>
                  ) : null}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="shrink-0 border-t border-border/60 bg-background px-5 py-4 space-y-2">
          <Button
            className="w-full h-11 text-sm gap-2 font-semibold"
            onClick={onBookNow}
            disabled={!canContinueBooking}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Calculating…
              </>
            ) : (
              <>
                Continue to Booking <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>

          {(from || to) && (
            <button
              onClick={clearRoute}
              className="w-full flex items-center justify-center gap-1.5 text-xs
                         text-muted-foreground hover:text-foreground transition-colors py-0.5"
            >
              <RotateCcw className="h-3 w-3" />
              Clear and start over
            </button>
          )}
        </div>
      </div>

      {sidePanelOpen && activeSearch && openField && (
        <div
          className={cn(
            "hidden lg:flex flex-col absolute left-full top-0 bottom-0 z-[100]",
            "w-[min(320px,38vw)] max-w-[340px]",
            "bg-background border border-border/80 border-l-0 rounded-r-2xl",
            "shadow-[0_20px_50px_-12px_rgba(0,0,0,0.45)] overflow-hidden",
          )}
        >
          <LocationSearchResultsPanel
            variant={activeVariant}
            label={activeLabel}
            query={activeSearch.query}
            searching={activeSearch.searching}
            results={activeSearch.results}
            grouped={activeSearch.grouped}
            showManualPanel={activeSearch.showManualPanel}
            manualAddress={activeSearch.manualAddress}
            manualLoading={activeSearch.manualLoading}
            manualResults={activeSearch.manualResults}
            manualError={activeSearch.manualError}
            groupedManual={activeSearch.groupedManual}
            onSelect={activeSearch.handleSelect}
            onClose={() => setOpenField(null)}
            onOpenManual={activeSearch.openManualPanel}
            onManualAddressChange={activeSearch.setManualAddress}
            onManualLookup={() => void activeSearch.runManualLookup()}
            onManualBack={activeSearch.closeManualPanel}
            onUseManualAsEntered={activeSearch.useManualAsEntered}
            layout="side"
          />
        </div>
      )}
    </div>
  );
}
