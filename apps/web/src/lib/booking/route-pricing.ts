import type { PublicPricingSettings } from '@/lib/api/settings-api';
import type { RideMode, ServiceType } from '@/lib/booking/service-types';
import {
  calculateStructuredTripPrice,
  structuredDisplayUnitPrice,
} from '@/lib/booking/structured-pricing';
import {
  quoteGreenbusLaunch,
  type GreenbusLaunchRule,
  type GreenbusQuoteInput,
} from '@/lib/booking/greenbus-launch-pricing';

export function calculateRoutePrice(
  distanceKm: number,
  pricing: PublicPricingSettings | null | undefined,
  options: {
    serviceType: ServiceType;
    rideMode?: RideMode;
    passengerCount: number;
    fallbackRate?: number;
    greenbusRules?: GreenbusLaunchRule[];
    greenbusQuote?: Omit<GreenbusQuoteInput, 'estimatedDurationMinutes'>;
    estimatedDurationMinutes?: number;
  },
): number {
  if (
    options.serviceType === 'SHUTTLE_BUS' &&
    options.greenbusRules?.length &&
    options.greenbusQuote
  ) {
    const quoted = quoteGreenbusLaunch(options.greenbusRules, {
      ...options.greenbusQuote,
      estimatedDurationMinutes: options.estimatedDurationMinutes,
    });
    if (quoted) return quoted.price;
  }

  if (pricing?.servicePricing && options.serviceType !== 'SHUTTLE_BUS') {
    return calculateStructuredTripPrice(distanceKm, pricing.servicePricing, {
      serviceType: options.serviceType,
      rideMode: options.rideMode,
      passengerCount: options.passengerCount,
    });
  }

  const rate =
    typeof pricing?.effectivePricePerKm === 'number' &&
    Number.isFinite(pricing.effectivePricePerKm) &&
    pricing.effectivePricePerKm > 0
      ? pricing.effectivePricePerKm
      : (options.fallbackRate ?? 2);

  const base = Math.round(distanceKm * rate * 100) / 100;

  if (options.serviceType === 'DOOR2GATE' && options.rideMode === 'PRIVATE') {
    return base;
  }

  return Math.round(base * Math.max(1, options.passengerCount) * 100) / 100;
}

export function perPersonDisplayPrice(
  distanceKm: number,
  pricing: PublicPricingSettings | null | undefined,
  options: {
    serviceType: ServiceType;
    rideMode?: RideMode;
    fallbackRate?: number;
    greenbusRules?: GreenbusLaunchRule[];
    greenbusQuote?: Omit<GreenbusQuoteInput, 'estimatedDurationMinutes'>;
    estimatedDurationMinutes?: number;
  },
): number {
  if (
    options.serviceType === 'SHUTTLE_BUS' &&
    options.greenbusRules?.length &&
    options.greenbusQuote
  ) {
    const quoted = quoteGreenbusLaunch(options.greenbusRules, {
      ...options.greenbusQuote,
      estimatedDurationMinutes: options.estimatedDurationMinutes,
    });
    if (quoted) return quoted.price;
  }

  if (pricing?.servicePricing && options.serviceType !== 'SHUTTLE_BUS') {
    return structuredDisplayUnitPrice(distanceKm, pricing.servicePricing, {
      serviceType: options.serviceType,
      rideMode: options.rideMode,
    });
  }

  const rate =
    typeof pricing?.effectivePricePerKm === 'number' &&
    Number.isFinite(pricing.effectivePricePerKm) &&
    pricing.effectivePricePerKm > 0
      ? pricing.effectivePricePerKm
      : (options.fallbackRate ?? 2);

  return Math.round(distanceKm * rate * 100) / 100;
}

export function totalTripPrice(
  unitPrice: number,
  passengerCount: number,
  options: {
    serviceType: ServiceType;
    rideMode?: RideMode;
    pricing?: PublicPricingSettings | null;
    distanceKm?: number;
    greenbusRules?: GreenbusLaunchRule[];
    greenbusQuote?: Omit<GreenbusQuoteInput, 'estimatedDurationMinutes'>;
    estimatedDurationMinutes?: number;
  },
): number {
  if (
    options.serviceType === 'SHUTTLE_BUS' &&
    options.greenbusRules?.length &&
    options.greenbusQuote
  ) {
    const quoted = quoteGreenbusLaunch(options.greenbusRules, {
      ...options.greenbusQuote,
      estimatedDurationMinutes: options.estimatedDurationMinutes,
    });
    if (quoted) return quoted.price;
  }

  if (
    options.pricing?.servicePricing &&
    options.distanceKm != null &&
    options.serviceType !== 'SHUTTLE_BUS'
  ) {
    return calculateStructuredTripPrice(
      options.distanceKm,
      options.pricing.servicePricing,
      {
        serviceType: options.serviceType,
        rideMode: options.rideMode,
        passengerCount,
      },
    );
  }

  if (options.serviceType === 'DOOR2GATE' && options.rideMode === 'PRIVATE') {
    return unitPrice;
  }
  return Math.round(unitPrice * Math.max(1, passengerCount) * 100) / 100;
}
