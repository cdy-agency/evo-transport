"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

import { containerPadding } from "@/lib/constants/layout";
import { useMapBooking } from "@/hooks/useMapBooking";
import {
  createDefaultBookingDraft,
  isBookingDraftValid,
  serializeBookingDraft,
  type BookingDraft,
} from "@/lib/booking/booking-draft";
import { MapBookingControls } from "./MapBookingControls";
import dynamic from "next/dynamic";

const MapView = dynamic(
  () => import("./Mapview").then((mod) => mod.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 animate-pulse bg-muted/40" aria-hidden />
    ),
  },
);

/**
 * Hero layout (per wireframe):
 * 1 — booking card (left)
 * 2 — full-bleed bus background
 * 3 — wide map rectangle (bottom-right)
 */
export function MapBookingSection() {
  const router = useRouter();
  const [tripDraft, setTripDraft] = useState<BookingDraft>(
    createDefaultBookingDraft,
  );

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
    pricing,
  } = useMapBooking();

  const bothSelected = !!(from && to);
  const hasManualEntry = from?.kind === "manual" || to?.kind === "manual";
  const canContinueBooking =
    bothSelected &&
    !isLoading &&
    (hasManualEntry || !!routeInfo) &&
    isBookingDraftValid(tripDraft);

  const handleClearAll = useCallback(() => {
    clearRoute();
    setTripDraft(createDefaultBookingDraft());
  }, [clearRoute]);

  const handleBookNow = useCallback(() => {
    if (!from || !to || !isBookingDraftValid(tripDraft)) return;
    const effectiveRoute = routeInfo ?? {
      distance: 0,
      estimatedDuration: "To be confirmed",
      price: 0,
      currency: pricing?.currency ?? "EUR",
      isLongDistance: false,
    };

    sessionStorage.setItem(
      "selectedRoute",
      JSON.stringify({
        fromLocation: from.name,
        toLocation: to.name,
        fromCity: from.city,
        toCity: to.city,
        fromCode: "",
        toCode: "",
        distance: effectiveRoute.distance,
        ...serializeBookingDraft(tripDraft),
        shuttle: {
          id: "map-booking",
          provider: "EVO Transport",
          vehicleType: "Shuttle",
          departureTime: tripDraft.departureTime,
          arrivalTime: "",
          duration: effectiveRoute.estimatedDuration,
          price: effectiveRoute.price,
          currency: effectiveRoute.currency,
          availableSeats: 12,
          amenities: [],
          distance: effectiveRoute.distance,
        },
      }),
    );

    router.push("/booking");
  }, [from, to, routeInfo, router, pricing?.currency, tripDraft]);

  return (
    <section
      id="home"
      className="relative min-h-dvh lg:h-dvh lg:max-h-dvh overflow-x-hidden lg:overflow-y-hidden lg:overflow-x-visible scroll-mt-20"
    >
      {/* ── 2: Full-bleed bus background ── */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/imagenew.jpg"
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
          {/* ── 1: Booking card (left) — taller than map, same bottom edge ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-4 xl:col-span-4 relative z-40 overflow-visible w-full max-w-md lg:max-w-92 xl:max-w-96 mx-auto lg:mx-0"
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
              onTripDraftChange={setTripDraft}
              onBookNow={handleBookNow}
              onClearAll={handleClearAll}
              className="w-full"
            />
          </motion.div>

          {/* ── Right: compact map (bottom-right) — keeps bus visible ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-8 xl:col-span-8 flex flex-col justify-end items-stretch lg:items-end relative z-10"
          >
            <div
              id="map-booking"
              className="relative w-full max-w-full sm:max-w-xl lg:max-w-[580px] xl:max-w-[680px] 2xl:max-w-[760px] lg:ml-auto
                         h-36 sm:h-40 lg:h-44 xl:h-48
                         rounded-xl overflow-hidden border border-white/20
                         shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)] bg-background
                         [&_.mapboxgl-ctrl-attrib]:hidden [&_.mapboxgl-ctrl-logo]:hidden"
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
                compact
              />
            </div>
          </motion.div>
        </div>
        </div>
      </div>
    </section>
  );
}
