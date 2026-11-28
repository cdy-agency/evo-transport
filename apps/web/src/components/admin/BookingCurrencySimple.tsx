'use client';

import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { InlineEditableNumber } from '@/components/ui/inline-editable';
import {
  settingsApi,
  type PricingProfileRow,
  type PricingProfilesConfig,
  type SupportedCurrency,
} from '@/lib/api/settings-api';
import { toast } from '@/components/ui/toast';
import { ApiError } from '@/lib/query/query-client';

const CURRENCIES: { value: SupportedCurrency; symbol: string }[] = [
  { value: 'EUR', symbol: '€' },
  { value: 'USD', symbol: '$' },
  { value: 'GBP', symbol: '£' },
  { value: 'RWF', symbol: 'FRw' },
];

export type BookingCurrencyHandle = {
  saveIfDirty: () => Promise<boolean>;
  isDirty: () => boolean;
};

type SlotDraft = {
  localId: string;
  label: string;
  hourStart: number;
  hourEnd: number;
  currency: SupportedCurrency;
  daysOfWeek: number[];
  isActive: boolean;
};

function profileToSlots(p: PricingProfileRow): SlotDraft[] {
  return p.slots.map((s) => ({
    localId: s.id,
    label: s.label,
    hourStart: s.hourStart,
    hourEnd: s.hourEnd,
    currency: s.currency,
    daysOfWeek: s.daysOfWeek ?? [],
    isActive: s.isActive,
  }));
}

type Props = {
  config: PricingProfilesConfig | undefined;
  onDirtyChange?: (dirty: boolean) => void;
};

export const BookingCurrencySimple = forwardRef<BookingCurrencyHandle, Props>(
  function BookingCurrencySimple({ config, onDirtyChange }, ref) {
    const queryClient = useQueryClient();
    const activeId = config?.activeProfileId;
    const active = config?.profiles.find((p) => p.id === activeId);

    const [slots, setSlots] = useState<SlotDraft[]>([]);
    const [dirty, setDirty] = useState(false);
    const [autoEnabled, setAutoEnabled] = useState(false);

    useEffect(() => {
      if (!active || dirty) return;
      setSlots(profileToSlots(active));
    }, [active, dirty]);

    useEffect(() => {
      if (config) setAutoEnabled(config.currencyAutoEnabled);
    }, [config?.currencyAutoEnabled]);

    useEffect(() => {
      onDirtyChange?.(dirty);
    }, [dirty, onDirtyChange]);

    const activeMeta = useMemo(
      () => CURRENCIES.find((c) => c.value === config?.activeCurrency) ?? CURRENCIES[0],
      [config?.activeCurrency],
    );

    const patchSlot = (index: number, patch: Partial<SlotDraft>) => {
      setSlots((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
      setDirty(true);
    };

    const saveSlots = useMutation({
      mutationFn: () => {
        if (!active) throw new Error('No active booking setup');
        return settingsApi.updatePricingProfile(active.id, {
          name: active.name,
          description: active.description,
          timezone: active.timezone,
          slots: slots.map((s) => ({
            label: s.label,
            hourStart: s.hourStart,
            hourEnd: s.hourEnd,
            currency: s.currency,
            daysOfWeek: s.daysOfWeek,
            isActive: s.isActive,
          })),
        });
      },
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: ['settings', 'pricing-profiles'],
        });
        setDirty(false);
      },
      onError: (e: ApiError) => toast.error('Could not save currency', e.message),
    });

    const setAuto = useMutation({
      mutationFn: (v: boolean) => settingsApi.setPricingProfileAutomation(v),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: ['settings', 'pricing-profiles'],
        });
      },
      onError: (e: ApiError) => toast.error('Update failed', e.message),
    });

    useImperativeHandle(ref, () => ({
      isDirty: () => dirty,
      saveIfDirty: async () => {
        if (!dirty) return true;
        try {
          await saveSlots.mutateAsync();
          return true;
        } catch {
          return false;
        }
      },
    }));

    const primary = slots[0];

    return (
      <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Customers see on the site</p>
            <p className="text-2xl font-bold mt-0.5">
              {activeMeta.symbol} {config?.activeCurrency ?? 'EUR'}
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-md">
              This is the <strong className="text-foreground">currency symbol</strong>,
              not the bus price. Bus amounts are below.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Label htmlFor="auto-sync" className="text-muted-foreground text-xs">
              Auto-update every 15 min
            </Label>
            <Switch
              id="auto-sync"
              checked={autoEnabled}
              onCheckedChange={(v) => {
                setAutoEnabled(v);
                setAuto.mutate(v);
              }}
            />
          </div>
        </div>

        {primary ? (
          <div className="flex flex-wrap items-center gap-3 text-sm border-t pt-3">
            <span className="text-muted-foreground text-xs">Rule:</span>
            <InlineEditableNumber
              value={primary.hourStart}
              min={0}
              max={23}
              onChange={(hourStart) => patchSlot(0, { hourStart })}
            />
            <span className="text-muted-foreground">–</span>
            <InlineEditableNumber
              value={primary.hourEnd}
              min={0}
              max={24}
              onChange={(hourEnd) => patchSlot(0, { hourEnd })}
            />
            <Select
              value={primary.currency}
              onValueChange={(v) => patchSlot(0, { currency: v as SupportedCurrency })}
            >
              <SelectTrigger className="h-8 w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.symbol} {c.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground">
              {active?.name ? `Live setup: ${active.name}` : ''}
            </span>
          </div>
        ) : null}
      </div>
    );
  },
);
