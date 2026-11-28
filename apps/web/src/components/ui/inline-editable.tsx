'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/utils';

const variantClass = {
  title: 'text-xl font-semibold tracking-tight text-foreground',
  subtitle: 'text-sm text-muted-foreground',
  body: 'text-base text-foreground',
  caption: 'text-xs text-muted-foreground',
  value: 'text-sm font-medium tabular-nums',
} as const;

export type InlineEditableVariant = keyof typeof variantClass;

type InlineEditableTextProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  variant?: InlineEditableVariant;
  className?: string;
  disabled?: boolean;
};

export function InlineEditableText({
  value,
  onChange,
  placeholder = 'Click to edit',
  variant = 'body',
  className,
  disabled,
}: InlineEditableTextProps) {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const commit = () => setEditing(false);

  if (disabled) {
    return (
      <p className={cn(variantClass[variant], className)}>{value || placeholder}</p>
    );
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setEditing(true);
        }}
        className={cn(
          'group w-full max-w-full rounded-md',
          className?.includes('justify-end') || className?.includes('text-right')
            ? 'text-right'
            : 'text-left',
          'px-1.5 -mx-1.5 py-1 transition-colors',
          'hover:bg-muted/50',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25',
          variantClass[variant],
          !value && 'italic text-muted-foreground',
          className,
        )}
      >
        <span className="border-b border-dashed border-transparent group-hover:border-muted-foreground/40">
          {value || placeholder}
        </span>
      </button>
    );
  }

  return (
    <input
      ref={inputRef}
      value={value}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onChange(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commit();
        }
        if (e.key === 'Escape') commit();
      }}
      placeholder={placeholder}
      className={cn(
        'w-full rounded-md border border-primary/40 bg-background',
        'px-2 py-1.5 shadow-sm ring-2 ring-primary/15 outline-none',
        variantClass[variant],
        className,
      )}
    />
  );
}

type InlineEditableNumberProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
  className?: string;
};

export function InlineEditableNumber({
  value,
  onChange,
  min = 0,
  max = 999,
  suffix,
  className,
}: InlineEditableNumberProps) {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const display = `${value}${suffix ?? ''}`;

  if (!editing) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setEditing(true);
        }}
        className={cn(
          'rounded-md px-1.5 py-0.5 text-sm font-medium tabular-nums',
          'hover:bg-muted/50 border-b border-dashed border-transparent hover:border-muted-foreground/40',
          className,
        )}
      >
        {display}
      </button>
    );
  }

  return (
    <input
      ref={inputRef}
      type="number"
      min={min}
      max={max}
      value={value}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => {
        const n = parseInt(e.target.value, 10);
        if (!Number.isNaN(n)) {
          onChange(Math.min(max, Math.max(min, n)));
        }
      }}
      onBlur={() => setEditing(false)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === 'Escape') setEditing(false);
      }}
      className={cn(
        'w-14 rounded-md border border-primary/40 bg-background px-1.5 py-1 text-sm text-center',
        'ring-2 ring-primary/15 outline-none',
        className,
      )}
    />
  );
}
