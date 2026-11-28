export const BOOKING_SECTION_IDS = {
  package: 'booking-section-package',
  passengers: 'booking-section-passengers',
  contact: 'booking-section-contact',
} as const;

export type BookingFocusSection = keyof typeof BOOKING_SECTION_IDS;

export function scrollToBookingSection(
  section: BookingFocusSection,
  options?: { focusInputId?: string },
) {
  const sectionId = BOOKING_SECTION_IDS[section];
  requestAnimationFrame(() => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (options?.focusInputId) {
      window.setTimeout(() => {
        const input = document.getElementById(options.focusInputId!);
        input?.focus({ preventScroll: true });
      }, 350);
    }
  });
}
