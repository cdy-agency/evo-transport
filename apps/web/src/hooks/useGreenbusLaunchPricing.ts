'use client';

import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/lib/api/settings-api';
import { ApiError } from '@/lib/query/query-client';
import type { GreenbusLaunchRule } from '@/lib/booking/greenbus-launch-pricing';

export function useGreenbusLaunchPricing(profileId?: string) {
  return useQuery<GreenbusLaunchRule[], ApiError>({
    queryKey: ['settings', 'greenbus-launch-pricing', profileId ?? 'public'],
    queryFn: () =>
      profileId
        ? settingsApi.getAdminGreenbusLaunchPricing(profileId)
        : settingsApi.getGreenbusLaunchPricing(),
    staleTime: 1000 * 60 * 10,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  });
}
