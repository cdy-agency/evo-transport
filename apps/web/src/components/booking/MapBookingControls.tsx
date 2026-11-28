'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeftRight, AlertTriangle, Loader2, Bus, Car } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/utils';
import type { MapLocation, RoutePriceResult } from '@/hooks/useMapBooking';
import { useLocationSearchField } from '@/hooks/useLocationSearchField';
import { LocationSearchInput } from './Locationsearchinput';
import { LocationSearchResultsPanel } from './LocationSearchResultsPanel';
import { HeroTripDetails } from './HeroTripDetails';
import type { BookingDraft } from '@/lib/booking/booking-draft';
import type { RideMode, ServiceType } from '@/lib/booking/service-types';
import { maxPassengersForService } from '@/lib/booking/service-types';

export type MapBookingControlsProps = {
  from: MapLocation | null;
  to: MapLocation | null;
  routeInfo: RoutePriceResult | null;
  isLoading: boolean;
  error: string | null;
  pinMode: 'from' | 'to';
  setPinMode: (mode: 'from' | 'to') => void;
  setFrom: (loc: MapLocation | null) => void;
  setTo: (loc: MapLocation | null) => void;
  swapLocations: () => void;
  bothSelected: boolean;
  hasManualEntry: boolean;
  canContinueBooking: boolean;
  tripDraft: BookingDraft;
  onTripDraftChange: (draft: BookingDraft) => void;
  serviceType: ServiceType;
  rideMode: RideMode;
  onServiceTypeChange: (serviceType: ServiceType) => void;
  onRideModeChange: (rideMode: RideMode) => void;
  onBookNow: () => void;
  onClearAll: () => void;
  className?: string;
};

function useIsLg() {
  const [isLg, setIsLg] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsLg(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return isLg;
}

function RideModeOption({
  value,
  label,
  checked,
  onChange,
}: {
  value: RideMode;
  label: string;
  checked: boolean;
  onChange: (value: RideMode) => void;
}) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
      <span
        className={cn(
          'flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 transition-colors',
          checked ? 'border-[hsl(89_43%_55%)]' : 'border-[hsl(89_43%_55%)]/50',
        )}
      >
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-[hsl(89_43%_55%)]" />}
      </span>
      <input
        type="radio"
        name="hero-ride-mode"
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="sr-only"
      />
      <span className="text-[15px] font-normal text-[#666]">{label}</span>
    </label>
  );
}

export function MapBookingControls({
  from,
  to,
  routeInfo,
  isLoading,
  error,
  setPinMode,
  setFrom,
  setTo,
  swapLocations,
  bothSelected,
  hasManualEntry,
  canContinueBooking,
  tripDraft,
  onTripDraftChange,
  serviceType,
  rideMode,
  onServiceTypeChange,
  onRideModeChange,
  onBookNow,
  className,
}: MapBookingControlsProps) {
  const isDoor2Gate = serviceType === 'DOOR2GATE';
  const maxPassengers = maxPassengersForService(serviceType, rideMode);
  const isLg = useIsLg();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [openField, setOpenField] = useState<'departure' | 'destination' | null>(null);

  const fromSearch = useLocationSearchField((loc) => {
    setFrom(loc);
    if (loc) setPinMode('to');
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
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const sidePanelOpen = isLg && openField !== null;
  const activeSearch = openField === 'departure' ? fromSearch : toSearch;
  const activeVariant =
    openField === 'departure' ? ('departure' as const) : ('destination' as const);
  const activeLabel = openField === 'departure' ? 'Departure' : 'Destination';

  const fromLabel = isDoor2Gate ? 'Pick up location' : 'From / Departure';
  const toLabel = isDoor2Gate ? 'Drop off location' : 'To / Arrival';
  const fromPlaceholder = isDoor2Gate
    ? 'Street address, hotel, or place…'
    : 'Street address, airport, or station…';
  const toPlaceholder = isDoor2Gate
    ? 'Street address, airport, or place…'
    : 'Street address, airport, or station…';

  return (
    <div ref={wrapperRef} className={cn('relative overflow-visible', className)}>
      <div
        className={cn(
          'flex flex-col bg-background shadow-[0_8px_32px_rgba(0,0,0,0.12)] overflow-hidden flibco-booking-card',
          'rounded-2xl border border-border/30',
          sidePanelOpen ? 'lg:rounded-r-none lg:border-r-0' : '',
        )}
      >
        <div className="shrink-0 flex items-center gap-3 px-5 pt-5 pb-3 mb-1">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(89_43%_55%)]/15 shrink-0">
            {isDoor2Gate ? (
              <Car className="h-6 w-6 text-[hsl(89_43%_55%)]" />
            ) : (
              <Bus className="h-6 w-6 text-[hsl(89_43%_55%)]" />
            )}
          </div>
          <div>
            <p className="text-flibco-card-title lowercase text-[hsl(89_43%_55%)]">
              {isDoor2Gate ? 'door2gate' : 'greenbus shuttle'}
            </p>
            <p className="text-[13px] text-[#666] mt-0.5">
              {isDoor2Gate
                ? 'Pick-up and drop-off car service'
                : 'Shared shuttle between hubs'}
            </p>
          </div>
        </div>

        <div className="px-5 pb-4 pt-1">
          <div className="flex rounded-lg overflow-hidden text-[15px] font-semibold">
            <button
              type="button"
              onClick={() => onServiceTypeChange('SHUTTLE_BUS')}
              className={cn(
                'flex-1 py-2.5 text-center rounded-l-lg transition-colors',
                serviceType === 'SHUTTLE_BUS'
                  ? 'flibco-tab-active'
                  : 'flibco-tab-inactive hover:bg-[#f5f5f5]',
              )}
            >
              Greenbus shuttle
            </button>
            <button
              type="button"
              onClick={() => onServiceTypeChange('DOOR2GATE')}
              className={cn(
                'flex-1 py-2.5 text-center rounded-r-lg transition-colors',
                serviceType === 'DOOR2GATE'
                  ? 'flibco-tab-active'
                  : 'flibco-tab-inactive hover:bg-[#f5f5f5]',
              )}
            >
              Door to gate greentaxi
            </button>
          </div>
        </div>

        <div className="px-5 pb-3">
          <div className="flex flex-col gap-3">
            {isDoor2Gate && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                <RideModeOption
                  value="PRIVATE"
                  label="Private car"
                  checked={rideMode === 'PRIVATE'}
                  onChange={onRideModeChange}
                />
                <RideModeOption
                  value="SHARED"
                  label="Shared car"
                  checked={rideMode === 'SHARED'}
                  onChange={onRideModeChange}
                />
              </div>
            )}

            <div className="relative rounded-lg border border-[#e5e5e5] overflow-hidden bg-[#f0f0f0]">
              <LocationSearchInput
                label={fromLabel}
                placeholder={fromPlaceholder}
                value={from}
                onChange={setFrom}
                variant="departure"
                searchField={fromSearch}
                showDropdown={!isLg}
                open={openField === 'departure'}
                onOpenChange={(next) => setOpenField(next ? 'departure' : null)}
                compact
                fieldGroup="top"
              />

              <LocationSearchInput
                label={toLabel}
                placeholder={toPlaceholder}
                value={to}
                onChange={setTo}
                variant="destination"
                searchField={toSearch}
                showDropdown={!isLg}
                open={openField === 'destination'}
                onOpenChange={(next) => setOpenField(next ? 'destination' : null)}
                compact
                fieldGroup="bottom"
              />

              <button
                type="button"
                onClick={swapLocations}
                disabled={!from && !to}
                title="Swap locations"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center
                           rounded-full border-2 border-[hsl(89_43%_55%)] bg-white text-[hsl(89_43%_55%)]
                           hover:bg-[hsl(89_43%_55%)]/10 transition-all
                           disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <HeroTripDetails
              draft={tripDraft}
              onChange={onTripDraftChange}
              maxPassengers={maxPassengers}
              serviceType={serviceType}
              rideMode={rideMode}
            />

            <AnimatePresence initial={false}>
              {(isLoading || error || (bothSelected && hasManualEntry)) && (
                <motion.div
                  key="status"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  {isLoading ? (
                    <p className="flex items-center gap-1.5 text-flibco-sm text-muted-foreground py-0.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Calculating route…
                    </p>
                  ) : error ? (
                    <p className="text-flibco-sm text-destructive py-0.5">{error}</p>
                  ) : hasManualEntry ? (
                    <p className="text-flibco-sm text-muted-foreground py-0.5">
                      Manual location — price confirmed on booking page.
                    </p>
                  ) : serviceType === 'SHUTTLE_BUS' && bothSelected && !error ? (
                    <p className="text-flibco-sm text-muted-foreground py-0.5">
                      Bus package & price on the booking page.
                    </p>
                  ) : routeInfo?.isLongDistance ? (
                    <p className="flex items-center gap-1 text-flibco-sm text-amber-700 py-0.5">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      Over 200 km — approval needed.
                    </p>
                  ) : null}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="shrink-0 px-5 pb-5 pt-3">
          <Button
            variant="default"
            className="w-full h-[3.25rem] rounded-full text-flibco-cta font-bold gap-2 shadow-none
                       bg-button text-black hover:bg-button/85 border-0"
            onClick={onBookNow}
            disabled={!canContinueBooking}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Continuing…
              </>
            ) : (
              <>Continue</>
            )}
          </Button>
        </div>
      </div>

      {sidePanelOpen && activeSearch && openField && (
        <div
          className={cn(
            'hidden lg:flex flex-col absolute left-full top-0 bottom-0 z-[100]',
            'w-[min(340px,40vw)] max-w-[360px]',
            'bg-background border border-border/80 border-l-0 rounded-r-2xl',
            'shadow-[0_20px_50px_-12px_rgba(0,0,0,0.45)] overflow-hidden',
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
