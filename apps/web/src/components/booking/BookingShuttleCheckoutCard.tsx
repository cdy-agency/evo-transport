'use client';

import { format, startOfDay } from 'date-fns';
import {
  Accessibility,
  Calendar as CalendarIcon,
  Mail,
  Phone,
  User,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/utils/utils';
import { MIN_ADULTS } from '@/lib/booking/booking-draft';
import { BookingRouteStrip } from './BookingRouteStrip';
import { BookingSection } from './BookingSection';
import { GreenbusConfigurationPicker } from './GreenbusConfigurationPicker';
import { PassengerCounterRow } from './PassengerCounterRow';
import type { GreenbusBookableConfiguration } from '@/lib/booking/greenbus-configurations';
import {
  BOOKING_SECTION_IDS,
  type BookingFocusSection,
} from '@/lib/booking/scroll-to-booking-field';

type GuestErrors = { email: string; phone: string };
type GuestInfo = { email: string; name: string; phone: string };

export type BookingShuttleCheckoutCardProps = {
  fromLocation: string;
  toLocation: string;
  routeDistance: number;
  departureDate: Date;
  onDepartureDateChange: (d: Date) => void;
  busConfigurations: GreenbusBookableConfiguration[];
  displayCurrency: string;
  greenbusRuleId: string | null;
  onSelectPackage: (ruleId: string) => void;
  departureTime: string;
  onDepartureTimeChange: (t: string) => void;
  serviceEndTime: string;
  onServiceEndTimeChange: (t: string) => void;
  adults: number;
  onAdultsChange: (n: number) => void;
  children: number;
  onChildrenChange: (n: number) => void;
  wheelchairCount: number;
  onWheelchairChange: (n: number) => void;
  maxPassengers: number;
  totalPassengers: number;
  user: { email?: string } | null;
  guestInfo: GuestInfo;
  onGuestInfoChange: (info: GuestInfo) => void;
  guestErrors: GuestErrors;
  onClearGuestError: (field: keyof GuestErrors) => void;
  focusHighlight?: BookingFocusSection | null;
  onDismissFocusHighlight?: () => void;
};

export function BookingShuttleCheckoutCard({
  fromLocation,
  toLocation,
  routeDistance,
  departureDate,
  onDepartureDateChange,
  busConfigurations,
  displayCurrency,
  greenbusRuleId,
  onSelectPackage,
  departureTime,
  onDepartureTimeChange,
  serviceEndTime,
  onServiceEndTimeChange,
  adults,
  onAdultsChange,
  children,
  onChildrenChange,
  wheelchairCount,
  onWheelchairChange,
  maxPassengers,
  totalPassengers,
  user,
  guestInfo,
  onGuestInfoChange,
  guestErrors,
  onClearGuestError,
  focusHighlight,
  onDismissFocusHighlight,
}: BookingShuttleCheckoutCardProps) {
  return (
    <Card className="overflow-hidden rounded-2xl border-0 shadow-md ring-1 ring-border/60">
      <BookingRouteStrip
        fromLocation={fromLocation}
        toLocation={toLocation}
        routeDistance={routeDistance}
        serviceType="SHUTTLE_BUS"
      />

      <div className="divide-y divide-border/60">
        <BookingSection
          step={1}
          title="Date & bus package"
          description="Pick your day and price — hours follow the package."
          sectionId={BOOKING_SECTION_IDS.package}
          highlightError={focusHighlight === 'package'}
        >
          <div className="max-w-sm mb-5">
            <Label className="text-xs font-medium text-muted-foreground mb-1.5 block">
              Service date
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full h-11 justify-start font-normal rounded-xl bg-background"
                >
                  <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                  {format(departureDate, 'EEE, d MMM yyyy')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={departureDate}
                  onSelect={(d) => d && onDepartureDateChange(d)}
                  disabled={(date) => date < startOfDay(new Date())}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
          <GreenbusConfigurationPicker
            configurations={busConfigurations}
            currency={displayCurrency}
            selectedRuleId={greenbusRuleId}
            onSelectRuleId={(ruleId) => {
              onDismissFocusHighlight?.();
              onSelectPackage(ruleId);
            }}
            departureTime={departureTime}
            onDepartureTimeChange={onDepartureTimeChange}
            serviceEndTime={serviceEndTime}
            onServiceEndTimeChange={onServiceEndTimeChange}
          />
        </BookingSection>

        <BookingSection
          step={2}
          title="Travellers"
          description={`Up to ${maxPassengers} passengers on this bus.`}
          sectionId={BOOKING_SECTION_IDS.passengers}
          highlightError={focusHighlight === 'passengers'}
        >
          <div className="rounded-xl border border-border/60 bg-muted/20 px-4 divide-y divide-border/50">
            <PassengerCounterRow
              label="Adults"
              value={adults}
              min={MIN_ADULTS}
              max={maxPassengers - children}
              quickValues={[1, 5, 10, 20]}
              onChange={(n) => {
                onDismissFocusHighlight?.();
                onAdultsChange(n);
              }}
            />
            <PassengerCounterRow
              label="Children"
              value={children}
              min={0}
              max={maxPassengers - adults}
              quickValues={[0, 1, 5, 10]}
              onChange={(n) => {
                onDismissFocusHighlight?.();
                onChildrenChange(n);
              }}
            />
            <PassengerCounterRow
              label="Wheelchair"
              value={wheelchairCount}
              min={0}
              max={totalPassengers}
              quickValues={[0, 1, 2]}
              icon={
                <Accessibility className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              }
              onChange={(n) => {
                onDismissFocusHighlight?.();
                onWheelchairChange(n);
              }}
            />
          </div>
        </BookingSection>

        <BookingSection
          step={3}
          title="Contact"
          description="We'll send your confirmation here."
          sectionId={BOOKING_SECTION_IDS.contact}
          highlightError={focusHighlight === 'contact'}
        >
          <div className="space-y-4 max-w-lg">
            <div>
              <Label
                htmlFor="checkout-email"
                className={cn(
                  'text-xs font-medium mb-1.5 block',
                  guestErrors.email && 'text-destructive',
                )}
              >
                Email <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="checkout-email"
                  type="email"
                  placeholder={user?.email ?? 'you@example.com'}
                  value={guestInfo.email}
                  onChange={(e) => {
                    onGuestInfoChange({ ...guestInfo, email: e.target.value });
                    onClearGuestError('email');
                    onDismissFocusHighlight?.();
                  }}
                  className={cn(
                    'pl-10 h-11 rounded-xl',
                    guestErrors.email && 'border-destructive',
                  )}
                />
              </div>
              {guestErrors.email ? (
                <p className="text-xs text-destructive mt-1">{guestErrors.email}</p>
              ) : null}
            </div>

            {!user ? (
              <div>
                <Label
                  htmlFor="checkout-name"
                  className="text-xs font-medium mb-1.5 block"
                >
                  Name <span className="text-muted-foreground">(optional)</span>
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="checkout-name"
                    value={guestInfo.name}
                    onChange={(e) =>
                      onGuestInfoChange({ ...guestInfo, name: e.target.value })
                    }
                    className="pl-10 h-11 rounded-xl"
                    placeholder="Your name"
                  />
                </div>
              </div>
            ) : null}

            <div>
              <Label
                htmlFor="checkout-phone"
                className={cn(
                  'text-xs font-medium mb-1.5 block',
                  guestErrors.phone && 'text-destructive',
                )}
              >
                Phone <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="checkout-phone"
                  type="tel"
                  placeholder="+32 …"
                  value={guestInfo.phone}
                  onChange={(e) => {
                    onGuestInfoChange({ ...guestInfo, phone: e.target.value });
                    onClearGuestError('phone');
                    onDismissFocusHighlight?.();
                  }}
                  className={cn(
                    'pl-10 h-11 rounded-xl',
                    guestErrors.phone && 'border-destructive',
                  )}
                />
              </div>
              {guestErrors.phone ? (
                <p className="text-xs text-destructive mt-1">{guestErrors.phone}</p>
              ) : null}
            </div>
          </div>
        </BookingSection>
      </div>
    </Card>
  );
}
