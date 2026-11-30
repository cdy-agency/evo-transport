'use client';

import type { LucideIcon } from 'lucide-react';
import { Bus, Car, Clock, MapPin, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { cn } from '@/utils/utils';
import type { ServiceType } from '@/lib/booking/service-types';
import { BOOKING_POLICY_PAGE_PATH } from '@/lib/constants/legal';

function SummaryRow({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div className="flex items-start gap-2.5 text-foreground/90">
      <Icon className="h-4 w-4 text-primary shrink-0 mt-0.5" />
      <span className="leading-snug">{text}</span>
    </div>
  );
}

type BookingSummaryPanelProps = {
  serviceType: ServiceType;
  provider: string;
  vehicleType: string;
  displayCurrency: string;
  unitPrice: number;
  totalPrice: number;
  fareLabel: string;
  totalPassengers: number;
  wheelchairCount: number;
  departureTime: string;
  serviceEndTime?: string;
  bookedHours?: number;
  packageLabel?: string | null;
  isWeekdayPackage?: boolean;
  routeDistance?: number;
  isLongDistance?: boolean;
  isPending: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  isPrivateCar: boolean;
  isSharedGreentaxi: boolean;
};

export function BookingSummaryPanel({
  serviceType,
  provider,
  vehicleType,
  displayCurrency,
  unitPrice,
  totalPrice,
  fareLabel,
  totalPassengers,
  wheelchairCount,
  departureTime,
  serviceEndTime,
  bookedHours,
  packageLabel,
  isWeekdayPackage,
  routeDistance,
  isLongDistance,
  isPending,
  confirmDisabled = false,
  onConfirm,
  isPrivateCar,
  isSharedGreentaxi,
}: BookingSummaryPanelProps) {
  const VehicleIcon = serviceType === 'DOOR2GATE' ? Car : Bus;

  const hasShuttlePackage =
    serviceType === 'SHUTTLE_BUS' && bookedHours && packageLabel;

  const scheduleLine = hasShuttlePackage
    ? isWeekdayPackage && serviceEndTime
      ? `${departureTime} – ${serviceEndTime} · ${bookedHours}h`
      : `Start ${departureTime} · ${bookedHours}h included`
    : `Departure ${departureTime}`;

  return (
    <div
      className={cn(
        'rounded-2xl border border-border/70 bg-card shadow-lg shadow-black/5',
        'lg:sticky lg:top-20 overflow-hidden',
      )}
    >
      <div className="bg-primary/5 px-5 py-4 border-b border-border/60">
        <p className="text-xs font-medium text-muted-foreground">Total</p>
        <p className="text-3xl font-bold tracking-tight text-primary tabular-nums mt-0.5">
          {totalPrice.toLocaleString()}{' '}
          <span className="text-base font-semibold">{displayCurrency}</span>
        </p>
        {!isPrivateCar && !isSharedGreentaxi && (
          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
            {unitPrice.toLocaleString()} {displayCurrency} {fareLabel}
            {packageLabel ? (
              <>
                <br />
                <span className="text-foreground/80">{packageLabel}</span>
              </>
            ) : null}
          </p>
        )}
        {isLongDistance && (
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
            Final price confirmed by our team
          </p>
        )}
      </div>

      <div className="px-5 py-4 space-y-3 text-sm border-b border-border/50">
        <SummaryRow icon={VehicleIcon} text={`${provider} · ${vehicleType}`} />
        <SummaryRow icon={Clock} text={scheduleLine} />
        <SummaryRow
          icon={Users}
          text={`${totalPassengers} traveller${totalPassengers !== 1 ? 's' : ''}${
            wheelchairCount > 0 ? ` · ${wheelchairCount} wheelchair` : ''
          }`}
        />
        {routeDistance != null && routeDistance > 0 ? (
          <SummaryRow icon={MapPin} text={`${routeDistance} km`} />
        ) : null}
      </div>

      <div className="p-5">
        <Button
          size="lg"
          className="w-full h-12 rounded-xl text-base font-bold shadow-md"
          onClick={onConfirm}
          disabled={isPending || confirmDisabled}
        >
          {confirmDisabled && !isPending
            ? 'No buses left this day'
            : isPending
              ? 'Processing…'
              : 'Confirm & book'}
        </Button>
        <p className="text-[11px] text-center text-muted-foreground mt-3 leading-relaxed">
          Prices excl. VAT · Brussels time where applicable.
          <br />
          <Link
            href={BOOKING_POLICY_PAGE_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            Privacy &amp; booking policy
          </Link>
        </p>
      </div>
    </div>
  );
}
