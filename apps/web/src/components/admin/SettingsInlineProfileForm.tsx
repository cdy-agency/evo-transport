'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { LanguageCode } from '@/types/auth.types';

const LANGUAGES: { value: LanguageCode; label: string }[] = [
  { value: 'EN', label: 'English' },
  { value: 'FR', label: 'French' },
  { value: 'RW', label: 'Kinyarwanda' },
  { value: 'SW', label: 'Swahili' },
];

type Props = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  preferredLanguage: LanguageCode;
  onFirstName: (v: string) => void;
  onLastName: (v: string) => void;
  onPhone: (v: string) => void;
  onLanguage: (v: LanguageCode) => void;
  onSubmit: (e: React.FormEvent) => void;
  isPending: boolean;
};

export function SettingsInlineProfileForm({
  email,
  firstName,
  lastName,
  phone,
  preferredLanguage,
  onFirstName,
  onLastName,
  onPhone,
  onLanguage,
  onSubmit,
  isPending,
}: Props) {
  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-6">
      <div>
        <h2 className="text-base font-semibold">Your account</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Name and contact for signing in. Bus and taxi prices are under{' '}
          <strong className="text-foreground">Price</strong> in the sidebar.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="account-email">Email</Label>
          <Input id="account-email" value={email} readOnly className="bg-muted/40" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="account-first">First name</Label>
            <Input
              id="account-first"
              value={firstName}
              onChange={(e) => onFirstName(e.target.value)}
              autoComplete="given-name"
              placeholder="First name"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="account-last">Last name</Label>
            <Input
              id="account-last"
              value={lastName}
              onChange={(e) => onLastName(e.target.value)}
              autoComplete="family-name"
              placeholder="Last name"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="account-phone">Phone</Label>
          <Input
            id="account-phone"
            type="tel"
            value={phone}
            onChange={(e) => onPhone(e.target.value)}
            autoComplete="tel"
            placeholder="Optional"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="account-lang">Admin language</Label>
          <Select
            value={preferredLanguage}
            onValueChange={(v) => onLanguage(v as LanguageCode)}
          >
            <SelectTrigger id="account-lang" className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? 'Saving…' : 'Save account'}
      </Button>
    </form>
  );
}
