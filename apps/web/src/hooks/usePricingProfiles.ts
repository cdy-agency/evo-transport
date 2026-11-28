import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/lib/api/settings-api';

export function usePricingProfiles(enabled = true) {
  return useQuery({
    queryKey: ['settings', 'pricing-profiles'],
    queryFn: () => settingsApi.getPricingProfiles(),
    enabled,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    placeholderData: (previousData) => previousData,
  });
}
