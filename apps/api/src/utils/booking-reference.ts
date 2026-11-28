import { randomBytes } from 'crypto';

/** Crockford-style alphabet (no 0/O, 1/I/L) — easier to read and dictate. */
export const BOOKING_REF_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

const MONTHS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

export type BookingRefPrefix = 'ECO' | 'REQ';

/** Example: ECO-29NOV26-K7M3 */
export function generateBookingReference(
  prefix: BookingRefPrefix,
  now = new Date(),
): string {
  const day = String(now.getDate()).padStart(2, '0');
  const mon = MONTHS[now.getMonth()];
  const yy = String(now.getFullYear()).slice(-2);
  const datePart = `${day}${mon}${yy}`;

  const bytes = randomBytes(4);
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += BOOKING_REF_ALPHABET[bytes[i] % BOOKING_REF_ALPHABET.length];
  }

  return `${prefix}-${datePart}-${code}`;
}

/** Legacy bookings (EVO/REQ + YYYYMMDD + 5 chars). */
const LEGACY_REFERENCE_PATTERN = /^(EVO|REQ)-\d{8}-[A-Z0-9]{5}$/i;

/** Current format (ECO/REQ + DDMMMYY + 4 readable chars). */
const MODERN_REFERENCE_PATTERN =
  /^(ECO|REQ)-\d{2}(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\d{2}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/i;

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
