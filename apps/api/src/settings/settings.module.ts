import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuthModule } from 'src/auth/auth.module';
import { PricingSettingsService } from './pricing-settings.service';
import { GreenbusPricingService } from './greenbus-pricing.service';
import { CurrencyScheduleService } from './currency-schedule.service';
import { CurrencyScheduleCron } from './currency-schedule.cron';
import { PricingProfileService } from './pricing-profile.service';
import { SettingsPublicController } from './settings-public.controller';
import { AdminSettingsController } from './admin-settings.controller';

@Module({
  imports: [ScheduleModule.forRoot(), PrismaModule, AuthModule],
  controllers: [SettingsPublicController, AdminSettingsController],
  providers: [
    PricingSettingsService,
    GreenbusPricingService,
    CurrencyScheduleService,
    CurrencyScheduleCron,
    PricingProfileService,
  ],
  exports: [
    PricingSettingsService,
    GreenbusPricingService,
    CurrencyScheduleService,
    PricingProfileService,
  ],
})
export class SettingsModule {}
