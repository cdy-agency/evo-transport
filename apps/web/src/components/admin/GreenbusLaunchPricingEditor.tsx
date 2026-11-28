'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bus, ChevronDown, GripVertical, Plus, Trash2, Info } from 'lucide-react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InlineEditableText } from '@/components/ui/inline-editable';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  GREENBUS_RULE_TYPE_LABELS,
  GREENBUS_WEEKEND_LAUNCH_PRESETS,
  type GreenbusLaunchRule,
  type GreenbusRuleType,
} from '@/lib/booking/greenbus-launch-pricing';
import { settingsApi } from '@/lib/api/settings-api';
import { useGreenbusLaunchPricing } from '@/hooks/useGreenbusLaunchPricing';
import { toast } from '@/components/ui/toast';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { ApiError } from '@/lib/query/query-client';
import { cn } from '@/utils/utils';

type RuleFormRow = Omit<GreenbusLaunchRule, 'id'> & { id: string };

function rulesToApiPayload(list: RuleFormRow[]) {
  return list.map((r, i) => ({
    sortOrder: i,
    label: r.label.trim(),
    ruleType: r.ruleType,
    priceEur: r.priceEur,
    timeStart: r.timeStart ?? undefined,
    timeEnd: r.timeEnd ?? undefined,
    maxDurationHours: r.maxDurationHours ?? undefined,
    weekendTierHours: r.weekendTierHours ?? undefined,
    isActive: r.isActive,
  }));
}

function newRule(sortOrder: number): RuleFormRow {
  return {
    id: `new-${Date.now()}-${sortOrder}`,
    sortOrder,
    label: 'New tariff row',
    ruleType: 'WEEKDAY_TIME_WINDOW',
    priceEur: 0,
    timeStart: '09:00',
    timeEnd: '17:00',
    maxDurationHours: 4,
    weekendTierHours: null,
    isActive: true,
  };
}

function RuleCard({
  rule,
  index,
  onChange,
  onRemove,
}: {
  rule: RuleFormRow;
  index: number;
  onChange: (patch: Partial<RuleFormRow>) => void;
  onRemove: () => void;
}) {
  const isWeekday = rule.ruleType === 'WEEKDAY_TIME_WINDOW';
  const isWeekendTier = rule.ruleType === 'WEEKEND_DURATION_TIER';
  const isOvertime = rule.ruleType === 'WEEKEND_OVERTIME';

  return (
    <div
      className={cn(
        'rounded-lg border bg-card p-3 sm:p-3.5 space-y-2.5',
        rule.isActive ? 'border-border/80' : 'border-dashed opacity-60',
      )}
    >
      <div className="flex items-start gap-2">
        <GripVertical className="h-4 w-4 text-muted-foreground mt-2 shrink-0" />
        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2 justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase">
              Tariff #{index + 1}
            </span>
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Active</Label>
              <Switch
                checked={rule.isActive}
                onCheckedChange={(v) => onChange({ isActive: v })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive"
                onClick={onRemove}
                aria-label="Remove tariff"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="pt-0.5">
            <InlineEditableText
              variant="body"
              value={rule.label}
              onChange={(label) => onChange({ label })}
              placeholder="Period name — click to edit"
            />
            <p className="text-[11px] text-muted-foreground px-0.5 mt-0.5">
              Shown on quotes and admin bookings
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Rule type</Label>
              <Select
                value={rule.ruleType}
                onValueChange={(v) => {
                  const ruleType = v as GreenbusRuleType;
                  if (ruleType === 'WEEKEND_DURATION_TIER') {
                    onChange({
                      ruleType,
                      timeStart: null,
                      timeEnd: null,
                      maxDurationHours: null,
                      weekendTierHours: rule.weekendTierHours ?? 2,
                    });
                  } else if (ruleType === 'WEEKEND_OVERTIME') {
                    onChange({
                      ruleType,
                      timeStart: null,
                      timeEnd: null,
                      maxDurationHours: null,
                      weekendTierHours: null,
                    });
                  } else {
                    onChange({
                      ruleType,
                      weekendTierHours: null,
                      timeStart: rule.timeStart ?? '09:00',
                      timeEnd: rule.timeEnd ?? '17:00',
                      maxDurationHours: rule.maxDurationHours ?? 4,
                    });
                  }
                }}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(GREENBUS_RULE_TYPE_LABELS) as GreenbusRuleType[]).map(
                    (key) => (
                      <SelectItem key={key} value={key}>
                        {GREENBUS_RULE_TYPE_LABELS[key]}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Price (€ excl. VAT)</Label>
              <Input
                type="number"
                step="0.01"
                min={0}
                value={rule.priceEur}
                onChange={(e) =>
                  onChange({ priceEur: parseFloat(e.target.value) || 0 })
                }
                className="mt-1"
              />
            </div>
          </div>

          {isWeekday && (
            <div className="grid sm:grid-cols-3 gap-3 p-3 rounded-lg bg-muted/40">
              <div>
                <Label className="text-xs">Start time</Label>
                <Input
                  type="time"
                  value={rule.timeStart ?? ''}
                  onChange={(e) => onChange({ timeStart: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">End time</Label>
                <Input
                  type="time"
                  value={rule.timeEnd ?? ''}
                  onChange={(e) => onChange({ timeEnd: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">Max duration (hours)</Label>
                <Input
                  type="number"
                  step="0.5"
                  min={0}
                  value={rule.maxDurationHours ?? ''}
                  onChange={(e) =>
                    onChange({
                      maxDurationHours: parseFloat(e.target.value) || null,
                    })
                  }
                  className="mt-1"
                />
              </div>
            </div>
          )}

          {isWeekendTier && (
            <div className="p-3 rounded-lg bg-muted/40 space-y-2">
              <Label className="text-xs">Trip lasts up to (hours)</Label>
              <Input
                type="number"
                step="0.5"
                min={0}
                value={rule.weekendTierHours ?? ''}
                onChange={(e) =>
                  onChange({
                    weekendTierHours: parseFloat(e.target.value) || null,
                  })
                }
                className="mt-1 max-w-[8rem]"
              />
              <p className="text-[11px] text-muted-foreground">
                Example: 2 hours → €250 short service; 4 → €400 half-day; 8 → €700 full
                day (Sat/Sun).
              </p>
            </div>
          )}

          {isOvertime && (
            <p className="text-xs text-muted-foreground px-1">
              Applied per <strong>started hour</strong> beyond the full-day package when
              weekend service runs longer than the largest tier.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function GreenbusLaunchPricingEditor({
  profileId,
  profileName,
}: {
  profileId?: string;
  profileName?: string;
}) {
  const queryClient = useQueryClient();
  const { data: serverRules, isLoading } = useGreenbusLaunchPricing(profileId);
  const [rules, setRules] = useState<RuleFormRow[]>([]);
  const [dirty, setDirty] = useState(false);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  useEffect(() => {
    if (dirty || !serverRules) return;
    setRules(
      serverRules.map((r) => ({
        ...r,
        timeStart: r.timeStart ?? null,
        timeEnd: r.timeEnd ?? null,
      })),
    );
  }, [serverRules, dirty]);

  const applySavedRules = (saved: GreenbusLaunchRule[]) => {
    const key = ['settings', 'greenbus-launch-pricing', profileId ?? 'public'] as const;
    queryClient.setQueryData(key, saved);
    setRules(
      saved.map((r) => ({
        ...r,
        timeStart: r.timeStart ?? null,
        timeEnd: r.timeEnd ?? null,
      })),
    );
    setDirty(false);
  };

  const save = useMutation({
    mutationFn: (list: RuleFormRow[]) => {
      if (!profileId) {
        throw new Error(
          'No live schedule selected — open Hours & currency and activate a schedule.',
        );
      }
      return settingsApi.replaceGreenbusLaunchPricing(
        rulesToApiPayload(list),
        profileId,
      );
    },
    onSuccess: (saved) => {
      applySavedRules(saved);
      toast.success('Greenbus tariffs saved', 'Launch pricing is now live.');
    },
    onError: (e: ApiError) => {
      toast.error('Could not save', e.message);
    },
  });

  const updateRule = (index: number, patch: Partial<RuleFormRow>) => {
    setRules((prev) =>
      (prev ?? []).map((r, i) => (i === index ? { ...r, ...patch } : r)),
    );
    setDirty(true);
  };

  const confirmRemoveRule = () => {
    if (deleteIndex == null) return;
    const next = rules.filter((_, i) => i !== deleteIndex);
    setRules(next);
    setDeleteIndex(null);
    save.mutate(next);
  };

  const addRule = () => {
    setRules((prev) => [...(prev ?? []), newRule((prev ?? []).length)]);
    setDirty(true);
  };

  const hasWeekendTiers = rules.some((r) => r.ruleType === 'WEEKEND_DURATION_TIER');

  const presetRows = (): RuleFormRow[] =>
    GREENBUS_WEEKEND_LAUNCH_PRESETS.map((preset, i) => ({
      id: `new-${Date.now()}-wk-${i}`,
      sortOrder: i,
      ...preset,
    }));

  const addWeekendLaunchPresets = () => {
    setRules((prev) => {
      const list = [...(prev ?? [])];
      const baseOrder = list.length;
      for (let i = 0; i < GREENBUS_WEEKEND_LAUNCH_PRESETS.length; i++) {
        const preset = GREENBUS_WEEKEND_LAUNCH_PRESETS[i];
        const exists = list.some(
          (r) =>
            r.ruleType === preset.ruleType &&
            (preset.ruleType !== 'WEEKEND_DURATION_TIER' ||
              r.weekendTierHours === preset.weekendTierHours),
        );
        if (exists) continue;
        list.push({
          id: `new-${Date.now()}-wk-${i}`,
          sortOrder: baseOrder + i,
          ...preset,
        });
      }
      return list;
    });
    setDirty(true);
  };

  const replaceWithWeekendLaunchAndSave = () => {
    const list = presetRows();
    setRules(list);
    save.mutate(list);
  };

  const persistRules = () => {
    if (!dirty) return;
    save.mutate(rules);
  };

  if (isLoading && rules.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">Loading tariffs…</p>;
  }

  return (
    <div className="space-y-3">
      {profileName ? (
        <p className="text-xs rounded-md border border-primary/25 bg-primary/5 px-3 py-2 text-muted-foreground">
          These prices belong to the live schedule{' '}
          <strong className="text-foreground">{profileName}</strong>. To edit another
          period, open <strong className="text-foreground">Hours &amp; currency</strong>{' '}
          and set a different schedule as live.
        </p>
      ) : null}
      <Collapsible
        defaultOpen={false}
        className="rounded-lg border border-[hsl(89_43%_55%)]/25 bg-[hsl(89_43%_55%)]/8 overflow-hidden"
      >
        <CollapsibleTrigger className="group flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-medium hover:bg-[hsl(89_43%_55%)]/10 transition-colors">
          <Bus className="h-4 w-4 text-[hsl(89_43%_55%)] shrink-0" />
          <span className="flex-1">How launch pricing works</span>
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 transition-transform group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent className="border-t border-[hsl(89_43%_55%)]/20 px-3 pb-3 pt-2 text-xs text-muted-foreground space-y-2">
          <p>
            Amounts are <strong className="text-foreground">excl. VAT</strong>. Weekday
            slots match departure time and duration caps. Weekend tiers use the smallest
            package that fits; overtime applies beyond full day.
          </p>
          <ul className="space-y-1 list-disc pl-4">
            <li>Sat 10:00–11:30 → ≤2h → €250</li>
            <li>Sat 10:00–14:00 → ≤4h → €400</li>
            <li>Sun 09:00–17:00 → ≤8h → €700</li>
            <li>Sun 09:00–18:00 → €700 + €100/h overtime</li>
          </ul>
        </CollapsibleContent>
      </Collapsible>

      {!hasWeekendTiers ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-sm text-muted-foreground space-y-2">
          <p>
            Weekend prices (€250 / €400 / €700) are not in your list yet. Add them with
            one click, or use <strong className="text-foreground">Add row</strong> and
            set rule type to{' '}
            <strong className="text-foreground">Weekend (by trip length)</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={save.isPending}
              onClick={addWeekendLaunchPresets}
            >
              Add weekend rows
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={save.isPending}
              onClick={replaceWithWeekendLaunchAndSave}
            >
              Use only weekend prices (€250 / €400 / €700)
            </Button>
          </div>
        </div>
      ) : null}

      {dirty ? (
        <p className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400 px-0.5 font-medium">
          <Info className="h-3.5 w-3.5 shrink-0" />
          Unsaved edits — click Save tariffs. Deletes save to the server immediately.
        </p>
      ) : (
        <p className="flex items-center gap-2 text-xs text-muted-foreground px-0.5">
          <Info className="h-3.5 w-3.5 shrink-0" />
          Trash icon saves at once (PUT). Weekday = fixed hours; weekend = trip length
          (2h → €250, 4h → €400, 8h → €700).
        </p>
      )}

      <div className="space-y-2.5">
        {(rules ?? []).map((rule, index) => (
          <RuleCard
            key={rule.id}
            rule={rule}
            index={index}
            onChange={(patch) => updateRule(index, patch)}
            onRemove={() => setDeleteIndex(index)}
          />
        ))}
      </div>

      <ConfirmModal
        open={deleteIndex !== null}
        onOpenChange={(open) => !open && setDeleteIndex(null)}
        title="Remove this price row?"
        description="This sends a save to the server right away. The weekday rows you remove stay removed (they will not come back automatically)."
        confirmText="Remove and save"
        variant="destructive"
        onConfirm={confirmRemoveRule}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/60">
        <Button type="button" variant="outline" size="sm" onClick={addRule}>
          <Plus className="h-4 w-4 mr-1" /> Add row
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={persistRules}
          disabled={save.isPending || !dirty}
        >
          {save.isPending ? 'Saving…' : 'Save tariffs'}
        </Button>
      </div>
    </div>
  );
}
