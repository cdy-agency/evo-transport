import type { ServicePricingProfile } from "@/lib/api/settings-api";
import type { RideMode, ServiceType } from "@/lib/booking/service-types";

export function estimateTripMinutes(
  distanceKm: number,
  serviceType: ServiceType,
): number {
  const speedKmh = serviceType === "DOOR2GATE" ? 70 : 80;
  return Math.max(1, Math.round((distanceKm / speedKmh) * 60));
}

export function calculateStructuredTripPrice(
  distanceKm: number,
  profile: ServicePricingProfile,
  options: {
    serviceType: ServiceType;
    rideMode?: RideMode;
    passengerCount: number;
  },
): number {
  const minutes = estimateTripMinutes(distanceKm, options.serviceType);
  const extraKmCharge = Math.min(
    distanceKm * profile.extraKmRate,
    profile.extraKmMaxCap,
  );
  const timeCharge = minutes * profile.pricePerMin;

  let total =
    profile.baseFare + profile.platformCost + timeCharge + extraKmCharge;

  if (
    profile.minimumFare != null &&
    Number.isFinite(profile.minimumFare) &&
    profile.minimumFare > 0
  ) {
    total = Math.max(total, profile.minimumFare);
  }

  if (
    options.serviceType === "DOOR2GATE" &&
    options.rideMode === "SHARED"
  ) {
    total *= Math.max(1, options.passengerCount);
  }

  return Math.round(total * 100) / 100;
}

export function structuredDisplayUnitPrice(
  distanceKm: number,
  profile: ServicePricingProfile,
  options: {
    serviceType: ServiceType;
    rideMode?: RideMode;
  },
): number {
  return calculateStructuredTripPrice(distanceKm, profile, {
    ...options,
    passengerCount: 1,
  });
}
