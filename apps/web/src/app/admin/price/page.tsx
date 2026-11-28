'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePricingSettings } from '@/hooks/usePricingSettings';
import { settingsApi, type ServicePricingProfile } from '@/lib/api/settings-api';
import { toast } from '@/components/ui/toast';
import { ApiError } from '@/lib/query/query-client';
import { Bus, Car, Euro } from 'lucide-react';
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

const compactContent = 'px-0 sm:px-0';

function parseGreentaxi(form: ServiceFormState): Record<string, number | null> {
  const nums = [
    form.baseFare,
    form.pricePerMin,
    form.platformCost,
    form.extraKmRate,
    form.extraKmMaxCap,
  ].map((s) => parseFloat(s));

  if (nums.some((n) => Number.isNaN(n) || n < 0)) {
    throw new Error('Invalid Greentaxi pricing values');
  }

  const minRaw = form.minimumFare.trim();
  let minimum: number | null = null;
  if (minRaw !== '') {
    minimum = parseFloat(minRaw);
    if (Number.isNaN(minimum) || minimum < 0) {
      throw new Error('Invalid Greentaxi minimum fare');
    }
  }

  return {
    greentaxiBaseFare: nums[0],
    greentaxiMinimumFare: minimum,
    greentaxiPricePerMin: nums[1],
    greentaxiPlatformCost: nums[2],
    greentaxiExtraKmRate: nums[3],
    greentaxiExtraKmMaxCap: nums[4],
  };
}

export default function AdminPricePage() {
  const profilesQuery = usePricingProfiles();
  const queryClient = useQueryClient();
  const { data: pricing, isLoading: pricingLoading } = usePricingSettings();

  const [greentaxi, setGreentaxi] = useState<ServiceFormState>({
    baseFare: '50',
    minimumFare: '',
    pricePerMin: '0.30',
    platformCost: '10',
    extraKmRate: '2.5',
    extraKmMaxCap: '50',
  });

  useEffect(() => {
    if (!pricing) return;
    setGreentaxi(profileToForm(pricing.greentaxiPricing));
  }, [pricing]);

  const saveGreentaxi = useMutation({
    mutationFn: () => {
      const gt = parseGreentaxi(greentaxi);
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

  const handleGreentaxiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      parseGreentaxi(greentaxi);
    } catch (err) {
      toast.error(
        'Invalid values',
        err instanceof Error ? err.message : 'Check all fields',
      );
      return;
    }
    saveGreentaxi.mutate();
  };

  return (
    <div className="w-full space-y-4 pb-6">
      <div className="flex items-start gap-3 min-w-0">
        <div className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Euro className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Price</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Greenbus launch prices, booking currency, and Greentaxi rates
          </p>
        </div>
      </div>

      <Tabs defaultValue="bus" className="gap-4">
        <TabsList
          className={cn(
            'h-auto w-full sm:w-auto grid grid-cols-2 sm:inline-flex',
            'bg-muted/80 p-1 rounded-lg',
          )}
        >
          <TabsTrigger value="bus" className="gap-1.5 text-xs sm:text-sm">
            <Bus className="h-3.5 w-3.5" />
            Greenbus
          </TabsTrigger>
          <TabsTrigger value="greentaxi" className="gap-1.5 text-xs sm:text-sm">
            <Car className="h-3.5 w-3.5" />
            Greentaxi
          </TabsTrigger>
        </TabsList>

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
            <form onSubmit={handleGreentaxiSubmit} className="space-y-4 max-w-lg">
              <GreentaxiSettingsPanel
                form={greentaxi}
                currency={pricing?.currency ?? 'EUR'}
                onChange={(patch) => setGreentaxi((prev) => ({ ...prev, ...patch }))}
              />
              <Button type="submit" size="sm" disabled={saveGreentaxi.isPending}>
                {saveGreentaxi.isPending ? 'Saving…' : 'Save Greentaxi'}
              </Button>
            </form>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
