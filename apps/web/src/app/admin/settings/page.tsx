'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth/auth-context';
import { useUpdateProfile } from '@/lib/auth/auth-queries';
import { usePricingSettings } from '@/hooks/usePricingSettings';
import { settingsApi, type ServicePricingProfile } from '@/lib/api/settings-api';
import { toast } from '@/components/ui/toast';
import type { Currency } from '@/types/enum';
import type { LanguageCode } from '@/types/auth.types';
import { ApiError } from '@/lib/query/query-client';
import { Bus, Car, Settings2, User } from 'lucide-react';
import { SettingsInlineProfileForm } from '@/components/admin/SettingsInlineProfileForm';
import { usePricingProfiles } from '@/hooks/usePricingProfiles';
import { GreentaxiSettingsPanel } from '@/components/admin/GreentaxiSettingsPanel';
import { BusPricingSettingsPanel } from '@/components/admin/BusPricingSettingsPanel';
import { cn } from '@/utils/utils';

type ServiceFormState = {
  baseFare: string;
  minimumFare: string;
  pricePerMin: string;
  platformCost: string;
  extraKmRate: string;
  extraKmMaxCap: string;
};

function profileToForm(p: ServicePricingProfile): ServiceFormState {
  return {
    baseFare: String(p.baseFare),
    minimumFare: p.minimumFare == null ? '' : String(p.minimumFare),
    pricePerMin: String(p.pricePerMin),
    platformCost: String(p.platformCost),
    extraKmRate: String(p.extraKmRate),
    extraKmMaxCap: String(p.extraKmMaxCap),
  };
}

const compactContent = 'px-4 py-4 sm:px-5';

function parseForm(
  form: ServiceFormState,
  prefix: 'greenbus' | 'greentaxi',
): Record<string, number | null> {
  const nums = [
    form.baseFare,
    form.pricePerMin,
    form.platformCost,
    form.extraKmRate,
    form.extraKmMaxCap,
  ].map((s) => parseFloat(s));

  if (nums.some((n) => Number.isNaN(n) || n < 0)) {
    throw new Error(`Invalid ${prefix} pricing values`);
  }

  const minRaw = form.minimumFare.trim();
  let minimum: number | null = null;
  if (minRaw !== '') {
    minimum = parseFloat(minRaw);
    if (Number.isNaN(minimum) || minimum < 0) {
      throw new Error(`Invalid ${prefix} minimum fare`);
    }
  }

  return {
    [`${prefix}BaseFare`]: nums[0],
    [`${prefix}MinimumFare`]: minimum,
    [`${prefix}PricePerMin`]: nums[1],
    [`${prefix}PlatformCost`]: nums[2],
    [`${prefix}ExtraKmRate`]: nums[3],
    [`${prefix}ExtraKmMaxCap`]: nums[4],
  };
}

export default function AdminSettingsPage() {
  const profilesQuery = usePricingProfiles();
  const { user, loading: authLoading } = useAuth();
  const updateProfile = useUpdateProfile();
  const queryClient = useQueryClient();
  const { data: pricing, isLoading: pricingLoading } = usePricingSettings();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>('EN');
  const [greentaxi, setGreentaxi] = useState<ServiceFormState>({
    baseFare: '50',
    minimumFare: '',
    pricePerMin: '0.30',
    platformCost: '10',
    extraKmRate: '2.5',
    extraKmMaxCap: '50',
  });

  useEffect(() => {
    if (!user) return;
    setFirstName(user.firstName ?? '');
    setLastName(user.lastName ?? '');
    setPhone(user.phone ?? '');
    if (user.preferredLanguage)
      setPreferredLanguage(user.preferredLanguage as LanguageCode);
  }, [user]);

  useEffect(() => {
    if (!pricing) return;
    setGreentaxi(profileToForm(pricing.greentaxiPricing));
  }, [pricing]);

  const savePricing = useMutation({
    mutationFn: () => {
      const gt = parseForm(greentaxi, 'greentaxi');
      return settingsApi.updateServicePricing({
        greenbusBaseFare: pricing?.greenbusPricing.baseFare ?? 350,
        greenbusMinimumFare: pricing?.greenbusPricing.minimumFare ?? null,
        greenbusPricePerMin: pricing?.greenbusPricing.pricePerMin ?? 0.3,
        greenbusPlatformCost: pricing?.greenbusPricing.platformCost ?? 50,
        greenbusExtraKmRate: pricing?.greenbusPricing.extraKmRate ?? 2.5,
        greenbusExtraKmMaxCap: pricing?.greenbusPricing.extraKmMaxCap ?? 350,
        greentaxiBaseFare: gt.greentaxiBaseFare as number,
        greentaxiMinimumFare: gt.greentaxiMinimumFare as number | null,
        greentaxiPricePerMin: gt.greentaxiPricePerMin as number,
        greentaxiPlatformCost: gt.greentaxiPlatformCost as number,
        greentaxiExtraKmRate: gt.greentaxiExtraKmRate as number,
        greentaxiExtraKmMaxCap: gt.greentaxiExtraKmMaxCap as number,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings', 'pricing'] });
      toast.success('Greentaxi saved', 'Door-to-gate rates updated.');
    },
    onError: (e: ApiError) => {
      toast.error('Could not save pricing', e.message);
    },
  });

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile.mutate({
      firstName: firstName.trim() || undefined,
      lastName: lastName.trim() || undefined,
      phone: phone.trim() || undefined,
      preferredLanguage,
      preferredCurrency: (user?.preferredCurrency as Currency) ?? 'EUR',
    });
  };

  const handlePricingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      parseForm(greentaxi, 'greentaxi');
    } catch (err) {
      toast.error(
        'Invalid values',
        err instanceof Error ? err.message : 'Check all fields',
      );
      return;
    }
    savePricing.mutate();
  };

  if (authLoading) {
    return (
      <div className="flex justify-center py-16">
        <p className="animate-spin rounded-full h-9 w-9 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-4 pb-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Settings2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Settings</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              Your account, Greenbus booking, and Greentaxi
            </p>
          </div>
        </div>
        <Badge variant="outline" className="w-fit shrink-0 text-xs font-normal">
          {user?.email}
        </Badge>
      </div>

      <Tabs defaultValue="bus" className="gap-4">
        <TabsList
          className={cn(
            'h-auto w-full sm:w-auto grid grid-cols-3 sm:inline-flex',
            'bg-muted/80 p-1 rounded-lg',
          )}
        >
          <TabsTrigger value="profile" className="gap-1.5 text-xs sm:text-sm">
            <User className="h-3.5 w-3.5" />
            Account
          </TabsTrigger>
          <TabsTrigger value="bus" className="gap-1.5 text-xs sm:text-sm">
            <Bus className="h-3.5 w-3.5" />
            Bus &amp; booking
          </TabsTrigger>
          <TabsTrigger value="greentaxi" className="gap-1.5 text-xs sm:text-sm">
            <Car className="h-3.5 w-3.5" />
            Greentaxi
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-0">
          <SettingsInlineProfileForm
            email={user?.email ?? ''}
            firstName={firstName}
            lastName={lastName}
            phone={phone}
            preferredLanguage={preferredLanguage}
            onFirstName={setFirstName}
            onLastName={setLastName}
            onPhone={setPhone}
            onLanguage={setPreferredLanguage}
            onSubmit={handleProfileSubmit}
            isPending={updateProfile.isPending}
          />
        </TabsContent>

        <TabsContent value="bus" className="mt-0" forceMount>
          <div className={compactContent}>
            <BusPricingSettingsPanel
              config={profilesQuery.data}
              loadingProfiles={profilesQuery.isLoading && !profilesQuery.data}
            />
          </div>
        </TabsContent>

        <TabsContent value="greentaxi" className="mt-0">
          {pricingLoading && !pricing ? (
            <p className="text-sm text-muted-foreground py-6">Loading rates…</p>
          ) : (
            <form onSubmit={handlePricingSubmit} className="space-y-4 max-w-lg">
              <GreentaxiSettingsPanel
                form={greentaxi}
                currency={pricing?.currency ?? 'EUR'}
                onChange={(patch) => setGreentaxi((prev) => ({ ...prev, ...patch }))}
              />
              <Button type="submit" size="sm" disabled={savePricing.isPending}>
                {savePricing.isPending ? 'Saving…' : 'Save Greentaxi'}
              </Button>
            </form>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
