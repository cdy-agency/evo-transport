import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Currency } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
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

export class CurrencyScheduleRuleDto {
  @ApiPropertyOptional({ example: 'Business hours' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  label?: string;

  @ApiProperty({ example: 8, description: 'Inclusive start hour 0–23' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(23)
  hourStart!: number;

  @ApiProperty({
    example: 18,
    description: 'Exclusive end hour 0–23 (can be < start for overnight)',
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(24)
  hourEnd!: number;

  @ApiProperty({ enum: Currency, default: Currency.EUR })
  @IsEnum(Currency)
  currency!: Currency;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ReplaceCurrencyScheduleDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  currencyAutoEnabled?: boolean;

  @ApiPropertyOptional({ example: 'Europe/Brussels' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  currencyTimezone?: string;

  @ApiPropertyOptional({
    enum: Currency,
    description: 'Used when no rule matches (default EUR)',
  })
  @IsOptional()
  @IsEnum(Currency)
  fallbackCurrency?: Currency;

  @ApiProperty({ type: [CurrencyScheduleRuleDto] })
  @IsArray()
  @ArrayMinSize(0)
  @ValidateNested({ each: true })
  @Type(() => CurrencyScheduleRuleDto)
  rules!: CurrencyScheduleRuleDto[];
}
