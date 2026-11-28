import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PricingProfileService } from './pricing-profile.service';

@Injectable()
export class CurrencyScheduleCron {
  constructor(private readonly profiles: PricingProfileService) {}

  /** Sync display currency from the active profile every 15 minutes. */
  @Cron('0 */15 * * * *')
  async handleCurrencySchedule(): Promise<void> {
    await this.profiles.applyScheduledCurrency();
  }
}
