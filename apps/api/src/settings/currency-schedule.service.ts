import { Injectable } from '@nestjs/common';
import { PricingSettingsService } from './pricing-settings.service';
import { PricingProfileService } from './pricing-profile.service';
import { ReplaceCurrencyScheduleDto } from './dto/currency-schedule.dto';
import { Currency, Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

const SINGLETON_ID = 'default';

/** Legacy currency-schedule API — backed by the active pricing profile. */
@Injectable()
export class CurrencyScheduleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: PricingSettingsService,
    private readonly profiles: PricingProfileService,
  ) {}

  async getConfig() {
    return this.profiles.listProfiles();
  }

  async replaceConfig(dto: ReplaceCurrencyScheduleDto) {
    await this.pricing.ensureDefaults();
    const active = await this.profiles.getActiveProfile();
    if (!active) {
      await this.profiles.ensureDefaults();
    }
    const profile =
      (await this.profiles.getActiveProfile()) ??
      (await this.prisma.pricingConfigProfile.findFirst());

    if (!profile) {
      throw new Error('No pricing profile');
    }

    await this.prisma.$transaction(async (tx) => {
      const pricingData: Prisma.PricingSettingsUpdateInput = {};
      if (dto.currencyAutoEnabled !== undefined) {
        pricingData.currencyAutoEnabled = dto.currencyAutoEnabled;
      }
      if (dto.currencyTimezone !== undefined) {
        await tx.pricingConfigProfile.update({
          where: { id: profile.id },
          data: { timezone: dto.currencyTimezone },
        });
      }
      if (Object.keys(pricingData).length > 0) {
        await tx.pricingSettings.update({
          where: { id: SINGLETON_ID },
          data: pricingData,
        });
      }

      await tx.pricingConfigSlot.deleteMany({
        where: { profileId: profile.id },
      });
      for (let i = 0; i < dto.rules.length; i++) {
        const rule = dto.rules[i];
        await tx.pricingConfigSlot.create({
          data: {
            profileId: profile.id,
            sortOrder: i,
            label: rule.label?.trim() || `Slot ${i + 1}`,
            hourStart: rule.hourStart,
            hourEnd: rule.hourEnd,
            currency: rule.currency as Currency,
            daysOfWeek: [],
            isActive: rule.isActive ?? true,
          },
        });
      }
    });

    await this.profiles.applyScheduledCurrency();
    return this.profiles.listProfiles();
  }

  async applyScheduledCurrency(): Promise<void> {
    await this.profiles.applyScheduledCurrency();
  }
}
