import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { GreenbusPricingRuleType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class GreenbusPricingRuleDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder: number;

  @ApiProperty({ example: 'Monday–Friday, 09:00–14:00' })
  @IsString()
  label: string;

  @ApiProperty({ enum: GreenbusPricingRuleType })
  @IsEnum(GreenbusPricingRuleType)
  ruleType: GreenbusPricingRuleType;

  @ApiProperty({ example: 200, description: 'EUR excl. VAT' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999)
  priceEur: number;

  @ApiPropertyOptional({ example: '09:00' })
  @IsOptional()
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
  timeStart?: string;

  @ApiPropertyOptional({ example: '14:00' })
  @IsOptional()
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
  timeEnd?: string;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  maxDurationHours?: number;

  @ApiPropertyOptional({
    example: 2,
    description: 'Weekend package cap (hours)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  weekendTierHours?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ReplaceGreenbusPricingDto {
  @ApiPropertyOptional({
    description: 'Profile bucket; defaults to the active profile',
  })
  @IsOptional()
  @IsString()
  profileId?: string;

  @ApiProperty({ type: [GreenbusPricingRuleDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GreenbusPricingRuleDto)
  rules: GreenbusPricingRuleDto[];
}
