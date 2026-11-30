import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/lib/api/settings-api';

export function useCurrencySchedule() {
  return useQuery({
    queryKey: ['settings', 'currency-schedule'],
    queryFn: () => settingsApi.getCurrencySchedule(),
    staleTime: 1000 * 60 * 10,
    placeholderData: (previous) => previous,
  });
}
