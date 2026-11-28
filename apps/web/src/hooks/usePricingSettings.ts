'use client';

import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/lib/api/settings-api';
import { ApiError } from '@/lib/query/query-client';
import type { PublicPricingSettings } from '@/lib/api/settings-api';
import type { RideMode, ServiceType } from '@/lib/booking/service-types';

export interface UsePricingSettingsParams {
  departureDateIso?: string;
  departureTime?: string;
  serviceType?: ServiceType;
  rideMode?: RideMode;
}

/**
 * @param params.departureDateIso YYYY-MM-DD for season/rate.
 */
export function usePricingSettings(params?: UsePricingSettingsParams) {
  const departureDateIso = params?.departureDateIso;
  const departureTime = params?.departureTime;
  const serviceType = params?.serviceType ?? 'SHUTTLE_BUS';
  const rideMode = params?.rideMode;
  const key = [
    departureDateIso ?? '__current__',
    departureTime ?? '__time__',
    serviceType,
    rideMode ?? '__none__',
  ].join('|');

  return useQuery<PublicPricingSettings, ApiError>({
    queryKey: ['settings', 'pricing', key],
    queryFn: () =>
      settingsApi.getPricing({
        departureDate: departureDateIso,
        departureTime: departureTime,
        serviceType,
        rideMode: serviceType === 'DOOR2GATE' ? (rideMode ?? 'PRIVATE') : undefined,
      }),
    staleTime: 1000 * 60,
  });
}
