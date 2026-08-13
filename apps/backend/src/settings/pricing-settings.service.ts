import { Injectable } from '@nestjs/common';
import { Currency, PricingSettings, RideMode, ServiceType } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  MeteorologicalSeason,
  meteorologicalSeasonFromDate,
  parseDepartureDateUtc,
} from './pricing-season.util';
import { UpdatePricingDto } from './dto/update-pricing.dto';

const SINGLETON_ID = 'default';

export interface PublicPricingDto {
  springPricePerKm: number;
  summerPricePerKm: number;
  autumnPricePerKm: number;
  winterPricePerKm: number;
  currency: Currency;
  season: MeteorologicalSeason;
  effectivePricePerKm: number;
  serviceType: ServiceType;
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

export interface GetPublicPricingOptions {
  departureDateIso?: string;
  serviceType?: ServiceType;
  rideMode?: RideMode;
}

@Injectable()
export class PricingSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  private shuttleRateForSeason(
    row: PricingSettings,
    season: MeteorologicalSeason,
  ): number {
    switch (season) {
      case 'SPRING':
        return Number(row.springPricePerKm);
      case 'SUMMER':
        return Number(row.summerPricePerKm);
      case 'AUTUMN':
        return Number(row.autumnPricePerKm);
      default:
        return Number(row.winterPricePerKm);
    }
  }

  private door2GateRateForSeason(
    row: PricingSettings,
    season: MeteorologicalSeason,
    rideMode: RideMode,
  ): number {
    const isPrivate = rideMode === RideMode.PRIVATE;
    switch (season) {
      case 'SPRING':
        return Number(
          isPrivate
            ? row.door2GatePrivateSpringPricePerKm
            : row.door2GateSharedSpringPricePerKm,
        );
      case 'SUMMER':
        return Number(
          isPrivate
            ? row.door2GatePrivateSummerPricePerKm
            : row.door2GateSharedSummerPricePerKm,
        );
      case 'AUTUMN':
        return Number(
          isPrivate
            ? row.door2GatePrivateAutumnPricePerKm
            : row.door2GateSharedAutumnPricePerKm,
        );
      default:
        return Number(
          isPrivate
            ? row.door2GatePrivateWinterPricePerKm
            : row.door2GateSharedWinterPricePerKm,
        );
    }
  }

  async ensureDefaults(): Promise<PricingSettings> {
    const existing = await this.prisma.pricingSettings.findUnique({
      where: { id: SINGLETON_ID },
    });
    if (existing) return existing;

    return this.prisma.pricingSettings.create({
      data: { id: SINGLETON_ID },
    });
  }

  async getPublicPricing(
    options: GetPublicPricingOptions = {},
  ): Promise<PublicPricingDto> {
    const row = await this.ensureDefaults();
    const serviceType = options.serviceType ?? ServiceType.SHUTTLE_BUS;
    const ref = options.departureDateIso
      ? parseDepartureDateUtc(options.departureDateIso)
      : new Date();
    const season = meteorologicalSeasonFromDate(ref);

    const base = {
      springPricePerKm: Number(row.springPricePerKm),
      summerPricePerKm: Number(row.summerPricePerKm),
      autumnPricePerKm: Number(row.autumnPricePerKm),
      winterPricePerKm: Number(row.winterPricePerKm),
      currency: row.currency,
      season,
      serviceType,
      door2GatePrivateSpringPricePerKm: Number(
        row.door2GatePrivateSpringPricePerKm,
      ),
      door2GatePrivateSummerPricePerKm: Number(
        row.door2GatePrivateSummerPricePerKm,
      ),
      door2GatePrivateAutumnPricePerKm: Number(
        row.door2GatePrivateAutumnPricePerKm,
      ),
      door2GatePrivateWinterPricePerKm: Number(
        row.door2GatePrivateWinterPricePerKm,
      ),
      door2GateSharedSpringPricePerKm: Number(row.door2GateSharedSpringPricePerKm),
      door2GateSharedSummerPricePerKm: Number(row.door2GateSharedSummerPricePerKm),
      door2GateSharedAutumnPricePerKm: Number(row.door2GateSharedAutumnPricePerKm),
      door2GateSharedWinterPricePerKm: Number(row.door2GateSharedWinterPricePerKm),
    };

    if (serviceType === ServiceType.DOOR2GATE) {
      const rideMode = options.rideMode ?? RideMode.PRIVATE;
      return {
        ...base,
        rideMode,
        effectivePricePerKm: this.door2GateRateForSeason(row, season, rideMode),
      };
    }

    return {
      ...base,
      effectivePricePerKm: this.shuttleRateForSeason(row, season),
    };
  }

  async updatePricing(dto: UpdatePricingDto): Promise<PublicPricingDto> {
    await this.ensureDefaults();
    const data: Record<string, number> = {};
    const fields = [
      'springPricePerKm',
      'summerPricePerKm',
      'autumnPricePerKm',
      'winterPricePerKm',
      'door2GatePrivateSpringPricePerKm',
      'door2GatePrivateSummerPricePerKm',
      'door2GatePrivateAutumnPricePerKm',
      'door2GatePrivateWinterPricePerKm',
      'door2GateSharedSpringPricePerKm',
      'door2GateSharedSummerPricePerKm',
      'door2GateSharedAutumnPricePerKm',
      'door2GateSharedWinterPricePerKm',
    ] as const;

    for (const key of fields) {
      if (dto[key] !== undefined) data[key] = dto[key]!;
    }

    if (Object.keys(data).length > 0) {
      await this.prisma.pricingSettings.update({
        where: { id: SINGLETON_ID },
        data,
      });
    }
    return this.getPublicPricing();
  }
}
