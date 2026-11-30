import { ApiPropertyOptional } from '@nestjs/swagger';
import { Currency } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class UpdatePricingDto {
  @ApiPropertyOptional({ enum: Currency, default: Currency.EUR })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;

  @ApiPropertyOptional({
    example: 1.15,
    description: 'Legacy EUR per km, spring',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  springPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.35 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  summerPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.15 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  autumnPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.05 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  winterPricePerKm?: number;

  @ApiPropertyOptional({
    example: 350,
    description: 'Greenbus base fare (EUR)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999)
  greenbusBaseFare?: number;

  @ApiPropertyOptional({ description: 'Leave unset for no minimum' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999)
  greenbusMinimumFare?: number | null;

  @ApiPropertyOptional({ example: 0.3 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  greenbusPricePerMin?: number;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999)
  greenbusPlatformCost?: number;

  @ApiPropertyOptional({ example: 2.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  greenbusExtraKmRate?: number;

  @ApiPropertyOptional({ example: 350 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999)
  greenbusExtraKmMaxCap?: number;

  @ApiPropertyOptional({
    example: 50,
    description: 'Greentaxi base fare (EUR)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999)
  greentaxiBaseFare?: number;

  @ApiPropertyOptional({ description: 'Leave unset for no minimum' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999)
  greentaxiMinimumFare?: number | null;

  @ApiPropertyOptional({ example: 0.3 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  greentaxiPricePerMin?: number;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999)
  greentaxiPlatformCost?: number;

  @ApiPropertyOptional({ example: 2.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  greentaxiExtraKmRate?: number;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999)
  greentaxiExtraKmMaxCap?: number;

  @ApiPropertyOptional({ example: 2.0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  door2GatePrivateSpringPricePerKm?: number;

  @ApiPropertyOptional({ example: 2.25 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  door2GatePrivateSummerPricePerKm?: number;

  @ApiPropertyOptional({ example: 2.0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  door2GatePrivateAutumnPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.9 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  door2GatePrivateWinterPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.55 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  door2GateSharedSpringPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.75 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  door2GateSharedSummerPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.55 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  door2GateSharedAutumnPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.45 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  door2GateSharedWinterPricePerKm?: number;

  @ApiPropertyOptional({
    example: 2,
    description: 'Max Greenbus vehicles bookable per calendar day',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(99)
  greenbusDailyBusCapacity?: number;
}
