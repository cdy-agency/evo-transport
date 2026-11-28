import type { RideMode, ServiceType } from '@/lib/booking/service-types';
import { maxPassengersForService } from '@/lib/booking/service-types';

export type TripType = 'ONE_WAY' | 'ROUND_TRIP';

export const MAX_TOTAL_PASSENGERS = 80;
export const MIN_ADULTS = 1;

export interface BookingDraft {
  tripType: TripType;
  departureDate: Date;
  returnDate: Date;
  departureTime: string;
  returnTime: string;
  /** Greenbus: booked service hours (capped by selected package). */
  bookedHours: number;
  /** Greenbus: admin tariff row chosen on /booking. */
  greenbusRuleId: string | null;
  adults: number;
  children: number;
  wheelchairCount: number;
}

export interface BookingDraftStored {
  tripType?: TripType;
  departureDate?: string;
  returnDate?: string;
  departureTime?: string;
  returnTime?: string;
  bookedHours?: number;
  greenbusRuleId?: string | null;
  adults?: number;
  children?: number;
  wheelchairCount?: number;
}

export function createDefaultBookingDraft(): BookingDraft {
  const today = startOfToday();
  return {
    tripType: 'ONE_WAY',
    departureDate: today,
    returnDate: today,
    departureTime: '09:00',
    returnTime: '17:00',
    bookedHours: 2,
    greenbusRuleId: null,
    adults: 1,
    children: 0,
    wheelchairCount: 0,
  };
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function serializeBookingDraft(draft: BookingDraft): BookingDraftStored {
  return {
    tripType: draft.tripType,
    departureDate: toDateKey(draft.departureDate),
    returnDate: toDateKey(draft.returnDate),
    departureTime: draft.departureTime,
    returnTime: draft.returnTime,
    bookedHours: draft.bookedHours,
    greenbusRuleId: draft.greenbusRuleId,
    adults: draft.adults,
    children: draft.children,
    wheelchairCount: draft.wheelchairCount,
  };
}

export function hydrateBookingDraft(stored: BookingDraftStored): Partial<BookingDraft> {
  const patch: Partial<BookingDraft> = {};
  if (stored.tripType) patch.tripType = stored.tripType;
  if (stored.departureDate) patch.departureDate = parseDateKey(stored.departureDate);
  if (stored.returnDate) patch.returnDate = parseDateKey(stored.returnDate);
  if (stored.departureTime) patch.departureTime = stored.departureTime;
  if (stored.returnTime) patch.returnTime = stored.returnTime;
  if (stored.bookedHours != null && stored.bookedHours > 0) {
    patch.bookedHours = stored.bookedHours;
  }
  if (stored.greenbusRuleId) {
    patch.greenbusRuleId = stored.greenbusRuleId;
  }
  if (stored.adults != null) patch.adults = stored.adults;
  if (stored.children != null) patch.children = stored.children;
  if (stored.wheelchairCount != null) patch.wheelchairCount = stored.wheelchairCount;
  return patch;
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, (m ?? 1) - 1, d ?? 1);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function formatPassengerSummary(draft: BookingDraft): string {
  const parts: string[] = [];
  if (draft.adults > 0) {
    parts.push(`${draft.adults} Adult${draft.adults !== 1 ? 's' : ''}`);
  }
  if (draft.children > 0) {
    parts.push(`${draft.children} Child${draft.children !== 1 ? 'ren' : ''}`);
  }
  if (draft.wheelchairCount > 0) {
    parts.push(
      `${draft.wheelchairCount} Wheelchair${draft.wheelchairCount !== 1 ? 's' : ''}`,
    );
  }
  return parts.join(', ') || '1 Adult';
}

export function clampPassengers(
  draft: BookingDraft,
  options?: { serviceType?: ServiceType; rideMode?: RideMode },
): BookingDraft {
  const maxTotal = maxPassengersForService(
    options?.serviceType ?? 'SHUTTLE_BUS',
    options?.rideMode,
  );
  let adults = Math.max(MIN_ADULTS, draft.adults);
  let children = Math.max(0, draft.children);
  const total = adults + children;
  if (total > maxTotal) {
    children = Math.max(0, maxTotal - adults);
  }
  const wheelchairCount = Math.min(
    Math.max(0, draft.wheelchairCount),
    adults + children,
  );
  return { ...draft, adults, children, wheelchairCount };
}

export function isBookingDraftValid(
  draft: BookingDraft,
  options?: { serviceType?: ServiceType; rideMode?: RideMode },
): boolean {
  const clamped = clampPassengers(draft, options);
  if (clamped.adults < MIN_ADULTS) return false;
  if (clamped.departureDate < startOfToday()) return false;
  if (clamped.tripType === 'ROUND_TRIP' && clamped.returnDate < clamped.departureDate) {
    return false;
  }
  return true;
}
