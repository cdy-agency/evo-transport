'use client';

import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import {
  GREENBUS_WEEKEND_LAUNCH_PRESETS,
  hoursInWeekdayWindow,
  type GreenbusLaunchRule,
} from '@/lib/booking/greenbus-launch-pricing';
import { settingsApi } from '@/lib/api/settings-api';
import { useGreenbusLaunchPricing } from '@/hooks/useGreenbusLaunchPricing';
import { ApiError } from '@/lib/query/query-client';
import { toast } from '@/components/ui/toast';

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

function newWeekdayRow(): RuleFormRow {
  return {
    id: `new-${Date.now()}`,
    sortOrder: 0,
    label: 'Weekday slot',
    ruleType: 'WEEKDAY_TIME_WINDOW',
    priceEur: 200,
    timeStart: '09:00',
    timeEnd: '14:00',
    maxDurationHours: 5,
    weekendTierHours: null,
    isActive: true,
  };
}

export type GreenbusPricingSimpleHandle = {
  saveIfDirty: () => Promise<boolean>;
  isDirty: () => boolean;
};

type Props = {
  profileId?: string;
  onDirtyChange?: (dirty: boolean) => void;
};

export const GreenbusPricingSimpleEditor = forwardRef<
  GreenbusPricingSimpleHandle,
  Props
>(function GreenbusPricingSimpleEditor({ profileId, onDirtyChange }, ref) {
  const queryClient = useQueryClient();
  const { data: serverRules, isLoading } = useGreenbusLaunchPricing(profileId);
  const [rules, setRules] = useState<RuleFormRow[]>([]);
  const [dirty, setDirty] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (dirty || !serverRules) return;
    setRules(
      serverRules.map((r) => {
        const timeStart = r.timeStart ?? null;
        const timeEnd = r.timeEnd ?? null;
        let maxDurationHours = r.maxDurationHours;
        if (r.ruleType === 'WEEKDAY_TIME_WINDOW' && timeStart && timeEnd) {
          const auto = hoursInWeekdayWindow(timeStart, timeEnd);
          if (auto != null) maxDurationHours = auto;
        }
        return {
          ...r,
          timeStart,
          timeEnd,
          maxDurationHours,
        };
      }),
    );
  }, [serverRules, dirty]);

  const grouped = useMemo(() => {
    const weekday = rules.filter((r) => r.ruleType === 'WEEKDAY_TIME_WINDOW');
    const weekend = rules
      .filter((r) => r.ruleType === 'WEEKEND_DURATION_TIER')
      .sort((a, b) => (a.weekendTierHours ?? 0) - (b.weekendTierHours ?? 0));
    const overtime = rules.find((r) => r.ruleType === 'WEEKEND_OVERTIME');
    return { weekday, weekend, overtime };
  }, [rules]);

  const patchById = (id: string, patch: Partial<RuleFormRow>) => {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setDirty(true);
  };

  const patchWeekdayWindow = (
    id: string,
    patch: Partial<Pick<RuleFormRow, 'timeStart' | 'timeEnd'>>,
  ) => {
    setRules((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        if (next.timeStart && next.timeEnd) {
          const auto = hoursInWeekdayWindow(next.timeStart, next.timeEnd);
          if (auto != null) next.maxDurationHours = auto;
        }
        return next;
      }),
    );
    setDirty(true);
  };

  const removeById = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
    setDirty(true);
    setRemoveId(null);
  };

  const save = useMutation({
    mutationFn: (list: RuleFormRow[]) => {
      if (!profileId) {
        throw new Error('No active booking setup. Contact support.');
      }
      return settingsApi.replaceGreenbusLaunchPricing(
        rulesToApiPayload(list),
        profileId,
      );
    },
    onSuccess: (saved) => {
      const key = [
        'settings',
        'greenbus-launch-pricing',
        profileId ?? 'public',
      ] as const;
      queryClient.setQueryData(key, saved);
      setRules(
        saved.map((r) => ({
          ...r,
          timeStart: r.timeStart ?? null,
          timeEnd: r.timeEnd ?? null,
        })),
      );
      setDirty(false);
    },
    onError: (e: ApiError) => {
      toast.error('Could not save bus prices', e.message);
    },
  });

  useImperativeHandle(ref, () => ({
    isDirty: () => dirty,
    saveIfDirty: async () => {
      if (!dirty) return true;
      try {
        await save.mutateAsync(rules);
        return true;
      } catch {
        return false;
      }
    },
  }));

  const loadLaunchModel = () => {
    const weekday = [
      {
        ...newWeekdayRow(),
        id: `new-wd-1-${Date.now()}`,
        label: 'Monday–Friday, 09:00–14:00',
        priceEur: 200,
        timeStart: '09:00',
        timeEnd: '14:00',
        maxDurationHours: 5,
      },
      {
        ...newWeekdayRow(),
        id: `new-wd-2-${Date.now()}`,
        label: 'Monday–Friday, 18:00–21:00',
        priceEur: 350,
        timeStart: '18:00',
        timeEnd: '21:00',
        maxDurationHours: 3,
      },
    ];
    const weekend = GREENBUS_WEEKEND_LAUNCH_PRESETS.map((p, i) => ({
      id: `new-we-${i}-${Date.now()}`,
      sortOrder: i,
      ...p,
    }));
    setRules([...weekday, ...weekend]);
    setDirty(true);
  };

  if (isLoading && rules.length === 0) {
    return <p className="text-sm text-muted-foreground py-2">Loading bus prices…</p>;
  }

  const th = 'text-left text-xs font-medium text-muted-foreground py-2 pr-2';

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold">Monday–Friday</h3>
        <p className="text-xs text-muted-foreground mt-0.5 mb-2">
          Departure must fall between <strong className="text-foreground">From</strong>{' '}
          and <strong className="text-foreground">To</strong>.{' '}
          <strong className="text-foreground">Max hours</strong> is calculated from that
          interval (e.g. 09:00–14:00 → 5h).
        </p>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm min-w-[520px]">
            <thead className="bg-muted/40 border-b">
              <tr>
                <th className={th}>Label</th>
                <th className={th}>From</th>
                <th className={th}>To</th>
                <th className={th} title="Calculated from From and To">
                  Max hours
                </th>
                <th className={th}>€ excl. VAT</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {grouped.weekday.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-xs text-muted-foreground p-4 text-center"
                  >
                    No weekday slots — optional if you only use weekend packages.
                  </td>
                </tr>
              ) : (
                grouped.weekday.map((row) => (
                  <tr key={row.id} className="border-t">
                    <td className="py-2 pr-2">
                      <Input
                        value={row.label}
                        onChange={(e) => patchById(row.id, { label: e.target.value })}
                        className="h-8 text-sm"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <Input
                        type="time"
                        value={row.timeStart ?? ''}
                        onChange={(e) =>
                          patchWeekdayWindow(row.id, {
                            timeStart: e.target.value,
                          })
                        }
                        className="h-8 w-[7.5rem]"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <Input
                        type="time"
                        value={row.timeEnd ?? ''}
                        onChange={(e) =>
                          patchWeekdayWindow(row.id, { timeEnd: e.target.value })
                        }
                        className="h-8 w-[7.5rem]"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <span
                        className="inline-flex h-8 min-w-16 items-center justify-center rounded-md border border-transparent bg-muted/50 px-2 text-sm tabular-nums text-foreground"
                        title="Auto from From → To"
                      >
                        {row.timeStart && row.timeEnd
                          ? (hoursInWeekdayWindow(row.timeStart, row.timeEnd) ?? '—')
                          : (row.maxDurationHours ?? '—')}
                      </span>
                    </td>
                    <td className="py-2 pr-2">
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={row.priceEur}
                        onChange={(e) =>
                          patchById(row.id, {
                            priceEur: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="h-8 w-20"
                      />
                    </td>
                    <td className="py-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => setRemoveId(row.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={() => {
            setRules((p) => [...p, newWeekdayRow()]);
            setDirty(true);
          }}
        >
          <Plus className="h-3.5 w-3.5 mr-1" />
          Add weekday slot
        </Button>
      </div>

      <div>
        <h3 className="text-sm font-semibold">Saturday–Sunday</h3>
        <p className="text-xs text-muted-foreground mt-0.5 mb-2">
          Price by how long the trip lasts (short / half-day / full day).
        </p>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm min-w-[400px]">
            <thead className="bg-muted/40 border-b">
              <tr>
                <th className={th}>Service</th>
                <th className={th}>Up to (hours)</th>
                <th className={th}>€ excl. VAT</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {grouped.weekend.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center space-y-2">
                    <p className="text-xs text-muted-foreground">
                      Use the launch template to add €250 / €400 / €700 weekend rows.
                    </p>
                  </td>
                </tr>
              ) : (
                grouped.weekend.map((row) => (
                  <tr key={row.id} className="border-t">
                    <td className="py-2 pr-2">
                      <Input
                        value={row.label}
                        onChange={(e) => patchById(row.id, { label: e.target.value })}
                        className="h-8 text-sm"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <Input
                        type="number"
                        step="0.5"
                        min={0}
                        value={row.weekendTierHours ?? ''}
                        onChange={(e) =>
                          patchById(row.id, {
                            weekendTierHours: parseFloat(e.target.value) || null,
                          })
                        }
                        className="h-8 w-16"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={row.priceEur}
                        onChange={(e) =>
                          patchById(row.id, {
                            priceEur: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="h-8 w-20"
                      />
                    </td>
                    <td className="py-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => setRemoveId(row.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {grouped.overtime ? (
          <div className="mt-3 flex flex-wrap items-end gap-3 text-sm">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">
                After full day — price per started hour
              </p>
              <Input
                type="number"
                min={0}
                value={grouped.overtime.priceEur}
                onChange={(e) =>
                  patchById(grouped.overtime!.id, {
                    priceEur: parseFloat(e.target.value) || 0,
                  })
                }
                className="h-8 w-24"
              />
            </div>
          </div>
        ) : null}
      </div>

      <Button type="button" variant="secondary" size="sm" onClick={loadLaunchModel}>
        Reset to launch model (weekday + weekend V1)
      </Button>

      <ConfirmModal
        open={removeId !== null}
        onOpenChange={(open) => !open && setRemoveId(null)}
        title="Remove this row?"
        description="Removed from the table until you save bus settings at the bottom of the page."
        confirmText="Remove"
        variant="destructive"
        onConfirm={() => removeId && removeById(removeId)}
      />
    </div>
  );
});
