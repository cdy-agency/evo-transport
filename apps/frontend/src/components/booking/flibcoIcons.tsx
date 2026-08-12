/** Flibco-style field icons from /public */
export function FlibcoDestinationIcon({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/destination.svg"
      alt=""
      width={32}
      height={32}
      className={className ?? "h-8 w-8 shrink-0"}
      aria-hidden
    />
  );
}

export function FlibcoCalendarIcon({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/calendar.svg"
      alt=""
      width={25}
      height={25}
      className={className ?? "h-[25px] w-[25px] shrink-0"}
      aria-hidden
    />
  );
}

export function FlibcoTravellerIcon({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/traveller.svg"
      alt=""
      width={25}
      height={25}
      className={className ?? "h-[25px] w-[25px] shrink-0"}
      aria-hidden
    />
  );
}
