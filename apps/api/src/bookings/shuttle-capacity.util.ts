import { BookingStatus } from '@prisma/client';
import { parseDepartureDateUtc } from 'src/settings/pricing-season.util';

export const DEFAULT_GREENBUS_DAILY_BUS_CAPACITY = 2;

/** Bookings that still consume a bus slot for the departure day. */
export const SHUTTLE_CAPACITY_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.COMPLETED,
];

/** UTC midnight range for YYYY-MM-DD (matches `new Date(dto.departureDate)` storage). */
export function utcDayRangeForDepartureIso(dateIso: string): {
  start: Date;
  end: Date;
} {
  const start = parseDepartureDateUtc(dateIso);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}

export function isDepartureDateIso(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
}
