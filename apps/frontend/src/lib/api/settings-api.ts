import { apiClient } from "@/lib/api/api-client";
import type { RideMode, ServiceType } from "@/lib/booking/service-types";

export type MeteorologicalSeason =
  | "SPRING"
  | "SUMMER"
  | "AUTUMN"
  | "WINTER";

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
  door2GatePrivateSpringPricePerKm?: number;
  door2GatePrivateSummerPricePerKm?: number;
  door2GatePrivateAutumnPricePerKm?: number;
  door2GatePrivateWinterPricePerKm?: number;
  door2GateSharedSpringPricePerKm?: number;
  door2GateSharedSummerPricePerKm?: number;
  door2GateSharedAutumnPricePerKm?: number;
  door2GateSharedWinterPricePerKm?: number;
}

export interface UpdateSeasonalPricingBody {
  springPricePerKm: number;
  summerPricePerKm: number;
  autumnPricePerKm: number;
  winterPricePerKm: number;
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

  updateSeasonalPricing: (body: UpdateSeasonalPricingBody) =>
    apiClient.patch<PublicPricingSettings>("/admin/settings/pricing", body),
};
