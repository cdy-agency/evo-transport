'use client';

import type { ReactNode } from 'react';
import { cn } from '@/utils/utils';

type BookingSectionProps = {
  step?: number;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  sectionId?: string;
  highlightError?: boolean;
};

export function BookingSection({
  step,
  title,
  description,
  children,
  className,
  sectionId,
  highlightError,
}: BookingSectionProps) {
  return (
    <section
      id={sectionId}
      className={cn(
        'px-5 py-6 sm:px-8 sm:py-7 scroll-mt-24 transition-shadow duration-300',
        highlightError &&
          'ring-2 ring-destructive/40 ring-inset rounded-lg bg-destructive/[0.03]',
        className,
      )}
    >
      <header className="mb-5 flex gap-3 sm:gap-4">
        {step != null ? (
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold"
            aria-hidden
          >
            {step}
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          {description ? (
            <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">
              {description}
            </p>
          ) : null}
        </div>
      </header>
      {children}
    </section>
  );
}
