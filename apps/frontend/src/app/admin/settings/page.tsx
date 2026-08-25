"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth/auth-context";
import { useUpdateProfile } from "@/lib/auth/auth-queries";
import { usePricingSettings } from "@/hooks/usePricingSettings";
import {
  settingsApi,
  type ServicePricingProfile,
} from "@/lib/api/settings-api";
import { toast } from "@/components/ui/toast";
import type { Currency } from "@/types/enum";
import type { LanguageCode } from "@/types/auth.types";
import { ApiError } from "@/lib/query/query-client";
import { Bus, Car } from "lucide-react";

const CURRENCIES: { value: Currency; label: string }[] = [
  { value: "EUR", label: "EUR" },
  { value: "USD", label: "USD" },
  { value: "GBP", label: "GBP" },
  { value: "RWF", label: "RWF" },
];

type ServiceFormState = {
  baseFare: string;
  minimumFare: string;
  pricePerMin: string;
  platformCost: string;
  extraKmRate: string;
  extraKmMaxCap: string;
};

function profileToForm(p: ServicePricingProfile): ServiceFormState {
  return {
    baseFare: String(p.baseFare),
    minimumFare: p.minimumFare == null ? "" : String(p.minimumFare),
    pricePerMin: String(p.pricePerMin),
    platformCost: String(p.platformCost),
    extraKmRate: String(p.extraKmRate),
    extraKmMaxCap: String(p.extraKmMaxCap),
  };
}

function PricingServiceForm({
  title,
  description,
  icon,
  form,
  onChange,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  form: ServiceFormState;
  onChange: (patch: Partial<ServiceFormState>) => void;
}) {
  return (
    <div className="rounded-xl border border-border p-4 space-y-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5">{icon}</div>
        <div>
          <h3 className="font-semibold text-foreground">{title}</h3>
          <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label>Base fare (€)</Label>
          <Input
            type="number"
            step="0.01"
            min={0}
            value={form.baseFare}
            onChange={(e) => onChange({ baseFare: e.target.value })}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label>Minimum fare (€)</Label>
          <Input
            type="number"
            step="0.01"
            min={0}
            placeholder="Unlimited — leave empty"
            value={form.minimumFare}
            onChange={(e) => onChange({ minimumFare: e.target.value })}
            className="mt-1.5"
          />
          <p className="text-[11px] text-muted-foreground mt-1">
            Leave empty for no minimum (unlimited).
          </p>
        </div>
        <div>
          <Label>Price per minute (€)</Label>
          <Input
            type="number"
            step="0.01"
            min={0}
            value={form.pricePerMin}
            onChange={(e) => onChange({ pricePerMin: e.target.value })}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label>Platform charging cost (€)</Label>
          <Input
            type="number"
            step="0.01"
            min={0}
            value={form.platformCost}
            onChange={(e) => onChange({ platformCost: e.target.value })}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label>Extra km fare (€ / km)</Label>
          <Input
            type="number"
            step="0.01"
            min={0}
            value={form.extraKmRate}
            onChange={(e) => onChange({ extraKmRate: e.target.value })}
            className="mt-1.5"
          />
        </div>
        <div>
          <Label>Extra km max cap (€)</Label>
          <Input
            type="number"
            step="0.01"
            min={0}
            value={form.extraKmMaxCap}
            onChange={(e) => onChange({ extraKmMaxCap: e.target.value })}
            className="mt-1.5"
          />
        </div>
      </div>
    </div>
  );
}

function parseForm(
  form: ServiceFormState,
  prefix: "greenbus" | "greentaxi",
): Record<string, number | null> {
  const nums = [
    form.baseFare,
    form.pricePerMin,
    form.platformCost,
    form.extraKmRate,
    form.extraKmMaxCap,
  ].map((s) => parseFloat(s));

  if (nums.some((n) => Number.isNaN(n) || n < 0)) {
    throw new Error(`Invalid ${prefix} pricing values`);
  }

  const minRaw = form.minimumFare.trim();
  let minimum: number | null = null;
  if (minRaw !== "") {
    minimum = parseFloat(minRaw);
    if (Number.isNaN(minimum) || minimum < 0) {
      throw new Error(`Invalid ${prefix} minimum fare`);
    }
  }

  return {
    [`${prefix}BaseFare`]: nums[0],
    [`${prefix}MinimumFare`]: minimum,
    [`${prefix}PricePerMin`]: nums[1],
    [`${prefix}PlatformCost`]: nums[2],
    [`${prefix}ExtraKmRate`]: nums[3],
    [`${prefix}ExtraKmMaxCap`]: nums[4],
  };
}

export default function AdminSettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const updateProfile = useUpdateProfile();
  const queryClient = useQueryClient();
  const { data: pricing, isLoading: pricingLoading } = usePricingSettings();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredLanguage, setPreferredLanguage] =
    useState<LanguageCode>("EN");
  const [preferredCurrency, setPreferredCurrency] = useState<Currency>("EUR");

  const [greenbus, setGreenbus] = useState<ServiceFormState>({
    baseFare: "350",
    minimumFare: "",
    pricePerMin: "0.30",
    platformCost: "50",
    extraKmRate: "2.5",
    extraKmMaxCap: "350",
  });
  const [greentaxi, setGreentaxi] = useState<ServiceFormState>({
    baseFare: "50",
    minimumFare: "",
    pricePerMin: "0.30",
    platformCost: "10",
    extraKmRate: "2.5",
    extraKmMaxCap: "50",
  });

  useEffect(() => {
    if (!user) return;
    setFirstName(user.firstName ?? "");
    setLastName(user.lastName ?? "");
    setPhone(user.phone ?? "");
    if (user.preferredLanguage)
      setPreferredLanguage(user.preferredLanguage as LanguageCode);
    if (user.preferredCurrency)
      setPreferredCurrency(user.preferredCurrency as Currency);
  }, [user]);

  useEffect(() => {
    if (!pricing) return;
    setGreenbus(profileToForm(pricing.greenbusPricing));
    setGreentaxi(profileToForm(pricing.greentaxiPricing));
  }, [pricing]);

  const savePricing = useMutation({
    mutationFn: () => {
      const gb = parseForm(greenbus, "greenbus");
      const gt = parseForm(greentaxi, "greentaxi");
      return settingsApi.updateServicePricing({
        greenbusBaseFare: gb.greenbusBaseFare as number,
        greenbusMinimumFare: gb.greenbusMinimumFare as number | null,
        greenbusPricePerMin: gb.greenbusPricePerMin as number,
        greenbusPlatformCost: gb.greenbusPlatformCost as number,
        greenbusExtraKmRate: gb.greenbusExtraKmRate as number,
        greenbusExtraKmMaxCap: gb.greenbusExtraKmMaxCap as number,
        greentaxiBaseFare: gt.greentaxiBaseFare as number,
        greentaxiMinimumFare: gt.greentaxiMinimumFare as number | null,
        greentaxiPricePerMin: gt.greentaxiPricePerMin as number,
        greentaxiPlatformCost: gt.greentaxiPlatformCost as number,
        greentaxiExtraKmRate: gt.greentaxiExtraKmRate as number,
        greentaxiExtraKmMaxCap: gt.greentaxiExtraKmMaxCap as number,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["settings", "pricing"] });
      toast.success("Pricing saved", "Greenbus and Greentaxi rates updated.");
    },
    onError: (e: ApiError) => {
      toast.error("Could not save pricing", e.message);
    },
  });

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile.mutate({
      firstName: firstName.trim() || undefined,
      lastName: lastName.trim() || undefined,
      phone: phone.trim() || undefined,
      preferredLanguage,
      preferredCurrency,
    });
  };

  const handlePricingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      parseForm(greenbus, "greenbus");
      parseForm(greentaxi, "greentaxi");
    } catch (err) {
      toast.error(
        "Invalid values",
        err instanceof Error ? err.message : "Check all fields",
      );
      return;
    }
    savePricing.mutate();
  };

  if (authLoading) {
    return (
      <div className="flex justify-center py-24">
        <p className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Update your admin profile and manage Greenbus / Greentaxi pricing.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>
            Name, phone, and preferences for your account ({user?.email}).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">First name</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="lastName">Last name</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5"
                placeholder="+32 ..."
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Preferred currency</Label>
                <Select
                  value={preferredCurrency}
                  onValueChange={(v) => setPreferredCurrency(v as Currency)}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button type="submit" disabled={updateProfile.isPending}>
              {updateProfile.isPending ? "Saving…" : "Save profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Service pricing</CardTitle>
          <CardDescription>
            Trip estimate ={" "}
            <strong>
              base fare + platform cost + (minutes × price/min) + extra km
            </strong>
            , capped by the extra-km maximum. Minimum fare applies only when
            set. Currency:{" "}
            <span className="font-medium text-foreground">
              {pricing?.currency ?? "EUR"}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pricingLoading && !pricing ? (
            <p className="text-sm text-muted-foreground">Loading rates…</p>
          ) : (
            <form onSubmit={handlePricingSubmit} className="space-y-6">
              <PricingServiceForm
                title="Greenbus shuttle"
                description="Shared shuttle service between hubs."
                icon={<Bus className="h-5 w-5 text-primary" />}
                form={greenbus}
                onChange={(patch) =>
                  setGreenbus((prev) => ({ ...prev, ...patch }))
                }
              />
              <PricingServiceForm
                title="Greentaxi (Door to gate)"
                description="Door-to-door car transfer — private or shared."
                icon={<Car className="h-5 w-5 text-primary" />}
                form={greentaxi}
                onChange={(patch) =>
                  setGreentaxi((prev) => ({ ...prev, ...patch }))
                }
              />
              <Button type="submit" disabled={savePricing.isPending}>
                {savePricing.isPending ? "Saving…" : "Save service pricing"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
