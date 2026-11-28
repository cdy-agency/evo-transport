'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth/auth-context';
import { useUpdateProfile } from '@/lib/auth/auth-queries';
import { toast } from '@/components/ui/toast';
import type { Currency } from '@/types/enum';
import type { LanguageCode } from '@/types/auth.types';
import { Settings2 } from 'lucide-react';
import { SettingsInlineProfileForm } from '@/components/admin/SettingsInlineProfileForm';

export default function AdminSettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const updateProfile = useUpdateProfile();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>('EN');

  useEffect(() => {
    if (!user) return;
    setFirstName(user.firstName ?? '');
    setLastName(user.lastName ?? '');
    setPhone(user.phone ?? '');
    if (user.preferredLanguage)
      setPreferredLanguage(user.preferredLanguage as LanguageCode);
  }, [user]);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile.mutate(
      {
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        phone: phone.trim() || undefined,
        preferredLanguage,
        preferredCurrency: (user?.preferredCurrency as Currency) ?? 'EUR',
      },
      {
        onSuccess: () => {
          toast.success('Account saved', 'Your profile was updated.');
        },
      },
    );
  };

  if (authLoading) {
    return (
      <div className="flex justify-center py-16">
        <p className="animate-spin rounded-full h-9 w-9 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="w-full space-y-4 pb-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Settings2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Settings</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              Your admin account. Prices are under{' '}
              <strong className="text-foreground font-medium">Price</strong> in the
              menu.
            </p>
          </div>
        </div>
        <Badge variant="outline" className="w-fit shrink-0 text-xs font-normal">
          {user?.email}
        </Badge>
      </div>

      <SettingsInlineProfileForm
        email={user?.email ?? ''}
        firstName={firstName}
        lastName={lastName}
        phone={phone}
        preferredLanguage={preferredLanguage}
        onFirstName={setFirstName}
        onLastName={setLastName}
        onPhone={setPhone}
        onLanguage={setPreferredLanguage}
        onSubmit={handleProfileSubmit}
        isPending={updateProfile.isPending}
      />
    </div>
  );
}
