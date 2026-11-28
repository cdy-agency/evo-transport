import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Currency, Prisma, PricingConfigProfile } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { PricingSettingsService } from './pricing-settings.service';
import {
  localHourInTimezone,
  resolveCurrencyFromSchedule,
} from './currency-schedule.util';
import {
  PricingConfigSlotDto,
  UpsertPricingProfileDto,
} from './dto/pricing-profile.dto';

const SINGLETON_ID = 'default';
const DEFAULT_PROFILE_ID = 'profile_normal_day';

@Injectable()
export class PricingProfileService {
  private readonly logger = new Logger(PricingProfileService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: PricingSettingsService,
  ) {}

  async getActiveProfile(): Promise<PricingConfigProfile | null> {
    return this.prisma.pricingConfigProfile.findFirst({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async ensureDefaults(): Promise<void> {
    const count = await this.prisma.pricingConfigProfile.count();
    if (count > 0) return;

    await this.prisma.pricingConfigProfile.create({
      data: {
        id: DEFAULT_PROFILE_ID,
        name: 'Normal day',
        description: 'Default configuration bucket',
        sortOrder: 0,
        isActive: true,
        timezone: 'Europe/Brussels',
        slots: {
          create: [
            {
              sortOrder: 0,
              label: 'All day',
              hourStart: 0,
              hourEnd: 24,
              currency: Currency.EUR,
              daysOfWeek: [],
              isActive: true,
            },
          ],
        },
      },
    });
  }

  async listProfiles() {
    await this.pricing.ensureDefaults();
    await this.ensureDefaults();

    const row = await this.prisma.pricingSettings.findUniqueOrThrow({
      where: { id: SINGLETON_ID },
    });

    const profiles = await this.prisma.pricingConfigProfile.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        slots: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { greenbusRules: true } },
      },
    });

    const active = profiles.find((p) => p.isActive) ?? profiles[0] ?? null;
    const tz = active?.timezone ?? 'Europe/Brussels';
    const now = new Date();
    const activeSlots = active?.slots ?? [];

    return {
      currencyAutoEnabled: row.currencyAutoEnabled,
      fallbackCurrency: Currency.EUR,
      activeCurrency: row.currency,
      activeProfileId: active?.id ?? null,
      resolvedForLocalHour: localHourInTimezone(now, tz),
      nextCronNote:
        'When automatic sync is on, the active profile drives currency every 15 minutes.',
      profiles: profiles.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        sortOrder: p.sortOrder,
        isActive: p.isActive,
        timezone: p.timezone,
        greenbusRuleCount: p._count.greenbusRules,
        slots: p.slots.map((s) => ({
          id: s.id,
          sortOrder: s.sortOrder,
          label: s.label,
          hourStart: s.hourStart,
          hourEnd: s.hourEnd,
          currency: s.currency,
          daysOfWeek: s.daysOfWeek,
          isActive: s.isActive,
        })),
      })),
    };
  }

  async createProfile(dto: UpsertPricingProfileDto) {
    const created = await this.prisma.pricingConfigProfile.create({
      data: {
        name: dto.name.trim(),
        description: dto.description?.trim() ?? '',
        timezone: dto.timezone ?? 'Europe/Brussels',
        sortOrder:
          dto.sortOrder ?? (await this.prisma.pricingConfigProfile.count()),
        isActive: false,
        slots: {
          create: (dto.slots ?? []).map((s, i) => this.slotCreate(s, i)),
        },
      },
    });
    return this.listProfiles().then((r) => ({
      ...r,
      createdId: created.id,
    }));
  }

  async updateProfile(profileId: string, dto: UpsertPricingProfileDto) {
    const exists = await this.prisma.pricingConfigProfile.findUnique({
      where: { id: profileId },
    });
    if (!exists) throw new NotFoundException('Profile not found');

    await this.prisma.$transaction(async (tx) => {
      await tx.pricingConfigProfile.update({
        where: { id: profileId },
        data: {
          name: dto.name.trim(),
          description: dto.description?.trim() ?? '',
          timezone: dto.timezone ?? exists.timezone,
        },
      });
      await tx.pricingConfigSlot.deleteMany({ where: { profileId } });
      for (let i = 0; i < (dto.slots ?? []).length; i++) {
        await tx.pricingConfigSlot.create({
          data: {
            profileId,
            ...this.slotCreate(dto.slots![i], i),
          },
        });
      }
    });

    const active = await this.getActiveProfile();
    if (active?.id === profileId) {
      await this.applyScheduledCurrency();
    }
    return this.listProfiles();
  }

  async activateProfile(profileId: string) {
    const profile = await this.prisma.pricingConfigProfile.findUnique({
      where: { id: profileId },
    });
    if (!profile) throw new NotFoundException('Profile not found');

    await this.prisma.$transaction([
      this.prisma.pricingConfigProfile.updateMany({
        data: { isActive: false },
      }),
      this.prisma.pricingConfigProfile.update({
        where: { id: profileId },
        data: { isActive: true },
      }),
    ]);

    await this.applyScheduledCurrency();
    return this.listProfiles();
  }

  async deleteProfile(profileId: string) {
    const profile = await this.prisma.pricingConfigProfile.findUnique({
      where: { id: profileId },
    });
    if (!profile) throw new NotFoundException('Profile not found');
    if (profile.isActive) {
      throw new BadRequestException(
        'Cannot delete the active profile. Activate another one first.',
      );
    }
    await this.prisma.pricingConfigProfile.delete({ where: { id: profileId } });
    return this.listProfiles();
  }

  private slotCreate(
    slot: PricingConfigSlotDto,
    sortOrder: number,
  ): Prisma.PricingConfigSlotCreateWithoutProfileInput {
    return {
      sortOrder,
      label: slot.label?.trim() || `Slot ${sortOrder + 1}`,
      hourStart: slot.hourStart,
      hourEnd: slot.hourEnd,
      currency: slot.currency,
      daysOfWeek: slot.daysOfWeek ?? [],
      isActive: slot.isActive ?? true,
    };
  }

  async applyScheduledCurrency(): Promise<void> {
    const row = await this.prisma.pricingSettings.findUnique({
      where: { id: SINGLETON_ID },
    });
    if (!row?.currencyAutoEnabled) return;

    const active = await this.getActiveProfile();
    if (!active) return;

    const slots = await this.prisma.pricingConfigSlot.findMany({
      where: { profileId: active.id, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    const resolved = resolveCurrencyFromSchedule(
      slots,
      new Date(),
      active.timezone,
      Currency.EUR,
    );

    if (resolved === row.currency) return;

    await this.prisma.pricingSettings.update({
      where: { id: SINGLETON_ID },
      data: { currency: resolved },
    });
    this.logger.log(
      `Currency → ${resolved} (profile "${active.name}", tz ${active.timezone})`,
    );
  }

  /** Booking: resolve display currency for a departure instant in the active profile. */
  async setAutomation(currencyAutoEnabled: boolean) {
    await this.pricing.ensureDefaults();
    await this.prisma.pricingSettings.update({
      where: { id: SINGLETON_ID },
      data: { currencyAutoEnabled },
    });
    if (currencyAutoEnabled) {
      await this.applyScheduledCurrency();
    }
    return this.listProfiles();
  }

  async resolveCurrencyForBooking(departure: Date): Promise<Currency> {
    const active = await this.getActiveProfile();
    if (!active) return Currency.EUR;

    const slots = await this.prisma.pricingConfigSlot.findMany({
      where: { profileId: active.id, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    return resolveCurrencyFromSchedule(
      slots,
      departure,
      active.timezone,
      Currency.EUR,
    );
  }
}
