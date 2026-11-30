'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, Coins, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import {
  settingsApi,
  type PricingProfilesConfig,
  type SupportedCurrency,
} from '@/lib/api/settings-api';
import { useCurrencySchedule } from '@/hooks/useCurrencySchedule';
import { toast } from '@/components/ui/toast';
import { ApiError } from '@/lib/query/query-client';
import { cn } from '@/utils/utils';

type RuleRow = {
  localId: string;
  label: string;
  hourStart: number;
  hourEnd: number;
  currency: SupportedCurrency;
  isActive: boolean;
};

const CURRENCIES: {
  value: SupportedCurrency;
  label: string;
  symbol: string;
}[] = [
  { value: 'EUR', label: 'Euro', symbol: '€' },
  { value: 'USD', label: 'US Dollar', symbol: '$' },
  { value: 'GBP', label: 'British Pound', symbol: '£' },
  { value: 'RWF', label: 'Rwandan Franc', symbol: 'FRw' },
];

const TIMEZONES = [
  'Europe/Brussels',
  'Europe/Paris',
  'Europe/London',
  'Europe/Berlin',
  'UTC',
] as const;

function formatHourRange(start: number, end: number): string {
  const pad = (h: number) => `${String(h % 24).padStart(2, '0')}:00`;
  if (end === 24 || (start === 0 && end === 0)) return 'All day';
  if (start < end) return `${pad(start)} – ${pad(end)}`;
  return `${pad(start)} – ${pad(end)} (overnight)`;
}

function newRule(sort: number): RuleRow {
  return {
    localId: `new-${Date.now()}-${sort}`,
    label: `Slot ${sort + 1}`,
    hourStart: 8,
    hourEnd: 18,
    currency: 'EUR',
    isActive: true,
  };
}

function activeProfile(config: PricingProfilesConfig) {
  return (
    config.profiles.find((p) => p.id === config.activeProfileId) ??
    config.profiles.find((p) => p.isActive) ??
    config.profiles[0] ??
    null
  );
}

function configToRows(config: PricingProfilesConfig): RuleRow[] {
  const profile = activeProfile(config);
  if (!profile) return [];
  return profile.slots.map((s) => ({
    localId: s.id,
    label: s.label,
    hourStart: s.hourStart,
    hourEnd: s.hourEnd,
    currency: s.currency as SupportedCurrency,
    isActive: s.isActive,
  }));
}

function configTimezone(config: PricingProfilesConfig): (typeof TIMEZONES)[number] {
  const tz = activeProfile(config)?.timezone ?? 'Europe/Brussels';
  return TIMEZONES.includes(tz as (typeof TIMEZONES)[number])
    ? (tz as (typeof TIMEZONES)[number])
    : 'Europe/Brussels';
}

export function CurrencyScheduleEditor() {
  const queryClient = useQueryClient();
  const { data: config, isLoading } = useCurrencySchedule();

  const [autoEnabled, setAutoEnabled] = useState(false);
  const [timezone, setTimezone] =
    useState<(typeof TIMEZONES)[number]>('Europe/Brussels');
  const [rules, setRules] = useState<RuleRow[]>([]);
  const [dirty, setDirty] = useState(false);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  useEffect(() => {
    if (dirty || !config) return;
    setAutoEnabled(config.currencyAutoEnabled);
    setTimezone(configTimezone(config));
    setRules(configToRows(config));
  }, [config, dirty]);

  const save = useMutation({
    mutationFn: () =>
      settingsApi.replaceCurrencySchedule({
        currencyAutoEnabled: autoEnabled,
        currencyTimezone: timezone,
        rules: rules.map((r) => ({
          label: r.label,
          hourStart: r.hourStart,
          hourEnd: r.hourEnd,
          currency: r.currency,
          isActive: r.isActive,
        })),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['settings', 'currency-schedule'],
      });
      void queryClient.invalidateQueries({ queryKey: ['settings', 'pricing'] });
      setDirty(false);
      toast.success(
        'Currency schedule saved',
        autoEnabled
          ? 'Cron will keep display currency in sync every 15 minutes.'
          : 'Manual currency mode — auto sync is off.',
      );
    },
    onError: (e: ApiError) => toast.error('Could not save', e.message),
  });

  const applyNow = useMutation({
    mutationFn: () => settingsApi.applyCurrencyScheduleNow(),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['settings', 'currency-schedule'],
      });
      void queryClient.invalidateQueries({ queryKey: ['settings', 'pricing'] });
      toast.success('Synced', 'Display currency updated from current hour.');
    },
    onError: (e: ApiError) => toast.error('Sync failed', e.message),
  });

  const activeMeta = useMemo(() => {
    const c = CURRENCIES.find((x) => x.value === config?.activeCurrency);
    return c ?? CURRENCIES[0];
  }, [config?.activeCurrency]);

  const patchRule = (index: number, patch: Partial<RuleRow>) => {
    setRules((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
    setDirty(true);
  };

  const confirmRemove = () => {
    if (deleteIndex == null) return;
    setRules((prev) => prev.filter((_, i) => i !== deleteIndex));
    setDirty(true);
    setDeleteIndex(null);
  };

  if (isLoading && !config) {
    return <p className="text-sm text-muted-foreground py-4">Loading currency…</p>;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border bg-gradient-to-br from-primary/5 to-transparent p-3 sm:col-span-2 lg:col-span-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            Live display currency
          </p>
          <p className="text-2xl font-bold mt-1 flex items-center gap-2">
            <span className="text-primary">{activeMeta.symbol}</span>
            {config?.activeCurrency ?? 'EUR'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Fallback: <strong className="text-foreground">EUR</strong> when no slot
            matches
          </p>
        </div>

        <div className="rounded-lg border p-3 flex items-center justify-between gap-3 sm:col-span-2">
          <div className="min-w-0">
            <p className="text-sm font-medium flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" />
              Automatic by hour
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Cron updates pricing currency every 15 minutes when enabled.
            </p>
          </div>
          <Switch
            checked={autoEnabled}
            onCheckedChange={(v) => {
              setAutoEnabled(v);
              setDirty(true);
            }}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs">Timezone</Label>
          <Select
            value={timezone}
            onValueChange={(v) => {
              setTimezone(v as (typeof TIMEZONES)[number]);
              setDirty(true);
            }}
          >
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIMEZONES.map((tz) => (
                <SelectItem key={tz} value={tz}>
                  {tz}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="rounded-lg border border-dashed px-3 py-2 flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-4 w-4 shrink-0" />
          Local hour now:{' '}
          <Badge variant="secondary" className="font-mono">
            {config?.resolvedForLocalHour ?? '—'}:00
          </Badge>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium flex items-center gap-1.5">
            <Coins className="h-4 w-4" />
            Hour slots
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setRules((prev) => [...prev, newRule(prev.length)]);
              setDirty(true);
            }}
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add slot
          </Button>
        </div>

        {rules.map((rule, index) => (
          <div
            key={rule.localId}
            className={cn(
              'rounded-lg border p-3 space-y-2.5',
              rule.isActive ? 'border-border/80 bg-card' : 'border-dashed opacity-60',
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="outline" className="text-[10px] font-normal">
                {formatHourRange(rule.hourStart, rule.hourEnd)}
              </Badge>
              <div className="flex items-center gap-2">
                <Label className="text-xs text-muted-foreground">Active</Label>
                <Switch
                  checked={rule.isActive}
                  onCheckedChange={(v) => patchRule(index, { isActive: v })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive"
                  onClick={() => setDeleteIndex(index)}
                  aria-label="Delete slot"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Input
              value={rule.label}
              onChange={(e) => patchRule(index, { label: e.target.value })}
              placeholder="Label"
              className="h-9"
            />

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-[11px]">From hour</Label>
                <Input
                  type="number"
                  min={0}
                  max={23}
                  className="h-9"
                  value={rule.hourStart}
                  onChange={(e) =>
                    patchRule(index, {
                      hourStart: Math.min(
                        23,
                        Math.max(0, parseInt(e.target.value, 10) || 0),
                      ),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Until hour</Label>
                <Input
                  type="number"
                  min={0}
                  max={24}
                  className="h-9"
                  value={rule.hourEnd}
                  onChange={(e) =>
                    patchRule(index, {
                      hourEnd: Math.min(
                        24,
                        Math.max(0, parseInt(e.target.value, 10) || 0),
                      ),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Currency</Label>
                <Select
                  value={rule.currency}
                  onValueChange={(v) =>
                    patchRule(index, { currency: v as SupportedCurrency })
                  }
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.symbol} {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 justify-end border-t border-border/60 pt-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!autoEnabled || applyNow.isPending}
          onClick={() => applyNow.mutate()}
        >
          <RefreshCw
            className={cn('h-3.5 w-3.5 mr-1', applyNow.isPending && 'animate-spin')}
          />
          Sync now
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={save.isPending || !dirty}
          onClick={() => save.mutate()}
        >
          {save.isPending ? 'Saving…' : 'Save schedule'}
        </Button>
      </div>

      <ConfirmModal
        open={deleteIndex !== null}
        onOpenChange={(open) => !open && setDeleteIndex(null)}
        title="Delete currency slot?"
        description="This slot will be removed from the schedule. Save to apply changes."
        confirmText="Delete slot"
        variant="destructive"
        onConfirm={confirmRemove}
      />
    </div>
  );
}
