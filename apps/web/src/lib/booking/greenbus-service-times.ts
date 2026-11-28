function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function minutesToHourSlot(totalMin: number): string {
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Half-hour slots from start (inclusive) to end (exclusive). */
export function timeSlotsInWindow(
  timeStart: string,
  timeEnd: string,
  stepMinutes = 30,
): string[] {
  const start = parseTimeToMinutes(timeStart.slice(0, 5));
  const end = parseTimeToMinutes(timeEnd.slice(0, 5));
  if (end <= start) return [];
  const slots: string[] = [];
  for (let m = start; m < end; m += stepMinutes) {
    slots.push(minutesToHourSlot(m));
  }
  return slots;
}

export function hoursBetweenTimes(from: string, to: string): number {
  const start = parseTimeToMinutes(from.slice(0, 5));
  const end = parseTimeToMinutes(to.slice(0, 5));
  if (end <= start) return 0;
  return Math.round(((end - start) / 60) * 10) / 10;
}

/** End time options strictly after `from`, capped so duration ≤ maxHours and end ≤ windowEnd. */
export function endTimeOptionsForWeekdayPackage(
  from: string,
  windowEnd: string,
  maxHours: number,
): string[] {
  const fromMin = parseTimeToMinutes(from.slice(0, 5));
  const endMax = parseTimeToMinutes(windowEnd.slice(0, 5));
  const maxEndMin = Math.min(endMax, fromMin + Math.round(maxHours * 60));
  const opts: string[] = [];
  for (let m = fromMin + 30; m <= maxEndMin; m += 30) {
    opts.push(minutesToHourSlot(m));
  }
  return opts;
}

export function clampWeekdayServiceEnd(
  from: string,
  to: string,
  windowEnd: string,
  maxHours: number,
): string {
  const opts = endTimeOptionsForWeekdayPackage(from, windowEnd, maxHours);
  if (opts.length === 0) return to;
  if (opts.includes(to.slice(0, 5))) return to.slice(0, 5);
  const duration = hoursBetweenTimes(from, to);
  if (duration > maxHours || duration <= 0) {
    return opts[opts.length - 1] ?? to.slice(0, 5);
  }
  return to.slice(0, 5);
}

export function defaultWeekdayServiceEnd(
  from: string,
  windowEnd: string,
  maxHours: number,
): string {
  const opts = endTimeOptionsForWeekdayPackage(from, windowEnd, maxHours);
  return opts[opts.length - 1] ?? windowEnd.slice(0, 5);
}
