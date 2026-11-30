'use client';

import { useRef, useState } from 'react';
import { Bus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { PricingProfilesConfig } from '@/lib/api/settings-api';
import { toast } from '@/components/ui/toast';
import {
  BookingCurrencySimple,
  type BookingCurrencyHandle,
} from '@/components/admin/BookingCurrencySimple';
import {
  GreenbusPricingSimpleEditor,
  type GreenbusPricingSimpleHandle,
} from '@/components/admin/GreenbusPricingSimpleEditor';
import {
  GreenbusFleetCapacityEditor,
  type GreenbusFleetCapacityHandle,
} from '@/components/admin/GreenbusFleetCapacityEditor';

type Props = {
  config: PricingProfilesConfig | undefined;
  loadingProfiles: boolean;
};

export function BusPricingSettingsPanel({ config, loadingProfiles }: Props) {
  const currencyRef = useRef<BookingCurrencyHandle>(null);
  const fleetRef = useRef<GreenbusFleetCapacityHandle>(null);
  const busRef = useRef<GreenbusPricingSimpleHandle>(null);
  const [currencyDirty, setCurrencyDirty] = useState(false);
  const [fleetDirty, setFleetDirty] = useState(false);
  const [busDirty, setBusDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const profileId = config?.activeProfileId ?? undefined;
  const anyDirty = currencyDirty || fleetDirty || busDirty;

  const saveAll = async () => {
    setSaving(true);
    try {
      const okCurrency = await currencyRef.current?.saveIfDirty();
      const okFleet = await fleetRef.current?.saveIfDirty();
      const okBus = await busRef.current?.saveIfDirty();
      if (okCurrency !== false && okFleet !== false && okBus !== false) {
        toast.success(
          'Bus & booking saved',
          'Currency, fleet capacity, and Greenbus prices are updated.',
        );
      }
    } finally {
      setSaving(false);
    }
  };

  if (loadingProfiles && !config) {
    return <p className="text-sm text-muted-foreground py-6">Loading settings…</p>;
  }

  return (
    <div className="space-y-8 max-w-3xl pb-20">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Bus className="h-5 w-5 text-[hsl(89_43%_55%)]" />
          <h2 className="text-lg font-semibold">Bus & booking</h2>
          <Badge variant="outline" className="text-xs font-normal">
            Greenbus launch V1
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Two separate things live here:{' '}
          <strong className="text-foreground">which currency</strong> customers see when
          booking, and{' '}
          <strong className="text-foreground">how much a Greenbus trip costs</strong> on
          weekdays vs weekends. You only need{' '}
          <strong className="text-foreground">one Save</strong> at the bottom.
        </p>
      </header>

      <section className="space-y-2">
        <h3 className="text-sm font-medium text-foreground">① Booking currency</h3>
        <BookingCurrencySimple
          ref={currencyRef}
          config={config}
          onDirtyChange={setCurrencyDirty}
        />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-medium text-foreground">② Fleet capacity</h3>
        <GreenbusFleetCapacityEditor ref={fleetRef} onDirtyChange={setFleetDirty} />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-medium text-foreground">
          ③ Greenbus prices (excl. VAT)
        </h3>
        <GreenbusPricingSimpleEditor
          ref={busRef}
          profileId={profileId}
          onDirtyChange={setBusDirty}
        />
      </section>

      <div className="fixed bottom-0 left-0 right-0 z-20 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:static md:border-0 md:bg-transparent md:backdrop-blur-none">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 md:px-0 md:py-0">
          <p className="text-xs text-muted-foreground hidden sm:block">
            {anyDirty ? 'You have unsaved changes' : 'All changes saved'}
          </p>
          <Button
            type="button"
            size="lg"
            className="w-full sm:w-auto min-w-[10rem]"
            disabled={saving || !anyDirty}
            onClick={() => void saveAll()}
          >
            {saving ? 'Saving…' : 'Save bus & booking'}
          </Button>
        </div>
      </div>
    </div>
  );
}
