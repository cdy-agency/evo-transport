import { apiClient } from "@/lib/api/api-client";
import type { RideMode, ServiceType } from "@/lib/booking/service-types";

export type MeteorologicalSeason =
  | "SPRING"
  | "SUMMER"
  | "AUTUMN"
  | "WINTER";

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
}

export interface GetPricingParams {
  departureDate?: string;
  serviceType?: ServiceType;
  rideMode?: RideMode;
}

export const settingsApi = {
  getPricing: (params?: GetPricingParams) => {
    const search = new URLSearchParams();
    if (params?.departureDate) {
      search.set("departureDate", params.departureDate);
    }
    if (params?.serviceType) {
      search.set("serviceType", params.serviceType);
    }
    if (params?.rideMode) {
      search.set("rideMode", params.rideMode);
    }
    const q = search.toString();
    return apiClient.get<PublicPricingSettings>(
      `/settings/pricing${q ? `?${q}` : ""}`,
    );
  },

  updateServicePricing: (body: UpdateServicePricingBody) =>
    apiClient.patch<PublicPricingSettings>("/admin/settings/pricing", body),
};
