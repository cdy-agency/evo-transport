import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Currency } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class PricingConfigSlotDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  label?: string;

  @ApiProperty({ minimum: 0, maximum: 23 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(23)
  hourStart!: number;

  @ApiProperty({ minimum: 0, maximum: 24 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(24)
  hourEnd!: number;

  @ApiProperty({ enum: Currency, default: Currency.EUR })
  @IsEnum(Currency)
  currency!: Currency;

  @ApiPropertyOptional({
    description: '0=Sun…6=Sat; empty = every day',
    type: [Number],
  })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  daysOfWeek?: number[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpsertPricingProfileDto {
  @ApiProperty({ example: 'Normal day' })
  @IsString()
  @MaxLength(80)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;

  @ApiPropertyOptional({ example: 'Europe/Brussels' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sortOrder?: number;

  @ApiProperty({ type: [PricingConfigSlotDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PricingConfigSlotDto)
  slots!: PricingConfigSlotDto[];
}

export class PricingConfigProfileDto {
  @ApiProperty()
  @IsString()
  name!: string;
}
