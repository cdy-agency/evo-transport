import { Injectable } from '@nestjs/common';
import {
  GreenbusPricingRule,
  GreenbusPricingRuleType,
  Prisma,
} from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { GreenbusPricingRuleDto } from './dto/greenbus-pricing-rule.dto';
import {
  quoteGreenbusLaunch,
  GreenbusQuoteParams,
} from './greenbus-pricing.util';

const DEFAULT_RULES: Omit<Prisma.GreenbusPricingRuleCreateInput, 'id'>[] = [
  {
    sortOrder: 1,
    label: 'Monday–Friday, 09:00–14:00',
    ruleType: GreenbusPricingRuleType.WEEKDAY_TIME_WINDOW,
    priceEur: 200,
    timeStart: '09:00',
    timeEnd: '14:00',
    maxDurationHours: 5,
    isActive: true,
  },
  {
    sortOrder: 2,
    label: 'Monday–Friday, 18:00–21:00',
    ruleType: GreenbusPricingRuleType.WEEKDAY_TIME_WINDOW,
    priceEur: 350,
    timeStart: '18:00',
    timeEnd: '21:00',
    maxDurationHours: 3,
    isActive: true,
  },
  {
    sortOrder: 3,
    label: 'Weekend short service',
    ruleType: GreenbusPricingRuleType.WEEKEND_DURATION_TIER,
    priceEur: 250,
    weekendTierHours: 2,
    isActive: true,
  },
  {
    sortOrder: 4,
    label: 'Weekend half-day',
    ruleType: GreenbusPricingRuleType.WEEKEND_DURATION_TIER,
    priceEur: 400,
    weekendTierHours: 4,
    isActive: true,
  },
  {
    sortOrder: 5,
    label: 'Weekend full day',
    ruleType: GreenbusPricingRuleType.WEEKEND_DURATION_TIER,
    priceEur: 700,
    weekendTierHours: 8,
    isActive: true,
  },
  {
    sortOrder: 6,
    label: 'Authorized weekend overtime (per started hour)',
    ruleType: GreenbusPricingRuleType.WEEKEND_OVERTIME,
    priceEur: 100,
    isActive: true,
  },
];

@Injectable()
export class GreenbusPricingService {
  constructor(private readonly prisma: PrismaService) {}

  private toDto(rule: GreenbusPricingRule) {
    return {
      id: rule.id,
      sortOrder: rule.sortOrder,
      label: rule.label,
      ruleType: rule.ruleType,
      priceEur: Number(rule.priceEur),
      timeStart: rule.timeStart,
      timeEnd: rule.timeEnd,
      maxDurationHours:
        rule.maxDurationHours != null ? Number(rule.maxDurationHours) : null,
      weekendTierHours:
        rule.weekendTierHours != null ? Number(rule.weekendTierHours) : null,
      isActive: rule.isActive,
    };
  }

  private async resolveProfileId(profileId?: string): Promise<string | null> {
    if (profileId) return profileId;
    const active = await this.prisma.pricingConfigProfile.findFirst({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    return active?.id ?? null;
  }

  private async maybeSeedDefaultRules(profileId: string): Promise<void> {
    const profile = await this.prisma.pricingConfigProfile.findUnique({
      where: { id: profileId },
    });
    if (!profile) return;

    const count = await this.prisma.greenbusPricingRule.count({
      where: { profileId },
    });
    if (count > 0) return;
    if (profile.greenbusTariffsSeededAt != null) return;

    for (const data of DEFAULT_RULES) {
      const {
        sortOrder,
        label,
        ruleType,
        priceEur,
        timeStart,
        timeEnd,
        maxDurationHours,
        weekendTierHours,
        isActive,
      } = data;
      await this.prisma.greenbusPricingRule.create({
        data: {
          profileId,
          sortOrder,
          label,
          ruleType,
          priceEur,
          timeStart: timeStart ?? null,
          timeEnd: timeEnd ?? null,
          maxDurationHours: maxDurationHours ?? null,
          weekendTierHours: weekendTierHours ?? null,
          isActive: isActive ?? true,
        },
      });
    }

    await this.prisma.pricingConfigProfile.update({
      where: { id: profileId },
      data: { greenbusTariffsSeededAt: new Date() },
    });
  }

  private async fetchRulesForProfile(profileId: string) {
    const rows = await this.prisma.greenbusPricingRule.findMany({
      where: { profileId },
      orderBy: { sortOrder: 'asc' },
    });
    return rows.map((r) => this.toDto(r));
  }

  async listRules(
    profileId?: string,
  ): Promise<ReturnType<typeof this.toDto>[]> {
    const pid = await this.resolveProfileId(profileId);
    if (!pid) return [];
    await this.maybeSeedDefaultRules(pid);
    return this.fetchRulesForProfile(pid);
  }

  async replaceRules(
    rules: GreenbusPricingRuleDto[],
    profileId?: string,
  ): Promise<ReturnType<typeof this.toDto>[]> {
    const pid = await this.resolveProfileId(profileId);
    if (!pid) {
      throw new Error('No active pricing profile');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.greenbusPricingRule.deleteMany({ where: { profileId: pid } });
      for (let i = 0; i < rules.length; i++) {
        const dto = rules[i];
        await tx.greenbusPricingRule.create({
          data: {
            profileId: pid,
            sortOrder: dto.sortOrder ?? i,
            label: dto.label,
            ruleType: dto.ruleType,
            priceEur: dto.priceEur,
            timeStart: dto.timeStart ?? null,
            timeEnd: dto.timeEnd ?? null,
            maxDurationHours: dto.maxDurationHours ?? null,
            weekendTierHours: dto.weekendTierHours ?? null,
            isActive: dto.isActive ?? true,
          },
        });
      }
      await tx.pricingConfigProfile.update({
        where: { id: pid },
        data: { greenbusTariffsSeededAt: new Date() },
      });
    });
    return this.fetchRulesForProfile(pid);
  }

  async quote(
    params: GreenbusQuoteParams,
  ): Promise<{ price: number; matchedLabel: string | null } | null> {
    const pid = await this.resolveProfileId();
    const rules = await this.prisma.greenbusPricingRule.findMany({
      where: {
        isActive: true,
        ...(pid ? { profileId: pid } : {}),
      },
      orderBy: { sortOrder: 'asc' },
    });
    return quoteGreenbusLaunch(rules, params);
  }
}
