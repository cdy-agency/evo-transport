'use client';

import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BusFront } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { settingsApi } from '@/lib/api/settings-api';
import { usePricingSettings } from '@/hooks/usePricingSettings';
import { toast } from '@/components/ui/toast';

export type GreenbusFleetCapacityHandle = {
  saveIfDirty: () => Promise<boolean>;
  isDirty: () => boolean;
};

type Props = {
  onDirtyChange?: (dirty: boolean) => void;
};

export const GreenbusFleetCapacityEditor = forwardRef<
  GreenbusFleetCapacityHandle,
  Props
>(function GreenbusFleetCapacityEditor({ onDirtyChange }, ref) {
  const queryClient = useQueryClient();
  const { data: pricing, isLoading } = usePricingSettings();
  const [capacity, setCapacity] = useState(2);
  const [savedCapacity, setSavedCapacity] = useState(2);

  useEffect(() => {
    const fromApi = pricing?.greenbusDailyBusCapacity ?? 2;
    setCapacity(fromApi);
    setSavedCapacity(fromApi);
  }, [pricing?.greenbusDailyBusCapacity]);

  const dirty = capacity !== savedCapacity;

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  useImperativeHandle(ref, () => ({
    isDirty: () => dirty,
    saveIfDirty: async () => {
      if (!dirty) return true;
      if (capacity < 1 || capacity > 99 || !Number.isFinite(capacity)) {
        toast.error('Invalid capacity', 'Enter a whole number from 1 to 99.');
        return false;
      }
      try {
        await settingsApi.updateServicePricing({
          greenbusDailyBusCapacity: Math.round(capacity),
        });
        setSavedCapacity(Math.round(capacity));
        await queryClient.invalidateQueries({ queryKey: ['settings', 'pricing'] });
        return true;
      } catch {
        toast.error('Save failed', 'Could not update bus capacity.');
        return false;
      }
    },
  }));

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <BusFront className="size-4 text-primary" />
          Buses available per day
        </CardTitle>
        <CardDescription>
          Each confirmed Greenbus booking uses <strong>one bus</strong> on its departure
          date. When the limit is reached, that day cannot be booked until a booking is
          cancelled.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="max-w-[12rem] space-y-2">
          <Label htmlFor="greenbus-daily-capacity">Vehicles per calendar day</Label>
          <Input
            id="greenbus-daily-capacity"
            type="number"
            min={1}
            max={99}
            step={1}
            disabled={isLoading}
            value={capacity}
            onChange={(e) => setCapacity(parseInt(e.target.value, 10) || 1)}
            className="h-11"
          />
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Example: with <strong>{capacity}</strong> bus{capacity === 1 ? '' : 'es'},
          only {capacity} Greenbus trip{capacity === 1 ? '' : 's'} can be booked for the
          same departure date (pending, confirmed, or completed).
        </p>
      </CardContent>
    </Card>
  );
});
