import {
  IsEmail,
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  Min,
  Max,
  Matches,
  ValidateNested,
  IsArray,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TripType, Currency, ServiceType, RideMode } from '@prisma/client';
import { PassengerType, AssistanceType } from 'src/types/passenger.types';

export class PassengerDetailDto {
  @ApiProperty({ enum: PassengerType, example: PassengerType.ADULT })
  @IsEnum(PassengerType)
  type: PassengerType;

  @ApiPropertyOptional({ example: 'John Doe' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  requiresAssistance: boolean;

  @ApiPropertyOptional({ enum: AssistanceType })
  @IsOptional()
  @IsEnum(AssistanceType)
  assistanceType?: AssistanceType;

  @ApiPropertyOptional({ example: 'Needs aisle seat' })
  @IsOptional()
  @IsString()
  specialNeeds?: string;

  @ApiPropertyOptional({ example: 'window' })
  @IsOptional()
  @IsString()
  seatPreference?: string;

  @ApiPropertyOptional({ example: 'vegetarian' })
  @IsOptional()
  @IsString()
  mealPreference?: string;
}

export class CreateBookingDto {
  @ApiPropertyOptional({ example: 'guest@example.com' })
  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  guestEmail?: string;

  @ApiPropertyOptional({ example: 'John Doe' })
  @IsOptional()
  @IsString()
  guestName?: string;

  @ApiProperty({
    example: '+250788123456',
    description: 'Phone number (required for contact)',
  })
  @IsString()
  guestPhone: string;

  @ApiProperty({ enum: TripType, example: TripType.ONE_WAY })
  @IsEnum(TripType)
  tripType: TripType;

  @ApiPropertyOptional({
    enum: ServiceType,
    default: ServiceType.SHUTTLE_BUS,
    description: 'Shuttle bus or Door2Gate car service',
  })
  @IsOptional()
  @IsEnum(ServiceType)
  serviceType?: ServiceType;

  @ApiPropertyOptional({
    enum: RideMode,
    description: 'Required when serviceType is DOOR2GATE',
  })
  @IsOptional()
  @IsEnum(RideMode)
  rideMode?: RideMode;

  @ApiProperty({ example: 'Kigali International Airport' })
  @IsString()
  fromLocation: string;

  @ApiProperty({ example: 'Musanze' })
  @IsString()
  toLocation: string;

  @ApiPropertyOptional({ example: 'KGL' })
  @IsOptional()
  @IsString()
  fromCode?: string;

  @IsOptional()
  @IsString()
  distance?: string;

  @ApiPropertyOptional({ example: 'When distance is ggreater than 400KM' })
  @IsOptional()
  @IsString()
  message?: string;

  @ApiPropertyOptional({ example: 'MZN' })
  @IsOptional()
  @IsString()
  toCode?: string;

  @ApiPropertyOptional({ example: 'Kigali' })
  @IsOptional()
  @IsString()
  fromCity?: string;

  @ApiPropertyOptional({ example: 'Musanze' })
  @IsOptional()
  @IsString()
  toCity?: string;

  @ApiPropertyOptional({ example: -1.9441 })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  @Type(() => Number)
  fromLatitude?: number;

  @ApiPropertyOptional({ example: 30.0619 })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  @Type(() => Number)
  fromLongitude?: number;

  @ApiPropertyOptional({ example: -1.9441 })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  @Type(() => Number)
  toLatitude?: number;

  @ApiPropertyOptional({ example: 30.0619 })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  @Type(() => Number)
  toLongitude?: number;

  @ApiProperty({ example: '2025-03-15' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'departureDate must be in YYYY-MM-DD format',
  })
  departureDate: string;

  @ApiPropertyOptional({ example: '2025-03-20' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'returnDate must be in YYYY-MM-DD format',
  })
  returnDate?: string;

  @ApiProperty({ example: '09:00' })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Invalid time format. Use HH:MM',
  })
  departureTime: string;

  @ApiPropertyOptional({ example: '17:00' })
  @IsOptional()
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Invalid time format. Use HH:MM',
  })
  returnTime?: string;

  @ApiProperty({
    type: [PassengerDetailDto],
    description: 'Detailed passenger information',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PassengerDetailDto)
  passengerDetails: PassengerDetailDto[];

  @ApiProperty({ example: 45000 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  price: number;

  @ApiPropertyOptional({ enum: Currency, default: Currency.RWF })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;

  @ApiPropertyOptional({ description: 'Greenbus admin tariff row id' })
  @IsOptional()
  @IsString()
  greenbusPricingRuleId?: string;

  @ApiPropertyOptional({ description: 'Booked bus service hours' })
  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(48)
  @Type(() => Number)
  bookedServiceHours?: number;

  @ApiPropertyOptional({ description: 'Selected package label' })
  @IsOptional()
  @IsString()
  pricingPackageLabel?: string;
}
