import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, Max, Min } from 'class-validator';

export class UpdatePricingDto {
  @ApiPropertyOptional({ example: 1.15, description: 'EUR per km, spring (Mar–May)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  springPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.35, description: 'EUR per km, summer (Jun–Aug)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  summerPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.15, description: 'EUR per km, autumn (Sep–Nov)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  autumnPricePerKm?: number;

  @ApiPropertyOptional({ example: 1.05, description: 'EUR per km, winter (Dec–Feb)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(9999)
  winterPricePerKm?: number;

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
}
