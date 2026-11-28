'use client';

import { Car, Timer, MapPin, Gauge, Receipt } from 'lucide-react';
import { InlineEditableText } from '@/components/ui/inline-editable';

export type GreentaxiFormState = {
  baseFare: string;
  minimumFare: string;
  pricePerMin: string;
  platformCost: string;
  extraKmRate: string;
  extraKmMaxCap: string;
};

const RATE_ROWS: {
  key: keyof GreentaxiFormState;
  label: string;
  hint?: string;
  icon: typeof Car;
}[] = [
  { key: 'baseFare', label: 'Base fare', icon: Receipt },
  { key: 'platformCost', label: 'Platform fee', icon: Car },
  { key: 'pricePerMin', label: 'Per minute', icon: Timer },
  { key: 'extraKmRate', label: 'Per extra km', icon: MapPin },
  { key: 'extraKmMaxCap', label: 'Extra km cap', icon: Gauge },
  {
    key: 'minimumFare',
    label: 'Minimum fare',
    hint: 'Leave empty = none',
    icon: Receipt,
  },
];

type Props = {
  form: GreentaxiFormState;
  currency: string;
  onChange: (patch: Partial<GreentaxiFormState>) => void;
};

export function GreentaxiSettingsPanel({ form, currency, onChange }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-lg bg-slate-500/10 border border-slate-500/15 px-4 py-3">
        <Car className="h-5 w-5 text-slate-600 dark:text-slate-300 shrink-0 mt-0.5" />
        <p className="text-sm text-muted-foreground">
          <strong className="text-foreground font-medium">Door-to-gate</strong> formula:
          base + platform + (time × rate) + extra distance (capped). Values in{' '}
          <strong className="text-foreground">{currency}</strong> excl. VAT where
          applicable.
        </p>
      </div>

      <div className="rounded-xl border overflow-hidden">
        <div className="bg-muted/50 px-4 py-2 text-sm font-medium text-foreground">
          Prices
        </div>
        <ul className="divide-y">
          {RATE_ROWS.map(({ key, label, hint, icon: Icon }) => (
            <li
              key={key}
              className="flex items-center gap-3 px-4 py-3 hover:bg-muted/20 transition-colors"
            >
              <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground">{label}</p>
                {hint ? (
                  <p className="text-[10px] text-muted-foreground">{hint}</p>
                ) : null}
              </div>
              <div className="w-28 sm:w-32 text-right shrink-0">
                <InlineEditableText
                  variant="value"
                  value={form[key]}
                  onChange={(v) => onChange({ [key]: v })}
                  placeholder="—"
                  className="justify-end"
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
