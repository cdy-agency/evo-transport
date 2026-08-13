import type { PublicPricingSettings } from "@/lib/api/settings-api";
import type { RideMode, ServiceType } from "@/lib/booking/service-types";

export function calculateRoutePrice(
  distanceKm: number,
  pricing: Pick<PublicPricingSettings, "effectivePricePerKm"> | null | undefined,
  options: {
    serviceType: ServiceType;
    rideMode?: RideMode;
    passengerCount: number;
    fallbackRate?: number;
  },
): number {
  const rate =
    typeof pricing?.effectivePricePerKm === "number" &&
    Number.isFinite(pricing.effectivePricePerKm) &&
    pricing.effectivePricePerKm > 0
      ? pricing.effectivePricePerKm
      : (options.fallbackRate ?? 2);

  const base = Math.round(distanceKm * rate * 100) / 100;

  if (
    options.serviceType === "DOOR2GATE" &&
    options.rideMode === "PRIVATE"
  ) {
    return base;
  }

  return Math.round(base * Math.max(1, options.passengerCount) * 100) / 100;
}

export function perPersonDisplayPrice(
  distanceKm: number,
  pricing: Pick<PublicPricingSettings, "effectivePricePerKm"> | null | undefined,
  options: {
    serviceType: ServiceType;
    rideMode?: RideMode;
    fallbackRate?: number;
  },
): number {
  const rate =
    typeof pricing?.effectivePricePerKm === "number" &&
    Number.isFinite(pricing.effectivePricePerKm) &&
    pricing.effectivePricePerKm > 0
      ? pricing.effectivePricePerKm
      : (options.fallbackRate ?? 2);

  if (
    options.serviceType === "DOOR2GATE" &&
    options.rideMode === "PRIVATE"
  ) {
    return Math.round(distanceKm * rate * 100) / 100;
  }

  return Math.round(distanceKm * rate * 100) / 100;
}

export function totalTripPrice(
  perPerson: number,
  passengerCount: number,
  options: {
    serviceType: ServiceType;
    rideMode?: RideMode;
  },
): number {
  if (
    options.serviceType === "DOOR2GATE" &&
    options.rideMode === "PRIVATE"
  ) {
    return perPerson;
  }
  return Math.round(perPerson * Math.max(1, passengerCount) * 100) / 100;
}
