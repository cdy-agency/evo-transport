'use client';

import { useState, useCallback, useEffect } from 'react';
import { usePricingSettings } from '@/hooks/usePricingSettings';
import { useGreenbusLaunchPricing } from '@/hooks/useGreenbusLaunchPricing';
import { calculateRoutePrice } from '@/lib/booking/route-pricing';
import type { TripType } from '@/lib/booking/booking-draft';
import type { RideMode, ServiceType } from '@/lib/booking/service-types';

export interface MapLocation {
  name: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  /** Primary line in search dropdown (e.g. "Brussels Airport Zaventem (BRU)"). */
  listTitle?: string;
  /** Secondary line (stop detail). */
  listSubtitle?: string;
  /** IATA or similar when relevant. */
  code?: string;
  kind?: 'airport' | 'station' | 'city' | 'poi' | 'hotel' | 'manual';
  /** For grouping results by country. */
  countryCode?: string;
}

export interface RoutePriceResult {
  distance: number;
  price: number;
  currency: string;
  estimatedDuration: string;
  isLongDistance: boolean;
}

export interface UseMapBookingOptions {
  serviceType?: ServiceType;
  rideMode?: RideMode;
  passengerCount?: number;
  departureDateIso?: string;
  departureDate?: Date;
  returnDate?: Date;
  departureTime?: string;
  returnTime?: string;
  tripType?: TripType;
}

// ─── Haversine distance (km) ──────────────────────────────────────────────────
function haversineKm(a: MapLocation, b: MapLocation): number {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.latitude * Math.PI) / 180) *
      Math.cos((b.latitude * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.asin(Math.sqrt(h)));
}

// ─── Duration estimate ────────────────────────────────────────────────────────
function estimateDuration(km: number, serviceType: ServiceType): string {
  const speedKmh = serviceType === 'DOOR2GATE' ? 70 : 80;
  const totalMins = Math.round((km / speedKmh) * 60);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

function hasValidCoords(loc: MapLocation): boolean {
  return Number.isFinite(loc.latitude) && Number.isFinite(loc.longitude);
}

// ─── Mapbox Reverse Geocoding ─────────────────────────────────────────────────
export async function reverseGeocode(
  lat: number,
  lng: number,
  token: string,
): Promise<MapLocation> {
  const url =
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json` +
    `?access_token=${token}&types=place,locality,neighborhood,address&limit=1`;

  const res = await fetch(url);
  const data = await res.json();
  const feat = data.features?.[0];

  if (!feat) {
    return {
      name: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      city: 'Unknown',
      country: 'Unknown',
      latitude: lat,
      longitude: lng,
    };
  }

  const context: { id: string; text: string }[] = feat.context ?? [];
  const city =
    context.find((c) => c.id.startsWith('place') || c.id.startsWith('locality'))
      ?.text ?? feat.text;
  const country = context.find((c) => c.id.startsWith('country'))?.text ?? '';

  return {
    name: feat.place_name,
    city,
    country,
    latitude: lat,
    longitude: lng,
  };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
const FALLBACK_PRICE_PER_KM = 2;
const FALLBACK_CURRENCY = 'EUR';

export function useMapBooking(options: UseMapBookingOptions = {}) {
  const serviceType = options.serviceType ?? 'SHUTTLE_BUS';
  const rideMode = options.rideMode ?? 'PRIVATE';
  const passengerCount = Math.max(1, options.passengerCount ?? 1);

  const {
    data: pricing,
    isLoading: isPricingLoading,
    isError: isPricingError,
  } = usePricingSettings({
    departureDateIso: options.departureDateIso,
    serviceType,
    rideMode: serviceType === 'DOOR2GATE' ? rideMode : undefined,
  });

  const { data: greenbusRules } = useGreenbusLaunchPricing();

  const [from, setFromState] = useState<MapLocation | null>(null);
  const [to, setToState] = useState<MapLocation | null>(null);
  const [routeInfo, setRouteInfo] = useState<RoutePriceResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinMode, setPinMode] = useState<'from' | 'to'>('from');

  const calculateRoute = useCallback(
    (origin: MapLocation, destination: MapLocation) => {
      setIsLoading(true);
      setError(null);

      try {
        const km = haversineKm(origin, destination);
        const speedKmh = serviceType === 'DOOR2GATE' ? 70 : 80;
        const estimatedDurationMinutes = Math.round((km / speedKmh) * 60);
        const price = calculateRoutePrice(km, pricing, {
          serviceType,
          rideMode,
          passengerCount,
          fallbackRate: FALLBACK_PRICE_PER_KM,
          estimatedDurationMinutes,
          greenbusRules,
          greenbusQuote:
            options.departureDate && options.departureTime
              ? {
                  departureDate: options.departureDate,
                  departureTime: options.departureTime,
                  returnDate: options.returnDate,
                  returnTime: options.returnTime,
                  tripType: options.tripType ?? 'ONE_WAY',
                }
              : undefined,
        });

        setRouteInfo({
          distance: km,
          price,
          currency: pricing?.currency ?? FALLBACK_CURRENCY,
          estimatedDuration: estimateDuration(km, serviceType),
          isLongDistance: km > 200,
        });
      } catch {
        setError('Could not calculate route. Please try again.');
        setRouteInfo(null);
      } finally {
        setIsLoading(false);
      }
    },
    [
      pricing,
      serviceType,
      rideMode,
      passengerCount,
      greenbusRules,
      options.departureDate,
      options.departureTime,
      options.returnDate,
      options.returnTime,
      options.tripType,
    ],
  );

  useEffect(() => {
    if (from && to) {
      const hasManual = from.kind === 'manual' || to.kind === 'manual';
      if (hasManual || !hasValidCoords(from) || !hasValidCoords(to)) {
        setRouteInfo(null);
        setIsLoading(false);
        setError(null);
        return;
      }
      calculateRoute(from, to);
      return;
    }
    setRouteInfo(null);
  }, [from, to, calculateRoute]);

  const handleMapClick = useCallback(
    async (lat: number, lng: number) => {
      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
      setIsGeocoding(true);
      try {
        const location = await reverseGeocode(lat, lng, token);
        if (pinMode === 'from') {
          setFromState(location);
          setPinMode('to');
        } else {
          setToState(location);
        }
      } catch {
        setError('Could not identify location. Try clicking again.');
      } finally {
        setIsGeocoding(false);
      }
    },
    [pinMode],
  );

  const handlePinMove = useCallback(
    async (pin: 'from' | 'to', lat: number, lng: number) => {
      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
      setIsGeocoding(true);
      try {
        const location = await reverseGeocode(lat, lng, token);
        if (pin === 'from') setFromState(location);
        else setToState(location);
      } catch {
        setError('Could not identify this point. Try another location.');
      } finally {
        setIsGeocoding(false);
      }
    },
    [],
  );

  const setFrom = useCallback((loc: MapLocation | null) => {
    setFromState(loc);
    if (loc) setPinMode('to');
  }, []);

  const setTo = useCallback((loc: MapLocation | null) => {
    setToState(loc);
  }, []);

  const swapLocations = useCallback(() => {
    setFromState(to);
    setToState(from);
  }, [from, to]);

  const clearRoute = useCallback(() => {
    setFromState(null);
    setToState(null);
    setRouteInfo(null);
    setError(null);
    setPinMode('from');
  }, []);

  return {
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
    pricing: pricing ?? null,
    isPricingLoading,
    isPricingError,
  };
}
