/** Keep in sync with apps/api/src/utils/booking-reference.ts */

const LEGACY_REFERENCE_PATTERN = /^(EVO|REQ)-\d{8}-[A-Z0-9]{5}$/i;

const MODERN_REFERENCE_PATTERN =
  /^(ECO|REQ)-\d{2}(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\d{2}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/i;

export const BOOKING_REFERENCE_EXAMPLE = 'ECO-29NOV26-K7M3';
export const REQUEST_REFERENCE_EXAMPLE = 'REQ-29NOV26-K7M3';

export function isValidBookingReference(ref: string): boolean {
  const normalized = ref.trim().toUpperCase();
  return (
    LEGACY_REFERENCE_PATTERN.test(normalized) ||
    MODERN_REFERENCE_PATTERN.test(normalized)
  );
}

export function normalizeBookingReference(ref: string): string {
  return ref.trim().toUpperCase();
}
