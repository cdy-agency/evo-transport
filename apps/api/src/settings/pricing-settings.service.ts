import { Injectable } from '@nestjs/common';
import {
  Currency,
  PricingSettings,
  RideMode,
  ServiceType,
} from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  MeteorologicalSeason,
  meteorologicalSeasonFromDate,
  parseDepartureDateUtc,
} from './pricing-season.util';
import { UpdatePricingDto } from './dto/update-pricing.dto';
import {
  brusselsInstantFromIsoAndTime,
  BOOKING_PRICING_TIMEZONE,
} from './brussels-booking-time';
import { resolveCurrencyFromSchedule } from './currency-schedule.util';

const SINGLETON_ID = 'default';

export interface ServicePricingProfileDto {
  baseFare: number;
  minimumFare: number | null;
  pricePerMin: number;
  platformCost: number;
  extraKmRate: number;
  extraKmMaxCap: number;
}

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
  servicePricing: ServicePricingProfileDto;
  greenbusPricing: ServicePricingProfileDto;
  greentaxiPricing: ServicePricingProfileDto;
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

export interface GetPublicPricingOptions {
  departureDateIso?: string;
  departureTime?: string;
  serviceType?: ServiceType;
  rideMode?: RideMode;
}

@Injectable()
export class PricingSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  private toProfile(
    row: PricingSettings,
    prefix: 'greenbus' | 'greentaxi',
  ): ServicePricingProfileDto {
    const minKey = `${prefix}MinimumFare` as keyof PricingSettings;
    const rawMin = row[minKey];
    return {
      baseFare: Number(row[`${prefix}BaseFare` as keyof PricingSettings]),
      minimumFare:
        rawMin == null ? null : Number(rawMin as { toString(): string }),
      pricePerMin: Number(row[`${prefix}PricePerMin` as keyof PricingSettings]),
      platformCost: Number(
        row[`${prefix}PlatformCost` as keyof PricingSettings],
      ),
      extraKmRate: Number(row[`${prefix}ExtraKmRate` as keyof PricingSettings]),
      extraKmMaxCap: Number(
        row[`${prefix}ExtraKmMaxCap` as keyof PricingSettings],
      ),
    };
  }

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

  private async resolveBookingCurrency(departure: Date): Promise<Currency> {
    const active = await this.prisma.pricingConfigProfile.findFirst({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    if (!active) return Currency.EUR;

    const slots = await this.prisma.pricingConfigSlot.findMany({
      where: { profileId: active.id, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    return resolveCurrencyFromSchedule(
      slots,
      departure,
      active.timezone || BOOKING_PRICING_TIMEZONE,
      Currency.EUR,
    );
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

    let displayCurrency = row.currency;
    if (options.departureDateIso) {
      const time = options.departureTime?.trim() || '12:00';
      const departureInstant = brusselsInstantFromIsoAndTime(
        options.departureDateIso,
        time,
        BOOKING_PRICING_TIMEZONE,
      );
      displayCurrency = await this.resolveBookingCurrency(departureInstant);
    }

    const greenbusPricing = this.toProfile(row, 'greenbus');
    const greentaxiPricing = this.toProfile(row, 'greentaxi');
    const servicePricing =
      serviceType === ServiceType.DOOR2GATE
        ? greentaxiPricing
        : greenbusPricing;

    const base = {
      springPricePerKm: Number(row.springPricePerKm),
      summerPricePerKm: Number(row.summerPricePerKm),
      autumnPricePerKm: Number(row.autumnPricePerKm),
      winterPricePerKm: Number(row.winterPricePerKm),
      currency: displayCurrency,
      season,
      serviceType,
      servicePricing,
      greenbusPricing,
      greentaxiPricing,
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
      door2GateSharedSpringPricePerKm: Number(
        row.door2GateSharedSpringPricePerKm,
      ),
      door2GateSharedSummerPricePerKm: Number(
        row.door2GateSharedSummerPricePerKm,
      ),
      door2GateSharedAutumnPricePerKm: Number(
        row.door2GateSharedAutumnPricePerKm,
      ),
      door2GateSharedWinterPricePerKm: Number(
        row.door2GateSharedWinterPricePerKm,
      ),
      greenbusDailyBusCapacity: row.greenbusDailyBusCapacity,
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
    const data: Record<string, number | null> = {};
    const numericFields = [
      'springPricePerKm',
      'summerPricePerKm',
      'autumnPricePerKm',
      'winterPricePerKm',
      'greenbusBaseFare',
      'greenbusPricePerMin',
      'greenbusPlatformCost',
      'greenbusExtraKmRate',
      'greenbusExtraKmMaxCap',
      'greentaxiBaseFare',
      'greentaxiPricePerMin',
      'greentaxiPlatformCost',
      'greentaxiExtraKmRate',
      'greentaxiExtraKmMaxCap',
      'door2GatePrivateSpringPricePerKm',
      'door2GatePrivateSummerPricePerKm',
      'door2GatePrivateAutumnPricePerKm',
      'door2GatePrivateWinterPricePerKm',
      'door2GateSharedSpringPricePerKm',
      'door2GateSharedSummerPricePerKm',
      'door2GateSharedAutumnPricePerKm',
      'door2GateSharedWinterPricePerKm',
    ] as const;

    for (const key of numericFields) {
      if (dto[key] !== undefined) data[key] = dto[key]!;
    }

    if (dto.greenbusDailyBusCapacity !== undefined) {
      data.greenbusDailyBusCapacity = dto.greenbusDailyBusCapacity;
    }

    if (dto.greenbusMinimumFare !== undefined) {
      data.greenbusMinimumFare = dto.greenbusMinimumFare;
    }
    if (dto.greentaxiMinimumFare !== undefined) {
      data.greentaxiMinimumFare = dto.greentaxiMinimumFare;
    }

    const enumData: Record<string, Currency> = {};
    if (dto.currency !== undefined) {
      enumData.currency = dto.currency;
    }

    if (Object.keys(data).length > 0 || Object.keys(enumData).length > 0) {
      await this.prisma.pricingSettings.update({
        where: { id: SINGLETON_ID },
        data: { ...data, ...enumData },
      });
    }
    return this.getPublicPricing();
  }
}
