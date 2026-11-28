import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RideMode, ServiceType } from '@prisma/client';
import { Public } from 'src/common/decorators/public.decorator';
import { PricingSettingsService } from './pricing-settings.service';
import { GreenbusPricingService } from './greenbus-pricing.service';

@ApiTags('settings')
@Controller('settings')
export class SettingsPublicController {
  constructor(
    private readonly pricing: PricingSettingsService,
    private readonly greenbusPricing: GreenbusPricingService,
  ) {}

  @Public()
  @Get('pricing')
  @ApiOperation({
    summary: 'Public seasonal price-per-km (shuttle or Door2Gate car service)',
  })
  @ApiQuery({
    name: 'departureDate',
    required: false,
    description: 'YYYY-MM-DD — season & currency (Brussels)',
  })
  @ApiQuery({
    name: 'departureTime',
    required: false,
    description: 'HH:mm Brussels — currency schedule',
  })
  @ApiQuery({
    name: 'serviceType',
    required: false,
    enum: ServiceType,
  })
  @ApiQuery({
    name: 'rideMode',
    required: false,
    enum: RideMode,
    description: 'PRIVATE or SHARED when serviceType is DOOR2GATE',
  })
  getPricing(
    @Query('departureDate') departureDate?: string,
    @Query('departureTime') departureTime?: string,
    @Query('serviceType') serviceType?: ServiceType,
    @Query('rideMode') rideMode?: RideMode,
  ) {
    if (departureDate && !/^\d{4}-\d{2}-\d{2}$/.test(departureDate)) {
      throw new BadRequestException(
        'departureDate must be in YYYY-MM-DD format',
      );
    }

    if (serviceType && !Object.values(ServiceType).includes(serviceType)) {
      throw new BadRequestException('Invalid serviceType');
    }

    if (rideMode && !Object.values(RideMode).includes(rideMode)) {
      throw new BadRequestException('Invalid rideMode');
    }

    if (serviceType === ServiceType.SHUTTLE_BUS && rideMode) {
      throw new BadRequestException(
        'rideMode applies only when serviceType is DOOR2GATE',
      );
    }

    return this.pricing.getPublicPricing({
      departureDateIso: departureDate,
      departureTime,
      serviceType,
      rideMode,
    });
  }

  @Public()
  @Get('greenbus-launch-pricing')
  @ApiOperation({
    summary: 'Greenbus V1.0 launch tariff rows (schedule-based, excl. VAT)',
  })
  getGreenbusLaunchPricing() {
    return this.greenbusPricing.listRules();
  }
}
