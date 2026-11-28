'use client';

import { Bus, Car, ChevronRight, MapPin } from 'lucide-react';
import { cn } from '@/utils/utils';
import type { ServiceType } from '@/lib/booking/service-types';

type BookingRouteStripProps = {
  fromLocation: string;
  toLocation: string;
  routeDistance?: number;
  serviceType: ServiceType;
  className?: string;
};

export function BookingRouteStrip({
  fromLocation,
  toLocation,
  routeDistance,
  serviceType,
  className,
}: BookingRouteStripProps) {
  const Icon = serviceType === 'DOOR2GATE' ? Car : Bus;

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 sm:p-5',
        'bg-gradient-to-r from-muted/80 via-muted/40 to-transparent',
        className,
      )}
    >
      <div
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
          'bg-primary/10 text-primary',
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Your route
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] sm:text-base font-medium text-foreground">
          <span className="inline-flex items-center gap-1 min-w-0 max-w-[45%] truncate">
            <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="truncate">{fromLocation}</span>
          </span>
          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="inline-flex items-center gap-1 min-w-0 max-w-[45%] truncate">
            <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="truncate">{toLocation}</span>
          </span>
        </div>
      </div>
      {routeDistance != null && routeDistance > 0 ? (
        <span className="self-start sm:self-center shrink-0 rounded-full bg-background border border-border px-3 py-1 text-sm font-medium tabular-nums">
          {routeDistance} km
        </span>
      ) : null}
    </div>
  );
}
