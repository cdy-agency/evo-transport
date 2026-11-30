import { apiClient } from '@/lib/api/api-client';
import type { RideMode, ServiceType } from '@/lib/booking/service-types';
import type {
  GreenbusLaunchRule,
  GreenbusRuleType,
} from '@/lib/booking/greenbus-launch-pricing';

export type MeteorologicalSeason = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER';

export interface ServicePricingProfile {
  baseFare: number;
  minimumFare: number | null;
  pricePerMin: number;
  platformCost: number;
  extraKmRate: number;
  extraKmMaxCap: number;
}

export interface PublicPricingSettings {
  springPricePerKm: number;
  summerPricePerKm: number;
  autumnPricePerKm: number;
  winterPricePerKm: number;
  currency: string;
  season: MeteorologicalSeason;
  effectivePricePerKm: number;
  serviceType?: ServiceType;
  rideMode?: RideMode;
  servicePricing: ServicePricingProfile;
  greenbusPricing: ServicePricingProfile;
  greentaxiPricing: ServicePricingProfile;
  door2GatePrivateSpringPricePerKm?: number;
  door2GatePrivateSummerPricePerKm?: number;
  door2GatePrivateAutumnPricePerKm?: number;
  door2GatePrivateWinterPricePerKm?: number;
  door2GateSharedSpringPricePerKm?: number;
  door2GateSharedSummerPricePerKm?: number;
  door2GateSharedAutumnPricePerKm?: number;
  door2GateSharedWinterPricePerKm?: number;
  greenbusDailyBusCapacity: number;
}

export interface UpdateServicePricingBody {
  greenbusBaseFare: number;
  greenbusMinimumFare?: number | null;
  greenbusPricePerMin: number;
  greenbusPlatformCost: number;
  greenbusExtraKmRate: number;
  greenbusExtraKmMaxCap: number;
  greentaxiBaseFare: number;
  greentaxiMinimumFare?: number | null;
  greentaxiPricePerMin: number;
  greentaxiPlatformCost: number;
  greentaxiExtraKmRate: number;
  greentaxiExtraKmMaxCap: number;
  greenbusDailyBusCapacity?: number;
}

export type PatchPricingSettingsBody = Partial<UpdateServicePricingBody> & {
  greenbusDailyBusCapacity?: number;
  springPricePerKm?: number;
  summerPricePerKm?: number;
  autumnPricePerKm?: number;
  winterPricePerKm?: number;
  currency?: string;
};

export interface GetPricingParams {
  departureDate?: string;
  departureTime?: string;
  serviceType?: ServiceType;
  rideMode?: RideMode;
}

export type SupportedCurrency = 'EUR' | 'USD' | 'GBP' | 'RWF';

export interface CurrencyScheduleRuleRow {
  id: string;
  sortOrder: number;
  label: string;
  hourStart: number;
  hourEnd: number;
  currency: SupportedCurrency;
  isActive: boolean;
}

export interface PricingConfigSlotRow {
  id: string;
  sortOrder: number;
  label: string;
  hourStart: number;
  hourEnd: number;
  currency: SupportedCurrency;
  daysOfWeek: number[];
  isActive: boolean;
}

export interface PricingProfileRow {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  timezone: string;
  greenbusRuleCount: number;
  slots: PricingConfigSlotRow[];
}

export interface PricingProfilesConfig {
  currencyAutoEnabled: boolean;
  fallbackCurrency: SupportedCurrency;
  activeCurrency: SupportedCurrency;
  activeProfileId: string | null;
  resolvedForLocalHour: number;
  nextCronNote: string;
  profiles: PricingProfileRow[];
}

/** @deprecated use PricingProfilesConfig */
export type CurrencyScheduleConfig = PricingProfilesConfig & {
  currencyTimezone?: string;
  rules?: CurrencyScheduleRuleRow[];
};

export type CurrencyScheduleRuleInput = Omit<
  CurrencyScheduleRuleRow,
  'id' | 'sortOrder'
> & { label?: string };

export const settingsApi = {
  getPricing: (params?: GetPricingParams) => {
    const search = new URLSearchParams();
    if (params?.departureDate) {
      search.set('departureDate', params.departureDate);
    }
    if (params?.departureTime) {
      search.set('departureTime', params.departureTime);
    }
    if (params?.serviceType) {
      search.set('serviceType', params.serviceType);
    }
    if (params?.rideMode) {
      search.set('rideMode', params.rideMode);
    }
    const q = search.toString();
    return apiClient.get<PublicPricingSettings>(`/settings/pricing${q ? `?${q}` : ''}`);
  },

  updateServicePricing: (body: PatchPricingSettingsBody) =>
    apiClient.patch<PublicPricingSettings>('/admin/settings/pricing', body),

  getGreenbusLaunchPricing: () =>
    apiClient.get<GreenbusLaunchRule[]>('/settings/greenbus-launch-pricing'),

  getAdminGreenbusLaunchPricing: (profileId?: string) => {
    const q = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
    return apiClient.get<GreenbusLaunchRule[]>(
      `/admin/settings/greenbus-launch-pricing${q}`,
    );
  },

  getPricingProfiles: () =>
    apiClient.get<PricingProfilesConfig>('/admin/settings/pricing-profiles'),

  createPricingProfile: (body: {
    name: string;
    description?: string;
    timezone?: string;
    slots: Array<{
      label?: string;
      hourStart: number;
      hourEnd: number;
      currency: SupportedCurrency;
      daysOfWeek?: number[];
      isActive?: boolean;
    }>;
  }) => apiClient.post<PricingProfilesConfig>('/admin/settings/pricing-profiles', body),

  updatePricingProfile: (
    id: string,
    body: {
      name: string;
      description?: string;
      timezone?: string;
      slots: Array<{
        label?: string;
        hourStart: number;
        hourEnd: number;
        currency: SupportedCurrency;
        daysOfWeek?: number[];
        isActive?: boolean;
      }>;
    },
  ) =>
    apiClient.put<PricingProfilesConfig>(
      `/admin/settings/pricing-profiles/${id}`,
      body,
    ),

  activatePricingProfile: (id: string) =>
    apiClient.post<PricingProfilesConfig>(
      `/admin/settings/pricing-profiles/${id}/activate`,
      {},
    ),

  deletePricingProfile: (id: string) =>
    apiClient.delete<PricingProfilesConfig>(`/admin/settings/pricing-profiles/${id}`),

  setPricingProfileAutomation: (currencyAutoEnabled: boolean) =>
    apiClient.patch<PricingProfilesConfig>(
      '/admin/settings/pricing-profiles/automation',
      { currencyAutoEnabled },
    ),

  applyPricingProfilesNow: () =>
    apiClient.post<PricingProfilesConfig>(
      '/admin/settings/currency-schedule/apply',
      {},
    ),

  getCurrencySchedule: () =>
    apiClient.get<PricingProfilesConfig>('/admin/settings/currency-schedule'),

  replaceCurrencySchedule: (body: {
    currencyAutoEnabled: boolean;
    currencyTimezone: string;
    rules: Array<{
      label?: string;
      hourStart: number;
      hourEnd: number;
      currency: SupportedCurrency;
      isActive?: boolean;
    }>;
  }) =>
    apiClient.put<CurrencyScheduleConfig>('/admin/settings/currency-schedule', body),

  applyCurrencyScheduleNow: () =>
    apiClient.post<CurrencyScheduleConfig>(
      '/admin/settings/currency-schedule/apply',
      {},
    ),

  replaceGreenbusLaunchPricing: (
    rules: Array<{
      sortOrder: number;
      label: string;
      ruleType: GreenbusRuleType;
      priceEur: number;
      timeStart?: string;
      timeEnd?: string;
      maxDurationHours?: number;
      weekendTierHours?: number;
      isActive?: boolean;
    }>,
    profileId?: string,
  ) =>
    apiClient.put<GreenbusLaunchRule[]>('/admin/settings/greenbus-launch-pricing', {
      rules,
      profileId,
    }),
};
