'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Layers,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  InlineEditableNumber,
  InlineEditableText,
} from '@/components/ui/inline-editable';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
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
  type PricingProfileRow,
  type PricingProfilesConfig,
  type SupportedCurrency,
} from '@/lib/api/settings-api';
import { toast } from '@/components/ui/toast';
import { ApiError } from '@/lib/query/query-client';
import { cn } from '@/utils/utils';

const WEEKDAYS = [
  { d: 1, label: 'Mon' },
  { d: 2, label: 'Tue' },
  { d: 3, label: 'Wed' },
  { d: 4, label: 'Thu' },
  { d: 5, label: 'Fri' },
  { d: 6, label: 'Sat' },
  { d: 0, label: 'Sun' },
];

const CURRENCIES: {
  value: SupportedCurrency;
  label: string;
  symbol: string;
}[] = [
  { value: 'EUR', label: 'Euro (default)', symbol: '€' },
  { value: 'USD', label: 'US Dollar', symbol: '$' },
  { value: 'GBP', label: 'British Pound', symbol: '£' },
  { value: 'RWF', label: 'Rwandan Franc', symbol: 'FRw' },
];

const TIMEZONES = ['Europe/Brussels', 'Europe/Paris', 'Europe/London', 'UTC'] as const;

type SlotDraft = {
  localId: string;
  label: string;
  hourStart: number;
  hourEnd: number;
  currency: SupportedCurrency;
  daysOfWeek: number[];
  isActive: boolean;
};

type ProfileDraft = {
  name: string;
  description: string;
  timezone: string;
  slots: SlotDraft[];
};

function formatHourRange(start: number, end: number) {
  const pad = (h: number) => `${String(h % 24).padStart(2, '0')}:00`;
  if (end === 24 || (start === 0 && end === 0)) return 'All day';
  if (start < end) return `${pad(start)} – ${pad(end)}`;
  return `${pad(start)} – ${pad(end)} (overnight)`;
}

function profileToDraft(p: PricingProfileRow): ProfileDraft {
  return {
    name: p.name,
    description: p.description,
    timezone: p.timezone,
    slots: p.slots.map((s) => ({
      localId: s.id,
      label: s.label,
      hourStart: s.hourStart,
      hourEnd: s.hourEnd,
      currency: s.currency,
      daysOfWeek: s.daysOfWeek ?? [],
      isActive: s.isActive,
    })),
  };
}

function newSlot(i: number): SlotDraft {
  return {
    localId: `new-${Date.now()}-${i}`,
    label: `Hours ${i + 1}`,
    hourStart: 8,
    hourEnd: 18,
    currency: 'EUR',
    daysOfWeek: [1, 2, 3, 4, 5],
    isActive: true,
  };
}

type Props = {
  config: PricingProfilesConfig | undefined;
  isInitialLoading: boolean;
  isRefreshing?: boolean;
};

export function PricingProfilesEditor({
  config,
  isInitialLoading,
  isRefreshing,
}: Props) {
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, ProfileDraft>>({});
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(new Set());
  const [deleteProfileId, setDeleteProfileId] = useState<string | null>(null);
  const [deleteSlot, setDeleteSlot] = useState<{
    profileId: string;
    index: number;
  } | null>(null);
  const [autoEnabled, setAutoEnabled] = useState(false);

  useEffect(() => {
    if (!config) return;
    setAutoEnabled(config.currencyAutoEnabled);
    const next: Record<string, ProfileDraft> = {};
    for (const p of config.profiles) {
      if (!dirtyIds.has(p.id)) {
        next[p.id] = profileToDraft(p);
      }
    }
    setDrafts((prev) => ({ ...prev, ...next }));
    if (!expandedId && config.activeProfileId) {
      setExpandedId(config.activeProfileId);
    }
  }, [config, dirtyIds, expandedId]);

  const activeMeta = useMemo(
    () => CURRENCIES.find((c) => c.value === config?.activeCurrency) ?? CURRENCIES[0],
    [config?.activeCurrency],
  );

  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: ['settings', 'pricing-profiles'],
    });
    void queryClient.invalidateQueries({ queryKey: ['settings', 'pricing'] });
    void queryClient.invalidateQueries({
      queryKey: ['settings', 'greenbus-launch-pricing'],
    });
  };

  const saveProfile = useMutation({
    mutationFn: ({ id, draft }: { id: string; draft: ProfileDraft }) =>
      settingsApi.updatePricingProfile(id, {
        name: draft.name,
        description: draft.description,
        timezone: draft.timezone,
        slots: draft.slots.map((s) => ({
          label: s.label,
          hourStart: s.hourStart,
          hourEnd: s.hourEnd,
          currency: s.currency,
          daysOfWeek: s.daysOfWeek,
          isActive: s.isActive,
        })),
      }),
    onSuccess: (_, { id }) => {
      setDirtyIds((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
      invalidate();
      toast.success('Schedule saved', 'Hours and currency updated.');
    },
    onError: (e: ApiError) => toast.error('Save failed', e.message),
  });

  const createProfile = useMutation({
    mutationFn: () =>
      settingsApi.createPricingProfile({
        name: 'New schedule',
        description: 'Describe when this configuration applies',
        timezone: 'Europe/Brussels',
        slots: [newSlot(0)],
      }),
    onSuccess: () => {
      invalidate();
      toast.success('Schedule created', 'Edit it, then set as live when ready.');
    },
    onError: (e: ApiError) => toast.error('Could not create', e.message),
  });

  const activate = useMutation({
    mutationFn: (id: string) => settingsApi.activatePricingProfile(id),
    onSuccess: () => {
      invalidate();
      toast.success('Now live', 'Bookings and Greenbus prices use this schedule.');
    },
    onError: (e: ApiError) => toast.error('Activate failed', e.message),
  });

  const removeProfile = useMutation({
    mutationFn: (id: string) => settingsApi.deletePricingProfile(id),
    onSuccess: () => {
      setDeleteProfileId(null);
      invalidate();
      toast.success('Schedule deleted');
    },
    onError: (e: ApiError) => toast.error('Delete failed', e.message),
  });

  const setAuto = useMutation({
    mutationFn: (v: boolean) => settingsApi.setPricingProfileAutomation(v),
    onSuccess: () => {
      invalidate();
    },
    onError: (e: ApiError) => toast.error('Update failed', e.message),
  });

  const syncNow = useMutation({
    mutationFn: () => settingsApi.applyPricingProfilesNow(),
    onSuccess: () => {
      invalidate();
      toast.success('Synced', 'Display currency updated.');
    },
    onError: (e: ApiError) => toast.error('Sync failed', e.message),
  });

  const patchDraft = (profileId: string, patch: Partial<ProfileDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [profileId]: { ...prev[profileId], ...patch },
    }));
    setDirtyIds((s) => new Set(s).add(profileId));
  };

  const patchSlot = (profileId: string, index: number, patch: Partial<SlotDraft>) => {
    setDrafts((prev) => {
      const d = prev[profileId];
      if (!d) return prev;
      const slots = d.slots.map((s, i) => (i === index ? { ...s, ...patch } : s));
      return { ...prev, [profileId]: { ...d, slots } };
    });
    setDirtyIds((s) => new Set(s).add(profileId));
  };

  if (isInitialLoading && !config) {
    return <p className="text-sm text-muted-foreground py-4">Loading schedules…</p>;
  }

  return (
    <div className="space-y-4 relative">
      <p className="text-sm text-muted-foreground">
        Choose when the site uses which currency (e.g. weekdays in euro, weekends in
        dollars). One schedule is <strong className="text-foreground">live</strong> at a
        time for new bookings.
      </p>
      {isRefreshing ? (
        <div className="absolute top-0 right-0">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border bg-gradient-to-br from-primary/5 to-transparent p-3">
          <p className="text-xs text-muted-foreground">Currency on the site now</p>
          <p className="text-2xl font-bold mt-1 flex items-center gap-2">
            {activeMeta.symbol} {config?.activeCurrency ?? 'EUR'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Fallback <strong className="text-foreground">EUR</strong> · local hour{' '}
            <span className="font-mono">{config?.resolvedForLocalHour ?? '—'}:00</span>
          </p>
        </div>
        <div className="rounded-lg border p-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" />
              Auto-sync (cron 15 min)
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Updates from the schedule marked as live.
            </p>
          </div>
          <Switch
            checked={autoEnabled}
            onCheckedChange={(v) => {
              setAutoEnabled(v);
              setAuto.mutate(v);
            }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium flex items-center gap-1.5">
          <Layers className="h-4 w-4" />
          Your schedules
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={syncNow.isPending || !autoEnabled}
            onClick={() => syncNow.mutate()}
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Sync now
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={createProfile.isPending}
            onClick={() => createProfile.mutate()}
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add schedule
          </Button>
        </div>
      </div>

      <div className="space-y-2.5">
        {(config?.profiles ?? []).map((profile) => {
          const draft = drafts[profile.id] ?? profileToDraft(profile);
          const isDirty = dirtyIds.has(profile.id);
          const isOpen = expandedId === profile.id;

          return (
            <Collapsible
              key={profile.id}
              open={isOpen}
              onOpenChange={(open) => setExpandedId(open ? profile.id : null)}
              className={cn(
                'rounded-xl border overflow-hidden',
                profile.isActive ? 'border-primary/40 shadow-sm' : 'border-border/70',
              )}
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 bg-card">
                <CollapsibleTrigger className="group flex flex-1 items-start gap-2 text-left min-w-0">
                  <ChevronDown className="h-4 w-4 mt-0.5 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold truncate">{profile.name}</span>
                      {profile.isActive ? (
                        <Badge className="bg-primary/15 text-primary border-primary/30 hover:bg-primary/20">
                          <Check className="h-3 w-3 mr-0.5" />
                          Live now
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                      {profile.description ||
                        'Set hours, days, and currency for this period.'}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {draft.slots.length} hour rule
                      {draft.slots.length === 1 ? '' : 's'} ·{' '}
                      {profile.greenbusRuleCount} Greenbus tariff
                      {profile.greenbusRuleCount === 1 ? '' : 's'}
                    </p>
                  </div>
                </CollapsibleTrigger>
                <div className="flex flex-wrap gap-1.5 shrink-0 sm:justify-end">
                  {!profile.isActive ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={activate.isPending}
                      onClick={() => activate.mutate(profile.id)}
                    >
                      Set as live
                    </Button>
                  ) : null}
                  {!profile.isActive ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => setDeleteProfileId(profile.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
              </div>

              <CollapsibleContent className="border-t border-border/60 p-3 sm:p-4 space-y-4 bg-muted/15">
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Schedule name
                    </Label>
                    <InlineEditableText
                      variant="body"
                      value={draft.name}
                      onChange={(name) => patchDraft(profile.id, { name })}
                      placeholder="e.g. Weekdays"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">
                      Note (optional)
                    </Label>
                    <InlineEditableText
                      variant="subtitle"
                      value={draft.description}
                      onChange={(description) =>
                        patchDraft(profile.id, { description })
                      }
                      placeholder="Who or what this is for"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Time zone</span>
                    <Select
                      value={draft.timezone}
                      onValueChange={(v) => patchDraft(profile.id, { timezone: v })}
                    >
                      <SelectTrigger className="h-8 text-xs w-auto max-w-[13rem]">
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
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">
                      Hours and currency
                    </p>
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      className="h-8 px-2 text-primary"
                      onClick={() =>
                        patchDraft(profile.id, {
                          slots: [...draft.slots, newSlot(draft.slots.length)],
                        })
                      }
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Add hours
                    </Button>
                  </div>

                  {draft.slots.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No rules yet. Add when this schedule should apply.
                    </p>
                  ) : null}

                  {draft.slots.map((slot, slotIndex) => (
                    <div
                      key={slot.localId}
                      className={cn(
                        'rounded-lg border bg-background px-3 py-2.5 space-y-2',
                        slot.isActive ? 'border-border/80' : 'border-dashed opacity-65',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0 space-y-1">
                          <InlineEditableText
                            variant="body"
                            value={slot.label}
                            onChange={(label) =>
                              patchSlot(profile.id, slotIndex, { label })
                            }
                            placeholder="Label (e.g. Office hours)"
                          />
                          <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-1 gap-y-0.5 px-0.5">
                            <InlineEditableNumber
                              value={slot.hourStart}
                              min={0}
                              max={23}
                              onChange={(hourStart) =>
                                patchSlot(profile.id, slotIndex, { hourStart })
                              }
                            />
                            <span>–</span>
                            <InlineEditableNumber
                              value={slot.hourEnd}
                              min={0}
                              max={24}
                              onChange={(hourEnd) =>
                                patchSlot(profile.id, slotIndex, { hourEnd })
                              }
                            />
                            <span className="text-muted-foreground/60">·</span>
                            <Select
                              value={slot.currency}
                              onValueChange={(v) =>
                                patchSlot(profile.id, slotIndex, {
                                  currency: v as SupportedCurrency,
                                })
                              }
                            >
                              <SelectTrigger className="h-7 w-auto border-0 bg-transparent p-0 shadow-none text-xs font-medium gap-1">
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
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Switch
                            checked={slot.isActive}
                            onCheckedChange={(v) =>
                              patchSlot(profile.id, slotIndex, { isActive: v })
                            }
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              setDeleteSlot({
                                profileId: profile.id,
                                index: slotIndex,
                              })
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 px-0.5">
                        <CalendarDays className="h-3 w-3 text-muted-foreground mr-0.5" />
                        {WEEKDAYS.map(({ d, label }) => {
                          const on = slot.daysOfWeek.includes(d);
                          return (
                            <button
                              key={d}
                              type="button"
                              className={cn(
                                'h-6 min-w-[2rem] rounded text-[10px] font-medium transition-colors',
                                on
                                  ? 'bg-primary/15 text-primary'
                                  : 'text-muted-foreground hover:bg-muted/80',
                              )}
                              onClick={() => {
                                const next = on
                                  ? slot.daysOfWeek.filter((x) => x !== d)
                                  : [...slot.daysOfWeek, d].sort();
                                patchSlot(profile.id, slotIndex, {
                                  daysOfWeek: next,
                                });
                              }}
                            >
                              {label}
                            </button>
                          );
                        })}
                        {!slot.daysOfWeek.length ? (
                          <span className="text-[10px] text-muted-foreground ml-1">
                            All days
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="button"
                    size="sm"
                    disabled={saveProfile.isPending || !isDirty}
                    onClick={() => saveProfile.mutate({ id: profile.id, draft })}
                  >
                    {saveProfile.isPending ? 'Saving…' : 'Save schedule'}
                  </Button>
                </div>
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </div>

      <ConfirmModal
        open={deleteProfileId !== null}
        onOpenChange={(open) => !open && setDeleteProfileId(null)}
        title="Delete this schedule?"
        description="Greenbus prices linked to it will be removed. This cannot be undone."
        confirmText="Delete schedule"
        variant="destructive"
        onConfirm={() => deleteProfileId && removeProfile.mutate(deleteProfileId)}
      />

      <ConfirmModal
        open={deleteSlot !== null}
        onOpenChange={(open) => !open && setDeleteSlot(null)}
        title="Delete this hour rule?"
        description="Save the schedule to apply changes."
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => {
          if (!deleteSlot) return;
          const d = drafts[deleteSlot.profileId];
          if (!d) return;
          patchDraft(deleteSlot.profileId, {
            slots: d.slots.filter((_, i) => i !== deleteSlot.index),
          });
          setDeleteSlot(null);
        }}
      />
    </div>
  );
}
