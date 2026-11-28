import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from 'src/common/guards/auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { PricingSettingsService } from './pricing-settings.service';
import { UpdatePricingDto } from './dto/update-pricing.dto';
import { GreenbusPricingService } from './greenbus-pricing.service';
import { ReplaceGreenbusPricingDto } from './dto/greenbus-pricing-rule.dto';
import { ReplaceCurrencyScheduleDto } from './dto/currency-schedule.dto';
import { CurrencyScheduleService } from './currency-schedule.service';
import { PricingProfileService } from './pricing-profile.service';
import { UpsertPricingProfileDto } from './dto/pricing-profile.dto';

@ApiTags('admin/settings')
@Controller('admin/settings')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth('JWT-auth')
export class AdminSettingsController {
  constructor(
    private readonly pricing: PricingSettingsService,
    private readonly greenbusPricing: GreenbusPricingService,
    private readonly currencySchedule: CurrencyScheduleService,
    private readonly pricingProfiles: PricingProfileService,
  ) {}

  @Patch('pricing')
  @ApiOperation({ summary: 'Update Greentaxi distance pricing (admin)' })
  updatePricing(@Body() dto: UpdatePricingDto) {
    return this.pricing.updatePricing(dto);
  }

  @Get('greenbus-launch-pricing')
  @ApiOperation({ summary: 'List Greenbus V1.0 launch tariffs' })
  getGreenbusLaunchPricing(@Query('profileId') profileId?: string) {
    return this.greenbusPricing.listRules(profileId);
  }

  @Put('greenbus-launch-pricing')
  @ApiOperation({ summary: 'Replace all Greenbus V1.0 launch tariffs' })
  replaceGreenbusLaunchPricing(@Body() dto: ReplaceGreenbusPricingDto) {
    return this.greenbusPricing.replaceRules(dto.rules, dto.profileId);
  }

  @Get('currency-schedule')
  @ApiOperation({
    summary: 'Hour-based display currency schedule (default EUR)',
  })
  getCurrencySchedule() {
    return this.currencySchedule.getConfig();
  }

  @Put('currency-schedule')
  @ApiOperation({
    summary: 'Replace currency schedule and optional auto-sync toggle',
  })
  replaceCurrencySchedule(@Body() dto: ReplaceCurrencyScheduleDto) {
    return this.currencySchedule.replaceConfig(dto);
  }

  @Post('currency-schedule/apply')
  @ApiOperation({ summary: 'Run currency schedule sync immediately' })
  applyCurrencySchedule() {
    return this.currencySchedule
      .applyScheduledCurrency()
      .then(() => this.currencySchedule.getConfig());
  }

  @Get('pricing-profiles')
  @ApiOperation({ summary: 'List configuration buckets (pricing profiles)' })
  listPricingProfiles() {
    return this.pricingProfiles.listProfiles();
  }

  @Post('pricing-profiles')
  @ApiOperation({ summary: 'Create a new configuration bucket' })
  createPricingProfile(@Body() dto: UpsertPricingProfileDto) {
    return this.pricingProfiles.createProfile(dto);
  }

  @Put('pricing-profiles/:id')
  @ApiOperation({ summary: 'Update profile name, timezone, and time slots' })
  updatePricingProfile(
    @Param('id') id: string,
    @Body() dto: UpsertPricingProfileDto,
  ) {
    return this.pricingProfiles.updateProfile(id, dto);
  }

  @Post('pricing-profiles/:id/activate')
  @ApiOperation({
    summary: 'Set profile as active for bookings and currency sync',
  })
  activatePricingProfile(@Param('id') id: string) {
    return this.pricingProfiles.activateProfile(id);
  }

  @Delete('pricing-profiles/:id')
  @ApiOperation({ summary: 'Delete an inactive profile' })
  deletePricingProfile(@Param('id') id: string) {
    return this.pricingProfiles.deleteProfile(id);
  }

  @Patch('pricing-profiles/automation')
  @ApiOperation({ summary: 'Enable/disable cron currency sync' })
  setProfileAutomation(@Body() body: { currencyAutoEnabled: boolean }) {
    return this.pricingProfiles.setAutomation(body.currencyAutoEnabled);
  }
}
