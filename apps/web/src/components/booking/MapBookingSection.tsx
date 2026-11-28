'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Maximize2, Minimize2 } from 'lucide-react';

import { containerPadding } from '@/lib/constants/layout';
import { useMapBooking } from '@/hooks/useMapBooking';
import {
  clampPassengers,
  createDefaultBookingDraft,
  isBookingDraftValid,
  serializeBookingDraft,
  toDateKey,
  type BookingDraft,
} from '@/lib/booking/booking-draft';
import type { RideMode, ServiceType } from '@/lib/booking/service-types';
import { vehicleTypeLabel } from '@/lib/booking/service-types';
import { MapBookingControls } from './MapBookingControls';
import dynamic from 'next/dynamic';

const MapView = dynamic(() => import('./Mapview').then((mod) => mod.MapView), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 animate-pulse bg-muted/40" aria-hidden />
  ),
});

export function MapBookingSection() {
  const router = useRouter();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [serviceType, setServiceType] = useState<ServiceType>('SHUTTLE_BUS');
  const [rideMode, setRideMode] = useState<RideMode>('PRIVATE');
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const [tripDraft, setTripDraft] = useState<BookingDraft>(createDefaultBookingDraft);

  const passengerCount = tripDraft.adults + tripDraft.children;

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsMapFullscreen(document.fullscreenElement === mapContainerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleMapFullscreen = useCallback(async () => {
    const mapContainer = mapContainerRef.current;
    if (!mapContainer?.requestFullscreen) return;
    try {
      if (document.fullscreenElement === mapContainer) {
        await document.exitFullscreen();
      } else {
        await mapContainer.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by browser permissions or device policy.
    }
  }, []);

  const {
    from,
    to,
    routeInfo,
    isLoading,
    isGeocoding,
    error,
    pinMode,
    setPinMode,
    setFrom,
    setTo,
    swapLocations,
    clearRoute,
    handleMapClick,
    handlePinMove,
    pricing,
  } = useMapBooking({
    serviceType,
    rideMode,
    passengerCount,
    departureDateIso: toDateKey(tripDraft.departureDate),
    departureDate: tripDraft.departureDate,
    returnDateIso:
      tripDraft.tripType === 'ROUND_TRIP' && tripDraft.returnDate
        ? toDateKey(tripDraft.returnDate)
        : undefined,
    returnDate: tripDraft.returnDate,
    departureTime: tripDraft.departureTime,
    returnTime: tripDraft.returnTime,
    tripType: tripDraft.tripType,
  });

  const handleServiceTypeChange = useCallback(
    (next: ServiceType) => {
      setServiceType(next);
      setTripDraft((prev) =>
        clampPassengers(prev, {
          serviceType: next,
          rideMode: next === 'DOOR2GATE' ? rideMode : undefined,
        }),
      );
    },
    [rideMode],
  );

  const handleRideModeChange = useCallback((next: RideMode) => {
    setRideMode(next);
    setTripDraft((prev) =>
      clampPassengers(prev, { serviceType: 'DOOR2GATE', rideMode: next }),
    );
  }, []);

  const handleTripDraftChange = useCallback(
    (draft: BookingDraft) => {
      setTripDraft(
        clampPassengers(draft, {
          serviceType,
          rideMode: serviceType === 'DOOR2GATE' ? rideMode : undefined,
        }),
      );
    },
    [serviceType, rideMode],
  );

  const bothSelected = !!(from && to);
  const hasManualEntry = from?.kind === 'manual' || to?.kind === 'manual';
  const canContinueBooking =
    bothSelected &&
    !isLoading &&
    (hasManualEntry || !!routeInfo) &&
    isBookingDraftValid(tripDraft, {
      serviceType,
      rideMode: serviceType === 'DOOR2GATE' ? rideMode : undefined,
    });

  const handleClearAll = useCallback(() => {
    clearRoute();
    setTripDraft(createDefaultBookingDraft());
    setServiceType('SHUTTLE_BUS');
    setRideMode('PRIVATE');
  }, [clearRoute]);

  const handleBookNow = useCallback(() => {
    if (
      !from ||
      !to ||
      !isBookingDraftValid(tripDraft, {
        serviceType,
        rideMode: serviceType === 'DOOR2GATE' ? rideMode : undefined,
      })
    ) {
      return;
    }

    const effectiveRoute = routeInfo ?? {
      distance: 0,
      estimatedDuration: 'To be confirmed',
      price: 0,
      currency: pricing?.currency ?? 'EUR',
      isLongDistance: false,
    };

    const vehicleType = vehicleTypeLabel(serviceType, rideMode);
    const provider = serviceType === 'DOOR2GATE' ? 'EVO Door2Gate' : 'EVO Transport';

    sessionStorage.setItem(
      'selectedRoute',
      JSON.stringify({
        fromLocation: from.name,
        toLocation: to.name,
        fromCity: from.city,
        toCity: to.city,
        fromLatitude: Number.isFinite(from.latitude) ? from.latitude : undefined,
        fromLongitude: Number.isFinite(from.longitude) ? from.longitude : undefined,
        toLatitude: Number.isFinite(to.latitude) ? to.latitude : undefined,
        toLongitude: Number.isFinite(to.longitude) ? to.longitude : undefined,
        fromCode: from.code ?? '',
        toCode: to.code ?? '',
        distance: effectiveRoute.distance,
        serviceType,
        ...(serviceType === 'DOOR2GATE' && { rideMode }),
        ...serializeBookingDraft(tripDraft),
        shuttle: {
          id: 'map-booking',
          provider,
          vehicleType,
          departureTime: tripDraft.departureTime,
          arrivalTime: '',
          duration: effectiveRoute.estimatedDuration,
          price: effectiveRoute.price,
          currency: effectiveRoute.currency,
          availableSeats:
            serviceType === 'DOOR2GATE' ? (rideMode === 'PRIVATE' ? 4 : 8) : 12,
          amenities: [],
          distance: effectiveRoute.distance,
        },
      }),
    );

    router.push('/booking');
  }, [
    from,
    to,
    routeInfo,
    router,
    pricing?.currency,
    tripDraft,
    serviceType,
    rideMode,
  ]);

  return (
    <section
      id="home"
      className="relative min-h-dvh lg:h-dvh lg:max-h-dvh overflow-x-hidden lg:overflow-y-hidden lg:overflow-x-visible scroll-mt-20"
    >
      <div className="absolute inset-0 z-0">
        <Image
          src="/eco-bus.png"
          alt=""
          fill
          className="object-cover object-[center_42%] lg:object-[center_38%]"
          priority
          sizes="100vw"
        />
      </div>

      <div
        className={`relative z-10 mx-auto max-w-7xl w-full h-full min-h-dvh lg:min-h-0 flex flex-col ${containerPadding.default} pt-20 sm:pt-24 lg:pt-24 pb-8 sm:pb-10 lg:pb-12`}
      >
        <div className="flex-1 min-h-0 flex flex-col justify-end">
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 lg:items-end overflow-visible">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-4 xl:col-span-4 relative z-40 overflow-visible w-full max-w-[28rem] lg:max-w-[31rem] xl:max-w-[34rem] mx-auto lg:mx-0"
            >
              <MapBookingControls
                from={from}
                to={to}
                routeInfo={routeInfo}
                isLoading={isLoading}
                error={error}
                pinMode={pinMode}
                setPinMode={setPinMode}
                setFrom={setFrom}
                setTo={setTo}
                swapLocations={swapLocations}
                bothSelected={bothSelected}
                hasManualEntry={hasManualEntry}
                canContinueBooking={canContinueBooking}
                tripDraft={tripDraft}
                onTripDraftChange={handleTripDraftChange}
                serviceType={serviceType}
                rideMode={rideMode}
                onServiceTypeChange={handleServiceTypeChange}
                onRideModeChange={handleRideModeChange}
                onBookNow={handleBookNow}
                onClearAll={handleClearAll}
                className="w-full"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-8 xl:col-span-8 flex flex-col justify-end items-stretch lg:items-end relative z-10"
            >
              <div
                id="map-booking"
                ref={mapContainerRef}
                className="relative w-full max-w-full sm:max-w-xl lg:max-w-[580px] xl:max-w-[680px] 2xl:max-w-[760px] lg:ml-auto
                         h-[min(52vh,560px)] min-h-80
                         [&:fullscreen]:h-dvh! [&:fullscreen]:w-screen! [&:fullscreen]:max-w-none! [&:fullscreen]:rounded-none! [&:fullscreen]:border-0!
                         rounded-xl overflow-hidden border border-white/20
                         shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)] bg-background"
              >
                {(from || to) && (
                  <div className="absolute top-2 left-2 z-10 flex flex-wrap gap-1.5 pointer-events-none">
                    {from && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-background/95 border border-border px-2 py-0.5 text-[10px] font-semibold text-foreground shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-button" />
                        {from.city}
                      </span>
                    )}
                    {to && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-background/95 border border-border px-2 py-0.5 text-[10px] font-semibold text-foreground shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                        {to.city}
                      </span>
                    )}
                  </div>
                )}

                <MapView
                  from={from}
                  to={to}
                  isGeocoding={isGeocoding}
                  onMapClick={handleMapClick}
                  onPinMove={handlePinMove}
                />
                <div
                  className="absolute bottom-2 left-2 z-10 flex overflow-hidden rounded-lg border border-border bg-background/95 shadow-md"
                  role="group"
                  aria-label="Choose which stop to pin"
                >
                  <button
                    type="button"
                    onClick={() => setPinMode('from')}
                    aria-pressed={pinMode === 'from'}
                    className="px-3 py-2 text-xs font-semibold aria-pressed:bg-button aria-pressed:text-button-foreground"
                  >
                    Pickup pin
                  </button>
                  <button
                    type="button"
                    onClick={() => setPinMode('to')}
                    aria-pressed={pinMode === 'to'}
                    className="border-l border-border px-3 py-2 text-xs font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    Drop-off pin
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleMapFullscreen()}
                  aria-label={
                    isMapFullscreen ? 'Exit fullscreen map' : 'Open fullscreen map'
                  }
                  title={
                    isMapFullscreen ? 'Exit fullscreen map' : 'Open fullscreen map'
                  }
                  className="absolute bottom-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background/95 shadow-md"
                >
                  {isMapFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
